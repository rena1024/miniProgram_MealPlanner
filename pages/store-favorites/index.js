// pages/store-favorites/index.js
const storeFavorites = require('../../services/store-favorites');

function toast(title) {
    wx.showToast({ title, icon: 'none' });
}

Page({
    data: {
        stores: [],
        totalCount: 0,
        banner: null
    },

    onLoad() {
        this.storesByKey = {};
        this.lastRemoved = null;
    },

    onShow() {
        this.loadStores();
    },

    loadStores(options = {}) {
        const loaded = storeFavorites.loadFromStorage();
        if (!loaded) console.warn('门店收藏读取失败');
        this.storesByKey = {};
        const list = storeFavorites.getItems()
            .slice()
            .sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0))
            .map(item => {
                this.storesByKey[item.key] = item;
                const address = typeof item.address === 'string' ? item.address.trim() : '';
                const hasLocation = typeof item.latitude === 'number' && Number.isFinite(item.latitude) &&
                    typeof item.longitude === 'number' && Number.isFinite(item.longitude);
                return {
                    key: item.key,
                    name: item.name,
                    addressText: address || '地址未提供',
                    hasLocation
                };
            });
        this.setData({
            stores: list,
            totalCount: list.length,
            banner: options.keepBanner ? this.data.banner : null
        });
    },

    openStoreLocation(e) {
        const key = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key;
        const item = this.storesByKey && this.storesByKey[key];
        if (!item || typeof item.latitude !== 'number' || !Number.isFinite(item.latitude) ||
            typeof item.longitude !== 'number' || !Number.isFinite(item.longitude)) {
            toast('该门店缺少位置信息，无法导航');
            return;
        }
        wx.openLocation({
            latitude: item.latitude,
            longitude: item.longitude,
            name: item.name || '',
            address: item.address || '',
            fail: () => toast('地图打开失败')
        });
    },

    removeStoreFavorite(e) {
        const key = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key;
        const item = this.storesByKey && this.storesByKey[key];
        if (!item) return;
        const saved = storeFavorites.removeFavorite(item.source, item.storeId);
        if (!saved) {
            toast('取消收藏失败，请重试');
            return;
        }
        this.lastRemoved = item;
        this.setData({
            banner: {
                type: 'info',
                text: `已取消收藏「${item.name}」`,
                undo: true
            }
        });
        this.loadStores({ keepBanner: true });
    },

    onUndoRemove() {
        if (!this.lastRemoved) return;
        const saved = storeFavorites.restoreFavorite(this.lastRemoved);
        if (!saved) {
            toast('恢复失败，请重试');
            return;
        }
        this.lastRemoved = null;
        this.loadStores();
    },

    clearBanner() {
        this.lastRemoved = null;
        this.setData({ banner: null });
    }
});
