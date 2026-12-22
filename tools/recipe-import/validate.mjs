#!/usr/bin/env node
// 校验生成的 services/local_recipes.js：字段完整性、ID 唯一、用量/时间/菜系规则与统计。
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { HOWTOCOOK_COMMIT } from './fetch.mjs';
import { CATEGORY_MAP } from './parse.mjs';
import { CONFIDENCE_LEVELS, CUISINE_TO_GROUP } from './build.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const require = createRequire(import.meta.url);

const CATEGORY_BY_DIR = Object.fromEntries(Object.entries(CATEGORY_MAP).map(([dir, category]) => [dir, category]));
const ALLOWED_CATEGORIES = new Set(Object.values(CATEGORY_MAP));
const ALLOWED_CONTENT_TYPES = new Set(['normal', 'instant']);
const ALLOWED_TIME_SOURCES = new Set(['explicit', 'estimated']);
const FORMULA_OR_RANGE_RE = /[-~～–—到至×*]|\/人/;
// 小程序不展示 HowToCook 原图；步骤展示文案里不能再出现依赖图片的指代。
const IMAGE_REFERENCE_RE = /(?:参见图|见图|如图|下图|上图|附件链接中的图片|参考图|配图|插图|网图|图[一二三四五六七八九十0-9])/;
const INGREDIENT_KEYS = new Set(['name', 'amount', 'unit', 'rawText', 'amountUnknown', 'confirmReason']);
const RECORD_KEYS = new Set([
    'id', 'name', 'title', 'category', 'cuisineGroup', 'cuisine', 'cuisineConfidence',
    'difficulty', 'time', 'timeEstimated', 'timeSource', 'calories', 'servings',
    'contentType', 'image', 'ingredients', 'steps', 'tips', 'note', 'source'
]);

function isPlainObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function validateRecords(records, { expectedCommit = HOWTOCOOK_COMMIT } = {}) {
    const errors = [];
    const warnings = [];
    const push = (message, id) => errors.push(id ? `[${id}] ${message}` : message);

    if (!Array.isArray(records) || !records.length) {
        return { errors: ['数据不是非空数组'], warnings, stats: null };
    }

    const seenIds = new Map();
    const seenNames = new Map();
    for (const [index, record] of records.entries()) {
        const label = isPlainObject(record) && record.id ? String(record.id) : `#${index}`;
        if (!isPlainObject(record)) {
            push('记录不是对象', label);
            continue;
        }
        for (const key of Object.keys(record)) {
            if (!RECORD_KEYS.has(key)) warnings.push(`[${label}] 存在未约定字段 ${key}`);
        }
        if (!record.id || typeof record.id !== 'string') push('缺少数值/字符串 id', label);
        else {
            if (seenIds.has(record.id)) push(`重复 id（与 ${seenIds.get(record.id)} 冲突）`, label);
            seenIds.set(record.id, index);
            const dir = record.id.split('/')[0];
            if (!CATEGORY_BY_DIR[dir]) push(`id 首段目录 ${dir} 不在分类目录映射中`, label);
            else if (record.category !== CATEGORY_BY_DIR[dir]) push(`category ${record.category} 与目录 ${dir} 不匹配`, label);
            if (!record.source || record.source.path !== `dishes/${record.id}.md`) {
                push('source.path 应为 dishes/<id>.md', label);
            }
        }
        if (typeof record.name !== 'string' || !record.name.trim()) push('name 为空', label);
        if (record.title !== record.name) push('title 应与 name 一致', label);
        if (typeof record.category !== 'string' || !ALLOWED_CATEGORIES.has(record.category)) {
            push(`category 不在 10 类映射内：${record.category}`, label);
        }
        if (record.name) {
            const list = seenNames.get(record.name) || [];
            list.push(record.id || label);
            seenNames.set(record.name, list);
        }

        if (!Number.isInteger(record.difficulty) || record.difficulty < 1 || record.difficulty > 5) {
            push(`difficulty 应为 1～5 的整数：${record.difficulty}`, label);
        }
        if (record.calories !== null) {
            if (typeof record.calories !== 'number' || !Number.isFinite(record.calories) || record.calories <= 0) {
                push(`calories 缺失时必须为 null，否则应为正数：${record.calories}`, label);
            }
        }
        if (!Number.isInteger(record.servings) || record.servings < 1) {
            push(`servings 应为正整数：${record.servings}`, label);
        }
        if (!ALLOWED_CONTENT_TYPES.has(record.contentType)) {
            push(`contentType 非法：${record.contentType}`, label);
        }
        if (typeof record.image !== 'string') push('image 应为字符串', label);

        if (typeof record.cuisine !== 'string' || !CUISINE_TO_GROUP[record.cuisine]) {
            push(`cuisine 不在枚举内：${record.cuisine}`, label);
        } else if (record.cuisineGroup !== CUISINE_TO_GROUP[record.cuisine]) {
            push(`cuisineGroup ${record.cuisineGroup} 与 cuisine ${record.cuisine} 不一致`, label);
        }
        if (!CONFIDENCE_LEVELS.includes(record.cuisineConfidence)) {
            push(`cuisineConfidence 非法：${record.cuisineConfidence}`, label);
        }

        if (!ALLOWED_TIME_SOURCES.has(record.timeSource)) {
            push(`timeSource 非法：${record.timeSource}`, label);
        }
        if (typeof record.timeEstimated !== 'boolean') push('timeEstimated 应为布尔值', label);
        const estimatedConsistent = record.timeEstimated === (record.timeSource === 'estimated');
        if (!estimatedConsistent) push('timeEstimated 与 timeSource 不一致', label);
        if (!Number.isInteger(record.time) || record.time < 1 || record.time > 240) {
            push(`time 应为 1～240 分钟内整数：${record.time}`, label);
        } else if (record.timeSource === 'estimated' && (record.time < 5 || record.time % 5 !== 0)) {
            push(`预估时间应为 5 分钟整数且在 5～240 分钟内：${record.time}`, label);
        }

        if (!Array.isArray(record.ingredients) || !record.ingredients.length) {
            push('ingredients 应为非空数组', label);
        } else {
            for (const [itemIndex, item] of record.ingredients.entries()) {
                const where = `ingredients[${itemIndex}]`;
                if (!isPlainObject(item)) {
                    push(`${where} 不是对象`, label);
                    continue;
                }
                for (const key of Object.keys(item)) {
                    if (!INGREDIENT_KEYS.has(key)) warnings.push(`[${label}] ${where} 存在未约定字段 ${key}`);
                }
                if (typeof item.name !== 'string' || !item.name.trim()) push(`${where}.name 为空`, label);
                if (typeof item.rawText !== 'string' || !item.rawText.trim()) push(`${where}.rawText 为空`, label);
                if (typeof item.amountUnknown !== 'boolean') push(`${where}.amountUnknown 应为布尔值`, label);
                if (typeof item.amount !== 'string') push(`${where}.amount 应为字符串`, label);
                if (typeof item.unit !== 'string') push(`${where}.unit 应为字符串`, label);
                if (item.amountUnknown) {
                    if (item.amount !== '' || item.unit !== '') push(`${where} 未知用量不应填 amount/unit`, label);
                    if (typeof item.confirmReason !== 'string' || !item.confirmReason.trim()) {
                        push(`${where} 未知用量必须给出 confirmReason`, label);
                    }
                } else {
                    if (typeof item.amount !== 'string' || !item.amount.trim()) push(`${where} 已知用量 amount 为空`, label);
                    else if (!/^\d/.test(item.amount)) push(`${where} amount 不是数字开头：${item.amount}`, label);
                    if (typeof item.amount === 'string' && FORMULA_OR_RANGE_RE.test(item.amount)
                        && (typeof item.confirmReason !== 'string' || !item.confirmReason.trim())) {
                        push(`${where} 范围/公式用量必须标记 confirmReason`, label);
                    }
                }
                if (item.confirmReason !== undefined && (typeof item.confirmReason !== 'string' || !item.confirmReason.trim())) {
                    push(`${where}.confirmReason 应为非空字符串`, label);
                }
            }
        }

        if (!Array.isArray(record.steps) || !record.steps.length) {
            push('steps 应为非空数组', label);
        } else {
            for (const [stepIndex, step] of record.steps.entries()) {
                if (!isPlainObject(step)) {
                    push(`steps[${stepIndex}] 不是对象`, label);
                    continue;
                }
                if (typeof step.text !== 'string' || !step.text.trim()) push(`steps[${stepIndex}].text 为空`, label);
                else if (IMAGE_REFERENCE_RE.test(step.text)) push(`steps[${stepIndex}].text 含未展示图片的引用：${step.text.slice(0, 40)}`, label);
                if (step.index !== stepIndex + 1) push(`steps[${stepIndex}].index 应为 ${stepIndex + 1}`, label);
            }
        }
        if (typeof record.tips !== 'string') push('tips 应为字符串', label);
        if (typeof record.note !== 'string') push('note 应为字符串', label);
        if (!isPlainObject(record.source)) push('缺少 source', label);
        else {
            if (typeof record.source.path !== 'string' || !record.source.path.startsWith('dishes/')) {
                push('source.path 应以 dishes/ 开头', label);
            }
            if (record.source.commit !== expectedCommit) push(`source.commit 应为 ${expectedCommit}`, label);
        }
    }

    const duplicateNames = Array.from(seenNames.entries())
        .filter(([, ids]) => ids.length > 1)
        .map(([name, ids]) => ({ name, ids }));
    for (const entry of duplicateNames) {
        warnings.push(`展示名重复：${entry.name}（${entry.ids.join('、')}），按路径 ID 区分`);
    }

    const validRecords = records.filter(isPlainObject);
    const ingredients = validRecords.flatMap(record => Array.isArray(record.ingredients) ? record.ingredients : []);
    const unknownAmount = ingredients.filter(item => item && item.amountUnknown).length;
    const stats = {
        total: records.length,
        duplicateNames,
        categories: countBy(validRecords, record => record.category),
        contentType: countBy(validRecords, record => record.contentType),
        ingredientItems: ingredients.length,
        amountUnknown: unknownAmount,
        amountUnknownRatio: ingredients.length ? Math.round((unknownAmount / ingredients.length) * 1000) / 1000 : 0,
        caloriesMissing: validRecords.filter(record => record.calories === null || record.calories === undefined).length,
        timeExplicit: validRecords.filter(record => record.timeSource === 'explicit').length,
        timeEstimated: validRecords.filter(record => record.timeEstimated).length,
        cuisineGroup: countBy(validRecords, record => record.cuisineGroup),
        cuisine: countBy(validRecords, record => record.cuisine),
        cuisineConfidence: countBy(validRecords, record => record.cuisineConfidence)
    };
    return { errors, warnings, stats };
}

