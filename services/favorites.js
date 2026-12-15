// services/favorites.js
// Favorites service to manage favorite recipes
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
            if (data === undefined || data === null || data === '') {
                this.items = [];
                return true;
            }
            if (!Array.isArray(data)) {
                console.warn('收藏数据格式异常，已忽略');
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
            console.warn('收藏读取失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    persist(items) {
        try {
            wx.setStorageSync(this.storageKey, items);
            this.items = items;
            return true;
        } catch (e) {
            console.warn('收藏保存失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    /**
     * Save favorites to storage
     */
    saveToStorage() {
        return this.persist(this.items);
    }

    /**
     * Get all favorite recipes
     */
    getItems() {
        return Array.isArray(this.items) ? this.items : [];
    }

    /**
     * Check if recipe is favorited
     * Accepts recipe object or name/id string.
     */
    isFavorite(recipe) {
        return this.getItems().some(item => matchesIdentifier(item, recipe));
    }

    /**
     * Add recipe to favorites
     * @param {object} recipe - Recipe object with id, name, title, tags, etc.
     */
    addFavorite(recipe) {
        if (this.isFavorite(recipe)) {
            return false; // Already favorited
        }

        const next = [{
            id: recipe.id || '',
            name: recipe.name || recipe.title,
            title: recipe.title || recipe.name,
            tags: recipe.tags || [],
            calories: recipe.calories,
            time: recipe.time,
            addedAt: Date.now()
        }].concat(this.getItems());
        return this.persist(next);
    }

    /**
     * Remove recipe from favorites
     * Accepts recipe object or name/id string.
     */
    removeFavorite(recipe) {
        const current = this.getItems();
        const next = current.filter(item => !matchesIdentifier(item, recipe));
        if (next.length === current.length) return false;
        return this.persist(next);
    }

    restoreFavorite(item) {
        if (!item || typeof item !== 'object') return false;
        const next = [item].concat(this.getItems().filter(existing => !matchesIdentifier(existing, item)));
        return this.persist(next);
    }

    /**
     * Toggle favorite status
     * @param {object} recipe - Recipe object
     */
    toggleFavorite(recipe) {
        if (this.isFavorite(recipe)) {
            return this.removeFavorite(recipe);
        }
        return this.addFavorite(recipe);
    }

    /**
     * Get count of favorites
     */
    getCount() {
        return this.getItems().length;
    }

    /**
     * Clear all favorites
     */
    clearAll() {
        return this.persist([]);
    }
}

module.exports = new FavoritesService();
