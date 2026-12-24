// pages/my/my.js
const favoritesService = require('../../services/favorites');
const cookedService = require('../../services/cooked');
const shoppingListService = require('../../services/shopping-list');
const preferencesService = require('../../services/preferences');
const storeFavorites = require('../../services/store-favorites');
const userRecipesService = require('../../services/user-recipes');

const DEFAULT_AVATAR = '/assets/home/logo.png';
const DEFAULT_PREF_DESC = '口味偏好、今天不想吃与不喜欢';

function normalizeAvatar(avatarUrl) {
    const value = typeof avatarUrl === 'string' ? avatarUrl.trim() : '';
    if (!value || value === '🐶') return DEFAULT_AVATAR;
    return value;
}

// chooseAvatar 返回的是临时文件路径，重启或系统清理后会失效，需复制到本机用户数据目录再保存。
function saveAvatarFile(tempFilePath) {
    return new Promise(resolve => {
        try {
            const fm = typeof wx.getFileSystemManager === 'function' ? wx.getFileSystemManager() : null;
            const onSuccess = res => {
                const savedFilePath = res && (res.savedFilePath || res.path);
                resolve(savedFilePath ? { ok: true, savedFilePath } : { ok: false });
            };
            const onFail = err => {
                console.warn('头像文件保存失败', err && (err.errMsg || err.message));
                resolve({ ok: false });
            };
            if (fm && typeof fm.saveFile === 'function') {
                fm.saveFile({ tempFilePath, success: onSuccess, fail: onFail });
                return;
            }
            if (typeof wx.saveFile === 'function') {
                wx.saveFile({ tempFilePath, success: onSuccess, fail: onFail });
                return;
            }
            resolve({ ok: false });
        } catch (err) {
            console.warn('头像文件保存失败', err && (err.message || err.errMsg));
            resolve({ ok: false });
        }
    });
}

function removeAvatarFile(filePath) {
    if (!filePath || filePath === DEFAULT_AVATAR) return;
    try {
        const fm = typeof wx.getFileSystemManager === 'function' ? wx.getFileSystemManager() : null;
        if (fm && typeof fm.unlink === 'function') {
            fm.unlink({
                filePath,
                fail: err => console.warn('旧头像文件清理失败', err && (err.errMsg || err.message))
            });
            return;
        }
        if (typeof wx.removeSavedFile === 'function') {
            wx.removeSavedFile({
                filePath,
                fail: err => console.warn('旧头像文件清理失败', err && (err.errMsg || err.message))
            });
        }
    } catch (err) {
        console.warn('旧头像文件清理失败', err && (err.message || err.errMsg));
    }
}

function buildMenuItems(shoppingCount, purchasedCount, prefDesc, storeFavoriteCount, userRecipeCount = 0, favoriteCount = 0, cookedCount = 0) {
    const shoppingDesc = purchasedCount
        ? `待购 ${shoppingCount} 样 · 已购待处理 ${purchasedCount} 项`
        : `待购 ${shoppingCount} 样`;
    return [
        {
            icon: '❤️',
            title: '我的收藏',
            desc: favoriteCount ? `已收藏 ${favoriteCount} 道菜谱` : '查看收藏的菜谱',
            type: 'favorites'
        },
        {
            icon: '🏪',
            title: '我收藏的店',
            desc: storeFavoriteCount ? `已收藏 ${storeFavoriteCount} 家门店` : '查看收藏的门店',
            type: 'storeFavorites'
        },
        {
            icon: '🍳',
            title: '做过的菜',
            desc: cookedCount ? `已做过 ${cookedCount} 道菜谱` : '查看烹饪历史',
            type: 'cooked'
        },
        {
            icon: '🛒',
            title: '购物清单',
            desc: shoppingDesc,
            type: 'shopping'
        },
        {
            icon: '🍽️',
            title: '我的偏好',
            desc: prefDesc || DEFAULT_PREF_DESC,
            type: 'preferences'
        },
        {
            icon: '🥚',
            title: '我的菜谱',
            desc: userRecipeCount ? `我的专属菜单 · 已建 ${userRecipeCount} 道` : '我的专属菜单 · 仅本机',
            type: 'myRecipes'
        },
        {
            icon: '⚙️',
            title: '设置',
            desc: '应用设置',
            type: 'settings'
        }
    ];
}

