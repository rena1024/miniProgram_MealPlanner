// pages/add-item/index.js
const inventoryService = require('../../services/inventory');
const inventoryDraft = require('../../services/inventory-draft');
const { buildDatePickerState, dateFromPickerValue } = require('../../utils/date-picker');
const { displayUnit, unitLabelOptions } = require('../../utils/units');

function pad2(value) { return String(value).padStart(2, '0'); }
function localDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

Page({
    data: {
        mode: 'entry',
        fromEntry: false,
        recentItems: [],
        multiText: '',
        name: '',
        quantityMode: 'exact',
        quantity: '',
        units: ['个', '斤', 'kg', 'g', 'ml', 'l', '包', '瓶', '盒', '袋'],
        unitLabels: unitLabelOptions(['个', '斤', 'kg', 'g', 'ml', 'l', '包', '瓶', '盒', '袋']),
        unitIndex: 0,
        categories: [
            { id: 'vegetable', name: '蔬菜', icon: '🥬' },
            { id: 'meat', name: '肉类', icon: '🥩' },
            { id: 'seafood', name: '水产', icon: '🦐' },
            { id: 'fruit', name: '水果', icon: '🍎' },
            { id: 'dairy', name: '乳制品', icon: '🥛' },
            { id: 'snack', name: '零食', icon: '🍪' },
            { id: 'spice', name: '调料', icon: '🧂' },
            { id: 'other', name: '其他', icon: '📦' }
        ],
        categoryIndex: 7,
        locations: [
            { id: 'fridge_cold', name: '冷藏' },
            { id: 'fridge_freeze', name: '冷冻' },
            { id: 'room', name: '室温' }
        ],
        locationIndex: 0,
        date: '',
        today: '',
        dateEstimated: false,
        editId: null,
        isRecent: false,
        datePickerOpen: false,
        dateYearOptions: [],
        dateMonthOptions: [],
        dateDayOptions: [],
        datePickerValue: []
    },

    onLoad(options) {
        const today = localDate(new Date());
        let locationIndex = 0;
        if (options.location && options.location !== 'all') {
            const index = this.data.locations.findIndex(l => l.id === options.location);
            if (index >= 0) locationIndex = index;
        }

        if (options.mode === 'multi') {
            this.setData({ mode: 'multi', today, locationIndex, multiText: '' });
            wx.setNavigationBarTitle({ title: '多行文本录入' });
            return;
        }

        if (!options.id && !options.recent && !options.name && !options.mode) {
            this.setData({ mode: 'entry', today, locationIndex });
            wx.setNavigationBarTitle({ title: '添加食材' });
            return;
        }

        if (options.id) {
            const items = inventoryService.getItems();
            const item = items.find(i => i.id === options.id);
            if (item) {
                const unitIndex = this.data.units.indexOf(item.unit);
                const locIndex = this.data.locations.findIndex(l => l.id === item.location);
                const catIndex = this.data.categories.findIndex(c => c.name === item.category);
                const dateStr = item.expireDate ? localDate(new Date(item.expireDate)) : today;
                this.setData({
                    mode: 'manual',
                    fromEntry: false,
                    editId: options.id,
                    name: item.name,
                    quantityMode: item.quantityMode === 'presence' ? 'presence' : 'exact',
                    quantity: item.quantityMode === 'presence' ? '' : item.quantity,
                    unitIndex: unitIndex >= 0 ? unitIndex : 0,
                    locationIndex: locIndex >= 0 ? locIndex : 0,
                    categoryIndex: catIndex >= 0 ? catIndex : 0,
                    date: dateStr,
                    today,
                    dateEstimated: false
                });
                wx.setNavigationBarTitle({ title: '编辑物品' });
                return;
            }
        }

        if (options.recent === '1' && options.name) {
            const name = decodeURIComponent(options.name);
            const item = inventoryService.getItems()
                .slice()
                .sort((a, b) => (b.addDate || 0) - (a.addDate || 0))
                .find(entry => entry.name === name);
            if (item) {
                const unitIndex = this.data.units.indexOf(item.unit);
                const locIndex = this.data.locations.findIndex(l => l.id === item.location);
                const catIndex = this.data.categories.findIndex(c => c.name === item.category);
                const dateStr = item.expireDate ? localDate(new Date(item.expireDate)) : today;
                this.setData({
                    mode: 'manual',
                    fromEntry: false,
                    name: item.name,
                    quantityMode: item.quantityMode === 'presence' ? 'presence' : 'exact',
                    quantity: item.quantityMode === 'presence' ? '' : item.quantity,
                    unitIndex: unitIndex >= 0 ? unitIndex : 0,
                    locationIndex: locIndex >= 0 ? locIndex : 0,
                    categoryIndex: catIndex >= 0 ? catIndex : 0,
                    date: dateStr,
                    today,
                    dateEstimated: false,
                    isRecent: true
                });
                wx.setNavigationBarTitle({ title: '最近添加' });
                return;
            }
        }

        this.setData({ mode: 'manual', fromEntry: false, today, date: today, locationIndex, name: options.name || '' });
        if (options.name) {
            this.autoSetExpireDate(options.name);
        }
    },

    onSelectMethod(e) {
        const method = e.currentTarget.dataset.method;
        if (method === 'manual') {
            this.setData({
                mode: 'manual',
                fromEntry: true,
                editId: null,
                isRecent: false,
                name: '',
                quantityMode: 'exact',
                quantity: '',
                date: this.data.today,
                dateEstimated: false,
                unitIndex: 0,
                categoryIndex: 7,
                locationIndex: 0,
                datePickerOpen: false
            });
            wx.setNavigationBarTitle({ title: '手动录入' });
            return;
        }
        if (method === 'multi') {
            this.setData({ mode: 'multi', multiText: '', fromEntry: true });
            wx.setNavigationBarTitle({ title: '多行文本录入' });
            return;
        }
        if (method === 'recent') {
            const seen = new Set();
            const recentItems = inventoryService.getItems()
                .slice()
                .sort((a, b) => (b.addDate || 0) - (a.addDate || 0))
                .filter(item => {
                    if (!item.name || seen.has(item.name)) return false;
                    seen.add(item.name);
                    return true;
                })
                .slice(0, 8)
                .map(item => ({
                    id: item.id,
                    name: item.name,
                    icon: item.categoryIcon || '🥬',
                    quantityText: item.quantityMode === 'presence'
                        ? '有 · 数量未记录'
                        : `${item.quantity !== undefined && item.quantity !== null ? item.quantity : '数量未知'}${item.unit ? ' ' + displayUnit(item.unit) : ''}`
                }));
            this.setData({ mode: 'recent', recentItems, fromEntry: true });
            wx.setNavigationBarTitle({ title: '最近添加' });
            return;
        }
        if (method === 'receipt') {
            const app = getApp();
            app.globalData.startReceiptScan = {
                location: this.data.locations[this.data.locationIndex].id
            };
            wx.navigateBack();
        }
    },

    onRecentPick(e) {
        const name = e.currentTarget.dataset.name;
        const item = inventoryService.getItems()
            .slice()
            .sort((a, b) => (b.addDate || 0) - (a.addDate || 0))
            .find(entry => entry.name === name);
        if (!item) return;
        const unitIndex = this.data.units.indexOf(item.unit);
        const locIndex = this.data.locations.findIndex(l => l.id === item.location);
        const catIndex = this.data.categories.findIndex(c => c.name === item.category);
        const dateStr = item.expireDate ? localDate(new Date(item.expireDate)) : this.data.today;
        this.setData({
            mode: 'manual',
            fromEntry: true,
            isRecent: true,
            name: item.name,
            quantityMode: item.quantityMode === 'presence' ? 'presence' : 'exact',
            quantity: item.quantityMode === 'presence' ? '' : item.quantity,
            unitIndex: unitIndex >= 0 ? unitIndex : 0,
            locationIndex: locIndex >= 0 ? locIndex : 0,
            categoryIndex: catIndex >= 0 ? catIndex : 0,
            date: dateStr,
            dateEstimated: false,
            datePickerOpen: false
        });
        wx.setNavigationBarTitle({ title: '最近添加' });
    },

    onBackToEntry() {
        if (!this.data.fromEntry) {
            wx.navigateBack();
            return;
        }
        this.setData({ mode: 'entry', fromEntry: false, isRecent: false, editId: null, datePickerOpen: false });
        wx.setNavigationBarTitle({ title: '添加食材' });
    },

    onNameInput(e) {
        this.setData({ name: e.detail.value });
    },

    onNameBlur(e) {
        if (!this.data.editId && !this.data.isRecent) {
            const name = e.detail.value;
            if (name && name.trim()) this.autoSetExpireDate(name);
        }
    },

    autoSetExpireDate(name) {
        const days = inventoryService.autoDetectShelfLife(name);
        const date = new Date();
        date.setDate(date.getDate() + days);
        this.setData({ date: localDate(date), dateEstimated: true, datePickerOpen: false });
        wx.showToast({
            title: `已自动推算保质期: ${days}天`,
            icon: 'none',
            duration: 1500
        });
    },

    setQuantityMode(e) {
        this.setData({ quantityMode: e.currentTarget.dataset.mode });
    },

    onMultiInput(e) {
        this.setData({ multiText: e.detail.value });
    },

    onParseMulti() {
        const text = this.data.multiText || '';
        if (!text.trim()) {
            wx.showToast({ title: '请输入要解析的文本', icon: 'none' });
            return;
        }
        const drafts = inventoryDraft.buildDrafts(text, '多行文本');
        if (!drafts.length) {
            wx.showToast({ title: '没有解析出可确认的食材', icon: 'none' });
            return;
        }
        const app = getApp();
        app.globalData.reviewDrafts = drafts;
        app.globalData.reviewSource = '多行文本';
        const location = this.data.locations[this.data.locationIndex].id;
        wx.navigateTo({ url: `/pages/ocr-review/index?source=multi&location=${location}` });
    },

    onQuantityInput(e) {
        this.setData({ quantity: e.detail.value });
    },

    selectUnit(e) {
        this.setData({ unitIndex: Number(e.currentTarget.dataset.index) });
    },

    selectCategory(e) {
        this.setData({ categoryIndex: Number(e.currentTarget.dataset.index) });
    },

    selectLocation(e) {
        this.setData({ locationIndex: Number(e.currentTarget.dataset.index) });
    },

    onToggleDatePicker() {
        if (this.data.datePickerOpen) {
            this.setData({ datePickerOpen: false });
            return;
        }
        const state = buildDatePickerState(this.data.date);
        this.setData({ datePickerOpen: true, ...state });
    },

    onDatePickerChange(e) {
        const next = dateFromPickerValue(this.data, e.detail.value);
        this.setData({
            date: next.date,
            dateEstimated: false,
            dateYearOptions: next.dateYearOptions,
            dateMonthOptions: next.dateMonthOptions,
            dateDayOptions: next.dateDayOptions,
            datePickerValue: next.datePickerValue
        });
    },

    onCloseDatePicker() {
        this.setData({ datePickerOpen: false });
    },

    onSave() {
        const category = this.data.categories[this.data.categoryIndex];
        const unit = this.data.units[this.data.unitIndex];
        const location = this.data.locations[this.data.locationIndex];
        const draft = {
            name: String(this.data.name || '').trim(),
            quantityMode: this.data.quantityMode,
            quantity: this.data.quantity,
            unit,
            date: this.data.date,
            location: location.id,
            category: category.name,
            categoryIcon: category.icon
        };
        const errors = inventoryDraft.validateDraft(draft);
        if (errors.length) {
            wx.showToast({ title: errors[0], icon: 'none' });
            return;
        }
        const itemData = inventoryDraft.toInventoryItem(draft);
        let saved;
        if (this.data.editId) {
            saved = inventoryService.updateItem(this.data.editId, itemData);
        } else {
            saved = !!inventoryService.addItem(itemData);
        }
        if (!saved) {
            wx.showToast({ title: '保存失败，请重试', icon: 'none' });
            return;
        }
        wx.showToast({ title: this.data.editId ? '更新成功' : '添加成功' });
        setTimeout(() => wx.navigateBack(), 800);
    }
});
