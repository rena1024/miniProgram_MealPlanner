// pages/shopping/shopping.js
const shoppingListService = require('../../services/shopping-list');

Page({
    data: {
        items: [],
        uncheckedCount: 0
    },

    onShow() {
        this.loadItems();
    },

    loadItems() {
        const rawItems = shoppingListService.getItems();
        // Format items for display - WXML doesn't support .join() method
        const items = rawItems.map(item => ({
            ...item,
            recipesDisplay: item.recipes ? item.recipes.join(', ') : ''
        }));
        const uncheckedCount = shoppingListService.getUncheckedCount();
        this.setData({ items, uncheckedCount });
    },

    onToggleCheck(e) {
        const id = e.currentTarget.dataset.id;
        shoppingListService.toggleChecked(id);
        this.loadItems();
    },

    onRemove(e) {
        const id = e.currentTarget.dataset.id;

        wx.showModal({
            title: '确认删除',
            content: '确定要删除这个食材吗？',
            success: (res) => {
                if (res.confirm) {
                    shoppingListService.removeItem(id);
                    this.loadItems();
                    wx.showToast({
                        title: '已删除',
                        icon: 'success'
                    });
                }
            }
        });
    },

    onClearChecked() {
        if (this.data.items.filter(i => i.checked).length === 0) {
            wx.showToast({
                title: '没有已购买的食材',
                icon: 'none'
            });
            return;
        }

        wx.showModal({
            title: '清除已购买',
            content: '确定要清除所有已购买的食材吗？',
            success: (res) => {
                if (res.confirm) {
                    shoppingListService.clearChecked();
                    this.loadItems();
                    wx.showToast({
                        title: '已清除',
                        icon: 'success'
                    });
                }
            }
        });
    }
})
