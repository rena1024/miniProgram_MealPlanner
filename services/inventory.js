const { generateId } = require('../utils/util');
const { getItemState } = require('./ingredient-match');

const STORAGE_KEY = 'inventory_data';

class InventoryService {
    constructor() {
        this.items = [];
        this.loadItems();
    }

    loadItems() {
        try {
            const data = wx.getStorageSync(STORAGE_KEY);
            if (data === undefined || data === null || data === '') {
                this.items = [];
                return true;
            }
            if (!Array.isArray(data)) {
                console.warn('库存数据格式异常，已忽略');
                return false;
            }
            this.items = data.filter(item => item && typeof item === 'object');
            return true;
        } catch (err) {
            console.warn('库存读取失败', err && (err.message || err.errMsg));
            return false;
        }
    }

    persist(items) {
        try {
            wx.setStorageSync(STORAGE_KEY, items);
            this.items = items;
            return true;
        } catch (err) {
            console.warn('库存保存失败', err && (err.message || err.errMsg));
            return false;
        }
    }

    save() {
        return this.persist(this.items);
    }

    validateItem(item) {
        const errors = [];
        if (!item || !String(item.name || '').trim()) errors.push('名称不能为空');
        const presence = item && item.quantityMode === 'presence';
        if (!presence) {
            const quantity = Number(item && item.quantity);
            if (!Number.isFinite(quantity) || quantity <= 0) errors.push('数量需大于 0，或改为只记有无');
            if (!item || !item.unit) errors.push('请选择单位');
        }
        const expireDate = item && item.expireDate;
        if (!Number.isFinite(Number(expireDate))) errors.push('请选择有效日期');
        if (!item || !['fridge_cold', 'fridge_freeze', 'room'].includes(item.location)) {
            errors.push('请选择存放位置');
        }
        return errors;
    }

    /**
     * Validate and save a batch of inventory items.
     * Validation failures are returned per item; valid items share one storage write.
     */
    saveItems(items = []) {
        const list = Array.isArray(items) ? items : [];
        const failed = [];
        const prepared = [];
        list.forEach((item, index) => {
            const errors = this.validateItem(item);
            if (errors.length) {
                failed.push({ index, errors });
                return;
            }
            prepared.push({
                item,
                saved: {
                    id: generateId(),
                    addDate: Date.now(),
                    quantityMode: item.quantityMode === 'presence' ? 'presence' : 'exact',
                    ...item
                }
            });
        });
        if (!prepared.length) {
            return { ok: failed.length === 0, saved: [], failed };
        }
        const next = prepared.map(entry => entry.saved).concat(this.items);
        if (!this.persist(next)) {
            prepared.forEach(entry => {
                const index = list.indexOf(entry.item);
                failed.push({ index, errors: ['保存失败，请重试'] });
            });
            failed.sort((a, b) => a.index - b.index);
            return { ok: false, saved: [], failed };
        }
        failed.sort((a, b) => a.index - b.index);
        return { ok: failed.length === 0, saved: prepared.map(entry => entry.saved), failed };
    }

    /**
     * Add a new item
     * @param {Object} itemData 
     */
    addItem(itemData) {
        const newItem = {
            id: generateId(),
            addDate: Date.now(),
            ...itemData
        };
        return this.persist(this.items.concat(newItem)) ? newItem : null;
    }

    /**
     * Remove an item by ID
     * @param {string} id 
     */
    removeItem(id) {
        const next = this.items.filter(item => item.id !== id);
        if (next.length === this.items.length) return true;
        return this.persist(next);
    }

    /**
     * Update an item
     * @param {string} id 
     * @param {Object} updates 
     */
    updateItem(id, updates) {
        const index = this.items.findIndex(item => item.id === id);
        if (index === -1) return false;
        const next = this.items.map((item, i) => i === index ? { ...item, ...updates } : item);
        return this.persist(next);
    }

    /**
     * Get all items, optionally filtered by location
     * @param {string} [location] 
     */
    getItems(location) {
        const items = Array.isArray(this.items) ? this.items : [];
        if (location) {
            return items.filter(item => item.location === location);
        }
        return items;
    }

    /**
     * Get items expiring within the next N days (including today)
     * @param {number} days - Number of days threshold
     */
    getExpiringItems(days = 3) {
        const now = new Date();
        return this.getItems().filter(item => {
            const state = getItemState(item, now);
            return state.daysLeft !== null && state.daysLeft >= 0 && state.daysLeft <= days;
        });
    }

    /**
     * Get items that have already expired (before today)
     */
    getExpiredItems() {
        const now = new Date();
        return this.getItems().filter(item => getItemState(item, now).status === 'expired');
    }

    /**
     * Auto-detect shelf life based on name (Simple Mock)
     * @param {string} name 
     */
    autoDetectShelfLife(name) {
        if (name.includes('叶') || name.includes('菜')) return 3; // 3 days for leafy greens
        if (name.includes('奶')) return 7; // 7 days for milk
        if (name.includes('肉') && !name.includes('冻')) return 2; // 2 days for fresh meat
        if (name.includes('冻')) return 30; // 30 days for frozen
        return 7; // Default 7 days
    }
}

module.exports = new InventoryService();
