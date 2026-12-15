// services/outing-session.js
// 一次小程序会话内共享的出去吃状态：来源、位置、候选、临时排除和请求归属。
// 只在内存保存，不写本地存储；地点和临时排除随冷启动清空。
const SOURCES = ['food', 'nearby', 'custom'];

function emptyNearby() {
    return { status: 'idle', location: null, candidates: [], message: '', error: '' };
}

function createState() {
    return {
        source: '',
        radius: 2000,
        foodCandidates: null,
        nearby: emptyNearby(),
        customItems: [],
        customExcluded: [],
        requestSeq: 0,
        pendingRequest: null,
        reusedFromHome: false
    };
}

let state = createState();

function reset() {
    state = createState();
    return state;
}

function getState() {
    return state;
}

function getSource() {
    return state.source;
}

function setSource(source) {
    if (!SOURCES.includes(source)) return false;
    state.source = source;
    return true;
}

function ensureSource(defaultSource) {
    if (!state.source) {
        state.source = SOURCES.includes(defaultSource) ? defaultSource : 'food';
    }
    return state.source;
}

function getRadius() {
    return state.radius;
}

function setRadius(radius) {
    const value = Number(radius);
    if (Number.isFinite(value) && value > 0) state.radius = value;
    return state.radius;
}

function normalizeFoodCandidate(item) {
    if (!item || typeof item !== 'object') return null;
    const name = item.name || item.title;
    if (!name) return null;
    return {
        ...item,
        source: 'food',
        name,
        title: item.title || name,
        type: item.type || '美食类型',
        address: '',
        distance: ''
    };
}

function ensureFoodCandidates(list) {
    if (!Array.isArray(state.foodCandidates) || !state.foodCandidates.length) {
        state.foodCandidates = (Array.isArray(list) ? list : [])
            .map(normalizeFoodCandidate).filter(Boolean);
    }
    return state.foodCandidates;
}

function setFoodCandidates(list) {
    state.foodCandidates = (Array.isArray(list) ? list : [])
        .map(normalizeFoodCandidate).filter(Boolean);
    return state.foodCandidates;
}

function getFoodCandidates() {
    return Array.isArray(state.foodCandidates) ? state.foodCandidates : [];
}

function setCustomItems(items) {
    const used = new Set();
    const list = (Array.isArray(items) ? items : []).filter(item => item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim());
    const normalized = [];
    list.forEach((item, index) => {
        let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : 'custom_' + index;
        let suffix = 1;
        while (used.has(id)) {
            id = 'custom_' + index + '_' + suffix;
            suffix += 1;
        }
        used.add(id);
        normalized.push({ id, name: item.name.trim() });
    });
    state.customItems = normalized;
    const validIds = new Set(normalized.map(item => item.id));
    state.customExcluded = state.customExcluded.filter(id => validIds.has(id));
    return state.customItems;
}

function getCustomItems() {
    return state.customItems;
}

function getCustomExcluded() {
    return state.customExcluded.slice();
}

function setCustomExcluded(ids) {
    const validIds = new Set(state.customItems.map(item => item.id));
    state.customExcluded = Array.from(new Set(Array.isArray(ids) ? ids : []))
        .filter(id => validIds.has(id));
    return state.customExcluded.slice();
}

function pruneCustomExcluded() {
    const validIds = new Set(state.customItems.map(item => item.id));
    state.customExcluded = state.customExcluded.filter(id => validIds.has(id));
    return state.customExcluded.slice();
}

function getNearby() {
    return state.nearby;
}

function clearNearby() {
    state.nearby = emptyNearby();
    state.pendingRequest = null;
    state.requestSeq += 1;
    return state.nearby;
}

function setReusedFromHome(value) {
    state.reusedFromHome = !!value;
}

function consumeReusedFromHome() {
    const value = state.reusedFromHome;
    state.reusedFromHome = false;
    return value;
}

function beginRequest(owner, place) {
    state.requestSeq += 1;
    const token = {
        id: state.requestSeq,
        owner: owner || '',
        place: place ? { ...place } : null
    };
    state.pendingRequest = token;
    return token;
}

function isCurrentRequest(token) {
    return !!token && state.pendingRequest === token;
}

function cancelRequest(token) {
    if (!token || state.pendingRequest !== token) return false;
    state.requestSeq += 1;
    state.pendingRequest = null;
    return true;
}

function normalizeNearbyList(list) {
    const used = new Set();
    return (Array.isArray(list) ? list : []).map((item, index) => {
        if (!item || typeof item !== 'object') return null;
        const name = item.name || item.title;
        if (!name) return null;
        const latitude = Number(item.latitude);
        const longitude = Number(item.longitude);
        let id = item.id ? String(item.id) : 'nearby_' + index;
        while (used.has(id)) id = id + '_' + index;
        used.add(id);
        return {
            ...item,
            id,
            source: 'nearby',
            name,
            title: item.title || name,
            type: item.type || '餐厅',
            address: item.address || '',
            distance: typeof item.distance === 'string' ? item.distance : '',
            latitude: Number.isFinite(latitude) ? latitude : item.latitude,
            longitude: Number.isFinite(longitude) ? longitude : item.longitude
        };
    }).filter(Boolean);
}

function normalizeLocation(location) {
    if (!location || typeof location !== 'object') return null;
    const label = location.label || location.name || location.address || '已选位置';
    return {
        label,
        latitude: location.latitude,
        longitude: location.longitude
    };
}

function applyNearbySuccess(token, location, list) {
    if (!isCurrentRequest(token)) return false;
    state.pendingRequest = null;
    const candidates = normalizeNearbyList(list);
    state.nearby = {
        status: 'ready',
        location: normalizeLocation(location),
        candidates,
        message: candidates.length ? '' : '周围未找到餐厅，请换个位置',
        error: ''
    };
    return true;
}

function applyNearbyFailure(token, location, message) {
    if (!isCurrentRequest(token)) return false;
    state.pendingRequest = null;
    state.nearby = {
        status: 'error',
        location: normalizeLocation(location),
        candidates: [],
        message: '',
        error: message || '网络异常，请重试'
    };
    return true;
}

function getActiveCandidates(sourceKey) {
    const source = sourceKey || state.source;
    if (source === 'food') return getFoodCandidates();
    if (source === 'nearby') {
        return state.nearby.status === 'ready' ? state.nearby.candidates : [];
    }
    if (source === 'custom') {
        return state.customItems
            .filter(item => !state.customExcluded.includes(item.id))
            .map(item => ({
                id: item.id,
                source: 'custom',
                name: item.name,
                title: item.name,
                type: '自定义',
                address: '',
                distance: ''
            }));
    }
    return [];
}

module.exports = {
    SOURCES,
    reset,
    getState,
    getSource,
    setSource,
    ensureSource,
    getRadius,
    setRadius,
    ensureFoodCandidates,
    setFoodCandidates,
    getFoodCandidates,
    setCustomItems,
    getCustomItems,
    getCustomExcluded,
    setCustomExcluded,
    pruneCustomExcluded,
    getNearby,
    clearNearby,
    setReusedFromHome,
    consumeReusedFromHome,
    beginRequest,
    isCurrentRequest,
    cancelRequest,
    normalizeNearbyList,
    applyNearbySuccess,
    applyNearbyFailure,
    getActiveCandidates
};
