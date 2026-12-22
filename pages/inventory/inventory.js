// pages/inventory/inventory.js
const inventoryService = require('../../services/inventory');
const { getItemState, normalize } = require('../../services/ingredient-match');
const recipeService = require('../../services/recipes');
const recipeContent = require('../../services/recipe-content');
const util = require('../../utils/util');
const { displayUnit } = require('../../utils/units');

// 选食材做菜模式按食材属性筛选，临期放首位便于快速处理；管理模式仍按存放位置筛选。
const COOK_TABS = [
    { id: 'urgent', name: '临期' },
    { id: 'all', name: '全部' },
    { id: 'meat', name: '肉类', category: '肉类' },
    { id: 'vegetable', name: '蔬菜', category: '蔬菜' },
    { id: 'seafood', name: '水产', category: '水产' },
    { id: 'fruit', name: '水果', category: '水果' },
    { id: 'dairy', name: '乳制品', category: '乳制品' },
    { id: 'snack', name: '零食', category: '零食' },
    { id: 'spice', name: '调料', category: '调料' },
    { id: 'other', name: '其他', category: '其他' }
];
const KNOWN_CATEGORIES = new Set(['蔬菜', '肉类', '水产', '水果', '乳制品', '零食', '调料', '其他']);

function matchesCookTab(item, tab) {
    if (tab.id === 'all') return true;
    if (tab.id === 'urgent') return item.daysLeft !== null && item.daysLeft !== undefined && item.daysLeft >= 0 && item.daysLeft <= 3;
    const category = String(item.category || '').trim();
    // 未填分类或旧数据中的未知分类归入“其他”，避免食材在分类筛选下找不到。
    if (tab.id === 'other') return !category || category === '其他' || !KNOWN_CATEGORIES.has(category);
    return category === tab.category;
}

