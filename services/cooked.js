// services/cooked.js
// Cooked recipes service to track cooking history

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
            this.items = data || [];
        } catch (e) {
            this.items = [];
        }
    }

    /**
     * Save cooked recipes to storage
     */
    saveToStorage() {
        try {
            wx.setStorageSync(this.storageKey, this.items);
        } catch (e) {
        }
    }

    /**
     * Get all cooked recipes
     */
    getItems() {
        return this.items;
    }

    /**
     * Check if recipe has been cooked
     * @param {string} recipeName - Recipe name
     */
    isCooked(recipeName) {
        return this.items.some(item => item.name === recipeName);
    }

    /**
     * Add recipe to cooked history
     * @param {object} recipe - Recipe object
     */
    addCooked(recipe) {
        const recipeName = recipe.name || recipe.title;

        // Check if already exists
        const existingIndex = this.items.findIndex(item => item.name === recipeName);

        if (existingIndex >= 0) {
            // Update the cooked date
            this.items[existingIndex].cookedAt = Date.now();
            this.items[existingIndex].count = (this.items[existingIndex].count || 1) + 1;
        } else {
            // Add new entry
            this.items.unshift({
                name: recipeName,
                title: recipe.title,
                tags: recipe.tags || [],
                calories: recipe.calories,
                time: recipe.time,
                cookedAt: Date.now(),
                count: 1
            });
        }

        this.saveToStorage();
        return true;
    }

    /**
     * Remove recipe from cooked history
     * @param {string} recipeName - Recipe name
     */
    removeCooked(recipeName) {
        const initialLength = this.items.length;
        this.items = this.items.filter(item => item.name !== recipeName);

        if (this.items.length < initialLength) {
            this.saveToStorage();
            return true;
        }
        return false;
    }

    /**
     * Toggle cooked status
     * @param {object} recipe - Recipe object
     */
    toggleCooked(recipe) {
        const recipeName = recipe.name || recipe.title;
        if (this.isCooked(recipeName)) {
            return this.removeCooked(recipeName);
        } else {
            return this.addCooked(recipe);
        }
    }

    /**
     * Get count of cooked recipes
     */
    getCount() {
        return this.items.length;
    }

    /**
     * Get total cooking count (sum of all counts)
     */
    getTotalCount() {
        return this.items.reduce((sum, item) => sum + (item.count || 1), 0);
    }

    /**
     * Clear all cooked history
     */
    clearAll() {
        this.items = [];
        this.saveToStorage();
    }
}

module.exports = new CookedService();
