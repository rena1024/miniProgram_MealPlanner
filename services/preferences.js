// services/preferences.js
// 轻量饮食偏好：一般口味/菜系偏好、「今天不想吃」（仅当天有效）与「不喜欢」（长期，可恢复）。
// 只影响推荐顺序与是否出现，不承诺过敏或严格忌口；独立存储，不改动库存、收藏、推荐记录或转盘设置。
const STORAGE_KEY = 'tastePreferences';
const VERSION = 1;
const PREF_CUISINES = ['中餐', '西餐', '日韩', '东南亚', '其他'];
const PREF_STYLES = ['家常', '快手', '辣', '减脂', '快乐餐'];

function pad2(value) {
    return String(value).padStart(2, '0');
}

// 本机日期键：按本地时区生成 YYYY-MM-DD，「今天不想吃」只在同一天有效。
function dateKey(value = new Date()) {
    let date = value;
    if (!(date instanceof Date)) date = value === undefined || value === null ? new Date() : new Date(value);
    if (Number.isNaN(date.getTime())) date = new Date();
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
}

function textOf(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function uniqueAllowed(list, allowed) {
    if (!Array.isArray(list)) return [];
    const result = [];
    list.forEach(entry => {
        const value = textOf(entry);
        if (allowed.includes(value) && !result.includes(value)) result.push(value);
    });
    return result;
}

function normalizeExclusion(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const id = textOf(entry.id);
    const name = textOf(entry.name) || textOf(entry.title);
    if (!id && !name) return null;
    return { id, name: name || id };
}

function normalizeExclusionList(list, today, requireToday) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const result = [];
    list.forEach(entry => {
        const item = normalizeExclusion(entry);
        if (!item) return;
        if (requireToday) {
            if (textOf(entry.date) !== today) return;
            item.date = today;
        }
        const key = item.id ? 'id:' + item.id : 'name:' + item.name;
        if (seen.has(key)) return;
        seen.add(key);
        result.push(item);
    });
    return result;
}

// 读取/写入前统一清洗：只接受已知菜系与口味，丢弃无效或过期的「今天不想吃」，保留其他字段以外的数据隔离。
function normalizePreferences(raw, now = new Date()) {
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const today = dateKey(now);
    return {
        version: VERSION,
        cuisines: uniqueAllowed(source.cuisines, PREF_CUISINES),
        styles: uniqueAllowed(source.styles, PREF_STYLES),
        todaySkips: normalizeExclusionList(source.todaySkips, today, true),
        dislikes: normalizeExclusionList(source.dislikes, today, false)
    };
}

function readPreferences(now = new Date()) {
    let raw = null;
    let error = '';
    try {
        raw = wx.getStorageSync(STORAGE_KEY);
    } catch (err) {
        error = (err && (err.message || err.errMsg)) || '偏好读取失败';
        console.warn('偏好读取失败', error);
    }
    return { preferences: normalizePreferences(raw, now), error };
}

function savePreferences(next, now = new Date()) {
    const normalized = normalizePreferences(next, now);
    try {
        wx.setStorageSync(STORAGE_KEY, normalized);
        return { ok: true, preferences: normalized };
    } catch (err) {
        const error = (err && (err.message || err.errMsg)) || '偏好保存失败';
        console.warn('偏好保存失败', error);
        return { ok: false, error, preferences: normalized };
    }
}

function isPrefActive(preferences) {
    const source = preferences && typeof preferences === 'object' ? preferences : {};
    return (Array.isArray(source.cuisines) && source.cuisines.length > 0)
        || (Array.isArray(source.styles) && source.styles.length > 0);
}

function activeTodaySkips(preferences, now = new Date()) {
    const source = preferences && typeof preferences === 'object' ? preferences : {};
    const list = Array.isArray(source.todaySkips) ? source.todaySkips : [];
    const today = dateKey(now);
    return list.filter(item => item && item.date === today);
}

function entryMatchesRecipe(entry, recipe) {
    if (!entry || !recipe) return false;
    const id = textOf(recipe.id) || textOf(recipe.raw && recipe.raw.id);
    const name = textOf(recipe.title) || textOf(recipe.name);
    if (entry.id && id && entry.id === id) return true;
    return !!(entry.name && name && entry.name === name);
}

