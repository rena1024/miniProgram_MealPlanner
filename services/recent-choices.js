// services/recent-choices.js
// 本地近期选择记录：首页点「就吃这个」的菜（最近尝试的菜）与选定过的真实门店（最近吃过的店）。
// 只在用户明确点选定时写入，独立存储；首页在家选定同时写「做过」由页面与服务协同完成，本服务不改动收藏、库存、做过或转盘设置。
const DISH_STORAGE_KEY = 'recentTriedDishes';
const STORE_STORAGE_KEY = 'recentEatenStores';
const MAX_ITEMS = 20;

function readList(storageKey) {
    try {
        const data = wx.getStorageSync(storageKey);
        if (data === undefined || data === null || data === '') return [];
        if (!Array.isArray(data)) {
            console.warn('近期选择数据格式异常，已忽略', storageKey);
            return [];
        }
        return data.filter(item => item && typeof item === 'object');
    } catch (err) {
        console.warn('近期选择读取失败', err && (err.message || err.errMsg));
        return [];
    }
}

function writeList(storageKey, list) {
    try {
        wx.setStorageSync(storageKey, list);
        return true;
    } catch (err) {
        console.warn('近期选择保存失败', err && (err.message || err.errMsg));
        return false;
    }
}

function normalizeDish(item) {
    if (!item || typeof item !== 'object') return null;
    const name = String(item.name || item.title || '').trim();
    if (!name) return null;
    return {
        id: item.id ? String(item.id) : '',
        name,
        chosenAt: Number(item.chosenAt) || 0
    };
}

function normalizeStore(item) {
    if (!item || typeof item !== 'object') return null;
    const source = typeof item.source === 'string' ? item.source.trim() : '';
    const storeId = item.storeId || item.id;
    const name = String(item.name || item.title || '').trim();
    if (!source || !storeId || !name) return null;
    return {
        key: source + ':' + String(storeId),
        source,
        storeId: String(storeId),
        name,
        address: typeof item.address === 'string' ? item.address : '',
        latitude: item.latitude,
        longitude: item.longitude,
        chosenAt: Number(item.chosenAt) || 0
    };
}

function dedupeSorted(list, keyOf, timeOf) {
    const seen = new Set();
    return list
        .slice()
        .sort((a, b) => timeOf(b) - timeOf(a))
        .filter(item => {
            const key = keyOf(item);
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
}

function getTriedDishes() {
    const list = readList(DISH_STORAGE_KEY).map(normalizeDish).filter(Boolean);
    return dedupeSorted(list, item => item.name, item => item.chosenAt);
}

function recordTriedDish(recipe) {
    if (!recipe || typeof recipe !== 'object') return false;
    const name = String(recipe.name || recipe.title || '').trim();
    if (!name) return false;
    const current = getTriedDishes().filter(item => item.name !== name);
    const next = [{
        id: recipe.id ? String(recipe.id) : '',
        name,
        chosenAt: Date.now()
    }].concat(current).slice(0, MAX_ITEMS);
    return writeList(DISH_STORAGE_KEY, next);
}

function getEatenStores() {
    const list = readList(STORE_STORAGE_KEY).map(normalizeStore).filter(Boolean);
    return dedupeSorted(list, item => item.key, item => item.chosenAt);
}

// 只记录真实附近门店：必须带来源、门店 ID 与有效坐标，美食类型和自定义候选不会被记成吃过的店。
function recordEatenStore(candidate) {
    if (!candidate || typeof candidate !== 'object') return false;
    const source = typeof candidate.source === 'string' ? candidate.source.trim() : '';
    const storeId = candidate.storeId || candidate.id;
    const name = String(candidate.name || candidate.title || '').trim();
    if (source !== 'nearby' || !storeId || !name) return false;
    if (typeof candidate.latitude !== 'number' || !Number.isFinite(candidate.latitude) ||
        typeof candidate.longitude !== 'number' || !Number.isFinite(candidate.longitude)) {
        return false;
    }
    const key = source + ':' + String(storeId);
    const current = getEatenStores().filter(item => item.key !== key);
    const next = [{
        key,
        source,
        storeId: String(storeId),
        name,
        address: typeof candidate.address === 'string' ? candidate.address : '',
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        chosenAt: Date.now()
    }].concat(current).slice(0, MAX_ITEMS);
    return writeList(STORE_STORAGE_KEY, next);
}

module.exports = {
    DISH_STORAGE_KEY,
    STORE_STORAGE_KEY,
    MAX_ITEMS,
    getTriedDishes,
    recordTriedDish,
    getEatenStores,
    recordEatenStore
};
