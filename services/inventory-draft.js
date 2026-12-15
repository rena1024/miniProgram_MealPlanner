const ocrService = require('./ocr');

const LOCATIONS = ['fridge_cold', 'fridge_freeze', 'room'];

function pad2(value) {
    return String(value).padStart(2, '0');
}

function formatLocalDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseLocalDate(text) {
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(text || '').trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
}

function defaultShelfLifeDays(name) {
    if (/叶|菜/.test(name)) return 3;
    if (/奶/.test(name)) return 7;
    if (/肉/.test(name) && !/冻/.test(name)) return 2;
    if (/冻/.test(name)) return 30;
    return 7;
}

function estimatedDate(name, now = new Date()) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    date.setDate(date.getDate() + defaultShelfLifeDays(name));
    return formatLocalDate(date);
}

function normalizeUnit(unit) {
    const map = { '克': 'g', '千克': 'kg', '公斤': 'kg', '毫升': 'ml', '升': 'l' };
    return map[unit] || unit || '';
}

function isNonItemLine(line) {
    const skipPatterns = [
        /^(收银|cashier|店铺|商店|超市|市场)/i,
        /^(日期|时间|date|time)/i,
        /^(电话|tel|phone)/i,
        /^(地址|address)/i,
        /^(欢迎|谢谢|thank)/i,
        /^(小票|receipt)/i,
        /^(合计|总计|小计|total|sum|应收|实收|找零|change|优惠|折扣|discount|满减)/i,
        /^[-=*#]+$/
    ];
    return skipPatterns.some(pattern => pattern.test(line));
}

function makeDraft(overrides = {}, now = new Date()) {
    const name = overrides.name || '';
    const categoryId = ocrService.detectCategory(name);
    const categoryInfo = ocrService.getCategoryInfo(categoryId);
    const quantityMode = overrides.quantityMode || 'unknown';
    return {
        source: overrides.source || '手动',
        rawText: overrides.rawText || '',
        name,
        quantityMode,
        quantity: quantityMode === 'exact' ? Number(overrides.quantity) : null,
        unit: normalizeUnit(overrides.unit),
        location: overrides.location || 'fridge_cold',
        category: categoryInfo.name,
        categoryIcon: categoryInfo.icon,
        date: overrides.date || estimatedDate(name, now),
        dateEstimated: overrides.dateEstimated !== false,
        confirmReasons: overrides.confirmReasons ? overrides.confirmReasons.slice() : [],
        duplicate: !!overrides.duplicate,
        unrecognized: !!overrides.unrecognized
    };
}

/**
 * Parse lines into editable inventory drafts while preserving source text.
 * Returns { drafts, skippedLines }.
 */
function parseLines(input, source = '手动', now = new Date()) {
    const lines = Array.isArray(input) ? input : String(input || '').split('\n');
    const drafts = [];
    const skippedLines = [];
    const seen = new Map();
    const itemPattern = /^(.+?)\s*(\d+(?:\.\d+)?)\s*(千克|公斤|kg|克|g|斤|个|枚|根|只|片|勺|瓶|盒|袋|包|毫升|ml|升|l)?\s*$/i;

    lines.forEach(rawLine => {
        const line = String(rawLine == null ? '' : rawLine).trim();
        if (!line) {
            skippedLines.push(rawLine);
            return;
        }
        if (isNonItemLine(line)) {
            skippedLines.push(rawLine);
            return;
        }
        if (/[?？]{2,}/.test(line)) {
            drafts.push(makeDraft({
                source,
                rawText: line,
                name: line,
                quantityMode: 'unknown',
                unrecognized: true,
                confirmReasons: ['无法识别名称和数量，请手动编辑']
            }, now));
            return;
        }
        const match = itemPattern.exec(line);
        if (match) {
            const name = match[1].trim();
            const quantity = Number(match[2]);
            const unit = normalizeUnit(match[3]);
            const reasons = [];
            if (!unit) reasons.push('未标明单位，请确认');
            const key = `${name}|${quantity}|${unit}`;
            const duplicate = seen.has(key);
            if (!duplicate) seen.set(key, true);
            if (duplicate) reasons.push('与前面的记录重复，可合并或保留为独立批次');
            drafts.push(makeDraft({
                source,
                rawText: line,
                name,
                quantityMode: 'exact',
                quantity,
                unit,
                duplicate,
                confirmReasons: reasons
            }, now));
            return;
        }

        const name = line;
        drafts.push(makeDraft({
            source,
            rawText: line,
            name,
            quantityMode: 'unknown',
            confirmReasons: ['未标明数量，请填写数量或选择只记有无']
        }, now));
    });

    return { drafts, skippedLines };
}

function buildDrafts(input, source = '手动', now = new Date()) {
    return parseLines(input, source, now).drafts;
}

function validateDraft(draft) {
    const errors = [];
    if (!draft || !String(draft.name || '').trim()) errors.push('名称不能为空');
    if (!draft || !['exact', 'presence'].includes(draft.quantityMode)) {
        errors.push('请填写数量或选择只记有无');
    }
    if (draft && draft.quantityMode === 'exact') {
        const quantity = Number(draft.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0) errors.push('数量需大于 0，或改为只记有无');
        if (!draft.unit) errors.push('请选择单位');
    }
    if (!parseLocalDate(draft && draft.date)) errors.push('请选择有效日期');
    if (!draft || !LOCATIONS.includes(draft.location)) errors.push('请选择存放位置');
    return errors;
}

function toInventoryItem(draft) {
    const date = parseLocalDate(draft && draft.date);
    if (!date) return null;
    const presence = draft.quantityMode === 'presence';
    const categoryId = ocrService.detectCategory(draft.name);
    const categoryInfo = ocrService.getCategoryInfo(categoryId);
    return {
        name: String(draft.name || '').trim(),
        quantityMode: presence ? 'presence' : 'exact',
        quantity: presence ? null : Number(draft.quantity),
        unit: presence ? '' : normalizeUnit(draft.unit),
        category: draft.category || categoryInfo.name,
        categoryIcon: draft.categoryIcon || categoryInfo.icon,
        location: draft.location,
        expireDate: date.getTime()
    };
}

module.exports = {
    buildDrafts,
    parseLines,
    validateDraft,
    toInventoryItem,
    formatLocalDate,
    parseLocalDate,
    estimatedDate,
    defaultShelfLifeDays,
    normalizeUnit,
    LOCATIONS
};