function countBy(list, keyFn) {
    const counts = {};
    for (const item of list) {
        const key = keyFn(item);
        counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
}

export async function validateBuiltData({ log = console.log } = {}) {
    const DATA_PATH = path.join(ROOT, 'services', 'local_recipes.js');
    delete require.cache[require.resolve(DATA_PATH)];
    const records = require(DATA_PATH);
    let expectedCommit = HOWTOCOOK_COMMIT;
    try {
        const enrichment = JSON.parse(await readFile(path.join(HERE, 'enrichment.json'), 'utf8'));
        if (enrichment.sourceCommit) expectedCommit = enrichment.sourceCommit;
    } catch {
        // enrichment 读取失败时仍按固定数据源 commit 校验生成结果
    }
    const result = validateRecords(records, { expectedCommit });
    log(JSON.stringify({ errors: result.errors, warnings: result.warnings, stats: result.stats }, null, 2));
    return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    validateBuiltData().then(result => {
        if (result.errors.length) {
            console.error(`校验失败：${result.errors.length} 项错误`);
            process.exitCode = 1;
        } else {
            console.log(`校验通过：${result.stats.total} 条菜谱，${result.warnings.length} 条提示`);
        }
    }).catch(error => {
        console.error('校验异常：' + (error && error.stack || error));
        process.exitCode = 1;
    });
}
