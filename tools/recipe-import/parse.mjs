#!/usr/bin/env node
// 将 HowToCook 固定提交的 Markdown 解析为结构化基础记录。
// 只做确定性提取，不编造缺失用量；模型辅助字段由 enrichment.json 提供。
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchSnapshot, HOWTOCOOK_COMMIT, snapshotDir } from './fetch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const CATEGORY_MAP = {
    vegetable_dish: '素菜',
    meat_dish: '荤菜',
    aquatic: '水产',
    breakfast: '早餐',
    staple: '主食',
    soup: '汤与粥',
    drink: '饮品',
    dessert: '甜品',
    'semi-finished': '半成品加工',
    condiment: '调料'
};

export const CATEGORY_ART = {
    素菜: '🥬',
    荤菜: '🍖',
    水产: '🦐',
    早餐: '🥚',
    主食: '🍚',
    汤与粥: '🥣',
    饮品: '🥤',
    甜品: '🍰',
    半成品加工: '🍜',
    调料: '🧂'
};

const CN_NUM = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const CN_NUM_CHARS = '零一二两三四五六七八九十半';
const UNICODE_FRACTIONS = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const UNITS = [
    '千克', '公斤', '毫升', '汤匙', '茶匙', '大勺', '小勺', '厘米', '人份',
    '小块', '小把', '小碗', '大碗', '大片', '小片', '小段', '拇指块', '瓶盖',
    '个', '只', '根', '片', '瓣', '颗', '粒', '条', '块', '段', '节', '朵', '棵', '株', '枚', '卷', '张', '把', '扎',
    '撮', '滴', '勺', '杯', '碗', '盒', '包', '袋', '罐', '瓶', '听', '份', '斤', '两', '克', '升', '度', '圈',
    '头', '叶', '珠', 'cup', 'tbsp', 'tsp',
    'kg', 'KG', 'Kg', 'g', 'G', 'ml', 'mL', 'ML', 'L', 'l', 'cm', 'mm', '℃', '°C'
].sort((a, b) => b.length - a.length);
const UNIT_RE = UNITS.map(unit => unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const NUM_RE = `(?:\\d+[¼½¾⅓⅔⅛]|\\d+(?:\\.\\d+)?(?:\\/\\d+)?|[${CN_NUM_CHARS}]+|[¼½¾⅓⅔⅛])`;
const AMOUNT_RE = `${NUM_RE}(?:\\s*(?:[-~～–—到至])\\s*${NUM_RE})?`;
const LEADING_AMOUNT_RE = new RegExp(`^(${AMOUNT_RE})\\s*(${UNIT_RE})\\s*(?:的)?\\s*(.+)$`);
const TRAILING_AMOUNT_RE = new RegExp(`^(.+?)\\s*(${AMOUNT_RE})\\s*(${UNIT_RE})?\\s*$`);
const UNKNOWN_WORD_RE = /(适量|少许|少量|若干|足量|随意|按需|酌情|个人口味|根据口味|按口味|按照口味)/;
const OPTIONAL_RE = /(可选|可不加|可加可不加|可以不加|可省略|非必须)/;
const MAX_NAME_LENGTH = 30;
const GENERIC_GROUP_LABEL_RE = /^(?:其他配料|配料|调料|调味料|辅料|香料|调味品|料汁|酱汁|腌料|汤料|主料)$/;

function toHalfWidthDigits(value) {
    return String(value).replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
}

export function parseChineseNumber(text) {
    const value = String(text || '').trim();
    if (!value) return null;
    if (value === '半') return 0.5;
    if (Object.prototype.hasOwnProperty.call(UNICODE_FRACTIONS, value)) return UNICODE_FRACTIONS[value];
    if (/^\d+(?:\.\d+)?$/.test(value)) return Number(value);
    if (/^\d+\/\d+$/.test(value)) {
        const [a, b] = value.split('/').map(Number);
        return b ? a / b : null;
    }
    if (!/^[零一二两三四五六七八九十]+$/.test(value)) return null;
    if (value === '十') return 10;
    if (value.startsWith('十')) return 10 + (CN_NUM[value[1]] || 0);
    if (value.includes('十')) {
        const [head, tail] = value.split('十');
        return (CN_NUM[head] || 0) * 10 + (tail ? (CN_NUM[tail] || 0) : 0);
    }
    let total = 0;
    for (const ch of value) {
        const digit = CN_NUM[ch];
        if (digit === undefined) return null;
        total = total * 10 + digit;
    }
    return total;
}

function formatNumber(value) {
    if (!Number.isFinite(value)) return '';
    return String(Math.round(value * 100) / 100);
}

export function normalizeAmountToken(token) {
    const text = String(token || '').trim();
    const hasRange = /[-~～–—到至]/.test(text);
    if (!hasRange) {
        if (UNICODE_FRACTIONS[text] !== undefined) return formatNumber(UNICODE_FRACTIONS[text]);
        const mixed = /^(\d+)([¼½¾⅓⅔⅛])$/.exec(text);
        if (mixed) return formatNumber(Number(mixed[1]) + UNICODE_FRACTIONS[mixed[2]]);
        if (/^\d+\/\d+$/.test(text)) return text;
        if (/^[零一二两三四五六七八九十半]+$/.test(text)) {
            const value = parseChineseNumber(text);
            if (value !== null) return formatNumber(value);
        }
        const numeric = Number(toHalfWidthDigits(text));
        return Number.isFinite(numeric) ? formatNumber(numeric) : text;
    }
    return text.split(/\s*(?:[-~～–—到至])\s*/)
        .filter(Boolean)
        .map(part => normalizeAmountToken(part))
        .join('-');
}

export function cleanInline(text) {
    return toHalfWidthDigits(String(text || ''))
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, '')
        .replace(/`+/g, '')
        .replace(/\*\*|__|~~/g, '')
        .replace(/(^|[\s（(])\*([^*]+)\*(?=[\s，。；、）)]|$)/g, '$1$2')
        .replace(/^>\s*/, '')
        .replace(/^#+\s*/, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function stripParentheticals(text) {
    const notes = [];
    let value = String(text || '');
    let changed = true;
    while (changed) {
        changed = false;
        value = value.replace(/（([^（）]*)）/g, (_, note) => {
            const cleaned = cleanInline(note);
            if (cleaned) notes.push(cleaned);
            changed = true;
            return ' ';
        }).replace(/\(([^()]*)\)/g, (_, note) => {
            const cleaned = cleanInline(note);
            if (cleaned) notes.push(cleaned);
            changed = true;
            return ' ';
        });
    }
    return { text: value.replace(/\s+/g, ' ').trim(), notes };
}

function cleanName(raw) {
    return cleanInline(raw)
        .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
        .replace(/^[、,，;；:：\s]+|[、,，;；:：\s]+$/g, '')
        .replace(/(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, '')
        .replace(/\s*(?:的)?(?:总用量|用量|总量|数量|重量|份量|量)$/, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function invalidName(name) {
    if (!name || name.length > MAX_NAME_LENGTH) return true;
    if (/[，。；;\n|]/.test(name)) return true;
    return false;
}

const SKIP_LINE_RE = /^(?:注|注意|备注|提示)[：:]|^(?:每份|每次|总量|总计|合计|食材|配料|主料|辅料|调料|调味料|调味品|原料|材料|必须配料|可选配料|进阶配料|小料|根据|如果|若|其中|本教程|这里|以下|按照|此|以上|上述)/;
const SECTION_LABEL_RE = /[:：]\s*$/;

function stripFlavorPhrases(text) {
    return text
        .replace(/按照?个人口味/g, '')
        .replace(/根据个人口味/g, '')
        .replace(/依个人口味/g, '')
        .replace(/可根据(?:个人)?口味(?:增减|调整)?/g, '')
        .replace(/可选(?:配料)?/g, '')
        .replace(/适量|少许|少量|若干|足量|随意|按需|酌情/g, ' ')
        .replace(/[（(]\s*[）)]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function parseSuffixOrPrefixAmount(text) {
    const value = String(text || '').trim();
    const leading = LEADING_AMOUNT_RE.exec(value);
    if (leading) {
        const [, amountRaw, unit, nameRaw] = leading;
        const name = cleanName(nameRaw);
        if (name && !/^[\d.¼½¾⅓⅔⅛]/.test(name)) {
            return { name, amount: normalizeAmountToken(amountRaw), unit, matched: true };
        }
    }
    const trailing = TRAILING_AMOUNT_RE.exec(value);
    if (trailing) {
        const [, nameRaw, amountRaw, unit] = trailing;
        const hasUnit = Boolean(unit);
        const isNumericAmount = /\d|[¼½¾⅓⅔⅛]/.test(amountRaw);
        const bareName = nameRaw.replace(/\s+$/, '');
        const nameCollidesWithNumber = bareName === nameRaw && /[\d.¼½¾⅓⅔⅛]$/.test(bareName);
        const name = cleanName(nameRaw);
        if ((hasUnit || isNumericAmount) && !nameCollidesWithNumber && name) {
            return { name, amount: normalizeAmountToken(amountRaw), unit: unit || '', matched: true };
        }
    }
    return null;
}

function parseAmountExpression(right) {
    const value = String(right || '').trim();
    if (!value) return null;
    const parsed = parseSuffixOrPrefixAmount(value);
    if (parsed && parsed.matched) return { amount: parsed.amount, unit: parsed.unit || '', tail: '' };
    const lead = new RegExp(`^(${AMOUNT_RE})\\s*(${UNIT_RE})?\\s*(.*)$`).exec(value);
    if (lead && lead[1]) {
        return { amount: normalizeAmountToken(lead[1]), unit: lead[2] || '', tail: (lead[3] || '').trim() };
    }
    return null;
}

function amountReasonForWord(word) {
    if (/适量|少许|少量|若干|随意|酌情|口味/.test(word)) return '用量未标明，按口味确认';
    if (/足量|按需/.test(word)) return '用量未标明，按需确认';
    return '用量未标明，请按需确认';
}

/**
 * 解析一行计算/原料文本为结构化食材。
 * 无法可靠拆分时返回 amountUnknown 并保留 rawText；非食材说明返回 null。
 */
export function parseIngredientLine(line, { rawText } = {}) {
    const cleanedRaw = cleanInline(line).replace(/^[-*+]\s+/, '').replace(/^\d+[.)、]\s*/, '').trim();
    if (!cleanedRaw) return null;
    const inlineNote = /\s*[*＊]\s*注[：:]\s*(.*)$/.exec(cleanedRaw);
    let cleaned = inlineNote ? cleanedRaw.slice(0, inlineNote.index).trim() : cleanedRaw;
    if (!cleaned) return null;
    // 换算说明不是食材：1 汤匙 = 15ml / 1 茶匙 = 5ml。
    if (/^\d+(?:\.\d+)?\s*(?:汤匙|茶匙|大勺|小勺|勺|杯|ml|g|kg|升|毫升|克)\s*(?:[=＝≈]|约等于)/i.test(cleaned)) return null;
    if (SECTION_LABEL_RE.test(cleaned) || /^\*\*[^*]+\*\*$/.test(cleaned)) return null;
    if (SKIP_LINE_RE.test(cleaned)) {
        const probe = stripParentheticals(cleaned).text;
        if (!/^\S{1,12}\s+\d/.test(probe) || cleaned.length > 40) return null;
    }

    const paren = stripParentheticals(cleaned);
    let text = paren.text.replace(/\s+/g, ' ').trim();
    const notes = paren.notes.slice();
    if (inlineNote && inlineNote[1]) notes.push(inlineNote[1].trim());
    let optional = notes.some(note => OPTIONAL_RE.test(note)) || OPTIONAL_RE.test(cleaned);
    // 温度前缀（100°C 沸水 1500ml）不是食材名，移入备注后继续解析。
    const tempPrefix = /^(\d+(?:\.\d+)?\s*(?:°C|℃))\s+(.+)$/i.exec(text);
    if (tempPrefix) {
        notes.push(tempPrefix[1]);
        text = tempPrefix[2].trim();
    }

    // 结尾“* 份数 / / 人”公式标记（在去掉括号备注后识别）。
    let formulaSuffix = '';
    const formulaMatch = /\s*(?:[*×]\s*份数|\/\s*人)\s*$/.exec(text);
    if (formulaMatch) {
        formulaSuffix = formulaMatch[0].trim().replace(/\s+/g, '');
        text = text.slice(0, text.length - formulaMatch[0].length).trim();
    }
    text = text.replace(/\s*\/\s*per\s*$/i, '').trim();

    // 统一“5g-10g / 15g 到 30g”这类重复单位的范围表达。
    const repeatedUnitRange = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNIT_RE})\\s*[-~～–—到至]\\s*(\\d+(?:\\.\\d+)?)\\s*\\2`, 'g');
    text = text.replace(repeatedUnitRange, '$1-$3 $2');
    // 去掉紧邻数量的约数词与结尾语气词，避免把“约 20g”判为未知。
    text = text
        .replace(/\s*(?:大约|大概|约|差不多)\s*(?=\d|[一二两三四五六七八九十半])/g, ' ')
        .replace(/\s*(?:左右|最佳|即可|为宜|为准|最好)\s*$/, '')
        .replace(/\s+/g, ' ')
        .trim();

    let name = '';
    let amount = '';
    let unit = '';
    let amountUnknown = false;
    let confirmReason = '';
    let extraNote = '';

    // 去掉 [可选] / （可选）等前缀标记，保留为 optional 备注。
    if (/[\[【(（]\s*(?:可选|可省略|非必须)\s*[\]】)）]/.test(text)) {
        optional = true;
        text = text.replace(/[\[【(（]\s*(?:可选|可省略|非必须)\s*[\]】)）]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    // “用量为”表述：方便面用量为 1 包 / 鸡蛋的用量为 1 个 / 盐的用量为：2g。
    if (!name) {
        const usage = /^(.{1,20}?)(?:的)?用量(?:为|是)?\s*[:：]?\s*(.+)$/.exec(text);
        if (usage) {
            const left = cleanName(usage[1]);
            const right = usage[2].trim();
            if (left && !/[，。；;]/.test(left) && !GENERIC_GROUP_LABEL_RE.test(left)) {
                const rightParsed = parseAmountExpression(right);
                if (rightParsed) {
                    name = left;
                    amount = rightParsed.amount;
                    unit = rightParsed.unit || '';
                    if (rightParsed.tail) notes.push(rightParsed.tail.replace(/^[，,；;\s]+|[，,；;\s]+$/g, ''));
                } else if (UNKNOWN_WORD_RE.test(right) || right.length <= 8
                    || /体积|倍|按照|根据|口味|适量|少许/.test(right)) {
                    name = left;
                    amountUnknown = true;
                    confirmReason = /体积|倍|按照|根据/.test(right)
                        ? '用量按公式计算，请按需确认'
                        : (UNKNOWN_WORD_RE.test(right) ? amountReasonForWord(right) : '用量未标明，请按需确认');
                }
            }
        }
    }

    // 冒号格式：老抽：2ml / 糖：适量 / 盐：约 50g 用于腌制鱼
    if (!name) {
        const colon = /^([^：:]{1,24})[：:]\s*(.+)$/.exec(text);
        if (colon) {
            const left = cleanName(colon[1]);
            const right = colon[2].trim();
            if (left && !SKIP_LINE_RE.test(left) && !GENERIC_GROUP_LABEL_RE.test(left)
                && !/(?:用量|总量)(?:为|是)$/.test(left)
                && !isToolLike(left)) {
                const rightParsed = parseAmountExpression(right);
                let trailingNote = '';
                if (rightParsed) {
                    name = left;
                    amount = rightParsed.amount;
                    unit = rightParsed.unit || '';
                    trailingNote = rightParsed.tail || '';
                } else if (UNKNOWN_WORD_RE.test(right) || right.length <= 8
                    || /体积|倍|按照|根据|口味|适量|少许/.test(right)) {
                    name = left;
                    amountUnknown = true;
                    confirmReason = /体积|倍|按照|根据/.test(right)
                        ? '用量按公式计算，请按需确认'
                        : (UNKNOWN_WORD_RE.test(right) ? amountReasonForWord(right) : '用量未标明，请按需确认');
                }
                if (trailingNote) notes.push(trailingNote.replace(/^[，,；;\s]+|[，,；;\s]+$/g, ''));
            }
        }
    }

    // 等号/公式格式：料酒 = 25g / 盐量 = 猪肉斤数 * 6 克
    if (!name) {
        const equal = /^(.+?)\s*=\s*(.+)$/.exec(text);
        if (equal) {
            const leftRaw = equal[1].replace(/\s+[\d.]+(?:\s*[a-zA-Z克gmlGML]+)?\s*[x×*]\s*\d+\s*$/i, '');
            const left = cleanName(leftRaw);
            const right = equal[2].trim();
            if (left && left.length <= MAX_NAME_LENGTH && !GENERIC_GROUP_LABEL_RE.test(left)) {
                name = left;
                const noteFormula = notes.some(note => /[*×/＝=]|张数|份数|斤数|体积|人数/.test(note));
                const isFormula = noteFormula || /[*×]|斤数|人数|体积|多少|用量|按照|根据/.test(right);
                const parsed = isFormula ? null : parseSuffixOrPrefixAmount(right);
                if (parsed && parsed.matched) {
                    amount = parsed.amount;
                    unit = parsed.unit;
                } else if (!isFormula) {
                    const lead = new RegExp(`^(${AMOUNT_RE})\\s*(${UNIT_RE})?`).exec(right);
                    if (lead && (lead[2] || /^\d/.test(lead[1]))) {
                        amount = normalizeAmountToken(lead[1]);
                        unit = lead[2] || '';
                    } else {
                        amountUnknown = true;
                        confirmReason = '用量未标明，请按需确认';
                    }
                } else if (isFormula) {
                    amountUnknown = true;
                    confirmReason = '用量按公式计算，请按需确认';
                } else {
                    amountUnknown = true;
                    confirmReason = '用量未标明，请按需确认';
                }
            }
        }
    }

    // 括号里是公式声明的默认值写法：油 = （要烙饼的张数 * 10ml）。
    if (!name && /[=＝]\s*$/.test(text)) {
        const candidate = cleanName(text.replace(/\s*[=＝]\s*$/, ''));
        if (candidate && candidate.length <= MAX_NAME_LENGTH && !/[，。；;]/.test(candidate)) {
            name = candidate;
            amountUnknown = true;
            confirmReason = '用量按公式计算，请按需确认';
        }
    }

    if (!name) {
        const parsed = parseSuffixOrPrefixAmount(text);
        if (parsed && parsed.matched) {
            name = parsed.name;
            amount = parsed.amount;
            unit = parsed.unit;
        }
    }

    // 有些条目把用量写在括号里：冷冻玉米粒(30g) / 油(15ml) / 鸭肉（半只,1 kg...）/ 生抽（份数*10ml）。
    if (!name && notes.length) {
        for (const note of notes) {
            const amountOnly = new RegExp(`^(${AMOUNT_RE})\\s*(${UNIT_RE})$`).exec(note.trim());
            if (!amountOnly) continue;
            const candidate = cleanName(stripFlavorPhrases(text));
            if (candidate && candidate.length <= MAX_NAME_LENGTH && !/[，。；;]/.test(candidate)) {
                name = candidate;
                amount = normalizeAmountToken(amountOnly[1]);
                unit = amountOnly[2];
                notes.splice(notes.indexOf(note), 1);
                break;
            }
        }
    }
    if (name && !amount && !amountUnknown && notes.length) {
        for (const note of notes) {
            const amountOnly = new RegExp(`^约?\\s*(${AMOUNT_RE})\\s*(${UNIT_RE})\\s*(.*)$`).exec(note.trim());
            if (!amountOnly) continue;
            const tail = (amountOnly[3] || '').replace(/^[，,；;\s]+/, '').trim();
            amount = normalizeAmountToken(amountOnly[1]);
            unit = amountOnly[2];
            if (tail) extraNote = [extraNote, tail].filter(Boolean).join('；');
            notes.splice(notes.indexOf(note), 1);
            break;
        }
    }
    if (name && !amount && !amountUnknown && notes.length) {
        for (const note of notes) {
            const formulaNote = /份数\s*[*×]\s*(\d+(?:\.\d+)?)\s*([^\s，,。；;]*)/.exec(note);
            if (!formulaNote) continue;
            amount = `${formulaNote[1]}×份数`;
            unit = formulaNote[2] || '';
            confirmReason = '用量按份数计算，请按需确认';
            notes.splice(notes.indexOf(note), 1);
            break;
        }
    }

    // 用量后跟说明文字：罗氏虾 1 斤多 ... / 香菜 5 条 切段 / 蒜 5 颗 剁成蒜蓉。
    if (!name && text) {
        const embedded = new RegExp(`^(.{1,18}?)\\s*(${AMOUNT_RE})\\s*(${UNIT_RE})\\s*(.+)$`).exec(text);
        if (embedded) {
            const candidate = cleanName(embedded[1]);
            const tail = embedded[4].trim();
            if (candidate && !/^[\d.¼½¾⅓⅔⅛]/.test(candidate) && !/[，。；;]/.test(candidate)) {
                name = candidate;
                amount = normalizeAmountToken(embedded[2]);
                unit = embedded[3];
                extraNote = tail;
            }
        }
    }

    if (!name) {
        const unknownMatch = UNKNOWN_WORD_RE.exec(text);
        if (unknownMatch) {
            const withoutWord = text.replace(new RegExp(UNKNOWN_WORD_RE.source, 'g'), ' ').replace(/\s+/g, ' ').trim();
            const cleanedName = cleanName(stripFlavorPhrases(withoutWord) || withoutWord);
            if (cleanedName && cleanedName.length <= MAX_NAME_LENGTH && !/[，。；;]/.test(cleanedName)) {
                name = cleanedName;
                amountUnknown = true;
                confirmReason = amountReasonForWord(unknownMatch[1]);
            }
        }
    }

    // 名称后跟整句说明（鱼 建议新手以…）：保留短名称并标记需确认。
    if (!name) {
        const proseHead = /^(\S{1,4})\s+(?:建议|根据|如果|若|按照|看|选|用|尽量|注意|一般|大概|最好|不要|需要|可以|适合|新手).+$/.exec(text);
        if (proseHead && !/^[\d.¼½¾⅓⅔⅛]/.test(proseHead[1])) {
            name = cleanName(proseHead[1]);
            amountUnknown = true;
            confirmReason = '用量未标明，请按需确认';
            extraNote = text.slice(proseHead[1].length).trim();
        }
    }

    if (!name) {
        const fallback = cleanName(stripFlavorPhrases(text));
        if (!fallback || fallback.length > MAX_NAME_LENGTH || /[，。；;]/.test(fallback) || SKIP_LINE_RE.test(fallback)) return null;
        name = fallback;
        amountUnknown = true;
        confirmReason = '用量未标明，请按需确认';
    }

    // 名称里夹带的动作/场景说明移到备注，保持食材名干净。
    const nameParts = name.split(/\s+/);
    if (nameParts.length > 1 && /^(?:每|按|根据|用于|切|剁|其|约|大|小|整|半)/.test(nameParts.slice(1).join(' '))) {
        extraNote = [nameParts.slice(1).join(' '), extraNote].filter(Boolean).join('；');
        name = nameParts[0];
    }
    // “鸡腿 4 个，约 400g”“蒜苔 1 扎”等：把名称里夹带的份量移出名称。
    const embeddedQuantity = new RegExp(`^(.{1,14}?)[\\s，,]+((?:约\\s*)?(?:\\d+(?:\\.\\d+)?|半)\\s*(?:${UNIT_RE}))\\s*(?:适中大小|左右)?$`).exec(name);
    if (embeddedQuantity) {
        const baseName = embeddedQuantity[1].trim();
        const quantityText = embeddedQuantity[2].trim();
        if (baseName && !/[\d.]/.test(baseName)) {
            extraNote = [extraNote, quantityText].filter(Boolean).join('；');
            if (amountUnknown) {
                const parsedQty = parseAmountExpression(quantityText.replace(/^约\s*/, ''));
                if (parsedQty) {
                    amount = parsedQty.amount;
                    unit = parsedQty.unit || '';
                    amountUnknown = false;
                    confirmReason = '';
                }
            }
            name = baseName;
        }
    }
    // “醋 7.5 ml + 4 ml * 份数”等叠加公式：名称只留食材，整体标记需确认。
    const plusResidue = /^(.{1,14}?)\s+\d+(?:\.\d+)?(?:\s*[-~～]\s*\d+)?\s*[^\s，。；;+＋]{0,3}\s*[+＋]$/.exec(name);
    if (plusResidue) {
        name = plusResidue[1];
        amount = '';
        unit = '';
        amountUnknown = true;
        confirmReason = '用量按公式计算，请按需确认';
    }

    if (!name || invalidName(name)) return null;
    if (amount && !Number.isFinite(Number(String(amount).split(/[-~～–—到至×/]/)[0]))) {
        amount = '';
        amountUnknown = true;
        confirmReason = '用量未标明，请按需确认';
    }
    if (!amount && !amountUnknown) {
        amountUnknown = true;
        confirmReason = '用量未标明，请按需确认';
    }
    if (amount && formulaSuffix) {
        amount = formulaSuffix.includes('份数') ? `${amount}×份数` : `${amount}/人`;
        confirmReason = formulaSuffix.includes('份数') ? '用量按份数计算，请按需确认' : '用量按人数计算，请按需确认';
    }
    if (amount && /[-~～–—到至]/.test(amount) && !confirmReason) {
        confirmReason = '用量为范围，请按需确认';
    }

    const noteText = notes.filter(Boolean).concat(extraNote ? [extraNote] : []).join('；');
    const item = {
        name,
        amount: amountUnknown ? '' : amount,
        unit: amountUnknown ? '' : unit,
        rawText: rawText || cleanedRaw,
        amountUnknown
    };
    if (confirmReason) item.confirmReason = confirmReason;
    if (noteText) item.note = noteText;
    if (optional) item.optional = true;
    return item;
}

const INGREDIENT_TOOL_RE = /锅|盆|碗|盘|碟|刀|铲|勺|筷|叉|杯|量杯|筛|网|夹|刷|模具|烤盘|烤架|蒸笼|保鲜膜|锡纸|油纸|厨房纸|温度计|厨房秤|电子秤|打蛋器|搅拌机|料理机|破壁机|榨汁机|微波炉|烤箱|电饭煲|电锅|轻食机|面包机|空气炸锅|炉$|工具$|容器$/;

export function isToolLike(name) {
    const text = cleanName(name);
    if (!text) return true;
    return INGREDIENT_TOOL_RE.test(text);
}

function sectionOf(markdown, title) {
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`^##\\s+${escaped}\\s*$`, 'm').exec(markdown);
    if (!match) return '';
    const rest = markdown.slice(match.index + match[0].length);
    const next = /^##\s+/m.exec(rest);
    return (next ? rest.slice(0, next.index) : rest).trim();
}

function parseBulletLines(section) {
    const items = [];
    for (const rawLine of section.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const bullet = /^([-*+])\s+(.+)$/.exec(line);
        if (bullet) items.push({ indent: rawLine.length - rawLine.trimStart().length, text: bullet[2] });
    }
    return items;
}

const CALC_NOTES_HEADING_RE = /^(?:#{3,6}\s+)?(?:\*{0,2})?(?:计量说明|用量说明|换算说明|计算说明|材料说明|注意事项?|备注|注释|说明|小贴士|温馨提示)(?:\*{0,2})?[：:]?\s*$/;
const CALC_NOTES_PROSE_RE = /^(?:使用上述条件|以上(?:原料|内容|用量)|上述(?:所有)?用量)/;

function parseIngredientTable(section) {
    const rows = section.split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.startsWith('|') && line.endsWith('|') && !/^\|?[\s:|-]+\|?$/.test(line))
        .map(line => line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cleanInline(cell).trim()));
    if (rows.length < 2) return [];
    const header = rows[0];
    const nameCol = header.findIndex(cell => /^(?:原料|食材|材料|主料|辅料|配料|名称)$/.test(cell.replace(/\*/g, '')));
    if (nameCol < 0) return [];
    const qtyCol = header.findIndex((cell, index) => index !== nameCol && /数量|用量|重量|份量/.test(cell));
    const amountCol = qtyCol >= 0 ? qtyCol : header.findIndex((cell, index) => index > nameCol);
    if (amountCol < 0) return [];
    const unitCol = header.findIndex(cell => /^单位$/.test(cell.replace(/\*/g, '')));
    const items = [];
    for (const row of rows.slice(1)) {
        const name = cleanName(row[nameCol] || '');
        const qty = (row[amountCol] || '').trim();
        if (!name || !qty || name.length > MAX_NAME_LENGTH) continue;
        const unit = unitCol >= 0 ? (row[unitCol] || '').trim() : '';
        const qtyText = [qty, unit].filter(Boolean).join(' ');
        const numericStart = new RegExp(`^(?:约|大约)?\\s*${AMOUNT_RE}(?:\\s*${UNIT_RE})?(?:\\s|$)`).test(qtyText)
            || UNKNOWN_WORD_RE.test(qtyText);
        const rawLine = [name, qtyText].join(' ');
        const parsed = numericStart ? parseIngredientLine(rawLine, { rawText: rawLine }) : null;
        if (parsed && parsed.name) {
            items.push(parsed);
            continue;
        }
        items.push({
            name,
            amount: '',
            unit: '',
            rawText: rawLine,
            amountUnknown: true,
            confirmReason: '用量未标明，请按需确认'
        });
    }
    return items;
}

