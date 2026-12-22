#!/usr/bin/env node
// 合并 parse.mjs 的基础记录与 enrichment.json 的模型辅助字段，生成小程序数据模块与导入报告。
// build 阶段只读取本地文件，不调用任何外部模型或网络接口。
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOWTOCOOK_COMMIT } from './fetch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const PARSED_PATH = path.join(HERE, '.cache', 'parsed.json');
const ENRICHMENT_PATH = path.join(HERE, 'enrichment.json');
const DATA_PATH = path.join(ROOT, 'services', 'local_recipes.js');
const REPORT_PATH = path.join(HERE, 'report.json');
const COMMIT_PLACEHOLDER = '__ICHI_HOWTOCOOK_COMMIT__';

export const CUISINES_BY_GROUP = {
    中餐: ['家常菜', '川菜', '粤菜', '湘菜', '鲁菜', '苏浙菜', '东北菜', '西北菜', '其他中餐'],
    西餐: ['意式', '法式', '美式', '其他西式'],
    日韩: ['日式', '韩式'],
    东南亚: ['东南亚'],
    其他: ['印度', '其他']
};

export const CUISINE_TO_GROUP = Object.fromEntries(
    Object.entries(CUISINES_BY_GROUP).flatMap(([group, cuisines]) =>
        cuisines.map(cuisine => [cuisine, group]))
);

export const CONFIDENCE_LEVELS = ['high', 'medium', 'low'];

function normalizeIngredient(item) {
    const result = {
        name: String(item.name || ''),
        amount: item.amountUnknown ? '' : String(item.amount || ''),
        unit: item.amountUnknown ? '' : String(item.unit || ''),
        rawText: String(item.rawText || ''),
        amountUnknown: !!item.amountUnknown
    };
    if (item.confirmReason) result.confirmReason = String(item.confirmReason);
    return result;
}

function normalizeStepOverrides(enrichment, knownIds) {
    const raw = enrichment && enrichment.stepOverrides;
    if (raw === undefined) return {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new Error('enrichment.json 的 stepOverrides 应为对象');
    }
    const result = {};
    for (const [id, overrides] of Object.entries(raw)) {
        if (!knownIds.has(id)) {
            throw new Error(`stepOverrides 含未在解析结果中的 ID：${id}`);
        }
        if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
            throw new Error(`stepOverrides[${id}] 应为 { 步骤序号: 展示文本 } 对象`);
        }
        const map = {};
        for (const [key, value] of Object.entries(overrides)) {
            const index = Number(key);
            if (!Number.isInteger(index) || index < 1 || String(index) !== String(key).trim()) {
                throw new Error(`stepOverrides[${id}] 的步骤序号无效：${key}`);
            }
            if (typeof value !== 'string' || !value.trim()) {
                throw new Error(`stepOverrides[${id}][${key}] 必须为非空字符串`);
            }
            map[index] = value.trim();
        }
        result[id] = map;
    }
    return result;
}

function normalizeSteps(steps, overrides = {}, id = '') {
    const list = (Array.isArray(steps) ? steps : [])
        .map(step => String(typeof step === 'string' ? step : (step && step.text) || ''))
        .filter(text => text)
        .map((text, index) => ({ text, index: index + 1 }));
    const outOfRange = Object.keys(overrides).map(Number).filter(index => index > list.length);
    if (outOfRange.length) {
        throw new Error(`stepOverrides[${id}] 步骤序号超出范围（共 ${list.length} 步）：${outOfRange.join('、')}`);
    }
    return list.map(step => ({
        text: overrides[step.index] !== undefined ? overrides[step.index] : step.text,
        index: step.index
    }));
}

