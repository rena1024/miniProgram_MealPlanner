// pages/inventory/inventory.js
const inventoryService = require('../../services/inventory');
const util = require('../../utils/util');

Page({
    data: {
        currentTab: 'all', // Default to "All" tab
        items: [],
        sortOptions: ['添加时间 (新→旧)', '过期时间 (近→远)', '名称 (A-Z)', '分类', '数量 (多→少)'],
        sortIndex: 0, // Default to Add Time (newest first)
        isSortDropdownOpen: false,
        isSelectionMode: false,
        selectedCount: 0,
        showExpired: false,
        showUrgent: false,
        counts: {
            all: 0,
            fridge_cold: 0,
            fridge_freeze: 0,
            room: 0
        }
    },

    onLoad() {
        // Initialize page data on first load
        this.loadData();
    },

    onShow() {
        // Check for filter from home page
        const app = getApp();
        if (app.globalData.inventoryFilter) {
            const filterType = app.globalData.inventoryFilter;
            app.globalData.inventoryFilter = null; // Clear it

            if (filterType === 'expired') {
                this.setData({
                    showExpired: true,
                    showUrgent: false
                });
            } else if (filterType === 'urgent') {
                this.setData({
                    showExpired: false,
                    showUrgent: true
                });
            }
        }

        // Reload data when page becomes visible
        this.loadData();
    },

    toggleSelectionMode() {
        const isSelectionMode = !this.data.isSelectionMode;
        // Reset selection when toggling
        const items = this.data.items.map(item => ({ ...item, selected: false }));
        this.setData({
            isSelectionMode,
            items,
            selectedCount: 0
        });
    },

    onToggleSelect(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;
        items[index].selected = !items[index].selected;

        const selectedCount = items.filter(i => i.selected).length;
        this.setData({ items, selectedCount });
    },

    onSelectAll() {
        const items = this.data.items;
        // Check if all are already selected
        const allSelected = items.every(item => item.selected);

        // Toggle: if all selected, deselect all; otherwise, select all
        const newSelectedState = !allSelected;

        const updatedItems = items.map(item => ({
            ...item,
            selected: newSelectedState
        }));

        const selectedCount = newSelectedState ? items.length : 0;

        this.setData({
            items: updatedItems,
            selectedCount
        });
    },

    onBatchDelete() {
        const selectedIds = this.data.items.filter(i => i.selected).map(i => i.id);
        if (selectedIds.length === 0) return;

        wx.showModal({
            title: '确认删除',
            content: `确定要删除选中的 ${selectedIds.length} 个物品吗？`,
            success: (res) => {
                if (res.confirm) {
                    selectedIds.forEach(id => inventoryService.removeItem(id));
                    this.loadData();
                    this.toggleSelectionMode(); // Exit mode
                }
            }
        });
    },

    onBatchEdit() {
        const selectedIds = this.data.items.filter(i => i.selected).map(i => i.id);
        if (selectedIds.length === 0) return;

        wx.showActionSheet({
            itemList: ['修改分类', '修改位置', '修改过期时间', '修改数量'],
            success: (res) => {
                const type = res.tapIndex; // 0: Category, 1: Location, 2: Date, 3: Quantity
                this.handleBatchEdit(type, selectedIds);
            }
        });
    },

    handleBatchEdit(type, ids) {
        // Prepare data for modal
        const categories = [
            { id: 'vegetable', name: '蔬菜', icon: '🥬' },
            { id: 'meat', name: '肉类', icon: '🥩' },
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

        ids.forEach(id => {
            let updates = {};
            if (type === 0) { // Category
                updates = { category: value.name, categoryIcon: value.icon };
            } else if (type === 1) { // Location
                updates = { location: value.id };
            }
            inventoryService.updateItem(id, updates);
        });

        this.finishBatchEdit();
    },

    confirmBatchEditDate(e) {
        const dateStr = e.detail.value;
        const expireDate = new Date(dateStr).getTime();
        const ids = this.data.batchEditIds;

        ids.forEach(id => {
            inventoryService.updateItem(id, { expireDate });
        });

        this.finishBatchEdit();
    },

    onBatchQuantityInput(e) {
        this.setData({ batchQuantity: e.detail.value });
    },

    confirmBatchEditQuantity() {
        const quantity = parseInt(this.data.batchQuantity);
        if (!quantity || quantity <= 0) return;

        const ids = this.data.batchEditIds;
        ids.forEach(id => {
            inventoryService.updateItem(id, { quantity });
        });

        this.finishBatchEdit();
    },

    finishBatchEdit() {
        wx.showToast({ title: '修改成功' });
        this.setData({ showBatchModal: false });
        this.loadData();
        this.toggleSelectionMode(); // Exit mode
    },

    switchTab(e) {
        const tab = e.currentTarget.dataset.tab;
        this.setData({
            currentTab: tab,
            isSortDropdownOpen: false // Close dropdown when switching tabs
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
        // Calculate counts for all tabs
        const allItems = inventoryService.getItems();
        const counts = {
            all: allItems.length,
            fridge_cold: allItems.filter(i => i.location === 'fridge_cold').length,
            fridge_freeze: allItems.filter(i => i.location === 'fridge_freeze').length,
            room: allItems.filter(i => i.location === 'room').length
        };

        let items;
        if (this.data.currentTab === 'all') {
            items = allItems;
        } else {
            items = inventoryService.getItems(this.data.currentTab);
        }

        const now = Date.now();

        // Calculate days left first to filter based on it
        let itemsWithDays = items.map(item => {
            const diff = item.expireDate - now;
            const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
            return { ...item, daysLeft, x: 0 };
        });

        // Apply Filter (OR logic - show items matching any active filter)
        if (this.data.showExpired || this.data.showUrgent) {
            itemsWithDays = itemsWithDays.filter(i => {
                const matchesExpired = this.data.showExpired && i.daysLeft < 0;
                const matchesUrgent = this.data.showUrgent && i.daysLeft >= 0 && i.daysLeft <= 3;
                return matchesExpired || matchesUrgent;
            });
        }

        // Sort items
        const sortType = this.data.sortIndex; // 0: Add Time, 1: Date, 2: Name, 3: Category, 4: Quantity

        itemsWithDays.sort((a, b) => {
            if (sortType == 0) {
                // Add Time: Descending (newest first)
                return b.addDate - a.addDate;
            } else if (sortType == 1) {
                // Expiration Date: Ascending (soonest first)
                return a.expireDate - b.expireDate;
            } else if (sortType == 2) {
                // Name: A-Z (Chinese Pinyin ideally, but simple string compare for now)
                return a.name.localeCompare(b.name, 'zh-Hans-CN');
            } else if (sortType == 3) {
                // Category: Group by category name
                const catA = a.category || '';
                const catB = b.category || '';
                return catA.localeCompare(catB, 'zh-Hans-CN');
            } else if (sortType == 4) {
                // Quantity: Descending (Most first)
                return b.quantity - a.quantity;
            }
            return 0;
        });

        this.setData({
            items: itemsWithDays,
            counts: counts
        });
    },

    onAddTap() {
        wx.showActionSheet({
            itemList: ['拍照识别小票', '手动输入'],
            success: (res) => {
                if (res.tapIndex === 0) {
                    this.handleOCR();
                } else {
                    this.handleManualAdd();
                }
            }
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
                                        url: `/pages/ocr-review/index?location=${this.data.currentTab}`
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
        wx.showModal({
            title: '识别失败',
            content: errorMsg ? `错误: ${errorMsg}` : 'OCR识别遇到问题，建议使用手动添加',
            confirmText: '手动添加',
            success: (res) => {
                if (res.confirm) {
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
        const id = e.currentTarget.dataset.id;
        wx.showModal({
            title: '确认删除',
            content: '确定要删除这个物品吗？',
            success: (res) => {
                if (res.confirm) {
                    inventoryService.removeItem(id);
                    this.loadData();
                } else {
                    // Reset slide if cancelled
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
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/add-item/index?id=${id}`
        });
    },

    onLongPressItem(e) {
        const index = e.currentTarget.dataset.index;
        // Enter selection mode
        this.setData({ isSelectionMode: true });

        // Select the item
        const items = this.data.items;
        items[index].selected = true;

        const selectedCount = items.filter(i => i.selected).length;
        this.setData({ items, selectedCount });
    }
})
