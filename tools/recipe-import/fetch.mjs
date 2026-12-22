#!/usr/bin/env node
// 按固定 commit 拉取 HowToCook 的 dishes Markdown 快照到本地缓存。
// 只下载 .md 文件（不下载图片），缓存目录不进入小程序包。
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = 'Anduin2017/HowToCook';
export const HOWTOCOOK_COMMIT = '060a7433067336951686c23c9c9c0cf0bc87a32b';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_ROOT = path.join(HERE, '.cache');
const SNAPSHOT_DIR = path.join(CACHE_ROOT, `howtocook-${HOWTOCOOK_COMMIT}`);
const MANIFEST_PATH = path.join(SNAPSHOT_DIR, 'manifest.json');
const TREE_URL = `https://api.github.com/repos/${REPO}/git/trees/${HOWTOCOOK_COMMIT}?recursive=1`;
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/${HOWTOCOOK_COMMIT}/`;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, { asJson = false, retries = 3 } = {}) {
    let lastError;
    for (let attempt = 1; attempt <= retries; attempt += 1) {
        try {
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'ichi-recipe-import',
                    Accept: asJson ? 'application/vnd.github+json' : 'text/plain'
                }
            });
            if (!response.ok) throw new Error(`HTTP ${response.status} ${url}`);
            return asJson ? await response.json() : await response.text();
        } catch (error) {
            lastError = error;
            if (attempt < retries) await sleep(400 * attempt);
        }
    }
    throw lastError;
}

function sha256(text) {
    return createHash('sha256').update(text).digest('hex');
}

async function exists(file) {
    try {
        await stat(file);
        return true;
    } catch {
        return false;
    }
}

async function readJson(file) {
    try {
        return JSON.parse(await readFile(file, 'utf8'));
    } catch {
        return null;
    }
}

async function fetchTree() {
    const tree = await fetchWithRetry(TREE_URL, { asJson: true });
    if (tree.truncated) throw new Error('GitHub tree 响应被截断，无法完整枚举 dishes');
    return tree.tree || [];
}

async function mapLimit(items, limit, worker) {
    let cursor = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (cursor < items.length) {
            const index = cursor;
            cursor += 1;
            await worker(items[index], index);
        }
    });
    await Promise.all(runners);
}

export async function fetchSnapshot({ force = false, log = console.log } = {}) {
    await mkdir(SNAPSHOT_DIR, { recursive: true });
    const previous = force ? null : await readJson(MANIFEST_PATH);
    const cached = previous && previous.commit === HOWTOCOOK_COMMIT && Array.isArray(previous.files)
        && Array.isArray(previous.images)
        ? previous
        : null;
    if (cached && cached.files.length) {
        let valid = true;
        for (const file of cached.files) {
            if (!(await exists(path.join(SNAPSHOT_DIR, file.path)))) {
                valid = false;
                break;
            }
        }
        if (valid) {
            log(`使用已缓存快照：${cached.files.length} 个 Markdown（commit ${HOWTOCOOK_COMMIT.slice(0, 7)}）`);
            return cached;
        }
    }

    log('拉取 HowToCook 文件树…');
    const entries = await fetchTree();
    const docs = entries
        .filter(entry => entry.type === 'blob' && entry.path.startsWith('dishes/') && entry.path.endsWith('.md'))
        .map(entry => ({ path: entry.path, sha: entry.sha }))
        .sort((a, b) => a.path.localeCompare(b.path, 'zh-Hans-CN'));
    if (!docs.length) throw new Error('未在 dishes/ 下找到菜谱 Markdown');
    // 图片只登记路径用于核对成品图是否存在，不下载、不打包。
    const images = entries
        .filter(entry => entry.type === 'blob' && entry.path.startsWith('dishes/')
            && /\.(?:jpe?g|png|webp|gif)$/i.test(entry.path))
        .map(entry => entry.path)
        .sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));

    const files = [];
    let failed = 0;
    await mapLimit(docs, 8, async entry => {
        const target = path.join(SNAPSHOT_DIR, entry.path);
        try {
            let text;
            if (!force && (await exists(target))) {
                text = await readFile(target, 'utf8');
            } else {
                text = await fetchWithRetry(RAW_BASE + entry.path.split('/').map(encodeURIComponent).join('/'));
                await mkdir(path.dirname(target), { recursive: true });
                await writeFile(target, text, 'utf8');
            }
            files.push({ path: entry.path, blobSha: entry.sha, hash: sha256(text), bytes: Buffer.byteLength(text) });
        } catch (error) {
            failed += 1;
            console.error(`下载失败：${entry.path}（${error.message}）`);
        }
    });
    if (failed) throw new Error(`${failed} 个菜谱文件下载失败，缓存不完整，请重试`);
    files.sort((a, b) => a.path.localeCompare(b.path, 'zh-Hans-CN'));

    const manifest = {
        repo: REPO,
        commit: HOWTOCOOK_COMMIT,
        license: 'Unlicense',
        fetchedAt: new Date().toISOString(),
        files,
        images
    };
    await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    log(`快照已缓存：${files.length} 个 Markdown → ${path.relative(process.cwd(), SNAPSHOT_DIR)}`);
    return manifest;
}

export function snapshotDir() {
    return SNAPSHOT_DIR;
}

export function manifestPath() {
    return MANIFEST_PATH;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    fetchSnapshot({ force: process.argv.includes('--force') }).catch(error => {
        console.error('抓取失败：' + error.message);
        process.exitCode = 1;
    });
}
