// services/store-favorites.js
// 门店收藏单独存放，键按「来源:门店ID」区分，不与菜谱收藏 favorites 混用。
function normalizeRecord(item) {
    if (!item || typeof item !== 'object') return null;
    const source = typeof item.source === 'string' ? item.source.trim() : '';
    const storeId = item.storeId || item.id;
    const name = item.name || item.title;
    if (!source || !storeId || !name) return null;
    return {
        key: source + ':' + storeId,
        source,
        storeId: String(storeId),
        name,
        address: item.address || '',
        latitude: item.latitude,
        longitude: item.longitude,
        savedAt: item.savedAt || 0
    };
}

function keyFor(source, storeId) {
    return source + ':' + storeId;
}

class StoreFavoritesService {
    constructor() {
        this.storageKey = 'storeFavorites';
        this.items = [];
        if (typeof wx !== 'undefined' && wx && typeof wx.getStorageSync === 'function') {
            this.loadFromStorage();
        }
    }

    loadFromStorage() {
        try {
            const data = wx.getStorageSync(this.storageKey);
            if (data === undefined || data === null || data === '') {
                this.items = [];
                return true;
            }
            let list = [];
            if (Array.isArray(data)) {
                list = data;
            } else if (typeof data === 'object') {
                list = Object.keys(data).map(key => data[key]);
            } else {
                console.warn('门店收藏数据格式异常，已忽略');
                return false;
            }
            const seen = new Set();
            const items = [];
            list.forEach(entry => {
                const record = normalizeRecord(entry);
                if (!record || seen.has(record.key)) return;
                seen.add(record.key);
                items.push(record);
            });
            this.items = items;
            return true;
        } catch (err) {
            console.warn('门店收藏读取失败', err && (err.message || err.errMsg));
            return false;
        }
    }

    persist(items) {
        try {
            wx.setStorageSync(this.storageKey, items);
            this.items = items;
            return true;
        } catch (err) {
            console.warn('门店收藏保存失败', err && (err.message || err.errMsg));
            return false;
        }
    }

    getItems() {
        return Array.isArray(this.items) ? this.items : [];
    }

    getCount() {
        return this.getItems().length;
    }

    isFavorite(candidateOrSource, storeId) {
        const source = typeof candidateOrSource === 'string'
            ? candidateOrSource
            : candidateOrSource && candidateOrSource.source;
        const id = typeof candidateOrSource === 'string'
            ? storeId
            : candidateOrSource && (candidateOrSource.storeId || candidateOrSource.id);
        if (!source || !id) return false;
        return this.getItems().some(item => item.source === source && item.storeId === String(id));
    }

    addFavorite(candidate) {
        if (!candidate || typeof candidate !== 'object') return false;
        const source = candidate.source;
        const storeId = candidate.storeId || candidate.id;
        const name = candidate.name || candidate.title;
        if (source !== 'nearby' || !storeId || !name) return false;
        if (typeof candidate.latitude !== 'number' || !Number.isFinite(candidate.latitude) ||
            typeof candidate.longitude !== 'number' || !Number.isFinite(candidate.longitude)) {
            return false;
        }
        if (this.isFavorite(source, storeId)) return false;
        const record = {
            key: keyFor(source, String(storeId)),
            source,
            storeId: String(storeId),
            name,
            address: candidate.address || '',
            latitude: candidate.latitude,
            longitude: candidate.longitude,
            savedAt: Date.now()
        };
        return this.persist([record].concat(this.getItems()));
    }

    removeFavorite(candidateOrSource, storeId) {
        const source = typeof candidateOrSource === 'string'
            ? candidateOrSource
            : candidateOrSource && candidateOrSource.source;
        const id = typeof candidateOrSource === 'string'
            ? storeId
            : candidateOrSource && (candidateOrSource.storeId || candidateOrSource.id);
        if (!source || !id) return false;
        const current = this.getItems();
        const next = current.filter(item => !(item.source === source && item.storeId === String(id)));
        if (next.length === current.length) return false;
        return this.persist(next);
    }

    // 取消收藏后撤销：恢复原记录并保留原 savedAt，重复恢复不产生重复项。
    restoreFavorite(item) {
        if (!item || typeof item !== 'object') return false;
        const record = normalizeRecord(item);
        if (!record) return false;
        const next = [record].concat(this.getItems().filter(existing => existing.key !== record.key));
        return this.persist(next);
    }

    toggleFavorite(candidate) {
        if (candidate && candidate.source && (candidate.storeId || candidate.id)) {
            if (this.isFavorite(candidate.source, candidate.storeId || candidate.id)) {
                return this.removeFavorite(candidate);
            }
            return this.addFavorite(candidate);
        }
        return false;
    }

    clearAll() {
        return this.persist([]);
    }
}

const service = new StoreFavoritesService();
service.keyFor = keyFor;
service.storageKey = 'storeFavorites';

module.exports = service;
module.exports.keyFor = keyFor;