function exclusionKind(recipe, preferences, now = new Date()) {
    if (activeTodaySkips(preferences, now).some(entry => entryMatchesRecipe(entry, recipe))) return 'today';
    const source = preferences && typeof preferences === 'object' ? preferences : {};
    const dislikes = Array.isArray(source.dislikes) ? source.dislikes : [];
    if (dislikes.some(entry => entryMatchesRecipe(entry, recipe))) return 'dislike';
    return '';
}

function isExcluded(recipe, preferences, now = new Date()) {
    return !!exclusionKind(recipe, preferences, now);
}

function recipeRef(recipe) {
    if (!recipe || typeof recipe !== 'object') return null;
    const id = textOf(recipe.id) || textOf(recipe.raw && recipe.raw.id);
    const name = textOf(recipe.title) || textOf(recipe.name);
    if (!id && !name) return null;
    return { id, name: name || id };
}

function toggleCuisine(preferences, value, now = new Date()) {
    const next = normalizePreferences(preferences, now);
    const item = textOf(value);
    if (!PREF_CUISINES.includes(item)) return next;
    next.cuisines = next.cuisines.includes(item)
        ? next.cuisines.filter(entry => entry !== item)
        : next.cuisines.concat(item);
    return next;
}

function toggleStyle(preferences, value, now = new Date()) {
    const next = normalizePreferences(preferences, now);
    const item = textOf(value);
    if (!PREF_STYLES.includes(item)) return next;
    next.styles = next.styles.includes(item)
        ? next.styles.filter(entry => entry !== item)
        : next.styles.concat(item);
    return next;
}

function addTodaySkip(preferences, recipe, now = new Date()) {
    const next = normalizePreferences(preferences, now);
    const ref = recipeRef(recipe);
    if (!ref) return next;
    next.todaySkips = next.todaySkips
        .filter(item => !entryMatchesRecipe(item, recipe))
        .concat({ id: ref.id, name: ref.name, date: dateKey(now) });
    next.dislikes = next.dislikes.filter(item => !entryMatchesRecipe(item, recipe));
    return next;
}

function addDislike(preferences, recipe, now = new Date()) {
    const next = normalizePreferences(preferences, now);
    const ref = recipeRef(recipe);
    if (!ref) return next;
    next.dislikes = next.dislikes
        .filter(item => !entryMatchesRecipe(item, recipe))
        .concat(ref);
    next.todaySkips = next.todaySkips.filter(item => !entryMatchesRecipe(item, recipe));
    return next;
}

function restoreTodaySkip(preferences, id, now = new Date()) {
    const next = normalizePreferences(preferences, now);
    const key = textOf(id);
    next.todaySkips = next.todaySkips.filter(item => item.id !== key && item.name !== key);
    return next;
}

function restoreDislike(preferences, id, now = new Date()) {
    const next = normalizePreferences(preferences, now);
    const key = textOf(id);
    next.dislikes = next.dislikes.filter(item => item.id !== key && item.name !== key);
    return next;
}

function clearAll() {
    return { version: VERSION, cuisines: [], styles: [], todaySkips: [], dislikes: [] };
}

function countItems(preferences) {
    const source = preferences && typeof preferences === 'object' ? preferences : {};
    return (Array.isArray(source.cuisines) ? source.cuisines.length : 0)
        + (Array.isArray(source.styles) ? source.styles.length : 0)
        + activeTodaySkips(source).length
        + (Array.isArray(source.dislikes) ? source.dislikes.length : 0);
}

module.exports = {
    STORAGE_KEY,
    VERSION,
    PREF_CUISINES,
    PREF_STYLES,
    dateKey,
    normalizePreferences,
    readPreferences,
    savePreferences,
    isPrefActive,
    activeTodaySkips,
    exclusionKind,
    isExcluded,
    recipeRef,
    toggleCuisine,
    toggleStyle,
    addTodaySkip,
    addDislike,
    restoreTodaySkip,
    restoreDislike,
    clearAll,
    countItems
};
