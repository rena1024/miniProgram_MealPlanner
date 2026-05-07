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
            this.items = data || [];
        } catch (e) {
            this.items = [];
        }
    }

    /**
     * Save shopping list to storage
     */
    saveToStorage() {
        try {
            wx.setStorageSync(this.storageKey, this.items);
        } catch (e) {
        }
    }

    /**
     * Get all items in shopping list
     * Reloads from storage to ensure fresh data
     */
    getItems() {
        this.loadFromStorage(); // Reload from storage to get latest data
        return this.items;
    }

    /**
     * Add item to shopping list
     * @param {string} name - Item name
     * @param {string} recipeName - Recipe name (optional)
     */
    addItem(name, recipeName = '') {

        // Check if item already exists
        const existing = this.items.find(item => item.name === name);

        if (existing) {
            // Update recipe reference if provided and not empty
            if (recipeName && recipeName.trim() && !existing.recipes.includes(recipeName)) {
                existing.recipes.push(recipeName);
            }
            existing.updatedAt = Date.now();
        } else {
            // Add new item - ensure recipeName is valid
            const validRecipeName = recipeName && recipeName.trim();
            this.items.push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                name,
                recipes: validRecipeName ? [validRecipeName] : [],
                checked: false,
                addedAt: Date.now(),
                updatedAt: Date.now()
            });
        }

        this.saveToStorage();
    }

    /**
     * Add multiple items at once
     * @param {string[]} names - Array of item names
     * @param {string} recipeName - Recipe name (optional)
     */
    addItems(names, recipeName = '') {
        names.forEach(name => this.addItem(name, recipeName));
    }

    /**
     * Remove item from shopping list
     * @param {string} id - Item ID
     */
    removeItem(id) {
        this.items = this.items.filter(item => item.id !== id);
        this.saveToStorage();
    }

    /**
     * Toggle item checked status
     * @param {string} id - Item ID
     */
    toggleChecked(id) {
        const item = this.items.find(i => i.id === id);
        if (item) {
            item.checked = !item.checked;
            item.updatedAt = Date.now();
            this.saveToStorage();
        }
    }

    /**
     * Clear all checked items
     */
    clearChecked() {
        this.items = this.items.filter(item => !item.checked);
        this.saveToStorage();
    }

    /**
     * Clear all items
     */
    clearAll() {
        this.items = [];
        this.saveToStorage();
    }

    /**
     * Get count of items
     */
    getCount() {
        this.loadFromStorage(); // Reload from storage to get latest count
        return this.items.length;
    }

    /**
     * Get count of unchecked items
     */
    getUncheckedCount() {
        this.loadFromStorage(); // Reload from storage to get latest count
        return this.items.filter(item => !item.checked).length;
    }
}

module.exports = new ShoppingListService();