Page({
    data: {
        top: 28,
        barHeight: 34,
        mode: 'manage', // manage: 管理; cook: 选食材做菜
        currentTab: 'all',
        cookTab: 'all',
        cookTabs: COOK_TABS.map(tab => ({ ...tab, count: 0 })),
        items: [],
        sortOptions: ['添加时间 (新→旧)', '过期时间 (近→远)', '名称 (A-Z)', '分类', '数量 (多→少)'],
        sortIndex: 0,
        isSortDropdownOpen: false,
        isSelectionMode: false,
        selectedCount: 0,
        manageSelectedCount: 0,
        cookSelectedCount: 0,
        showExpired: false,
        showUrgent: false,
        fabVisible: true,
        showResults: false,
        resultTab: 'all',
        allHits: [],
        partialHits: [],
        resultSelectedNames: [],
        resultCounts: { all: 0, partial: 0 },
        counts: { all: 0, fridge_cold: 0, fridge_freeze: 0, room: 0 }
    },

    onLoad() {
        this.cookSelected = new Set();
        this.manageSelected = new Set();
        this.scrollTop = 0;
        this.lastListScrollTop = 0;
        this.fabScrollAnchor = 0;
        if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
            const capsule = wx.getMenuButtonBoundingClientRect();
            if (capsule && capsule.height) this.setData({ top: capsule.top, barHeight: capsule.height });
        }
        this.loadData();
    },

    updateFabVisibility(rawTop) {
        const top = Math.max(0, Number(rawTop) || 0);
        // 以“上一次切换显隐时的位置”为锚点累计滚动距离，避免平滑滚动或触控板连续小幅事件时每帧位移不足阈值而不隐藏。
        const anchor = Number.isFinite(this.fabScrollAnchor) ? this.fabScrollAnchor : 0;
        if (top <= 20) {
            this.fabScrollAnchor = top;
            if (!this.data.fabVisible) this.setData({ fabVisible: true });
            return;
        }
        let visible = this.data.fabVisible;
        if (visible && top - anchor > 8) {
            visible = false;
            this.fabScrollAnchor = top;
        } else if (!visible && anchor - top > 8) {
            visible = true;
            this.fabScrollAnchor = top;
        }
        if (visible !== this.data.fabVisible) this.setData({ fabVisible: visible });
    },

    onInventoryScroll(e) {
        this.updateFabVisibility(e && e.detail ? e.detail.scrollTop : 0);
    },

    onShow() {
        this.lastListScrollTop = 0;
        this.fabScrollAnchor = 0;
        if (!this.data.fabVisible) this.setData({ fabVisible: true });
        const app = getApp();
        if (app.globalData.inventoryFilter) {
            const filterType = app.globalData.inventoryFilter;
            app.globalData.inventoryFilter = null;
            if (filterType === 'expired') {
                this.setData({ showExpired: true, showUrgent: false, mode: 'manage' });
            } else if (filterType === 'urgent') {
                this.setData({ showExpired: false, showUrgent: true, mode: 'manage' });
            }
        }
        this.loadData();
        if (this.scrollTop > 0 && wx.pageScrollTo) {
            wx.pageScrollTo({ scrollTop: this.scrollTop, duration: 0 });
        }
        if (app.globalData.startReceiptScan) {
            const task = app.globalData.startReceiptScan;
            app.globalData.startReceiptScan = null;
            this.ocrLocation = task.location || 'fridge_cold';
            this.handleOCR();
        }
    },

    onPageScroll(e) {
        this.scrollTop = e && e.scrollTop !== undefined ? e.scrollTop : 0;
        this.updateFabVisibility(this.scrollTop);
    },

    resetPageScroll() {
        this.scrollTop = 0;
        this.lastListScrollTop = 0;
        this.fabScrollAnchor = 0;
        if (typeof wx.pageScrollTo === 'function') {
            wx.pageScrollTo({ scrollTop: 0, duration: 0 });
        }
    },

    switchMode(e) {
        const mode = e.currentTarget.dataset.mode;
        if (mode === this.data.mode) return;
        this.resetPageScroll();
        this.setData({
            mode,
            isSelectionMode: false,
            showResults: false,
            showExpired: false,
            showUrgent: false,
            isSortDropdownOpen: false,
            fabVisible: true
        });
        this.loadData();
    },

    onItemTap(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.items[index];
        if (!item) return;
        if (this.data.mode === 'cook') {
            this.onCookToggle(e);
            return;
        }
        if (this.data.isSelectionMode) {
            this.onToggleSelect(e);
        } else {
            this.onEditItem(e);
        }
    },

    clearCookSelection() {
        this.cookSelected = new Set();
        this.loadData();
    },

    onCookToggle(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.items[index];
        if (!item) return;
        if (!item.selectable) {
            wx.showToast({ title: item.disabledReason || '当前不可选', icon: 'none' });
            return;
        }
        if (this.cookSelected.has(item.id)) this.cookSelected.delete(item.id);
        else this.cookSelected.add(item.id);
        this.loadData();
    },

    onFindRecipes() {
        const names = [];
        inventoryService.getItems().forEach(item => {
            if (!this.cookSelected.has(item.id)) return;
            const state = getItemState(item);
            if (state.status !== 'available') return;
            const normalized = normalize(item.name);
            if (!names.some(existing => normalize(existing) === normalized)) names.push(item.name);
        });
        if (!names.length) {
            wx.showToast({ title: '请先选择可用食材', icon: 'none' });
            return;
        }
        // 结果页是独立页面，由系统导航栏返回库存；已选食材留在库存页内存，返回后仍保留。
        const app = getApp();
        if (app) {
            if (!app.globalData) app.globalData = {};
            app.globalData.findRecipesNames = names;
        }
        wx.navigateTo({
            url: '/pages/find-recipes/index',
            fail: err => {
                // 预览环境或旧包未加载新路由时兜底在库存页内展示，避免点击无响应。
                console.warn('打开找菜结果失败，改用页内结果层', err && (err.errMsg || err.message));
                this.showResultsInline(names);
            }
        });
    },

    showResultsInline(names) {
        const result = recipeService.findByIngredients(names);
        const decorate = entry => ({
            id: entry.id,
            title: entry.title,
            time: entry.time,
            timeText: recipeContent.formatTime(entry),
            usedText: entry.used.join('、'),
            missingText: entry.missing.join('、'),
            usedCount: entry.used.length,
            missingCount: entry.missing.length
        });
        const allHits = result.allHits.map(decorate);
        const partialHits = result.partialHits.map(decorate);
        this.setData({
            showResults: true,
            resultTab: allHits.length ? 'all' : 'partial',
            allHits,
            partialHits,
            resultSelectedNames: names,
            resultCounts: { all: allHits.length, partial: partialHits.length }
        });
    },

    closeResults() {
        this.setData({ showResults: false });
        this.loadData();
    },

    switchResultTab(e) {
        this.setData({ resultTab: e.currentTarget.dataset.tab });
    },

    openResultRecipe(e) {
        const { id, name } = e.currentTarget.dataset;
        const query = [id ? 'id=' + encodeURIComponent(id) : '', name ? 'name=' + encodeURIComponent(name) : '']
            .filter(Boolean).join('&');
        wx.navigateTo({ url: '/pages/recipe-detail/index?' + query });
    },

    cycleSort() {
        this.setData({ sortIndex: (this.data.sortIndex + 1) % this.data.sortOptions.length });
        this.loadData();
    },

    toggleSelectionMode() {
        if (this.data.mode !== 'manage') return;
        const isSelectionMode = !this.data.isSelectionMode;
        if (!isSelectionMode) this.manageSelected = new Set();
        this.setData({ isSelectionMode });
        this.loadData();
    },

    onToggleSelect(e) {
        const index = e.currentTarget.dataset.index;
        const item = this.data.items[index];
        if (!item) return;
        if (this.manageSelected.has(item.id)) this.manageSelected.delete(item.id);
        else this.manageSelected.add(item.id);
        this.loadData();
    },

    onSelectAll() {
        const items = this.data.items;
        const allSelected = items.length > 0 && items.every(item => this.manageSelected.has(item.id));
        if (allSelected) {
            items.forEach(item => this.manageSelected.delete(item.id));
        } else {
            items.forEach(item => this.manageSelected.add(item.id));
        }
        this.loadData();
    },

    onBatchDelete() {
        const selectedIds = Array.from(this.manageSelected);
        if (selectedIds.length === 0) return;
        wx.showModal({
            title: '确认删除',
            content: `确定要删除选中的 ${selectedIds.length} 个物品吗？`,
            success: (res) => {
                if (res.confirm) {
                    let ok = true;
                    selectedIds.forEach(id => {
                        if (!inventoryService.removeItem(id)) ok = false;
                    });
                    if (ok) {
                        this.manageSelected = new Set();
                        this.setData({ isSelectionMode: false });
                    }
                    this.loadData();
                    if (!ok) {
                        wx.showToast({ title: '删除失败，请重试', icon: 'none' });
                        return;
                    }
                }
            }
        });
    },

    onBatchEdit() {
        const selectedIds = Array.from(this.manageSelected);
        if (selectedIds.length === 0) return;
        wx.showActionSheet({
            itemList: ['修改分类', '修改位置', '修改过期时间'],
            success: (res) => {
                this.handleBatchEdit(res.tapIndex, selectedIds);
            }
        });
    },

    handleBatchEdit(type, ids) {
        // Prepare data for modal
        const categories = [
            { id: 'vegetable', name: '蔬菜', icon: '🥬' },
            { id: 'meat', name: '肉类', icon: '🥩' },
            { id: 'seafood', name: '水产', icon: '🦐' },
            { id: 'fruit', name: '水果', icon: '🍎' },
            { id: 'dairy', name: '乳制品', icon: '🥛' },
            { id: 'snack', name: '零食', icon: '🍪' },
            { id: 'spice', name: '调料', icon: '🧂' },
            { id: 'other', name: '其他', icon: '📦' }
        ];
        const locations = [
            { id: 'fridge_cold', name: '冷藏' },
            { id: 'fridge_freeze', name: '冷冻' },
            { id: 'room', name: '室温' }
        ];
        const today = new Date().toISOString().split('T')[0];

        this.setData({
            batchEditType: type,
            batchEditIds: ids,
            showBatchModal: true,
            categories,
            locations,
            today
        });
    },

    closeBatchModal() {
        this.setData({ showBatchModal: false });
    },

    confirmBatchEdit(e) {
        const value = e.currentTarget.dataset.value;
        const ids = this.data.batchEditIds;
        const type = this.data.batchEditType;

        let ok = true;
        ids.forEach(id => {
            let updates = {};
            if (type === 0) { // Category
                updates = { category: value.name, categoryIcon: value.icon };
            } else if (type === 1) { // Location
                updates = { location: value.id };
            } else {
                return;
            }
            if (!inventoryService.updateItem(id, updates)) ok = false;
        });

        if (ok) this.finishBatchEdit();
        else this.failBatchEdit();
    },

    confirmBatchEditDate(e) {
        const dateStr = e.detail.value;
        const expireDate = new Date(dateStr).getTime();
        const ids = this.data.batchEditIds;
        let ok = true;

        ids.forEach(id => {
            if (!inventoryService.updateItem(id, { expireDate })) ok = false;
        });

        if (ok) this.finishBatchEdit();
        else this.failBatchEdit();
    },

    finishBatchEdit() {
        wx.showToast({ title: '修改成功' });
        this.setData({ showBatchModal: false });
        this.loadData();
        this.toggleSelectionMode(); // Exit mode
    },

    failBatchEdit() {
        wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        this.loadData();
    },

    switchTab(e) {
        const tab = e.currentTarget.dataset.tab;
        this.resetPageScroll();
        if (this.data.mode === 'cook') {
            this.setData({
                cookTab: tab,
                fabVisible: true
            }, () => {
                this.loadData();
            });
            return;
        }
        this.setData({
            currentTab: tab,
            isSortDropdownOpen: false,
            fabVisible: true
        }, () => {
            this.loadData();
        });
    },

    toggleSortDropdown() {
        this.setData({ isSortDropdownOpen: !this.data.isSortDropdownOpen });
    },

    closeSortDropdown() {
        this.setData({ isSortDropdownOpen: false });
    },

    selectSortOption(e) {
        const index = e.currentTarget.dataset.index;
        this.setData({
            sortIndex: index,
            isSortDropdownOpen: false,
            showExpired: false,
            showUrgent: false
        }, () => {
            this.loadData();
        });
    },

    toggleFilter(e) {
        const type = e.currentTarget.dataset.type;
        if (type === 'expired') {
            this.setData({ showExpired: !this.data.showExpired }, () => {
                this.loadData();
            });
        } else if (type === 'urgent') {
            this.setData({ showUrgent: !this.data.showUrgent }, () => {
                this.loadData();
            });
        }
    },

    loadData() {
        const allItems = inventoryService.getItems();
        const counts = {
            all: allItems.length,
            fridge_cold: allItems.filter(i => i.location === 'fridge_cold').length,
            fridge_freeze: allItems.filter(i => i.location === 'fridge_freeze').length,
            room: allItems.filter(i => i.location === 'room').length
        };
        const mode = this.data.mode;
        const selectedIds = mode === 'cook' ? this.cookSelected : this.manageSelected;
        const validIds = new Set(allItems.map(item => item.id));
        Array.from(selectedIds).forEach(id => { if (!validIds.has(id)) selectedIds.delete(id); });
        const now = new Date();

        const decorate = item => {
            const state = getItemState(item, now);
            const presence = state.presence || item.quantityMode === 'presence';
            const quantity = item.quantity;
            const quantityMissing = !presence && (quantity === undefined || quantity === null || quantity === '' || !Number.isFinite(Number(quantity)));
            let expireText;
            let expireClass;
            if (state.status === 'unknownDate') {
                expireText = '日期待确认';
                expireClass = 'urgent';
            } else if (state.status === 'expired') {
                expireText = '已过期 ' + (-state.daysLeft) + ' 天';
                expireClass = 'expired';
            } else {
                expireText = state.daysLeft === 0 ? '今天到期' : state.daysLeft + '天后到期';
                expireClass = state.daysLeft <= 3 ? 'urgent' : '';
            }
            let quantityText;
            if (presence) quantityText = '有 · 数量未记录';
            else if (quantityMissing) quantityText = '数量未知';
            else quantityText = `${quantity}${item.unit ? ' ' + displayUnit(item.unit) : ''}`;
            const selectable = state.status === 'available';
            return {
                ...item,
                daysLeft: state.daysLeft,
                stockStatus: state.status,
                presence,
                quantityText,
                expireText,
                expireClass,
                selectable,
                selected: selectedIds.has(item.id),
                x: 0
            };
        };

        let itemsWithDays;
        let cookTabs = this.data.cookTabs;
        if (mode === 'cook') {
            const allDecorated = allItems.map(decorate);
            cookTabs = COOK_TABS.map(tab => ({
                ...tab,
                count: allDecorated.filter(item => matchesCookTab(item, tab)).length
            }));
            const currentTab = COOK_TABS.find(tab => tab.id === this.data.cookTab) || { id: 'all' };
            itemsWithDays = allDecorated.filter(item => matchesCookTab(item, currentTab));
        } else {
            const items = this.data.currentTab === 'all'
                ? allItems
                : inventoryService.getItems(this.data.currentTab);
            itemsWithDays = items.map(decorate);
            if (this.data.showExpired || this.data.showUrgent) {
                itemsWithDays = itemsWithDays.filter(i => {
                    const matchesExpired = this.data.showExpired && i.stockStatus === 'expired';
                    const matchesUrgent = this.data.showUrgent && i.daysLeft !== null && i.daysLeft >= 0 && i.daysLeft <= 3;
                    return matchesExpired || matchesUrgent;
                });
            }
        }

        const sortType = this.data.sortIndex;
        itemsWithDays.sort((a, b) => {
            if (sortType == 0) return (b.addDate || 0) - (a.addDate || 0);
            if (sortType == 1) {
                const leftA = a.daysLeft === null ? Infinity : a.daysLeft;
                const leftB = b.daysLeft === null ? Infinity : b.daysLeft;
                return leftA - leftB;
            }
            if (sortType == 2) return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN');
            if (sortType == 3) return String(a.category || '').localeCompare(String(b.category || ''), 'zh-Hans-CN');
            if (sortType == 4) return (Number(b.quantity) || 0) - (Number(a.quantity) || 0);
            return 0;
        });

        const manageCount = this.manageSelected.size;
        this.setData({
            items: itemsWithDays,
            counts,
            cookTabs,
            selectedCount: mode === 'manage' && this.data.isSelectionMode ? manageCount : 0,
            manageSelectedCount: manageCount,
            cookSelectedCount: this.cookSelected.size
        });
    },

    onAddTap() {
        wx.navigateTo({ url: '/pages/add-item/index' });
    },

    handleRecentAdd() {
        const seen = new Set();
        const names = [];
        inventoryService.getItems()
            .slice()
            .sort((a, b) => (b.addDate || 0) - (a.addDate || 0))
            .forEach(item => {
                if (!item.name || seen.has(item.name)) return;
                seen.add(item.name);
                names.push(item.name);
            });
        if (!names.length) {
            wx.showToast({ title: '还没有最近添加的食材', icon: 'none' });
            return;
        }
        wx.showActionSheet({
            itemList: names.slice(0, 6),
            success: res => {
                const name = names[res.tapIndex];
                wx.navigateTo({ url: `/pages/add-item/index?recent=1&name=${encodeURIComponent(name)}` });
            }
        });
    },

    handleMultiLineAdd() {
        wx.navigateTo({
            url: `/pages/add-item/index?mode=multi&location=${this.data.currentTab === 'all' ? 'fridge_cold' : this.data.currentTab}`
        });
    },


    handleOCR() {
        wx.chooseImage({
            count: 1,
            sizeType: ['compressed'],
            sourceType: ['album', 'camera'],
            success: (res) => {
                const tempFilePath = res.tempFilePaths[0];

                // Preview the image first
                wx.previewImage({
                    urls: [tempFilePath],
                    current: tempFilePath
                });

                // Ask for confirmation to proceed with OCR
                wx.showModal({
                    title: '确认识别',
                    content: '图片已选择，是否开始识别？',
                    confirmText: '开始识别',
                    cancelText: '重新选择',
                    success: (modalRes) => {
                        if (modalRes.confirm) {
                            this.processOCR(tempFilePath);
                        } else {
                            // If user cancels, they can try again
                            // this.handleOCR(); // Optional: loop back to selection
                        }
                    }
                });
            },
            fail: () => {
                wx.showToast({
                    title: '取消选择',
                    icon: 'none'
                });
            }
        });
    },

    processOCR(tempFilePath) {
        if (!wx.serviceMarket) {
            this.handleOCRFallback(tempFilePath, '当前微信版本过低，不支持OCR服务');
            return;
        }

        const ocrService = require('../../services/ocr');

        wx.showLoading({ title: '识别中...' });

        // Compress image to reduce size
        // Use aggressive compression to ensure data size < 1MB (Base64 limit)
        wx.compressImage({
            src: tempFilePath,
            quality: 10, // Aggressive compression
            compressedWidth: 1024, // Resize to max 1024px width (if supported)
            success: (compressRes) => {
                const compressedFilePath = compressRes.tempFilePath;

                // Check file size
                wx.getFileSystemManager().getFileInfo({
                    filePath: compressedFilePath,
                    success: (fileInfo) => {

                        // Base64 encoding increases size by ~33%. 
                        // API limit is usually 1MB. 
                        // Safe limit: 1MB * 0.75 = 768KB.
                        // We set it to 500KB to be extremely safe and leave room for JSON overhead.
                        if (fileInfo.size > 500 * 1024) {
                            wx.hideLoading();
                            this.handleOCRFallback(tempFilePath, '图片压缩后仍然过大(' + Math.round(fileInfo.size / 1024) + 'KB)，请拍摄更简单的内容');
                            return;
                        }

                        // Use WeChat Service Market OCR
                        // Service ID: wx79ac3de8be320b71 (General OCR)
                        wx.getFileSystemManager().readFile({
                            filePath: compressedFilePath,
                            encoding: 'base64',
                            success: res => {
                                wx.serviceMarket.invokeService({
                                    service: 'wx79ac3de8be320b71',
                                    api: 'OcrAllInOne',
                                    data: {
                                        img_data: res.data,
                                        data_type: 2, // 2: Base64 string
                                        ocr_type: 8 // General OCR
                                    }
                                }).then(ocrRes => {
                                    wx.hideLoading();

                                    // Parse OCR result to get all lines
                                    let ocrLines = [];
                                    if (ocrRes.data && ocrRes.data.ocr_comm_res && ocrRes.data.ocr_comm_res.items) {
                                        ocrLines = ocrRes.data.ocr_comm_res.items.map(item => item.text);
                                    }

                                    if (ocrLines.length === 0) {
                                        wx.showModal({
                                            title: '未识别到文字',
                                            content: '请确保图片清晰可见，或选择手动添加',
                                            confirmText: '手动添加',
                                            success: (modalRes) => {
                                                if (modalRes.confirm) {
                                                    this.handleManualAdd();
                                                }
                                            }
                                        });
                                        return;
                                    }

                                    // Store raw lines and navigate to review page
                                    const app = getApp();
                                    app.globalData.ocrTextLines = ocrLines;

                                    wx.navigateTo({
                                        url: `/pages/ocr-review/index?location=${this.ocrLocation || this.data.currentTab}`
                                    });
                                }).catch(err => {
                                    wx.hideLoading();

                                    // Handle specific errors
                                    if (err.errCode === 9301002) {
                                        wx.showModal({
                                            title: 'OCR服务未开通',
                                            content: '请在微信服务市场搜索"通用印刷体识别"并免费开通（有免费额度）。',
                                            confirmText: '我知道了',
                                            showCancel: false
                                        });
                                    } else if (err.errCode === 101001 || (err.errMsg && err.errMsg.includes('exceed max size'))) {
                                        wx.showModal({
                                            title: '图片过大',
                                            content: '图片数据量过大，请尝试拍摄更清晰但较小的照片，或手动添加。',
                                            confirmText: '手动添加',
                                            success: (res) => {
                                                if (res.confirm) this.handleManualAdd();
                                            }
                                        });
                                    } else {
                                        this.handleOCRFallback(tempFilePath, err.errMsg || JSON.stringify(err));
                                    }
                                });
                            },
                            fail: (err) => {
                                wx.hideLoading();
                                this.handleOCRFallback(tempFilePath, '读取图片失败: ' + (err.errMsg || '未知错误'));
                            }
                        });
                    },
                    fail: (err) => {
                        wx.hideLoading();
                        this.handleOCRFallback(tempFilePath, '获取图片信息失败');
                    }
                });
            },
            fail: (err) => {
                wx.hideLoading();
                // Try with original image if compression fails
                this.handleOCRFallback(tempFilePath, '压缩图片失败: ' + (err.errMsg || '未知错误'));
            }
        });
    },


    /**
     * Fallback when OCR plugin is not available
     */
    handleOCRFallback(imagePath, errorMsg = '') {
        const app = getApp();
        const preservedDrafts = Array.isArray(app.globalData.reviewDrafts) && app.globalData.reviewDrafts.length
            ? app.globalData.reviewDrafts
            : (Array.isArray(app.globalData.ocrTextLines) && app.globalData.ocrTextLines.length
                ? require('../../services/inventory-draft').buildDrafts(app.globalData.ocrTextLines, '小票识别')
                : []);
        wx.showModal({
            title: '识别失败',
            content: (errorMsg ? `错误: ${errorMsg}\n` : 'OCR识别遇到问题\n') + '可以转手动录入；已确认内容会保留。',
            confirmText: '转手动录入',
            success: (res) => {
                if (!res.confirm) return;
                if (preservedDrafts.length) {
                    app.globalData.reviewDrafts = preservedDrafts;
                    app.globalData.reviewSource = '小票识别失败转手动';
                    const location = this.data.currentTab === 'all' ? 'fridge_cold' : this.data.currentTab;
                    wx.navigateTo({ url: `/pages/ocr-review/index?source=manual&location=${location}` });
                } else {
                    this.handleManualAdd();
                }
            }
        });
    },

    handleManualAdd(initialName = '') {
        if (this.data.currentTab === 'all') {
            const locations = [
                { id: 'fridge_cold', name: '冷藏' },
                { id: 'fridge_freeze', name: '冷冻' },
                { id: 'room', name: '室温' }
            ];
            wx.showActionSheet({
                itemList: locations.map(l => l.name),
                success: (res) => {
                    const selectedLoc = locations[res.tapIndex].id;
                    wx.navigateTo({
                        url: `/pages/add-item/index?location=${selectedLoc}&name=${initialName}`
                    });
                }
            });
        } else {
            wx.navigateTo({
                url: `/pages/add-item/index?location=${this.data.currentTab}&name=${initialName}`
            });
        }
    },

    onDeleteTap(e) {
        if (this.data.mode !== 'manage') return;
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '确定要删除这个物品吗？',
            success: (res) => {
                if (res.confirm) {
                    const ok = inventoryService.removeItem(id);
                    if (!ok) {
                        wx.showToast({ title: '删除失败，请重试', icon: 'none' });
                    } else {
                        this.manageSelected.delete(id);
                    }
                    this.loadData();
                } else {
                    this.loadData();
                }
            }
        });
    },

    // Track movement to handle snap behavior if needed, 
    // but for simplicity we rely on user sliding enough.
    // We can just reset 'x' in loadData to close all slides.
    onMovableChange(e) {
        // Optional: Track x position
    },

    onMovableTouchEnd(e) {
        // Optional: Implement snap logic
        // For now, let's just let it stay open or closed based on user drag
    },

    onEditItem(e) {
        if (this.data.mode !== 'manage') return;
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({ url: `/pages/add-item/index?id=${id}` });
    },

    onLongPressItem(e) {
        if (this.data.mode !== 'manage') return;
        const index = e.currentTarget.dataset.index;
        const item = this.data.items[index];
        if (!item) return;
        this.manageSelected.add(item.id);
        this.setData({ isSelectionMode: true });
        this.loadData();
    }
})