function parseIngredients(markdown, report) {
    const calcSection = sectionOf(markdown, '计算');
    const rawSection = sectionOf(markdown, '必备原料和工具');
    const calcLines = [];
    const calcTableLines = [];
    let inNotes = false;
    for (const rawLine of calcSection.split(/\r?\n/)) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;
        const match = /^(?:[-*+]|\d+[.)、])\s+(.+)$/.exec(trimmed);
        if (!match) {
            if (trimmed.startsWith('|')) {
                calcTableLines.push(trimmed);
                continue;
            }
            if (CALC_NOTES_HEADING_RE.test(trimmed) || CALC_NOTES_PROSE_RE.test(trimmed)) inNotes = true;
            continue;
        }
        if (inNotes) continue;
        calcLines.push(match[1]);
    }

    const used = [];
    const seen = new Set();
    let skippedCalcLines = 0;
    const SUSPICIOUS_ITEM_NAME_RE = /(?:时间|质量|体积|温度)\s*[A-Za-z][A-Za-z0-9]*[：:]?$|^[水油]\s*[≥≤<>]|^(?:看(?:\s*[）)]?)$|根据锅|以上|上述)/;
    const append = item => {
        if (!item || !item.name) return;
        if (/^\d+(?:\.\d+)?$/.test(item.name)) return;
        if (isToolLike(item.name) && !/底料|锅巴|火锅|碗豆|豌豆/.test(item.name)) return;
        if (SUSPICIOUS_ITEM_NAME_RE.test(item.name)) return;
        const key = item.name.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        used.push(item);
    };
    for (const originalLine of calcLines) {
        const expanded = [];
        const plainLine = cleanInline(originalLine);
        const groupMatch = /^([^：:]{1,12})[：:]\s*(.+)$/.exec(plainLine);
        if (groupMatch && GENERIC_GROUP_LABEL_RE.test(groupMatch[1].trim()) && /[、，,]/.test(groupMatch[2])) {
            groupMatch[2].split(/[、，,]/).map(part => part.trim()).filter(Boolean).forEach(part => expanded.push(part));
        } else if (/、/.test(plainLine) && !/[=：:]/.test(plainLine) && !UNKNOWN_WORD_RE.test(plainLine)) {
            plainLine.split('、').map(part => part.trim()).filter(Boolean).forEach(part => expanded.push(part));
        } else {
            expanded.push(originalLine);
        }
        for (const line of expanded) {
            const item = parseIngredientLine(line);
            if (!item) {
                skippedCalcLines += 1;
                continue;
            }
            append(item);
        }
    }
    // 计算区表格（如 原料|数量|单位 或分份量多列表格，取基准份第一列数量）。
    if (calcTableLines.length) {
        parseIngredientTable([...calcTableLines].join('\n')).forEach(append);
    }

    let source = 'calc';
    if (!used.length) {
        source = 'ingredients';
        for (const entry of parseBulletLines(rawSection)) {
            const stripped = stripParentheticals(cleanInline(entry.text));
            const cleaned = cleanName(stripped.text);
            if (!cleaned || cleaned.length > MAX_NAME_LENGTH) continue;
            if (/^(?:注|注意|工具)[：:]/.test(cleaned)) continue;
            if (isToolLike(cleaned)) continue;
            const parsed = parseIngredientLine(entry.text);
            const name = parsed ? parsed.name : cleaned;
            if (!name || isToolLike(name)) continue;
            const key = name.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            const item = parsed || {
                name,
                amount: '',
                unit: '',
                rawText: cleanInline(entry.text),
                amountUnknown: true,
                confirmReason: '用量未标明，请按需确认'
            };
            if (stripped.notes.some(note => OPTIONAL_RE.test(note))) item.optional = true;
            used.push(item);
        }
    }
    if (skippedCalcLines) report.skippedCalcLines += skippedCalcLines;
    if (source !== 'calc') report.ingredientFallback += 1;
    return { ingredients: used, source };
}

