// pages/favorites/favorites.js
const favoritesService = require('../../services/favorites');
const recipeService = require('../../services/recipes');
const recipeContent = require('../../services/recipe-content');
const { analyzeStock, normalize } = require('../../services/ingredient-match');
const inventoryService = require('../../services/inventory');

function classify(item, stock, issues) {
    if (item.confirmReason) return 'confirm';
    const key = normalize(item.name);
    if (stock.has(key)) return 'have';
    const issue = issues.get(key);
    if (issue === 'unknownDate' || issue === 'unknownQuantity') return 'confirm';
    return 'missing';
}

Page({
    data: {
        favorites: [],
        query: '',
        filter: 'all',
        filters: [
            { key: 'all', label: '全部' },
            { key: 'quick', label: '15 分钟内' },
            { key: 'complete', label: '食材齐备' }
        ],
        totalCount: 0,
        banner: null
    },

    onShow() {
        this.loadFavorites();
    },

    loadFavorites(options = {}) {
        favoritesService.loadFromStorage();
        const rawItems = favoritesService.getItems();
        const { stock, issues } = analyzeStock(inventoryService.getItems());
        this.allItems = rawItems.map(item => {
            const rawName = item.name || item.title || '';
            const resolved = recipeService.resolveRecipe({ id: item.id, name: rawName });
            if (resolved.status !== 'found') {
                return {
                    key: 'legacy:' + (item.id || rawName),
                    id: item.id || '',
                    name: item.title || rawName,
                    rawName,
                    identifier: item.id || rawName,
                    rawItem: item,
                    invalid: true,
                    invalidReason: resolved.status === 'ambiguous'
                        ? '旧收藏同名菜谱无法唯一匹配'
                        : (typeof item.id === 'string' && item.id.startsWith('user/') ? '本地菜谱已删除' : '旧收藏未找到对应菜谱'),
                    timeText: '',
                    tags: [],
                    tagsText: '',
                    statusText: '需重新选择',
                    complete: false,
                    quick: false,
                    searchText: (item.title || rawName)
                };
            }
            const recipe = resolved.recipe;
            const items = recipeContent.ingredientItemsFor(recipe);
            const counts = { have: 0, missing: 0, confirm: 0 };
            items.forEach(food => { counts[classify(food, stock, issues)]++; });
            const statusText = counts.missing ? `缺 ${counts.missing} 样` : counts.confirm ? `需确认 ${counts.confirm} 样` : '食材齐备';
            return {
                key: recipe.id,
                id: recipe.id,
                name: recipe.title,
                rawName,
                identifier: { id: recipe.id, name: rawName },
                rawItem: item,
                invalid: false,
                time: recipe.time || 0,
                timeText: recipeContent.formatTime(recipe),
                tags: (recipe.tags || []).slice(0, 3),
                tagsText: (recipe.tags || []).slice(0, 3).join(' / '),
                statusText,
                complete: counts.missing === 0 && counts.confirm === 0,
                quick: recipe.time > 0 && recipe.time <= 15,
                searchText: [recipe.title, ...(recipe.tags || []), ...(recipe.ingredients || [])].join(' ')
            };
        });
        this.setData({
            totalCount: this.allItems.length,
            banner: options.keepBanner ? this.data.banner : null
        });
        this.applyFilter();
    },

    applyFilter() {
        const query = (this.data.query || '').trim().toLowerCase();
        const filter = this.data.filter;
        const favorites = (this.allItems || []).filter(item => {
            if (query && !item.searchText.toLowerCase().includes(query)) return false;
            if (filter === 'quick' && !item.quick) return false;
            if (filter === 'complete' && !item.complete) return false;
            return true;
        });
        this.setData({ favorites });
    },

    onSearchInput(e) {
        this.setData({ query: e.detail.value });
        this.applyFilter();
    },

    onFilterTap(e) {
        this.setData({ filter: e.currentTarget.dataset.filter });
        this.applyFilter();
    },

    onRecipeTap(e) {
        const { id, name, invalid } = e.currentTarget.dataset;
        if (invalid === '1' || invalid === true) {
            const localDeleted = typeof id === 'string' && id.startsWith('user/');
            wx.showModal({
                title: localDeleted ? '本地菜谱已删除' : '旧收藏无法唯一匹配',
                content: localDeleted
                    ? '这道菜只保存在本机，删除后无法再打开做法；可以从收藏移除这条记录。'
                    : '旧记录已保留原文，不强行关联到某一道菜；可以重新选择菜谱或移除这条记录。',
                showCancel: false,
                confirmText: '知道了'
            });
            return;
        }
        const query = [id ? 'id=' + encodeURIComponent(id) : '', name ? 'name=' + encodeURIComponent(name) : '']
            .filter(Boolean).join('&');
        if (query) wx.navigateTo({ url: '/pages/recipe-detail/index?' + query });
    },

    onRemoveFavorite(e) {
        const key = e.currentTarget.dataset.key;
        const item = (this.allItems || []).find(entry => entry.key === key);
        if (!item) return;
        const saved = favoritesService.removeFavorite(item.identifier);
        if (!saved) {
            wx.showToast({ title: '移除失败，请重试', icon: 'none' });
            return;
        }
        this.lastRemoved = item.rawItem;
        this.setData({
            banner: {
                type: 'info',
                text: `已取消收藏「${item.name}」`,
                undo: true
            }
        });
        this.loadFavorites({ keepBanner: true });
    },

    onUndoRemove() {
        if (!this.lastRemoved) return;
        const saved = favoritesService.restoreFavorite(this.lastRemoved);
        if (!saved) {
            wx.showToast({ title: '恢复失败，请重试', icon: 'none' });
            return;
        }
        this.lastRemoved = null;
        this.loadFavorites();
    },

    clearBanner() {
        this.lastRemoved = null;
        this.setData({ banner: null });
    }
});
