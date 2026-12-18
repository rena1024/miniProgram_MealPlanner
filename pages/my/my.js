// pages/my/my.js
const favoritesService = require('../../services/favorites');
const cookedService = require('../../services/cooked');
const shoppingListService = require('../../services/shopping-list');

const DEFAULT_AVATAR = '/assets/home/logo.png';

function normalizeAvatar(avatarUrl) {
    if (!avatarUrl || avatarUrl === '🐶') return DEFAULT_AVATAR;
    return avatarUrl;
}

function buildMenuItems(shoppingCount, purchasedCount) {
    const shoppingDesc = purchasedCount
        ? `待购 ${shoppingCount} 样 · 已购待处理 ${purchasedCount} 项`
        : `待购 ${shoppingCount} 样`;
    return [
        {
            icon: '❤️',
            title: '我的收藏',
            desc: '查看收藏的菜谱',
            type: 'favorites'
        },
        {
            icon: '🍳',
            title: '做过的菜',
            desc: '查看烹饪历史',
            type: 'cooked'
        },
        {
            icon: '🛒',
            title: '购物清单',
            desc: shoppingDesc,
            type: 'shopping'
        },
        {
            icon: '⚙️',
            title: '设置',
            desc: '应用设置',
            type: 'settings'
        }
    ];
}

Page({
    data: {
        top: 28,
        barHeight: 34,
        userInfo: {
            avatarUrl: DEFAULT_AVATAR,
            nickName: '美食爱好者'
        },
        favoriteCount: 0,
        cookedCount: 0,
        shoppingCount: 0,
        menuItems: buildMenuItems(0, 0)
    },

    onLoad() {
        if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
            const capsule = wx.getMenuButtonBoundingClientRect();
            if (capsule && capsule.height) this.setData({ top: capsule.top, barHeight: capsule.height });
        }
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (userInfo && typeof userInfo === 'object') {
                this.setData({
                    userInfo: {
                        ...this.data.userInfo,
                        ...userInfo,
                        nickName: userInfo.nickName !== undefined ? userInfo.nickName : this.data.userInfo.nickName,
                        avatarUrl: normalizeAvatar(userInfo.avatarUrl)
                    }
                });
            }
        } catch (err) {
            console.warn('用户资料读取失败', err && (err.message || err.errMsg));
        }
    },

    saveUserInfo(userInfo, failureTitle) {
        try {
            wx.setStorageSync('userInfo', userInfo);
        } catch (err) {
            console.warn('用户资料保存失败', err && (err.message || err.errMsg));
            wx.showToast({ title: failureTitle, icon: 'none' });
        }
    },

    onChooseAvatar(e) {
        const { avatarUrl } = e.detail;
        const userInfo = { ...this.data.userInfo, avatarUrl: normalizeAvatar(avatarUrl) };
        this.setData({ userInfo });
        this.saveUserInfo(userInfo, '头像保存失败');
    },

    onInputNickname(e) {
        const nickName = e.detail.value;
        const userInfo = { ...this.data.userInfo, nickName };
        this.setData({ userInfo });
        this.saveUserInfo(userInfo, '昵称保存失败');
    },

    onShow() {
        this.loadData();
    },

    loadData() {
        try {
            const favoriteCount = favoritesService.getCount();
            const cookedCount = cookedService.getCount();
            const shoppingCount = shoppingListService.getPendingCount();
            let purchasedCount = 0;
            try {
                purchasedCount = shoppingListService.getPurchasedCount();
            } catch (err) {
                purchasedCount = 0;
            }

            this.setData({
                favoriteCount,
                cookedCount,
                shoppingCount,
                menuItems: buildMenuItems(shoppingCount, purchasedCount)
            });
        } catch (e) {
            console.warn('我的页面数据读取失败', e && (e.message || e.errMsg));
            this.setData({
                favoriteCount: 0,
                cookedCount: 0,
                shoppingCount: 0,
                menuItems: buildMenuItems(0, 0)
            });
        }
    },

    onMenuTap(e) {
        const type = e.currentTarget.dataset.type;

        switch (type) {
            case 'favorites':
                this.goToFavorites();
                break;
            case 'cooked':
                this.goToCooked();
                break;
            case 'shopping':
                this.goToShopping();
                break;
            case 'settings':
                this.goToSettings();
                break;
        }
    },

    goToFavorites() {
        wx.navigateTo({
            url: '/pages/favorites/favorites'
        });
    },

    goToCooked() {
        wx.navigateTo({
            url: '/pages/cooked/cooked'
        });
    },

    goToShopping() {
        wx.navigateTo({
            url: '/pages/shopping/shopping'
        });
    },

    goToSettings() {
        wx.navigateTo({
            url: '/pages/settings/index'
        });
    }
});
