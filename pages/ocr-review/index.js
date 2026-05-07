// pages/ocr-review/index.js
const inventoryService = require('../../services/inventory');
const ocrService = require('../../services/ocr');

Page({
    data: {
        step: 1, // 1: Select Lines, 2: Review Items
        rawLines: [], // Raw text lines from OCR
        items: [], // Parsed items
        locationIndex: 0,
        isLocationDropdownOpen: false, // Location dropdown state
        locations: [
            { id: 'fridge_cold', name: '冷藏' },
            { id: 'fridge_freeze', name: '冷冻' },
            { id: 'room', name: '室温' }
        ],
        categories: [
            { id: 'vegetable', name: '蔬菜', icon: '🥬' },
            { id: 'meat', name: '肉类', icon: '🥩' },
            { id: 'fruit', name: '水果', icon: '🍎' },
            { id: 'dairy', name: '乳制品', icon: '🥛' },
            { id: 'snack', name: '零食', icon: '🍪' },
            { id: 'spice', name: '调料', icon: '🧂' },
            { id: 'other', name: '其他', icon: '📦' }
        ],
        units: ['个', '斤', 'kg', 'g', '包', '瓶', '盒'],
        today: ''
    },

    onLoad(options) {
        const today = new Date().toISOString().split('T')[0];

        // Get raw lines from global data
        const app = getApp();
        const ocrLines = app.globalData.ocrTextLines || [];

        // Initialize raw lines with auto-selection
        const rawLines = ocrLines.map(text => ({
            text: text,
            selected: false // Default uncheck all
        }));

        // Determine location index
        let locationIndex = 0;
        if (options.location && options.location !== 'all') {
            const index = this.data.locations.findIndex(l => l.id === options.location);
            locationIndex = index >= 0 ? index : 0;
        }

        this.setData({
            rawLines,
            today,
            locationIndex
        });
    },

    // --- Step 1: Text Selection ---

    /**
     * Toggle selection of a raw text line
     */
    onToggleLine(e) {
        const index = e.currentTarget.dataset.index;
        const selected = !this.data.rawLines[index].selected;

        this.setData({
            [`rawLines[${index}].selected`]: selected
        });
    },

    /**
     * Select or Deselect All lines
     */
    onToggleSelectAll() {
        const rawLines = this.data.rawLines;
        const hasUnselected = rawLines.some(line => !line.selected);

        // If there are unselected items, select all. Otherwise, deselect all.
        const newStatus = hasUnselected;

        const newRawLines = rawLines.map(line => ({
            ...line,
            selected: newStatus
        }));

        this.setData({ rawLines: newRawLines });
    },

    /**
     * Get count of selected lines
     */
    getSelectedCount() {
        return this.data.rawLines.filter(l => l.selected).length;
    },

    /**
     * Proceed to Step 2: Parse selected lines into items
     */
    onProceedToReview() {
        const selectedLines = this.data.rawLines
            .filter(line => line.selected)
            .map(line => line.text);

        if (selectedLines.length === 0) {
            wx.showToast({
                title: '请至少选择一行文字',
                icon: 'none'
            });
            return;
        }

        // Process each selected line individually to ensure NO items are lost
        let items = selectedLines.map(line => {
            // Try to parse quantity/unit from this specific line
            const parsed = ocrService.parseReceiptText(line);

            if (parsed && parsed.length > 0) {
                // If parser found structure (name + qty), use it
                return parsed[0];
            } else {
                // Fallback: Use the whole line as the item name
                return {
                    name: line,
                    quantity: 1,
                    unit: '个',
                    originalText: line
                };
            }
        });

        // Add metadata (category, expiration, etc.)
        items = items.map(item => {
            const categoryId = ocrService.detectCategory(item.name);
            const categoryInfo = ocrService.getCategoryInfo(categoryId);
            return {
                ...item,
                expireDate: this.getDefaultExpireDate(item.name),
                category: categoryInfo.name,
                categoryIcon: categoryInfo.icon,
                selected: true,
                isCategoryDropdownOpen: false, // Track dropdown state for each item
                isUnitDropdownOpen: false // Track unit dropdown state
            };
        });

        this.setData({
            items,
            step: 2
        });
    },

    // --- Step 2: Item Review ---

    /**
     * Go back to Step 1
     */
    onBackToSelect() {
        this.setData({ step: 1 });
    },

    /**
     * Get default expiration date based on item name
     */
    getDefaultExpireDate(name) {
        const days = inventoryService.autoDetectShelfLife(name);
        const date = new Date();
        date.setDate(date.getDate() + days);
        return date.toISOString().split('T')[0];
    },

    /**
     * Toggle item selection
     */
    onToggleItem(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;
        items[index].selected = !items[index].selected;
        this.setData({ items });
    },

    /**
     * Update item name
     */
    onNameInput(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;
        items[index].name = e.detail.value;
        this.setData({ items });
    },

    /**
     * Update item quantity
     */
    onQuantityInput(e) {
        const index = e.currentTarget.dataset.index;
        const value = e.detail.value;

        // Allow empty string for editing, convert to number if valid
        const quantity = value === '' ? '' : (parseFloat(value) || 1);

        this.setData({
            [`items[${index}].quantity`]: quantity
        });
    },

    /**
     * Toggle unit dropdown for a specific item
     */
    toggleUnitDropdown(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;

        // Close all other dropdowns
        items.forEach((item, i) => {
            if (i !== index) {
                item.isUnitDropdownOpen = false;
            }
        });

        // Toggle this dropdown
        items[index].isUnitDropdownOpen = !items[index].isUnitDropdownOpen;

        this.setData({ items });
    },

    /**
     * Close unit dropdown
     */
    closeUnitDropdown() {
        const items = this.data.items.map(item => ({
            ...item,
            isUnitDropdownOpen: false
        }));
        this.setData({ items });
    },

    /**
     * Select unit from dropdown
     */
    selectUnitOption(e) {
        const itemIndex = parseInt(e.currentTarget.dataset.itemIndex);
        const unit = e.currentTarget.dataset.unit;

        if (itemIndex >= 0 && itemIndex < this.data.items.length) {
            // Clone the items array to trigger view update
            const items = JSON.parse(JSON.stringify(this.data.items));
            items[itemIndex].unit = unit;
            items[itemIndex].isUnitDropdownOpen = false;


            this.setData({ items });
        }
    },

    /**
     * Update item expiration date
     */
    onDateChange(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;
        items[index].expireDate = e.detail.value;
        this.setData({ items });
    },

    /**
     * Toggle category dropdown for a specific item
     */
    toggleCategoryDropdown(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;

        // Close all other dropdowns
        items.forEach((item, i) => {
            if (i !== index) {
                item.isCategoryDropdownOpen = false;
            }
        });

        // Toggle this dropdown
        items[index].isCategoryDropdownOpen = !items[index].isCategoryDropdownOpen;

        this.setData({ items });
    },

    /**
     * Close category dropdown
     */
    closeCategoryDropdown() {
        const items = this.data.items.map(item => ({
            ...item,
            isCategoryDropdownOpen: false
        }));
        this.setData({ items });
    },

    /**
     * Select category from dropdown
     */
    selectCategoryOption(e) {
        const itemIndex = e.currentTarget.dataset.itemIndex;
        const categoryIndex = e.currentTarget.dataset.categoryIndex;
        const items = this.data.items;

        const selectedCategory = this.data.categories[categoryIndex];

        items[itemIndex].category = selectedCategory.name;
        items[itemIndex].categoryIcon = selectedCategory.icon;
        items[itemIndex].isCategoryDropdownOpen = false;

        this.setData({ items });
    },

    /**
     * Toggle location dropdown
     */
    toggleLocationDropdown() {
        this.setData({ isLocationDropdownOpen: !this.data.isLocationDropdownOpen });
    },

    /**
     * Close location dropdown
     */
    closeLocationDropdown() {
        this.setData({ isLocationDropdownOpen: false });
    },

    /**
     * Select location from dropdown
     */
    selectLocationOption(e) {
        const index = e.currentTarget.dataset.index;
        this.setData({
            locationIndex: index,
            isLocationDropdownOpen: false
        });
    },

    /**
     * Delete an item from the list
     */
    onDeleteItem(e) {
        const index = e.currentTarget.dataset.index;
        const items = this.data.items;
        items.splice(index, 1);
        this.setData({ items });
    },

    /**
     * Confirm and add selected items to inventory
     */
    onConfirm() {
        const selectedItems = this.data.items.filter(item => item.selected);

        if (selectedItems.length === 0) {
            wx.showToast({
                title: '请至少选择一个物品',
                icon: 'none'
            });
            return;
        }

        // Get selected location
        const location = this.data.locations[this.data.locationIndex].id;

        // Add all selected items to inventory
        selectedItems.forEach(item => {
            inventoryService.addItem({
                name: item.name,
                quantity: parseFloat(item.quantity) || 1, // Ensure valid quantity
                unit: item.unit,
                category: item.category,
                categoryIcon: item.categoryIcon,
                location: location,
                expireDate: new Date(item.expireDate).getTime()
            });
        });

        wx.showToast({
            title: `成功添加 ${selectedItems.length} 个物品`,
            icon: 'success'
        });

        setTimeout(() => {
            wx.navigateBack();
        }, 1500);
    },

    /**
     * Cancel and go back
     */
    onCancel() {
        wx.navigateBack();
    }
});
