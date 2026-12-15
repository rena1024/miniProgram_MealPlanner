// pages/settings/index.js
const turntableSettings = require('../../services/turntable-settings');

Page({
    data: {
        pawStyles: turntableSettings.PAW_STYLES,
        pawAllThumbs: turntableSettings.getPawRowStyles(),
        pawStyle: 'orange',
        radius: 2000,
        refreshThreshold: 3,
        historyLimit: 5,
        customListMode: false,
        customListText: '',
        customItemsCount: 0,
        placeholderText: `请输入选项，每行一个
例如：
麦当劳
肯德基
沙县小吃`
    },

    onLoad() {
        this.customListItems = [];
        this.lastSaveFailed = false;
        this.loadSettings();
    },

    onUnload() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
    },

    loadSettings() {
        const { settings, error } = turntableSettings.readSettings();
        if (error) {
            console.warn('设置读取失败', error);
            wx.showToast({ title: '设置读取失败，已使用默认值', icon: 'none' });
        }
        this.settingsBase = settings;
        this.customListItems = settings.customListItems;
        this.setData({
            pawStyle: settings.pawStyle,
            radius: settings.radius,
            refreshThreshold: settings.refreshThreshold,
            historyLimit: settings.historyLimit,
            customListMode: settings.customListMode,
            customListText: settings.customListText
        });
        this.updateCount(settings.customListText);
    },

    onPawStyleChange(e) {
        const value = e.currentTarget.dataset.value;
        if (!turntableSettings.PAW_STYLES.some(item => item.key === value)) return;
        this.setData({ pawStyle: value });
        this.autoSaveSettings();
    },

    onRadiusChange(e) {
        const radius = parseInt(e.currentTarget.dataset.value, 10);
        this.setData({ radius });
        this.autoSaveSettings();
    },

    onRefreshThresholdChange(e) {
        this.setData({ refreshThreshold: Number(e.detail.value) });
        this.autoSaveSettings();
    },

    onHistoryLimitChange(e) {
        this.setData({ historyLimit: Number(e.detail.value) });
        this.autoSaveSettings();
    },

    onCustomListModeChange(e) {
        this.setData({ customListMode: !!e.detail.value });
        this.autoSaveSettings();
    },

    onCustomListInput(e) {
        const text = e.detail.value;
        this.setData({ customListText: text });
        this.updateCount(text);
        this.debouncedAutoSave();
    },

    debouncedAutoSave() {
        if (this.autoSaveTimer) clearTimeout(this.autoSaveTimer);
        this.autoSaveTimer = setTimeout(() => {
            this.autoSaveTimer = null;
            this.autoSaveSettings();
        }, 500);
    },

    autoSaveSettings() {
        const merged = turntableSettings.mergeCustomListText(this.customListItems || [], this.data.customListText);
        const next = {
            ...(this.settingsBase || {}),
            pawStyle: this.data.pawStyle,
            radius: this.data.radius,
            refreshThreshold: this.data.refreshThreshold,
            historyLimit: this.data.historyLimit,
            customListMode: this.data.customListMode,
            customListText: this.data.customListText,
            customListItems: merged,
            customItems: merged.map(item => item.name)
        };
        const saved = turntableSettings.saveSettings(next);
        if (!saved.ok) {
            this.lastSaveFailed = true;
            console.warn('设置保存失败', saved.error);
            wx.showToast({ title: '设置保存失败，请重试', icon: 'none' });
            return false;
        }
        this.lastSaveFailed = false;
        this.settingsBase = saved.settings;
        this.customListItems = saved.settings.customListItems;
        return true;
    },

    updateCount(text) {
        const items = turntableSettings.parseCustomListText(text);
        this.setData({ customItemsCount: items.length });
    },

    goBack() {
        if (this.autoSaveTimer || this.lastSaveFailed) {
            if (this.autoSaveTimer) {
                clearTimeout(this.autoSaveTimer);
                this.autoSaveTimer = null;
            }
            if (!this.autoSaveSettings()) return;
        }
        wx.navigateBack();
    }
});