export function parseServings(calcSection, markdown) {
    const sources = [calcSection, markdown].filter(Boolean);
    const numberFrom = token => (/^\d+$/.test(token) ? Number(token) : parseChineseNumber(token));
    for (const raw of sources) {
        const text = String(raw).replace(/\r/g, '');
        const exact = /(?:一份|每份|够)[^。；\n]{0,10}?(\d+(?:\s*[-~～到至]\s*\d+)?|[一二两三四五六七八九十]+)\s*(?:个)?\s*(?:人|位)/.exec(text);
        if (exact) {
            const parts = exact[1].split(/\s*[-~～到至]\s*/).map(numberFrom).filter(n => Number.isFinite(n) && n > 0);
            if (parts.length) return Math.max(1, Math.round(Math.max(...parts)));
        }
        const servings = /(\d+(?:\s*[-~～到至]\s*\d+)?|[一二两三四五六七八九十]+)\s*[-~～到至]?\s*(?:\d+|[一二两三四五六七八九十]+)?\s*(?:个)?\s*(?:人份|人食用|人吃|人饮用|人享用|人用)/.exec(text);
        if (servings) {
            const values = (servings[0].match(/\d+|[一二两三四五六七八九十]+/g) || [])
                .map(numberFrom)
                .filter(n => Number.isFinite(n) && n > 0);
            if (values.length) return Math.max(1, Math.round(Math.max(...values)));
        }
        const perN = /(?:每|按照|以)\s*(\d+|[一二两三四五六七八九十]+)\s*(?:份|人份|盘|锅)/.exec(text);
        if (perN) {
            const n = numberFrom(perN[1]);
            if (Number.isFinite(n) && n >= 1 && n <= 10) return n;
        }
    }
    return null;
}

