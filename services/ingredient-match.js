const aliases = { 西红柿: '番茄', 马铃薯: '土豆', 洋芋: '土豆', 青葱: '小葱', 番薯: '红薯', 包菜: '卷心菜', 洋白菜: '卷心菜' };

function normalize(name) {
    const text = String(name || '').toLowerCase().trim()
        .replace(/\s*(?:适量|少许|若干|[\d.]+\s*(?:千克|克|公斤|斤|个|枚|根|只|片|勺|毫升|kg|g|ml))$/, '').trim();
    return aliases[text] || text;
}

// 按本地日历计算，避免当天零点与当前时刻的差异。
function dayNumber(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

function parseDate(value) {
    if (value instanceof Date) {
        return isNaN(value.getTime()) ? null : new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return null;
        const date = new Date(value);
        return isNaN(date.getTime()) ? null : date;
    }
    if (typeof value === 'string') {
        const text = value.trim();
        if (!text) return null;
        const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
        if (match) {
            const year = Number(match[1]);
            const month = Number(match[2]);
            const day = Number(match[3]);
            const date = new Date(year, month - 1, day);
            if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
                return date;
            }
            return null;
        }
        const date = new Date(text);
        return isNaN(date.getTime()) ? null : date;
    }
    return null;
}

function parseQuantity(value) {
    if (value === undefined || value === null) return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    const quantity = Number(value);
    return Number.isFinite(quantity) ? quantity : null;
}

function getItemState(item, now = new Date()) {
    const key = normalize(item && item.name);
    const expireDate = parseDate(item && item.expireDate);
    const quantity = parseQuantity(item && item.quantity);
    if (!expireDate) {
        return { key, status: 'unknownDate', daysLeft: null, quantity };
    }
    const daysLeft = dayNumber(expireDate) - dayNumber(now);
    if (daysLeft < 0) {
        return { key, status: 'expired', daysLeft, quantity };
    }
    if (item && item.quantityMode === 'presence') {
        return { key, status: 'available', daysLeft, quantity: null, presence: true };
    }
    if (quantity === null) {
        return { key, status: 'unknownQuantity', daysLeft, quantity };
    }
    if (quantity <= 0) {
        return { key, status: 'zeroQuantity', daysLeft, quantity };
    }
    return { key, status: 'available', daysLeft, quantity };
}

function analyzeStock(items, now = new Date()) {
    const stock = new Map();
    const issues = new Map();
    const expired = [];
    const unknownDate = [];
    const unknownQuantity = [];
    const zeroQuantity = [];

    (Array.isArray(items) ? items : []).forEach(item => {
        if (!item || typeof item !== 'object') return;
        const state = getItemState(item, now);
        if (!state.key) return;
        const entry = { ...item, daysLeft: state.daysLeft };
        if (state.status === 'available') {
            const current = stock.get(state.key);
            // 同一食材同时有「具体数量」和「只记有无」记录时，优先保留数量明确的记录。
            if (!current ||
                (current.presence && !state.presence) ||
                (current.presence === !!state.presence && current.daysLeft > state.daysLeft)) {
                stock.set(state.key, { ...item, daysLeft: state.daysLeft, presence: !!state.presence });
            }
            return;
        }
        if (state.status === 'expired') expired.push(entry);
        else if (state.status === 'unknownDate') {
            unknownDate.push(entry);
            issues.set(state.key, 'unknownDate');
        } else if (state.status === 'unknownQuantity') {
            unknownQuantity.push(entry);
            if (!issues.has(state.key)) issues.set(state.key, 'unknownQuantity');
        } else if (state.status === 'zeroQuantity') zeroQuantity.push(entry);
    });

    stock.forEach((_, key) => issues.delete(key));
    return { stock, issues, expired, unknownDate, unknownQuantity, zeroQuantity };
}

function prepareStock(items, now = new Date()) {
    return analyzeStock(items, now).stock;
}

function matchIngredients(ingredients, stock = new Map(), issues = new Map()) {
    const urgent = new Map();
    const list = Array.isArray(ingredients) ? ingredients : [];
    const ingredientsStatus = list.map(name => {
        const key = normalize(name);
        const item = stock.get(key);
        if (item) {
            if (item.daysLeft <= 3) urgent.set(key, item);
            return { name, has: true, status: 'has' };
        }
        const issue = issues.get(key);
        if (issue === 'unknownDate') return { name, has: false, status: 'unknownDate' };
        if (issue === 'unknownQuantity') return { name, has: false, status: 'unknownQuantity' };
        return { name, has: false, status: 'missing' };
    });
    const missing = ingredientsStatus.filter(i => !i.has);
    return {
        ingredientsStatus,
        missingCount: missing.length,
        firstMissing: missing.length ? missing[0].name : '',
        score: Array.from(urgent.values()).reduce((sum, i) => sum + 4 - i.daysLeft, 0),
        urgent: Array.from(urgent.values()).sort((a, b) => a.daysLeft - b.daysLeft)
    };
}

module.exports = { normalize, prepareStock, matchIngredients, analyzeStock, getItemState, parseDate };
