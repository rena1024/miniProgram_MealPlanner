// services/shopping-list.js
// Shopping list service to manage missing ingredients

class ShoppingListService {
    constructor() {
        this.storageKey = 'shoppingList';
        this.items = [];
        this.loadFromStorage();
    }

    /**
     * Load shopping list from storage
     */
    loadFromStorage() {
        try {
            const data = wx.getStorageSync(this.storageKey);
            if (data === undefined || data === null || data === '') {
                this.items = [];
                return true;
            }
            if (!Array.isArray(data)) {
                console.warn('购物清单数据格式异常，已忽略');
                return false;
            }
            this.items = data.filter(item => item && typeof item === 'object');
            return true;
        } catch (e) {
            console.warn('购物清单读取失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    persist(items) {
        try {
            wx.setStorageSync(this.storageKey, items);
            this.items = items;
            return true;
        } catch (e) {
            console.warn('购物清单保存失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    /**
     * Save shopping list to storage
     */
    saveToStorage() {
        return this.persist(this.items);
    }

    /**
     * Get all items in shopping list
     * Reloads from storage to ensure fresh data
     */
    getItems() {
        this.loadFromStorage();
        return Array.isArray(this.items) ? this.items : [];
    }

    /**
     * Add item to shopping list
     * @param {string} name - Item name
     * @param {string} recipeName - Recipe name (optional)
     */
    addItem(name, recipeName = '') {
        const existingIndex = this.items.findIndex(item => item.name === name);
        let next;
        if (existingIndex >= 0) {
            next = this.items.map((item, index) => {
                if (index !== existingIndex) return item;
                const recipes = Array.isArray(item.recipes) ? item.recipes.slice() : [];
                if (recipeName && recipeName.trim() && !recipes.includes(recipeName)) {
                    recipes.push(recipeName);
                }
                return { ...item, recipes, updatedAt: Date.now() };
            });
        } else {
            const validRecipeName = recipeName && recipeName.trim();
            next = this.items.concat({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                name,
                recipes: validRecipeName ? [validRecipeName] : [],
                checked: false,
                addedAt: Date.now(),
                updatedAt: Date.now()
            });
        }
        return this.persist(next);
    }

    /**
     * Add multiple items at once.
     * items can be strings or { name, amount, unit } objects.
     * Returns { ok, added, merged, failed } and writes once to keep failure atomic.
     */
    addItems(items, recipeName = '') {
        const list = (Array.isArray(items) ? items : []).map(item =>
            typeof item === 'string' ? { name: item } : item
        ).filter(item => item && item.name);
        if (!list.length) return { ok: true, added: 0, merged: 0, failed: 0 };

        this.loadFromStorage();
        const next = this.getItems().slice();
        let added = 0;
        let merged = 0;

        list.forEach(entry => {
            const name = entry.name;
            const existingIndex = next.findIndex(item => item.name === name);
            if (existingIndex >= 0) {
                const item = next[existingIndex];
                const recipes = Array.isArray(item.recipes) ? item.recipes.slice() : [];
                if (recipeName && recipeName.trim() && !recipes.includes(recipeName)) {
                    recipes.push(recipeName);
                }
                next[existingIndex] = {
                    ...item,
                    recipes,
                    amount: item.amount || entry.amount || '',
                    unit: item.unit || entry.unit || '',
                    updatedAt: Date.now()
                };
                merged++;
            } else {
                const validRecipeName = recipeName && recipeName.trim();
                next.push({
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    name,
                    amount: entry.amount || '',
                    unit: entry.unit || '',
                    recipes: validRecipeName ? [validRecipeName] : [],
                    checked: false,
                    addedAt: Date.now(),
                    updatedAt: Date.now()
                });
                added++;
            }
        });

        const ok = this.persist(next);
        return {
            ok,
            added: ok ? added : 0,
            merged: ok ? merged : 0,
            failed: ok ? 0 : added + merged
        };
    }

    /**
     * Remove item from shopping list
     * @param {string} id - Item ID
     */
    removeItem(id) {
        const next = this.items.filter(item => item.id !== id);
        if (next.length === this.items.length) return true;
        return this.persist(next);
    }

    /**
     * Toggle item checked status
     * @param {string} id - Item ID
     */
    toggleChecked(id) {
        const index = this.items.findIndex(i => i.id === id);
        if (index === -1) return false;
        const next = this.items.map((item, i) => i === index
            ? { ...item, checked: !item.checked, updatedAt: Date.now() }
            : item);
        return this.persist(next);
    }

    /**
     * Clear all checked items
     */
    clearChecked() {
        const next = this.items.filter(item => !item.checked);
        return this.persist(next);
    }

    /**
     * Clear all items
     */
    clearAll() {
        return this.persist([]);
    }

    /**
     * Get count of items
     */
    getCount() {
        this.loadFromStorage();
        return Array.isArray(this.items) ? this.items.length : 0;
    }

    /**
     * Get count of unchecked items
     */
    getUncheckedCount() {
        this.loadFromStorage();
        return Array.isArray(this.items) ? this.items.filter(item => !item.checked).length : 0;
    }
}

module.exports = new ShoppingListService();
