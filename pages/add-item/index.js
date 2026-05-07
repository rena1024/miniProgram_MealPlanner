// pages/add-item/index.js
const inventoryService = require('../../services/inventory');
const util = require('../../utils/util');

Page({
    data: {
        name: '',
        quantity: 1,
        units: ['个', '斤', 'kg', 'g', '包', '瓶', '盒'],
        unitIndex: 0,
        categories: [
            { id: 'vegetable', name: '蔬菜', icon: '🥬' },
            { id: 'meat', name: '肉类', icon: '🥩' },
            { id: 'fruit', name: '水果', icon: '🍎' },
            { id: 'dairy', name: '乳制品', icon: '🥛' },
            { id: 'snack', name: '零食', icon: '🍪' },
            { id: 'spice', name: '调料', icon: '🧂' },
            { id: 'other', name: '其他', icon: '📦' }
        ],
        categoryIndex: 6, // Default to "Other"
        locations: [
            { id: 'fridge_cold', name: '冷藏' },
            { id: 'fridge_freeze', name: '冷冻' },
            { id: 'room', name: '室温' }
        ],
        locationIndex: 0,
        date: '',
        today: '',
        editId: null, // Store ID if editing
        isCategoryDropdownOpen: false,
        isUnitDropdownOpen: false,
        isLocationDropdownOpen: false
    },

    onLoad(options) {
        const today = new Date().toISOString().split('T')[0];

        if (options.id) {
            // Edit Mode
            const items = inventoryService.getItems(); // Need a getItemById method ideally, or just find it
            const item = items.find(i => i.id === options.id);
            if (item) {
                // Find unit and location indices
                const unitIndex = this.data.units.indexOf(item.unit);
                const locIndex = this.data.locations.findIndex(l => l.id === item.location);

                // Find category index - match by name or id? We saved name.
                // If we saved name, we need to find index by name.
                // Wait, in previous step we saved category.name.
                const catIndex = this.data.categories.findIndex(c => c.name === item.category);

                const dateStr = new Date(item.expireDate).toISOString().split('T')[0];

                this.setData({
                    editId: options.id,
                    name: item.name,
                    quantity: item.quantity,
                    unitIndex: unitIndex >= 0 ? unitIndex : 0,
                    locationIndex: locIndex >= 0 ? locIndex : 0,
                    categoryIndex: catIndex >= 0 ? catIndex : 0,
                    date: dateStr,
                    today
                });

                wx.setNavigationBarTitle({ title: '编辑物品' });
                return;
            }
        }

        // Add Mode
        let locIndex = 0;
        if (options.location) {
            locIndex = this.data.locations.findIndex(l => l.id === options.location);
        }

        this.setData({
            today,
            date: today,
            locationIndex: locIndex >= 0 ? locIndex : 0,
            name: options.name || ''
        });

        if (options.name) {
            this.autoSetExpireDate(options.name);
        }
    },

    onNameInput(e) {
        this.setData({ name: e.detail.value });
    },

    onNameBlur(e) {
        // Auto-detect shelf life when user finishes typing (only for new items)
        if (!this.data.editId) {
            const name = e.detail.value;
            if (name && name.trim()) {
                this.autoSetExpireDate(name);
            }
        }
    },

    autoSetExpireDate(name) {
        const days = inventoryService.autoDetectShelfLife(name);
        const now = new Date();
        now.setDate(now.getDate() + days);
        const dateStr = now.toISOString().split('T')[0];

        this.setData({ date: dateStr });
        wx.showToast({
            title: `已自动推算保质期: ${days}天`,
            icon: 'none',
            duration: 1500
        });
    },

    onQuantityInput(e) {
        this.setData({ quantity: e.detail.value });
    },

    toggleUnitDropdown() {
        this.setData({ isUnitDropdownOpen: !this.data.isUnitDropdownOpen });
    },

    closeUnitDropdown() {
        this.setData({ isUnitDropdownOpen: false });
    },

    selectUnit(e) {
        const index = e.currentTarget.dataset.index;
        this.setData({
            unitIndex: index,
            isUnitDropdownOpen: false
        });
    },

    toggleCategoryDropdown() {
        this.setData({ isCategoryDropdownOpen: !this.data.isCategoryDropdownOpen });
    },

    closeCategoryDropdown() {
        this.setData({ isCategoryDropdownOpen: false });
    },

    selectCategory(e) {
        const index = e.currentTarget.dataset.index;
        this.setData({
            categoryIndex: index,
            isCategoryDropdownOpen: false
        });
    },

    toggleLocationDropdown() {
        this.setData({ isLocationDropdownOpen: !this.data.isLocationDropdownOpen });
    },

    closeLocationDropdown() {
        this.setData({ isLocationDropdownOpen: false });
    },

    selectLocation(e) {
        const index = e.currentTarget.dataset.index;
        this.setData({
            locationIndex: index,
            isLocationDropdownOpen: false
        });
    },

    onDateChange(e) {
        this.setData({ date: e.detail.value });
    },

    onSave() {
        if (!this.data.name) {
            wx.showToast({ title: '请输入名称', icon: 'none' });
            return;
        }

        const expireDate = new Date(this.data.date).getTime();
        const category = this.data.categories[this.data.categoryIndex];

        const itemData = {
            name: this.data.name,
            quantity: this.data.quantity,
            unit: this.data.units[this.data.unitIndex],
            category: category.name,
            categoryIcon: category.icon,
            location: this.data.locations[this.data.locationIndex].id,
            expireDate: expireDate
        };

        if (this.data.editId) {
            inventoryService.updateItem(this.data.editId, itemData);
            wx.showToast({ title: '更新成功' });
        } else {
            inventoryService.addItem(itemData);
            wx.showToast({ title: '添加成功' });
        }

        setTimeout(() => {
            wx.navigateBack();
        }, 1000);
    }
})