export function buildRecords(parsed, enrichment, { commit = HOWTOCOOK_COMMIT } = {}) {
    const records = Array.isArray(parsed && parsed.records) ? parsed.records : [];
    const enriched = enrichment && enrichment.recipes && typeof enrichment.recipes === 'object'
        ? enrichment.recipes
        : {};
    if (enrichment && enrichment.sourceCommit && enrichment.sourceCommit !== commit) {
        throw new Error(`enrichment.json 的 sourceCommit (${enrichment.sourceCommit}) 与数据源 commit (${commit}) 不一致`);
    }
    if (parsed && parsed.commit && parsed.commit !== commit) {
        throw new Error(`parsed.json 的 commit (${parsed.commit}) 与数据源 commit (${commit}) 不一致`);
    }
    const missing = records.filter(record => !enriched[record.id]).map(record => record.id);
    if (missing.length) {
        throw new Error(`enrichment.json 缺少 ${missing.length} 道菜谱的辅助字段：${missing.slice(0, 10).join('、')}`);
    }
    const knownIds = new Set(records.map(record => record.id));
    const extra = Object.keys(enriched).filter(id => !knownIds.has(id));
    if (extra.length) {
        throw new Error(`enrichment.json 含 ${extra.length} 个未在解析结果中的 ID：${extra.slice(0, 10).join('、')}`);
    }
    const stepOverrides = normalizeStepOverrides(enrichment, knownIds);

    return records.map(record => {
        const entry = enriched[record.id] || {};
        return {
            id: record.id,
            name: record.name,
            title: record.title || record.name,
            category: record.category,
            cuisineGroup: entry.cuisineGroup,
            cuisine: entry.cuisine,
            cuisineConfidence: entry.cuisineConfidence,
            difficulty: record.difficulty,
            time: entry.time,
            timeEstimated: !!entry.timeEstimated,
            timeSource: entry.timeSource,
            calories: record.calories,
            servings: record.servings,
            contentType: record.contentType || 'normal',
            image: '',
            ingredients: (Array.isArray(record.ingredients) ? record.ingredients : []).map(normalizeIngredient),
            steps: normalizeSteps(record.steps, stepOverrides[record.id] || {}, record.id),
            tips: String(record.tips || ''),
            note: String(record.note || ''),
            source: {
                path: record.source && record.source.path ? String(record.source.path) : '',
                commit
            }
        };
    });
}

export function renderDataModule(records, commit = HOWTOCOOK_COMMIT) {
    const renderable = records.map(record => ({
        ...record,
        source: { ...record.source, commit: COMMIT_PLACEHOLDER }
    }));
    const json = JSON.stringify(renderable).split(JSON.stringify(COMMIT_PLACEHOLDER)).join('SOURCE_COMMIT');
    return [
        '// services/local_recipes.js',
        '// 本文件由 tools/recipe-import/build.mjs 自动生成，请勿手改；修改 tools/recipe-import/enrichment.json 后重新运行 build。',
        '// 来源：Anduin2017/HowToCook（Unlicense），固定 commit 见 SOURCE_COMMIT。',
        `const SOURCE_COMMIT = ${JSON.stringify(commit)};`,
        `module.exports = ${json};`,
        ''
    ].join('\n');
}

