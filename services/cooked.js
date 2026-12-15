// services/cooked.js
// Cooked recipes service to track cooking history
const { resolveRecipe } = require('./recipe-resolver');

function matchesIdentifier(item, identifier) {
    if (!item || !identifier) return false;
    if (typeof identifier === 'object') {
        return (identifier.id && item.id === identifier.id) ||
            (identifier.name && item.name === identifier.name) ||
            (identifier.title && (item.name === identifier.title || item.title === identifier.title));
    }
    return item.id === identifier || item.name === identifier || item.title === identifier;
}

class CookedService {
    constructor() {
        this.storageKey = 'cooked';
        this.items = [];
        this.loadFromStorage();
    }

    /**
     * Load cooked recipes from storage
     */
    loadFromStorage() {
        try {
            const data = wx.getStorageSync(this.storageKey);
            if (data === undefined || data === null || data === '') {
                this.items = [];
                return true;
            }
            if (!Array.isArray(data)) {
                console.warn('做过记录数据格式异常，已忽略');
                return false;
            }
            this.items = data.filter(item => item && typeof item === 'object').map(item => {
                if (!item.id && item.name) {
                    const resolved = resolveRecipe({ name: item.name });
                    if (resolved.status === 'found') return { ...item, id: resolved.recipe.id };
                }
                return item;
            });
            return true;
        } catch (e) {
            console.warn('做过记录读取失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    persist(items) {
        try {
            wx.setStorageSync(this.storageKey, items);
            this.items = items;
            return true;
        } catch (e) {
            console.warn('做过记录保存失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    /**
     * Save cooked recipes to storage
     */
    saveToStorage() {
        return this.persist(this.items);
    }

    /**
     * Get all cooked recipes
     */
    getItems() {
        return Array.isArray(this.items) ? this.items : [];
    }

    /**
     * Check if recipe has been cooked
     * Accepts recipe object or name/id string.
     */
    isCooked(recipe) {
        return this.getItems().some(item => matchesIdentifier(item, recipe));
    }

    /**
     * Add recipe to cooked history
     * @param {object} recipe - Recipe object
     */
    addCooked(recipe) {
        const recipeName = recipe.name || recipe.title;
        const current = this.getItems();
        const existingIndex = current.findIndex(item => matchesIdentifier(item, recipe));
        let next;
        if (existingIndex >= 0) {
            next = current.map((item, index) => index === existingIndex
                ? { ...item, id: item.id || recipe.id || '', cookedAt: Date.now(), count: (item.count || 1) + 1 }
                : item);
        } else {
            next = [{
                id: recipe.id || '',
                name: recipeName,
                title: recipe.title || recipeName,
                tags: recipe.tags || [],
                calories: recipe.calories,
                time: recipe.time,
                cookedAt: Date.now(),
                count: 1
            }].concat(current);
        }
        return this.persist(next);
    }

    /**
     * Remove recipe from cooked history
     */
    removeCooked(recipe) {
        const current = this.getItems();
        const next = current.filter(item => !matchesIdentifier(item, recipe));
        if (next.length === current.length) return false;
        return this.persist(next);
    }

    /**
     * Toggle cooked status
     * @param {object} recipe - Recipe object
     */
    toggleCooked(recipe) {
        if (this.isCooked(recipe)) {
            return this.removeCooked(recipe);
        }
        return this.addCooked(recipe);
    }

    /**
     * Get count of cooked recipes
     */
    getCount() {
        return this.getItems().length;
    }

    /**
     * Get total cooking count (sum of all counts)
     */
    getTotalCount() {
        return this.getItems().reduce((sum, item) => sum + (item.count || 1), 0);
    }

    /**
     * Clear all cooked history
     */
    clearAll() {
        return this.persist([]);
    }
}

module.exports = new CookedService();