function parseSteps(markdown, report) {
    const section = sectionOf(markdown, '操作');
    const entries = [];
    let heading = '';
    let inCodeFence = false;
    for (const rawLine of section.split(/\r?\n/)) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;
        if (/^```/.test(trimmed)) {
            inCodeFence = !inCodeFence;
            continue;
        }
        if (inCodeFence) continue;
        if (/^!\[[^\]]*\]\(/.test(trimmed)) continue;
        const headingMatch = /^#{3,6}\s+(.+)$/.exec(trimmed);
        if (headingMatch) {
            heading = cleanInline(headingMatch[1]);
            continue;
        }
        const bullet = /^([-*+])\s+(.+)$/.exec(trimmed);
        const ordered = /^(\d+)[.)、]\s*(.*)$/.exec(trimmed);
        if (bullet || (ordered && ordered[2])) {
            const text = cleanInline(bullet ? bullet[2] : ordered[2]);
            if (!text) continue;
            entries.push({ indent: rawLine.length - rawLine.trimStart().length, text, heading });
            continue;
        }
        const text = cleanInline(trimmed);
        if (!text) continue;
        if (entries.length) entries[entries.length - 1].text += '；' + text;
        else entries.push({ indent: 0, text, heading });
    }
    const listEntries = entries.filter(entry => entry.text);
    const minIndent = listEntries.reduce((min, entry) => Math.min(min, entry.indent), Infinity);
    const steps = [];
    for (const entry of listEntries) {
        const text = entry.heading ? `【${entry.heading}】${entry.text}` : entry.text;
        if (entry.indent > minIndent && steps.length) {
            steps[steps.length - 1] += '；' + text;
        } else {
            steps.push(text);
        }
    }
    const cleaned = steps
        .map((text, index) => ({ text: text.replace(/；+/g, '；').replace(/^；|；$/g, '').trim(), index: index + 1 }))
        .filter(step => step.text);
    if (!cleaned.length) report.parseIssues.push({ type: 'no-steps', path: report.path });
    return cleaned;
}

function parseTips(markdown) {
    let section = sectionOf(markdown, '附加内容');
    if (!section) return '';
    section = section
        .replace(/^#{3,6}\s+(.+)$/gm, '$1')
        .replace(/如果您遵循本指南的制作流程[\s\S]*$/m, '')
        .replace(/如果您(?:在)?制作过程中[\s\S]*$/m, '')
        .trim();
    if (!section) return '';
    const pieces = [];
    let inCodeFence = false;
    for (const rawLine of section.split(/\r?\n/)) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;
        if (/^```/.test(trimmed)) {
            inCodeFence = !inCodeFence;
            continue;
        }
        if (inCodeFence) continue;
        if (/^\|?\s*[-: |]+\s*\|?$/.test(trimmed)) continue;
        const bullet = /^(?:[-*+]|\d+[.)、])\s+(.+)$/.exec(trimmed);
        let text;
        if (bullet) text = bullet[1];
        else if (trimmed.startsWith('|')) text = trimmed.replace(/^\||\|$/g, '').split('|').map(part => part.trim()).filter(Boolean).join(' ');
        else text = trimmed;
        text = cleanInline(text).replace(/；+$/g, '').trim();
        if (!text) continue;
        if (/^(?:如果您|参考资料|参考链接|来源)[：:]?/.test(text)) continue;
        pieces.push(text);
    }
    return pieces.join('；');
}

