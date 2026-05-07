const { generateId } = require('../utils/util');

const STORAGE_KEY = 'inventory_data';

class InventoryService {
    constructor() {
        this.items = wx.getStorageSync(STORAGE_KEY) || [];
    }

    save() {
        wx.setStorageSync(STORAGE_KEY, this.items);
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
        this.items.push(newItem);
        this.save();
        return newItem;
    }

    /**
     * Remove an item by ID
     * @param {string} id 
     */
    removeItem(id) {
        this.items = this.items.filter(item => item.id !== id);
        this.save();
    }

    /**
     * Update an item
     * @param {string} id 
     * @param {Object} updates 
     */
    updateItem(id, updates) {
        const index = this.items.findIndex(item => item.id === id);
        if (index > -1) {
            this.items[index] = { ...this.items[index], ...updates };
            this.save();
            return true;
        }
        return false;
    }

    /**
     * Get all items, optionally filtered by location
     * @param {string} [location] 
     */
    getItems(location) {
        if (location) {
            return this.items.filter(item => item.location === location);
        }
        return this.items;
    }

    /**
     * Get items expiring within the next N days (excluding today)
     * @param {number} days - Number of days threshold
     */
    getExpiringItems(days = 3) {
        const now = new Date();
        now.setHours(0, 0, 0, 0); // Set to start of today
        const todayMidnight = now.getTime();

        const threshold = new Date(now);
        threshold.setDate(threshold.getDate() + days);
        const thresholdTime = threshold.getTime();

        return this.items.filter(item => {
            const itemExpireDate = new Date(item.expireDate);
            itemExpireDate.setHours(0, 0, 0, 0); // Normalize to start of day
            const itemTime = itemExpireDate.getTime();

            return itemTime >= todayMidnight && itemTime <= thresholdTime;
        });
    }

    /**
     * Get items that have already expired (before today)
     */
    getExpiredItems() {
        const now = new Date();
        now.setHours(0, 0, 0, 0); // Set to start of today
        const todayMidnight = now.getTime();

        // Only items that expired BEFORE today (not including today)
        return this.items.filter(item => {
            const itemExpireDate = new Date(item.expireDate);
            itemExpireDate.setHours(0, 0, 0, 0); // Normalize to start of day
            return itemExpireDate.getTime() < todayMidnight;
        });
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
