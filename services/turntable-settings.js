// services/turntable-settings.js
// 转盘配置读写与旧数据兼容。设置页与附近页共用同一份结构，临时排除不写入这里。
const STORAGE_KEY = 'turntableSettings';

// 转盘顶部指针猫爪样式，统一存放于 assets/home/paws；高度 152rpx 时按原图比例给出宽度。
const PAW_STYLES = [
    { key: 'orange', label: '橘猫爪', src: '/assets/home/paws/paw-orange.png', width: 123, height: 152 },
    { key: 'white', label: '白猫爪', src: '/assets/home/paws/paw-white.png', width: 124, height: 152 },
    { key: 'white-grey', label: '灰白猫爪', src: '/assets/home/paws/paw-white-grey.png', width: 135, height: 152 },
    { key: 'calico', label: '三花猫爪', src: '/assets/home/paws/paw-calico.png', width: 105, height: 152 },
    { key: 'grey', label: '灰虎斑猫爪', src: '/assets/home/paws/paw-grey.png', width: 144, height: 152 },
    { key: 'all', label: '五只一起', src: '', width: 0, height: 152 }
];
const PAW_STYLE_KEYS = PAW_STYLES.map(item => item.key);
// “五只一起”的排列顺序：橘猫爪固定在中间。
const PAW_ROW_KEYS = ['white', 'white-grey', 'orange', 'calico', 'grey'];

function normalizePawStyle(value) {
    return PAW_STYLE_KEYS.includes(value) ? value : 'orange';
}

function getPawStyle(value) {
    const key = normalizePawStyle(value);
    return PAW_STYLES.find(item => item.key === key) || PAW_STYLES[0];
}

function getPawRowStyles() {
    return PAW_ROW_KEYS
        .map(key => PAW_STYLES.find(item => item.key === key))
        .filter(Boolean);
}

function textOf(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function parseCustomListText(text) {
    if (typeof text !== 'string') return [];
    return text.split('\n').map(line => line.trim()).filter(Boolean);
}

function uniqueId(base, used) {
    let id = base;
    let index = 1;
    while (used.has(id)) {
        id = base + '_' + index;
        index += 1;
    }
    used.add(id);
    return id;
}

function normalizeCustomItems(settings) {
    const source = settings && typeof settings === 'object' ? settings : {};
    const used = new Set();
    if (Array.isArray(source.customListItems)) {
        const items = [];
        source.customListItems.forEach((entry, index) => {
            let name = '';
            let id = '';
            if (typeof entry === 'string') {
                name = textOf(entry);
            } else if (entry && typeof entry === 'object') {
                name = textOf(entry.name);
                id = textOf(entry.id);
            }
            if (!name) return;
            const baseId = id || ('custom_' + index);
            items.push({ id: uniqueId(baseId, used), name });
        });
        return items;
    }
    let names = [];
    if (Array.isArray(source.customItems) && source.customItems.length) {
        names = source.customItems.map(entry => {
            if (typeof entry === 'string') return textOf(entry);
            if (entry && typeof entry === 'object') return textOf(entry.name);
            return '';
        }).filter(Boolean);
    } else {
        names = parseCustomListText(source.customListText);
    }
    return names.map((name, index) => ({ id: uniqueId('custom_' + index, used), name }));
}

function nextCustomId(existingItems) {
    const used = new Set((Array.isArray(existingItems) ? existingItems : [])
        .map(item => item && item.id).filter(Boolean));
    let max = -1;
    used.forEach(id => {
        const match = /^custom_(\d+)$/.exec(id);
        if (match) max = Math.max(max, Number(match[1]));
    });
    let next = max + 1;
    let id = 'custom_' + next;
    while (used.has(id)) {
        next += 1;
        id = 'custom_' + next;
    }
    return id;
}

function mergeCustomListText(existingItems, text) {
    const existing = Array.isArray(existingItems) ? existingItems : [];
    const names = parseCustomListText(text);
    const used = new Set();
    const built = [];
    names.forEach((name, index) => {
        const sameIndex = existing[index];
        let item;
        if (sameIndex && sameIndex.name === name && !used.has(sameIndex.id)) {
            used.add(sameIndex.id);
            item = { id: sameIndex.id, name };
        } else {
            const byName = existing.find(entry => entry.name === name && !used.has(entry.id));
            if (byName) {
                used.add(byName.id);
                item = { id: byName.id, name };
            } else if (sameIndex && !used.has(sameIndex.id)) {
                used.add(sameIndex.id);
                item = { id: sameIndex.id, name };
            } else {
                const id = nextCustomId(existing.concat(built));
                used.add(id);
                item = { id, name };
            }
        }
        built.push(item);
    });
    return built;
}

function normalizeSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const radius = Number(source.radius);
    const refreshThreshold = Number(source.refreshThreshold);
    const historyLimit = Number(source.historyLimit);
    const customListItems = normalizeCustomItems(source);
    const customItems = customListItems.map(item => item.name);
    const customListText = typeof source.customListText === 'string'
        ? source.customListText
        : customItems.join('\n');
    return {
        ...source,
        radius: Number.isFinite(radius) && radius > 0 ? radius : 2000,
        refreshThreshold: Number.isFinite(refreshThreshold) && refreshThreshold >= 1
            ? Math.round(refreshThreshold) : 3,
        historyLimit: Number.isFinite(historyLimit) && historyLimit >= 1
            ? Math.round(historyLimit) : 5,
        pawStyle: normalizePawStyle(source.pawStyle),
        customListMode: !!source.customListMode,
        customListItems,
        customItems,
        customListText
    };
}

function readSettings() {
    let raw = null;
    let error = '';
    try {
        raw = wx.getStorageSync(STORAGE_KEY);
    } catch (err) {
        error = (err && (err.message || err.errMsg)) || '设置读取失败';
        console.warn('设置读取失败', error);
    }
    const settings = normalizeSettings(raw && typeof raw === 'object' ? raw : {});
    return { settings, error };
}

function saveSettings(settings) {
    const normalized = normalizeSettings(settings);
    try {
        wx.setStorageSync(STORAGE_KEY, normalized);
        return { ok: true, settings: normalized };
    } catch (err) {
        const error = (err && (err.message || err.errMsg)) || '设置保存失败';
        console.warn('设置保存失败', error);
        return { ok: false, error, settings: normalized };
    }
}

module.exports = {
    STORAGE_KEY,
    PAW_STYLES,
    PAW_ROW_KEYS,
    normalizePawStyle,
    getPawStyle,
    getPawRowStyles,
    parseCustomListText,
    normalizeCustomItems,
    normalizeSettings,
    nextCustomId,
    mergeCustomListText,
    readSettings,
    saveSettings
};
