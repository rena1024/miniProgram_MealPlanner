// services/cooked.js
// Cooked recipes service to track cooking history
// 判定来源：历史 cooked 数据 + 首页在家点「就吃这个」 + 详情页上传成品照（一次性回填旧来源）。
const { resolveRecipe } = require('./recipe-resolver');

const RECENT_DISH_KEY = 'recentTriedDishes';
const DISH_PHOTO_KEY = 'dishPhotos';
const BACKFILL_FLAG_KEY = 'cookedBackfillV1';

function matchesIdentifier(item, identifier) {
    if (!item || !identifier) return false;
    if (typeof identifier === 'object') {
        return (identifier.id && item.id === identifier.id) ||
            (identifier.name && item.name === identifier.name) ||
            (identifier.title && (item.name === identifier.title || item.title === identifier.title));
    }
    return item.id === identifier || item.name === identifier || item.title === identifier;
}

function entryFromRecipe(recipe, cookedAt) {
    if (!recipe || typeof recipe !== 'object') return null;
    const name = String(recipe.name || recipe.title || '').trim();
    if (!name) return null;
    const tags = Array.isArray(recipe.tags)
        ? recipe.tags.slice()
        : [recipe.category, recipe.cuisine].filter((tag, index, list) => tag && list.indexOf(tag) === index);
    const timestamp = Number(cookedAt);
    return {
        id: recipe.id || '',
        name,
        title: recipe.title || name,
        tags,
        calories: recipe.calories,
        time: recipe.time,
        cookedAt: Number.isFinite(timestamp) && timestamp > 0 ? timestamp : 0,
        count: 1
    };
}

class CookedService {
    constructor() {
        this.storageKey = 'cooked';
        this.items = [];
        this.loadFromStorage();
    }

    readStorage(key) {
        try {
            if (typeof wx === 'undefined' || !wx || typeof wx.getStorageSync !== 'function') {
                return { ok: false, value: undefined };
            }
            return { ok: true, value: wx.getStorageSync(key) };
        } catch (e) {
            console.warn('做过记录来源读取失败', key, e && (e.message || e.errMsg));
            return { ok: false, value: undefined };
        }
    }

    writeStorage(key, value) {
        try {
            if (typeof wx === 'undefined' || !wx || typeof wx.setStorageSync !== 'function') return false;
            wx.setStorageSync(key, value);
            return true;
        } catch (e) {
            console.warn('做过记录来源保存失败', key, e && (e.message || e.errMsg));
            return false;
        }
    }

    /**
     * Load cooked recipes from storage
     */
    loadFromStorage() {
        try {
            const data = wx.getStorageSync(this.storageKey);
            if (data === undefined || data === null || data === '') {
                this.items = [];
            } else if (!Array.isArray(data)) {
                console.warn('做过记录数据格式异常，已忽略');
                return false;
            } else {
                this.items = data.filter(item => item && typeof item === 'object').map(item => {
                    if (!item.id && item.name) {
                        const resolved = resolveRecipe({ name: item.name });
                        if (resolved.status === 'found') return { ...item, id: resolved.recipe.id };
                    }
                    return item;
                });
            }
        } catch (e) {
            console.warn('做过记录读取失败', e && (e.message || e.errMsg));
            return false;
        }
        this.backfillFromSources();
        return true;
    }

    entryFromRecentDish(item) {
        if (!item || typeof item !== 'object') return null;
        const id = item.id ? String(item.id) : '';
        const name = String(item.name || item.title || '').trim();
        const chosenAt = Number(item.chosenAt);
        const cookedAt = Number.isFinite(chosenAt) && chosenAt > 0 ? chosenAt : 0;
        if (id) {
            const byId = resolveRecipe({ id });
            if (byId.status === 'found') return entryFromRecipe(byId.recipe, cookedAt);
        }
        if (!name) return null;
        const byName = resolveRecipe({ name });
        if (byName.status === 'found') return entryFromRecipe(byName.recipe, cookedAt);
        if (byName.status === 'ambiguous') return null;
        return { id, name, title: item.title || name, tags: [], cookedAt, count: 1 };
    }

    // 旧版本点「就吃这个」和上传成品照只写各自来源，未写 cooked；升级后只回填一次。
    // 用独立 version 标记防止用户删除记录后，下一次启动又从旧来源补回。
    backfillFromSources() {
        const flag = this.readStorage(BACKFILL_FLAG_KEY);
        if (!flag.ok) return false;
        if (flag.value === true) return true;

        const recent = this.readStorage(RECENT_DISH_KEY);
        const photos = this.readStorage(DISH_PHOTO_KEY);
        if (!recent.ok || !photos.ok) return false;

        const candidates = [];
        if (Array.isArray(recent.value)) {
            recent.value.forEach(item => {
                const entry = this.entryFromRecentDish(item);
                if (entry) candidates.push(entry);
            });
        }
        if (photos.value && typeof photos.value === 'object' && !Array.isArray(photos.value)) {
            Object.keys(photos.value).forEach(recipeId => {
                const record = photos.value[recipeId];
                if (!recipeId || !record || typeof record !== 'object') return;
                const resolved = resolveRecipe({ id: recipeId });
                if (resolved.status !== 'found') {
                    console.warn('成品照对应菜谱无法解析，跳过做过回填', recipeId);
                    return;
                }
                const entry = entryFromRecipe(resolved.recipe, record.savedAt);
                if (entry) candidates.push(entry);
            });
        }

        // 同一道菜多来源命中时只保留最近时间的一条；已有 cooked 记录保持原次数与时间。
        candidates.sort((a, b) => (b.cookedAt || 0) - (a.cookedAt || 0));
        const additions = [];
        candidates.forEach(candidate => {
            const exists = this.items.some(item => matchesIdentifier(item, candidate))
                || additions.some(item => matchesIdentifier(item, candidate));
            if (!exists) additions.push(candidate);
        });
        if (additions.length) {
            if (!this.persist(this.items.concat(additions))) return false;
        }
        if (!this.writeStorage(BACKFILL_FLAG_KEY, true)) {
            console.warn('做过历史回填标记保存失败，下次启动会重试');
        }
        return true;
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
     * Ensure recipe exists in cooked history and refresh its time without adding count.
     * Used when uploading or replacing a dish photo.
     */
    touchCooked(recipe) {
        if (!recipe || typeof recipe !== 'object') return false;
        const recipeName = recipe.name || recipe.title;
        if (!recipeName && !recipe.id) return false;
        const current = this.getItems();
        const existingIndex = current.findIndex(item => matchesIdentifier(item, recipe));
        if (existingIndex < 0) {
            const entry = entryFromRecipe(recipe, Date.now());
            if (!entry) return false;
            return this.persist([entry].concat(current));
        }
        const next = current.map((item, index) => index === existingIndex
            ? { ...item, id: item.id || recipe.id || '', cookedAt: Date.now() }
            : item);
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
