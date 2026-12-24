// pages/preferences/index.js
const preferencesService = require('../../services/preferences');
const inventoryService = require('../../services/inventory');
const favoritesService = require('../../services/favorites');
const turntableSettings = require('../../services/turntable-settings');

function toast(title) {
    wx.showToast({ title, icon: 'none' });
}

Page({
    data: {
        cuisineOptions: [],
        styleOptions: [],
        todaySkips: [],
        dislikes: [],
        prefCount: 0,
        prefHint: '',
        saveError: '',
        canRetry: false,
        resetResult: null,
        resetVisible: false,
        resetError: '',
        resetTotal: 0
    },

    onLoad() {
        this.preferences = preferencesService.normalizePreferences(null);
        this.pendingAction = null;
    },

    onShow() {
        this.pendingAction = null;
        this.loadPreferences(true);
    },

    loadPreferences(showReadError) {
        const { preferences, error } = preferencesService.readPreferences();
        if (error && showReadError) {
            console.warn('偏好读取失败', error);
            toast('偏好读取失败，已使用默认值');
        }
        this.preferences = preferences;
        this.refreshView({
            saveError: '',
            canRetry: false,
            resetResult: null,
            resetVisible: false,
            resetError: ''
        });
    },

    refreshView(extra = {}) {
        const prefs = this.preferences || preferencesService.normalizePreferences(null);
        const prefCount = prefs.cuisines.length + prefs.styles.length;
        const selectedText = prefs.cuisines.concat(prefs.styles).join('、');
        this.setData({
            cuisineOptions: preferencesService.PREF_CUISINES.map(value => ({
                value,
                selected: prefs.cuisines.includes(value)
            })),
            styleOptions: preferencesService.PREF_STYLES.map(value => ({
                value,
                selected: prefs.styles.includes(value)
            })),
            todaySkips: prefs.todaySkips.map(item => ({ ...item })),
            dislikes: prefs.dislikes.map(item => ({ ...item })),
            prefCount,
            prefHint: prefCount
                ? '已选 ' + prefCount + ' 项：' + selectedText + '。只影响推荐顺序，换一道与下次揭晓生效。'
                : '已选 0 项；当前与未设置偏好时行为一致。',
            resetTotal: prefCount + prefs.todaySkips.length + prefs.dislikes.length,
            ...extra
        });
    },

    // 所有修改先写入存储，失败时保留上一次保存的偏好并保留可重试动作。
    applyMutation(buildNext, afterSuccess) {
        const attempt = isRetry => {
            const saved = preferencesService.savePreferences(buildNext());
            if (!saved.ok) {
                this.pendingAction = () => attempt(true);
                this.setData({
                    saveError: isRetry
                        ? '仍然保存失败，已保留上一次保存的设置；请再试一次。'
                        : '偏好保存失败，已保留上一次保存的设置；请重试。',
                    canRetry: true,
                    resetResult: null
                });
                if (!isRetry) toast('保存失败，已保留原设置');
                return false;
            }
            this.pendingAction = null;
            this.preferences = saved.preferences;
            this.setData({ saveError: '', canRetry: false, resetResult: null });
            if (typeof afterSuccess === 'function') afterSuccess();
            return true;
        };
        return attempt(false);
    },

    togglePref(e) {
        const kind = e.currentTarget.dataset.kind;
        const value = e.currentTarget.dataset.value;
        if (kind !== 'cuisines' && kind !== 'styles') return;
        this.applyMutation(
            () => kind === 'cuisines'
                ? preferencesService.toggleCuisine(this.preferences, value)
                : preferencesService.toggleStyle(this.preferences, value),
            () => this.refreshView()
        );
    },

    restoreTodaySkip(e) {
        const id = e.currentTarget.dataset.id;
        if (!id) return;
        this.applyMutation(
            () => preferencesService.restoreTodaySkip(this.preferences, id),
            () => {
                this.refreshView();
                toast('已恢复，今天可重新推荐');
            }
        );
    },

    restoreDislike(e) {
        const id = e.currentTarget.dataset.id;
        if (!id) return;
        this.applyMutation(
            () => preferencesService.restoreDislike(this.preferences, id),
            () => {
                this.refreshView();
                toast('已恢复，可重新推荐');
            }
        );
    },

    retrySave() {
        if (typeof this.pendingAction !== 'function') return;
        const retry = this.pendingAction;
        const ok = retry();
        if (ok) toast('保存成功');
    },

    openReset() {
        this.setData({
            resetVisible: true,
            resetError: '',
            resetTotal: preferencesService.countItems(this.preferences)
        });
    },

    closeReset() {
        this.setData({ resetVisible: false, resetError: '' });
    },

    stop() {},

    describeUnchanged() {
        const parts = [];
        try {
            parts.push('库存 ' + inventoryService.getItems().length + ' 样');
        } catch (err) {
            parts.push('库存');
        }
        try {
            favoritesService.loadFromStorage();
            parts.push('收藏 ' + favoritesService.getCount() + ' 道');
        } catch (err) {
            parts.push('收藏');
        }
        try {
            const history = wx.getStorageSync('recipeHistory');
            const count = Array.isArray(history)
                ? history.filter(item => item && typeof item === 'object').length
                : 0;
            parts.push('推荐记录 ' + count + ' 条');
        } catch (err) {
            parts.push('推荐记录');
        }
        try {
            const { settings } = turntableSettings.readSettings();
            parts.push('转盘设置「' + turntableSettings.getPawStyle(settings.pawStyle).label + '」');
        } catch (err) {
            parts.push('转盘设置');
        }
        return '未改动：' + parts.join('、') + '。';
    },

    confirmReset() {
        const prefs = this.preferences || preferencesService.normalizePreferences(null);
        const prefCount = prefs.cuisines.length + prefs.styles.length;
        const todayCount = prefs.todaySkips.length;
        const dislikeCount = prefs.dislikes.length;
        const cleared = prefCount + todayCount + dislikeCount;
        const saved = preferencesService.savePreferences(preferencesService.clearAll());
        if (!saved.ok) {
            console.warn('重置偏好保存失败', saved.error);
            this.setData({ resetError: '保存失败，偏好未改动；可重试或取消。' });
            return;
        }
        this.preferences = saved.preferences;
        this.pendingAction = null;
        const unchanged = this.describeUnchanged();
        this.setData({ saveError: '', canRetry: false, resetVisible: false, resetError: '' });
        this.refreshView({
            resetResult: {
                title: '已重置偏好：清除 ' + cleared + ' 项记录（口味偏好 ' + prefCount + ' 项、今天不想吃 ' + todayCount + ' 道、不喜欢 ' + dislikeCount + ' 道）',
                desc: unchanged
            }
        });
        toast('已重置偏好 · 其他数据未改动');
    }
});
