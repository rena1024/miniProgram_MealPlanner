// index.js
const inventoryService = require('../../services/inventory');
const recipeService = require('../../services/recipes');

Page({
    data: {
        expiringCount: 0,
        expiredCount: 0,
        isShaking: false,
        lastShakeTime: 0,

        // Filter Data
        cuisineFilter: 'all', // 'all', '中餐', '西餐'
        tags: ['清库存', '快乐餐', '家常', '减脂', '快手', '速食', '甜点', '汤', '早餐', '面', '辣', '素'],
        selectedTags: [],

        // Recipe History
        recipeHistory: []
    },

    onShow() {
        this.loadData();
        this.loadHistory();
        this.startAccelerometer();
    },

    onHide() {
        this.stopAccelerometer();
    },

    onUnload() {
        this.stopAccelerometer();
    },

    loadData() {
        const expiringItems = inventoryService.getExpiringItems(3);
        const expiredItems = inventoryService.getExpiredItems();

        this.setData({
            expiringCount: expiringItems.length,
            expiredCount: expiredItems.length
        });
    },

    loadHistory() {
        try {
            const history = wx.getStorageSync('recipeHistory') || [];
            this.setData({ recipeHistory: history });
        } catch (e) {
        }
    },

    saveToHistory(recipe) {
        if (!recipe) return;

        let history = this.data.recipeHistory || [];

        // Remove if already exists (to avoid duplicates)
        history = history.filter(r => r.id !== recipe.id);

        // Add to beginning
        history.unshift(recipe);

        // Get history limit from settings, default to 5
        const settings = wx.getStorageSync('turntableSettings') || {};
        const historyLimit = settings.historyLimit || 5;

        // Keep only latest N (based on settings)
        history = history.slice(0, historyLimit);

        this.setData({ recipeHistory: history });

        // Save to storage
        try {
            wx.setStorageSync('recipeHistory', history);
        } catch (e) {
        }
    },

    startAccelerometer() {
        const that = this;
        wx.startAccelerometer({
            interval: 'game',
            success: () => {
                wx.onAccelerometerChange((res) => {
                    that.detectShake(res);
                });
            },
            fail: (err) => {
                wx.showToast({
                    title: '无法启动摇一摇',
                    icon: 'none'
                });
            }
        });
    },

    stopAccelerometer() {
        wx.stopAccelerometer();
        wx.offAccelerometerChange();
    },

    detectShake(acceleration) {
        const now = Date.now();
        // Debounce shake events (1.5 seconds)
        if (now - this.data.lastShakeTime < 1500) return;

        const threshold = 1.2; // Lower sensitivity threshold
        if (Math.abs(acceleration.x) > threshold ||
            Math.abs(acceleration.y) > threshold ||
            Math.abs(acceleration.z) > threshold) {

            this.setData({ lastShakeTime: now });
            this.onShake();
        }
    },

    onLoad() {
        this.initAudio();
    },

    initAudio() {
        this.audioCtx = wx.createInnerAudioContext();
        // Using a generic sound effect URL (short "ding" or "pop")
        // You can replace this with a local file path like '/assets/audio/shake.mp3'
        this.audioCtx.src = 'https://downsc.chinaz.net/Files/DownLoad/sound1/201911/12221.mp3';
        this.audioCtx.onError((res) => {
        });
    },

    async onShake() {
        if (this.data.isShaking) return;

        this.setData({ isShaking: true });

        // Stronger haptic feedback
        wx.vibrateShort({ type: 'heavy' });

        // Play sound
        if (this.audioCtx) {
            this.audioCtx.stop();
            this.audioCtx.play();
        }

        try {
            // Use new recommend method with current filters
            const recipe = await recipeService.recommend(
                this.data.selectedTags,
                this.data.cuisineFilter
            );

            if (recipe) {
                this.saveToHistory(recipe);
                wx.showToast({
                    title: '为你推荐：' + recipe.title,
                    icon: 'none'
                });
            } else {
                wx.showToast({
                    title: '没找到合适的菜谱，换个条件试试？',
                    icon: 'none'
                });
            }
        } catch (error) {
            wx.showToast({ title: '网络开小差了', icon: 'none' });
        } finally {
            setTimeout(() => {
                this.setData({ isShaking: false });
            }, 1000);
        }
    },

    onCuisineSelect(e) {
        const type = e.currentTarget.dataset.type;
        this.setData({ cuisineFilter: type });
    },

    onTagToggle(e) {
        const tag = e.currentTarget.dataset.tag;
        const selectedTags = this.data.selectedTags;
        const index = selectedTags.indexOf(tag);

        if (index > -1) {
            // Remove tag
            selectedTags.splice(index, 1);
        } else {
            // Add tag
            selectedTags.push(tag);
        }

        this.setData({ selectedTags });
    },

    goToInventory(e) {
        const type = e.currentTarget.dataset.type;
        if (type) {
            getApp().globalData.inventoryFilter = type;
        }
        wx.switchTab({
            url: '/pages/inventory/inventory'
        });
    },

    goToDetail(e) {
        const name = e.currentTarget.dataset.name;
        wx.navigateTo({
            url: `/pages/recipe-detail/index?name=${encodeURIComponent(name)}`
        });
    },

    goToNearby() {
        wx.switchTab({
            url: '/pages/nearby/index'
        });
    }
})
