const userRecipesService = require('../../services/user-recipes');

function toast(title) {
    wx.showToast({ title, icon: 'none' });
}

function metaText(recipe) {
    const parts = [];
    if (recipe.cuisine) parts.push(recipe.cuisine);
    if (recipe.time > 0) {
        parts.push((recipe.timeEstimated ? '约 ' : '') + recipe.time + ' 分钟' + (recipe.timeEstimated ? '（预估）' : ''));
    }
    if (recipe.servings > 0) parts.push(recipe.servings + ' 人份');
    if (recipe.difficulty) parts.push('难度 ' + recipe.difficulty + '★');
    if (recipe.calories) parts.push(recipe.calories + ' 大卡');
    return parts.join(' · ');
}

Page({
    data: {
        recipes: [],
        readError: '',
        pending: null,
        pendingDeleting: false,
        deleteError: ''
    },

    onShow() {
        this.loadList();
    },

    loadList() {
        const { recipes, error } = userRecipesService.readStored();
        this.setData({
            readError: error || '',
            recipes: recipes.map(recipe => ({
                id: recipe.id,
                name: recipe.name,
                art: userRecipesService.CATEGORY_ART[recipe.category] || '🍽️',
                metaText: metaText(recipe),
                note: recipe.note || ''
            }))
        });
    },

    onAdd() {
        wx.navigateTo({ url: '/pages/recipe-edit/index' });
    },

    onView(e) {
        const id = e.currentTarget.dataset.id;
        if (!id) return;
        wx.navigateTo({ url: '/pages/recipe-detail/index?id=' + encodeURIComponent(id) });
    },

    onEdit(e) {
        const id = e.currentTarget.dataset.id;
        if (!id) return;
        wx.navigateTo({ url: '/pages/recipe-edit/index?id=' + encodeURIComponent(id) });
    },

    onAskDelete(e) {
        const id = e.currentTarget.dataset.id;
        const recipe = (this.data.recipes || []).find(item => item.id === id);
        if (!recipe) return;
        this.setData({
            pending: { id: recipe.id, name: recipe.name },
            pendingDeleting: false,
            deleteError: ''
        });
    },

    onCancelDelete() {
        if (this.data.pendingDeleting) return;
        this.setData({ pending: null, deleteError: '' });
    },

    onConfirmDelete() {
        const pending = this.data.pending;
        if (!pending || this.data.pendingDeleting) return;
        this.setData({ pendingDeleting: true, deleteError: '' });
        const result = userRecipesService.removeRecipe(pending.id);
        if (!result.ok) {
            this.setData({
                pendingDeleting: false,
                deleteError: result.storageError ? '删除失败：本机存储暂时不可用，请重试。' : (result.error || '删除失败，请重试。')
            });
            return;
        }
        this.setData({ pending: null, pendingDeleting: false, deleteError: '' });
        this.loadList();
        toast('已从本机删除');
    },

    stop() {}
});