function describePreferences() {
    try {
        const { preferences } = preferencesService.readPreferences();
        const prefCount = preferences.cuisines.length + preferences.styles.length;
        const excludedCount = preferences.todaySkips.length + preferences.dislikes.length;
        if (!prefCount && !excludedCount) return DEFAULT_PREF_DESC;
        const parts = [];
        if (prefCount) parts.push(`已选 ${prefCount} 项偏好`);
        if (excludedCount) parts.push(`排除 ${excludedCount} 道菜`);
        return parts.join(' · ');
    } catch (err) {
        console.warn('偏好摘要读取失败', err && (err.message || err.errMsg));
        return DEFAULT_PREF_DESC;
    }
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
        this.avatarSeq = 0;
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
        const chosen = normalizeAvatar(e && e.detail && e.detail.avatarUrl);
        if (chosen === DEFAULT_AVATAR) return;
        const previous = this.data.userInfo.avatarUrl;
        const userInfo = { ...this.data.userInfo, avatarUrl: chosen };
        this.setData({ userInfo });
        const seq = (this.avatarSeq || 0) + 1;
        this.avatarSeq = seq;
        this.persistChosenAvatar(chosen, previous, seq);
    },

    async persistChosenAvatar(tempPath, previous, seq) {
        const saved = await saveAvatarFile(tempPath);
        if (!saved.ok) {
            if (seq !== this.avatarSeq) return;
            // 文件未持久化时仍让本次会话显示所选头像，重启后若路径失效由 onAvatarError 回退默认头像。
            wx.showToast({ title: '头像保存失败，仅本次生效', icon: 'none' });
            this.saveUserInfo({ ...this.data.userInfo, avatarUrl: tempPath }, '头像保存失败');
            return;
        }
        if (seq !== this.avatarSeq) {
            removeAvatarFile(saved.savedFilePath);
            return;
        }
        const userInfo = { ...this.data.userInfo, avatarUrl: saved.savedFilePath };
        this.setData({ userInfo });
        this.saveUserInfo(userInfo, '头像保存失败');
        if (previous && previous !== DEFAULT_AVATAR && previous !== tempPath && previous !== saved.savedFilePath) {
            removeAvatarFile(previous);
        }
    },

    onAvatarError() {
        const current = this.data.userInfo && this.data.userInfo.avatarUrl;
        if (!current || current === DEFAULT_AVATAR) {
            console.warn('默认头像加载失败');
            return;
        }
        console.warn('头像加载失败，已回退默认头像', current);
        const userInfo = { ...this.data.userInfo, avatarUrl: DEFAULT_AVATAR };
        this.setData({ userInfo });
        this.saveUserInfo(userInfo, '头像回退保存失败');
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
            storeFavorites.loadFromStorage();
            const storeFavoriteCount = storeFavorites.getCount();
            let userRecipeCount = 0;
            try {
                userRecipeCount = userRecipesService.getCount();
            } catch (err) {
                userRecipeCount = 0;
            }

            this.setData({
                favoriteCount,
                cookedCount,
                shoppingCount,
                menuItems: buildMenuItems(shoppingCount, purchasedCount, describePreferences(), storeFavoriteCount, userRecipeCount, favoriteCount, cookedCount)
            });
        } catch (e) {
            console.warn('我的页面数据读取失败', e && (e.message || e.errMsg));
            this.setData({
                favoriteCount: 0,
                cookedCount: 0,
                shoppingCount: 0,
                menuItems: buildMenuItems(0, 0, DEFAULT_PREF_DESC, 0)
            });
        }
    },

    onMenuTap(e) {
        const type = e.currentTarget.dataset.type;

        switch (type) {
            case 'favorites':
                this.goToFavorites();
                break;
            case 'storeFavorites':
                this.goToStoreFavorites();
                break;
            case 'cooked':
                this.goToCooked();
                break;
            case 'shopping':
                this.goToShopping();
                break;
            case 'preferences':
                this.goToPreferences();
                break;
            case 'myRecipes':
                this.goToMyRecipes();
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

    goToStoreFavorites() {
        wx.navigateTo({
            url: '/pages/store-favorites/index'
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

    goToPreferences() {
        wx.navigateTo({
            url: '/pages/preferences/index'
        });
    },

    goToMyRecipes() {
        wx.navigateTo({
            url: '/pages/my-recipes/index'
        });
    },

    goToSettings() {
        wx.navigateTo({
            url: '/pages/settings/index'
        });
    }
});
