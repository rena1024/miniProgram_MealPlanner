// pages/shopping/shopping.js
const shoppingListService = require('../../services/shopping-list');

function amountText(item) {
    if (!item || item.amount === undefined || item.amount === null || item.amount === '') return '';
    return `${item.amount}${item.unit ? ' ' + item.unit : ''}`.trim();
}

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
        const items = rawItems.map(item => ({
            ...item,
            amountText: amountText(item),
            recipes: Array.isArray(item.recipes) ? item.recipes : []
        }));
        const uncheckedCount = shoppingListService.getUncheckedCount();
        this.setData({ items, uncheckedCount });
    },

    onToggleCheck(e) {
        const id = e.currentTarget.dataset.id;
        const saved = shoppingListService.toggleChecked(id);
        if (!saved) {
            wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        }
        this.loadItems();
    },

    onRemove(e) {
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '确定要删除这个食材吗？',
            success: (res) => {
                if (res.confirm) {
                    const saved = shoppingListService.removeItem(id);
                    this.loadItems();
                    wx.showToast(saved
                        ? { title: '已删除', icon: 'success' }
                        : { title: '删除失败，请重试', icon: 'none' });
                }
            }
        });
    },

    onClearChecked() {
        if (this.data.items.filter(item => item.checked).length === 0) {
            wx.showToast({ title: '没有已购买的食材', icon: 'none' });
            return;
        }
        wx.showModal({
            title: '清除已购买',
            content: '确定要清除所有已购买的食材吗？',
            success: (res) => {
                if (res.confirm) {
                    const saved = shoppingListService.clearChecked();
                    this.loadItems();
                    wx.showToast(saved
                        ? { title: '已清除', icon: 'success' }
                        : { title: '清除失败，请重试', icon: 'none' });
                }
            }
        });
    }
});
