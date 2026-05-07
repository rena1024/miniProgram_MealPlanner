// pages/settings/index.js
Page({
    data: {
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
        this.loadSettings();
    },

    loadSettings() {
        const settings = wx.getStorageSync('turntableSettings') || {};
        this.setData({
            radius: settings.radius || 2000,
            refreshThreshold: settings.refreshThreshold || 3,
            historyLimit: settings.historyLimit || 5,
            customListMode: settings.customListMode || false,
            customListText: settings.customListText || ''
        });
        this.updateCount(this.data.customListText);
    },

    onRadiusChange(e) {
        const radius = parseInt(e.currentTarget.dataset.value);
        this.setData({ radius });
        this.autoSaveSettings();
    },

    onRefreshThresholdChange(e) {
        this.setData({ refreshThreshold: e.detail.value });
        this.autoSaveSettings();
    },

    onHistoryLimitChange(e) {
        this.setData({ historyLimit: e.detail.value });
        this.autoSaveSettings();
    },

    onCustomListModeChange(e) {
        this.setData({ customListMode: e.detail.value });
        // Auto-save when toggle changes
        this.autoSaveSettings();
    },

    onCustomListInput(e) {
        const text = e.detail.value;
        this.setData({ customListText: text });
        this.updateCount(text);
        // Auto-save with debounce to avoid too frequent saves
        this.debouncedAutoSave();
    },

    // Debounced auto-save to avoid saving on every keystroke
    debouncedAutoSave() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }
        this.autoSaveTimer = setTimeout(() => {
            this.autoSaveSettings();
        }, 500); // Save 500ms after user stops typing
    },

    // Auto-save settings without showing toast or navigating back
    autoSaveSettings() {
        const settings = {
            radius: this.data.radius,
            refreshThreshold: this.data.refreshThreshold,
            historyLimit: this.data.historyLimit,
            customListMode: this.data.customListMode,
            customListText: this.data.customListText,
            customItems: this.data.customListText.split('\n')
                .map(item => item.trim())
                .filter(item => item !== '')
        };
        wx.setStorageSync('turntableSettings', settings);
    },

    updateCount(text) {
        if (!text) {
            this.setData({ customItemsCount: 0 });
            return;
        }
        const items = text.split('\n').filter(item => item.trim() !== '');
        this.setData({ customItemsCount: items.length });
    },

    goBack() {
        wx.navigateBack();
    }
})
