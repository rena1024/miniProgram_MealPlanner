// pages/cooked/cooked.js
const cookedService = require('../../services/cooked');

Page({
    data: {
        cooked: []
    },

    onShow() {
        this.loadCooked();
    },

    loadCooked() {
        const cooked = cookedService.getItems().map(item => ({
            ...item,
            tagsText: Array.isArray(item.tags) ? item.tags.filter(Boolean).join('·') : '',
            x: 0 // Initialize swipe position
        }));
        this.setData({ cooked });
    },

    onMovableChange(e) {
        // Track the swipe position
        const index = e.currentTarget.dataset.index;
        const x = e.detail.x;
        this.setData({
            [`cooked[${index}].x`]: x
        });
    },

    onMovableTouchEnd(e) {
        const index = e.currentTarget.dataset.index;
        const x = e.detail.x;

        // Snap to delete position or reset
        if (x < -70) {
            this.setData({
                [`cooked[${index}].x`]: -140
            });
        } else {
            this.setData({
                [`cooked[${index}].x`]: 0
            });
        }
    },

    onRecipeTap(e) {
        const { id, name } = e.currentTarget.dataset;
        const query = [
            typeof id === 'string' && id ? 'id=' + encodeURIComponent(id) : '',
            name ? 'name=' + encodeURIComponent(name) : ''
        ].filter(Boolean).join('&');
        if (!query) return;
        wx.navigateTo({
            url: `/pages/recipe-detail/index?${query}`
        });
    },

    onDeleteTap(e) {
        const name = e.currentTarget.dataset.name;

        wx.showModal({
            title: '确认删除',
            content: '确定要从做过的菜中移除这个菜谱吗？',
            success: (res) => {
                if (res.confirm) {
                    const saved = cookedService.removeCooked(name);
                    this.loadCooked();
                    wx.showToast(saved
                        ? { title: '已移除', icon: 'success' }
                        : { title: '移除失败，请重试', icon: 'none' });
                }
            }
        });
    },

    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) return '今天';
        if (days === 1) return '昨天';
        if (days < 7) return `${days}天前`;

        return `${date.getMonth() + 1}月${date.getDate()}日`;
    }
})
