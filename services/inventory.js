const { generateId } = require('../utils/util');
const { getItemState, normalize, parseDate } = require('./ingredient-match');

const STORAGE_KEY = 'inventory_data';

function dayKey(value) {
    const date = parseDate(value);
    if (!date) return '';
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function normalizedUnit(unit) {
    return String(unit || '').trim().toLowerCase();
}

function quantityModeOf(item) {
    return item && item.quantityMode === 'presence' ? 'presence' : 'exact';
}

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
     * 同一天添加的同名食材：名称（含别名归一）、位置、到期日、数量模式一致，
     * 且「具体数量」时单位一致，才合并数量；不同批次/单位/日期仍保留独立记录。
     */
    mergeable(existing, incoming, todayKey) {
        if (!existing || typeof existing !== 'object' || !incoming) return false;
        const existingKey = normalize(existing.name);
        if (!existingKey || existingKey !== normalize(incoming.name)) return false;
        if (dayKey(existing.addDate) !== todayKey) return false;
        if (dayKey(existing.expireDate) !== dayKey(incoming.expireDate)) return false;
        if ((existing.location || '') !== (incoming.location || '')) return false;
        const existingMode = quantityModeOf(existing);
        if (existingMode !== quantityModeOf(incoming)) return false;
        if (existingMode === 'presence') return true;
        const existingUnit = normalizedUnit(existing.unit);
        if (!existingUnit || existingUnit !== normalizedUnit(incoming.unit)) return false;
        const existingQuantity = Number(existing.quantity);
        const incomingQuantity = Number(incoming.quantity);
        return Number.isFinite(existingQuantity) && existingQuantity > 0
            && Number.isFinite(incomingQuantity) && incomingQuantity > 0;
    }

    mergeQuantity(existing, incoming) {
        if (quantityModeOf(existing) === 'presence') return { ...existing };
        return {
            ...existing,
            quantityMode: 'exact',
            quantity: Number(existing.quantity) + Number(incoming.quantity)
        };
    }

    /**
     * Validate and save a batch of inventory items.
     * Validation failures are returned per item; valid items share one storage write.
     * 默认保留独立批次（采购入库依赖批次号/操作号幂等）；手动录入传入 mergeSameDay 时合并当天同名同条件食材。
     */
    saveItems(items = [], options = {}) {
        const list = Array.isArray(items) ? items : [];
        const mergeSameDay = !!(options && options.mergeSameDay);
        const failed = [];
        const entries = [];
        const now = Date.now();
        const todayKey = mergeSameDay ? dayKey(now) : '';
        const working = mergeSameDay ? this.items.slice() : [];
        list.forEach((item, index) => {
            const errors = this.validateItem(item);
            if (errors.length) {
                failed.push({ index, errors });
                return;
            }
            if (mergeSameDay) {
                const incoming = {
                    ...item,
                    quantityMode: quantityModeOf(item)
                };
                const targetIndex = working.findIndex(existing => this.mergeable(existing, incoming, todayKey, now));
                if (targetIndex >= 0) {
                    working[targetIndex] = this.mergeQuantity(working[targetIndex], incoming);
                    entries.push({ index, workingIndex: targetIndex });
                    return;
                }
                working.push({
                    id: generateId(),
                    addDate: now,
                    quantityMode: quantityModeOf(item),
                    ...item
                });
                entries.push({ index, workingIndex: working.length - 1 });
                return;
            }
            entries.push({
                index,
                saved: {
                    id: generateId(),
                    addDate: now,
                    quantityMode: item.quantityMode === 'presence' ? 'presence' : 'exact',
                    ...item
                }
            });
        });
        if (!entries.length) {
            return { ok: failed.length === 0, saved: [], failed };
        }
        const next = mergeSameDay ? working : entries.map(entry => entry.saved).concat(this.items);
        if (!this.persist(next)) {
            entries.forEach(entry => failed.push({ index: entry.index, errors: ['保存失败，请重试'] }));
            failed.sort((a, b) => a.index - b.index);
            return { ok: false, saved: [], failed };
        }
        failed.sort((a, b) => a.index - b.index);
        const saved = entries.map(entry => mergeSameDay ? working[entry.workingIndex] : entry.saved);
        return { ok: failed.length === 0, saved, failed };
    }

    /**
     * Add a new item, or merge into a same-day matching item when quantities are compatible.
     * @param {Object} itemData 
     */
    addItem(itemData) {
        if (itemData && typeof itemData === 'object') {
            const now = Date.now();
            const todayKey = dayKey(now);
            const incoming = { ...itemData, quantityMode: quantityModeOf(itemData) };
            const targetIndex = this.items.findIndex(existing => this.mergeable(existing, incoming, todayKey, now));
            if (targetIndex >= 0) {
                const next = this.items.map((item, index) => index === targetIndex ? this.mergeQuantity(item, incoming) : item);
                return this.persist(next) ? next[targetIndex] : null;
            }
        }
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