function parseNote(markdown) {
    const lines = markdown.split(/\r?\n/);
    const start = lines.findIndex(line => /^#\s+/.test(line));
    if (start < 0) return '';
    const chunks = [];
    for (let index = start + 1; index < lines.length; index += 1) {
        const line = lines[index].trim();
        if (!line) continue;
        if (/^##\s+/.test(line) || /^预估(?:烹饪难度|卡路里)/.test(line)) break;
        if (/^!\[[^\]]*\]\(/.test(line)) continue;
        const cleaned = cleanInline(line);
        if (cleaned) chunks.push(cleaned);
    }
    return chunks.join(' ').trim();
}

function parseTitle(markdown) {
    const match = /^#\s+(.+)$/m.exec(markdown);
    if (!match) return '';
    const raw = match[1].replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
    return cleanInline(raw).replace(/的做法\s*$/, '').replace(/[·•\-—\s]+$/, '').trim();
}

function parseDifficulty(markdown) {
    const match = /预估烹饪难度[：:]\s*([^\n]+)/.exec(markdown);
    if (!match) return null;
    const stars = (match[1].match(/★/g) || []).length;
    if (!stars) return null;
    return Math.max(1, Math.min(5, stars));
}

function parseCalories(markdown) {
    const match = /预估卡路里[：:]\s*([0-9０-９]+)\s*大卡/.exec(markdown);
    if (!match) return null;
    const value = Number(toHalfWidthDigits(match[1]));
    return Number.isFinite(value) ? value : null;
}

// 时长提取：支持阿拉伯/中文数字、范围与半小时，返回分钟数。
export function extractDurations(text) {
    const source = toHalfWidthDigits(String(text || ''));
    const results = [];
    const push = (index, end, value, raw) => {
        if (!Number.isFinite(value) || value <= 0) return;
        results.push({ index, end, minutes: value, raw });
    };
    for (const match of source.matchAll(/一个半小时|半小时/g)) {
        push(match.index, match.index + match[0].length, 90, match[0]);
    }
    const rangePattern = /(\d+(?:\.\d+)?|[一二两三四五六七八九十]+)\s*(?:[-~～到至]\s*(\d+(?:\.\d+)?|[一二两三四五六七八九十]+)\s*)?(?:个)?\s*(小时|分钟|秒钟|秒|min|h)(?![a-zA-Z])/g;
    for (const match of source.matchAll(rangePattern)) {
        const end = match.index + match[0].length;
        if (results.some(r => match.index < r.end && end > r.index)) continue;
        const first = parseChineseNumber(match[1]);
        const second = match[2] ? parseChineseNumber(match[2]) : first;
        if (!Number.isFinite(first) || !Number.isFinite(second)) continue;
        const unit = match[3];
        const factor = /小时|h/.test(unit) ? 60 : (/分钟|min/.test(unit) ? 1 : 1 / 60);
        push(match.index, end, ((first + second) / 2) * factor, match[0]);
    }
    return results;
}

const TOTAL_TIME_HINT_RE = /从.{0,16}到|耗时|总耗时|总计|共用时|用时|时长|全程|整体|总共|约需|完成|出锅|上桌|端上|开吃|做好|搞定|就能|即可|便能/;

export function extractExplicitTime({ text, note = '', steps = [], tips = '' } = {}) {
    // 1) 优先采用简介中“从备料到出锅约 X 分钟”等总时长表述。
    if (note) {
        const sentences = note.split(/[。！？!?；;\n]/).map(s => s.trim()).filter(Boolean);
        for (const sentence of sentences) {
            if (!TOTAL_TIME_HINT_RE.test(sentence)) continue;
            const durations = extractDurations(sentence);
            if (!durations.length) continue;
            if (/耗时|总耗时|总计|共计/.test(sentence)) {
                const explicitTotal = durations.find(d => /耗时|总计|共计/.test(
                    sentence.slice(Math.max(0, d.index - 10), d.end)
                ));
                if (explicitTotal) {
                    const value = Math.max(1, Math.round(explicitTotal.minutes));
                    if (value >= 5 && value <= 240) return { minutes: value, source: 'intro', text: sentence };
                }
            }
            if (/从.{0,16}到/.test(sentence) || /(?:大约|约|仅需|只需|一般|预计|大概|只需约|仅需约|用时|耗时|时长|全程|总共)[^。]{0,20}(?:完成|出锅|上桌|端上|做好|即可|便能|端上桌|搞定)/.test(sentence) || /(?:完成|搞定|出锅|上桌)$/.test(sentence) || /整体|全程|约需|总耗时|耗时|总计|共计/.test(sentence)) {
                const value = Math.max(1, Math.round(durations[0].minutes));
                if (value >= 5 && value <= 240) return { minutes: value, source: 'intro', text: sentence };
            }
        }
    }
    // 2) 简介没有总时长时，累加步骤中明确写出的时长（仅采用 5~240 分钟的结果）。
    const stepText = (steps || []).map(step => (typeof step === 'string' ? step : step.text)).join('。');
    if (stepText) {
        const durations = extractDurations(stepText);
        const total = durations.reduce((sum, item) => sum + item.minutes, 0);
        const rounded = Math.ceil(total - 1e-6);
        if (rounded >= 5 && rounded <= 240) return { minutes: rounded, source: 'steps', text: durations.map(d => d.raw).join('、') };
    }
    if (text && text !== note) {
        const durations = extractDurations(text);
        if (durations.length) {
            const value = Math.round(durations.reduce((sum, item) => sum + item.minutes, 0));
            if (value >= 5 && value <= 240) return { minutes: value, source: 'title', text };
        }
    }
    void tips;
    return null;
}

function recipeIdFromPath(relativePath) {
    return relativePath.replace(/^dishes\//, '').replace(/\.md$/i, '');
}

function resolveImage(markdown, mdPath, imageSet) {
    const dir = path.posix.dirname(mdPath);
    const candidates = [];
    for (const match of markdown.matchAll(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = match[2];
        if (/^https?:\/\//i.test(target)) continue;
        const joined = path.posix.normalize(path.posix.join(dir, decodeURIComponent(target)));
        if (!imageSet || !imageSet.size || imageSet.has(joined)) candidates.push({ path: joined, alt: match[1], index: match.index });
    }
    if (!candidates.length) return '';
    const preferred = candidates.find(item => /预览图|成品|参考图|封面/.test(item.alt))
        || candidates.find(item => /预览图|成品/.test(path.posix.basename(item.path)))
        || candidates[0];
    return preferred ? preferred.path : '';
}

export function parseRecipeMarkdown(markdown, { path: relPath, commit = HOWTOCOOK_COMMIT, imageSet = null } = {}) {
    const report = {
        path: relPath || '',
        skippedCalcLines: 0,
        ingredientFallback: 0,
        parseIssues: []
    };
    const text = String(markdown || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const mdPath = relPath && relPath.startsWith('dishes/') ? relPath : `dishes/${relPath || ''}`;
    const dirKey = mdPath.split('/')[1] || '';
    const category = CATEGORY_MAP[dirKey] || '';
    const name = parseTitle(text);
    if (!name) report.parseIssues.push({ type: 'missing-title', path: relPath });
    if (!category) report.parseIssues.push({ type: 'unknown-category', path: relPath, dir: dirKey });

    const calcSection = sectionOf(text, '计算');
    const introSection = text.split(/^##\s+/m)[0];
    const note = parseNote(text);
    const { ingredients } = parseIngredients(text, report);
    if (!ingredients.length) report.parseIssues.push({ type: 'no-ingredients', path: relPath });

    const image = resolveImage(text, mdPath, imageSet);
    const steps = parseSteps(text, report);
    const tips = parseTips(text);
    const servingsRaw = parseServings(calcSection, introSection);
    const servings = servingsRaw || 2;
    if (!servingsRaw) report.servingsDefaulted = true;

    const difficulty = parseDifficulty(text) || 1;
    const calories = parseCalories(text);
    const explicit = extractExplicitTime({ text: name, note, steps, tips });
    const id = recipeIdFromPath(mdPath);
    const contentType = (dirKey === 'semi-finished' || /方便面|螺蛳粉|泡面|速食|速冻|半成品|自热/.test(name)) ? 'instant' : 'normal';

    return {
        record: {
            id,
            name,
            title: name,
            category,
            difficulty,
            calories,
            servings,
            contentType,
            image: '',
            ingredients,
            steps,
            tips,
            note,
            source: {
                path: mdPath,
                commit,
                image: image || ''
            }
        },
        explicitTime: explicit,
        report
    };
}

async function listFilesDirect(dir) {
    const { readdir } = await import('node:fs/promises');
    const found = [];
    async function walk(current, base) {
        for (const entry of await readdir(current, { withFileTypes: true })) {
            const full = path.join(current, entry.name);
            const rel = base ? `${base}/${entry.name}` : entry.name;
            if (entry.isDirectory()) await walk(full, rel);
            else if (rel.endsWith('.md')) found.push({ path: rel });
        }
    }
    await walk(dir, '');
    return found.sort((a, b) => a.path.localeCompare(b.path, 'zh-Hans-CN'));
}

export async function parseSnapshot({ commit = HOWTOCOOK_COMMIT, log = console.log } = {}) {
    const manifest = await fetchSnapshot({ log });
    const dir = snapshotDir();
    const imageSet = new Set(manifest.images || []);
    const records = [];
    const reports = [];
    const seenIds = new Set();
    const seenNames = new Map();
    for (const file of manifest.files) {
        if (file.path.startsWith('dishes/template/')) continue;
        const content = await readFile(path.join(dir, file.path), 'utf8');
        const { record, explicitTime, report } = parseRecipeMarkdown(content, {
            path: file.path,
            commit: manifest.commit || commit,
            imageSet
        });
        if (seenIds.has(record.id)) {
            report.parseIssues.push({ type: 'duplicate-id', path: file.path, id: record.id });
        }
        seenIds.add(record.id);
        if (record.name) {
            seenNames.set(record.name, (seenNames.get(record.name) || []).concat(record.id));
        }
        records.push({ ...record, explicitTime });
        reports.push(report);
    }
    const duplicateNames = Array.from(seenNames.entries()).filter(([, ids]) => ids.length > 1)
        .map(([name, ids]) => ({ name, ids }));
    const summary = summarizeParse(records, reports, duplicateNames);
    return { records, reports, duplicateNames, summary, commit: manifest.commit || commit };
}

export function summarizeParse(records, reports, duplicateNames = []) {
    const total = records.length;
    const ingredientCount = records.reduce((sum, r) => sum + r.ingredients.length, 0);
    const unknownCount = records.reduce((sum, r) => sum + r.ingredients.filter(i => i.amountUnknown).length, 0);
    const explicit = records.filter(r => r.explicitTime).length;
    const defaultServings = reports.filter(r => r.servingsDefaulted).length;
    const issues = reports.flatMap(r => r.parseIssues || []);
    return {
        total,
        withNotes: records.filter(r => r.note).length,
        withTips: records.filter(r => r.tips).length,
        withCalories: records.filter(r => r.calories !== null).length,
        withImage: records.filter(r => r.source.image).length,
        servingsDefaulted: defaultServings,
        ingredientItems: ingredientCount,
        amountUnknown: unknownCount,
        amountUnknownRatio: ingredientCount ? Math.round((unknownCount / ingredientCount) * 1000) / 1000 : 0,
        explicitTime: explicit,
        estimatedTimeNeeded: total - explicit,
        skippedCalcLines: reports.reduce((sum, r) => sum + (r.skippedCalcLines || 0), 0),
        ingredientFallback: reports.reduce((sum, r) => sum + (r.ingredientFallback || 0), 0),
        duplicateNames,
        issueCount: issues.length,
        issues
    };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    mkdir(path.join(HERE, '.cache'), { recursive: true }).then(async () => {
        const result = await parseSnapshot();
        const out = path.join(HERE, '.cache', 'parsed.json');
        await writeFile(out, JSON.stringify(result, null, 2) + '\n', 'utf8');
        console.log(JSON.stringify(result.summary, null, 2));
        console.log(`已写入 ${path.relative(process.cwd(), out)}`);
    }).catch(error => {
        console.error('解析失败：' + (error && error.stack || error));
        process.exitCode = 1;
    });
}