function countBy(list, keyFn) {
    const counts = {};
    for (const item of list) {
        const key = keyFn(item);
        counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
}

export function buildReport(records, parsed, enrichment, { commit = HOWTOCOOK_COMMIT } = {}) {
    const parsedRecords = Array.isArray(parsed && parsed.records) ? parsed.records : [];
    const imageById = new Map(parsedRecords.map(record => [record.id, record.source && record.source.image ? record.source.image : '']));
    const summary = parsed && parsed.summary ? parsed.summary : {};
    const ingredients = records.flatMap(record => record.ingredients);
    const unknownAmount = ingredients.filter(item => item.amountUnknown).length;
    const explicit = records.filter(record => record.timeSource === 'explicit' && !record.timeEstimated);
    const estimated = records.filter(record => record.timeEstimated);
    const withImage = records.filter(record => imageById.get(record.id)).length;
    const calibrations = records.filter(record => record.cuisineConfidence !== 'high');
    const rawStepOverrides = enrichment && enrichment.stepOverrides
        && typeof enrichment.stepOverrides === 'object' && !Array.isArray(enrichment.stepOverrides)
        ? enrichment.stepOverrides
        : {};
    return {
        generatedBy: 'tools/recipe-import/build.mjs',
        source: {
            repo: 'Anduin2017/HowToCook',
            license: 'Unlicense',
            commit
        },
        enrichment: {
            model: enrichment && enrichment.model ? enrichment.model : '',
            sourceCommit: enrichment && enrichment.sourceCommit ? enrichment.sourceCommit : '',
            entries: enrichment && enrichment.recipes ? Object.keys(enrichment.recipes).length : 0,
            stepOverrideRecipes: Object.keys(rawStepOverrides).length,
            stepOverrideSteps: Object.values(rawStepOverrides).reduce((sum, map) =>
                sum + (map && typeof map === 'object' && !Array.isArray(map) ? Object.keys(map).length : 0), 0)
        },
        total: records.length,
        coverage: {
            withName: records.filter(record => record.name).length,
            withNote: records.filter(record => record.note).length,
            withTips: records.filter(record => record.tips).length,
            withCalories: records.filter(record => record.calories !== null && record.calories !== undefined).length,
            withDifficulty: records.filter(record => record.difficulty >= 1 && record.difficulty <= 5).length,
            withImageSource: withImage,
            packagedImages: records.filter(record => record.image).length,
            servingsDefaulted: Number(summary.servingsDefaulted || 0),
            ingredientItems: ingredients.length,
            amountUnknown: unknownAmount,
            amountKnown: ingredients.length - unknownAmount,
            amountUnknownRatio: ingredients.length ? Math.round((unknownAmount / ingredients.length) * 1000) / 1000 : 0,
            recipesWithUnknownAmount: records.filter(record => record.ingredients.some(item => item.amountUnknown)).length,
            stepItems: records.reduce((sum, record) => sum + record.steps.length, 0),
            recipesWithoutSteps: records.filter(record => !record.steps.length).length
        },
        contentType: countBy(records, record => record.contentType),
        category: countBy(records, record => record.category),
        time: {
            explicit: explicit.length,
            estimated: estimated.length,
            estimatedRatio: records.length ? Math.round((estimated.length / records.length) * 1000) / 1000 : 0,
            min: records.length ? Math.min(...records.map(record => record.time)) : null,
            max: records.length ? Math.max(...records.map(record => record.time)) : null,
            estimatedRecipes: estimated.map(record => ({ id: record.id, name: record.name, time: record.time }))
        },
        cuisine: {
            groups: countBy(records, record => record.cuisineGroup),
            secondary: countBy(records, record => record.cuisine),
            confidence: countBy(records, record => record.cuisineConfidence),
            nonHighConfidence: calibrations.length,
            nonHighConfidenceRecipes: calibrations.map(record => ({
                id: record.id,
                name: record.name,
                cuisine: record.cuisine,
                cuisineGroup: record.cuisineGroup,
                cuisineConfidence: record.cuisineConfidence
            }))
        },
        parse: {
            issueCount: Number(summary.issueCount || 0),
            issues: Array.isArray(summary.issues) ? summary.issues : [],
            duplicateNames: Array.isArray(parsed && parsed.duplicateNames) ? parsed.duplicateNames : [],
            skippedCalcLines: Number(summary.skippedCalcLines || 0),
            ingredientFallback: Number(summary.ingredientFallback || 0)
        }
    };
}

export async function buildAll({ log = console.log } = {}) {
    let parsed;
    try {
        parsed = JSON.parse(await readFile(PARSED_PATH, 'utf8'));
    } catch (error) {
        if (error && error.code === 'ENOENT') {
            throw new Error('缺少 .cache/parsed.json，请先运行 node tools/recipe-import/parse.mjs 生成解析结果');
        }
        throw error;
    }
    const enrichment = JSON.parse(await readFile(ENRICHMENT_PATH, 'utf8'));
    const commit = parsed.commit || HOWTOCOOK_COMMIT;
    const records = buildRecords(parsed, enrichment, { commit });
    const moduleText = renderDataModule(records, commit);
    await writeFile(DATA_PATH, moduleText, 'utf8');
    const report = buildReport(records, parsed, enrichment, { commit });
    await writeFile(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
    log(`已写入 ${path.relative(ROOT, DATA_PATH)}（${records.length} 条，${Buffer.byteLength(moduleText)} 字节）`);
    log(`已写入 ${path.relative(ROOT, REPORT_PATH)}：显式时间 ${report.time.explicit} / 预估 ${report.time.estimated}，用量未知 ${report.coverage.amountUnknown}/${report.coverage.ingredientItems}`);
    return { records, report, moduleText };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    mkdir(path.join(HERE, '.cache'), { recursive: true }).then(() => buildAll()).catch(error => {
        console.error('生成失败：' + (error && error.stack || error));
        process.exitCode = 1;
    });
}
