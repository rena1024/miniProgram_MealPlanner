// pages/favorites/favorites.js
const favoritesService = require('../../services/favorites');

Page({
    data: {
        favorites: []
    },

    onShow() {
        this.loadFavorites();
    },

    loadFavorites() {
        const favorites = favoritesService.getItems().map(item => ({
            ...item,
            x: 0 // Initialize swipe position
        }));
        this.setData({ favorites });
    },

    onMovableChange(e) {
        // Track the swipe position
        const index = e.currentTarget.dataset.index;
        const x = e.detail.x;
        this.setData({
            [`favorites[${index}].x`]: x
        });
    },

    onMovableTouchEnd(e) {
        const index = e.currentTarget.dataset.index;
        const x = e.detail.x;

        // Snap to delete position or reset
        if (x < -70) {
            this.setData({
                [`favorites[${index}].x`]: -140
            });
        } else {
            this.setData({
                [`favorites[${index}].x`]: 0
            });
        }
    },

    onRecipeTap(e) {
        const name = e.currentTarget.dataset.name;
        wx.navigateTo({
            url: `/pages/recipe-detail/index?name=${encodeURIComponent(name)}`
        });
    },

    onDeleteTap(e) {
        const name = e.currentTarget.dataset.name;

        wx.showModal({
            title: '确认删除',
            content: '确定要从收藏中移除这个菜谱吗？',
            success: (res) => {
                if (res.confirm) {
                    favoritesService.removeFavorite(name);
                    this.loadFavorites();
                    wx.showToast({
                        title: '已移除',
                        icon: 'success'
                    });
                }
            }
        });
    }
})
