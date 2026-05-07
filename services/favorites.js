// services/favorites.js
// Favorites service to manage favorite recipes

class FavoritesService {
    constructor() {
        this.storageKey = 'favorites';
        this.items = [];
        this.loadFromStorage();
    }

    /**
     * Load favorites from storage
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
     * Save favorites to storage
     */
    saveToStorage() {
        try {
            wx.setStorageSync(this.storageKey, this.items);
        } catch (e) {
        }
    }

    /**
     * Get all favorite recipes
     */
    getItems() {
        return this.items;
    }

    /**
     * Check if recipe is favorited
     * @param {string} recipeName - Recipe name
     */
    isFavorite(recipeName) {
        return this.items.some(item => item.name === recipeName);
    }

    /**
     * Add recipe to favorites
     * @param {object} recipe - Recipe object with name, title, tags, etc.
     */
    addFavorite(recipe) {
        if (this.isFavorite(recipe.name || recipe.title)) {
            return false; // Already favorited
        }

        this.items.unshift({
            name: recipe.name || recipe.title,
            title: recipe.title,
            tags: recipe.tags || [],
            calories: recipe.calories,
            time: recipe.time,
            addedAt: Date.now()
        });

        this.saveToStorage();
        return true;
    }

    /**
     * Remove recipe from favorites
     * @param {string} recipeName - Recipe name
     */
    removeFavorite(recipeName) {
        const initialLength = this.items.length;
        this.items = this.items.filter(item => item.name !== recipeName);

        if (this.items.length < initialLength) {
            this.saveToStorage();
            return true;
        }
        return false;
    }

    /**
     * Toggle favorite status
     * @param {object} recipe - Recipe object
     */
    toggleFavorite(recipe) {
        const recipeName = recipe.name || recipe.title;
        if (this.isFavorite(recipeName)) {
            return this.removeFavorite(recipeName);
        } else {
            return this.addFavorite(recipe);
        }
    }

    /**
     * Get count of favorites
     */
    getCount() {
        return this.items.length;
    }

    /**
     * Clear all favorites
     */
    clearAll() {
        this.items = [];
        this.saveToStorage();
    }
}

module.exports = new FavoritesService();
