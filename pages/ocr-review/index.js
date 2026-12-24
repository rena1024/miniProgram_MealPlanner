// pages/ocr-review/index.js
const inventoryService = require('../../services/inventory');
const inventoryDraft = require('../../services/inventory-draft');
const ocrService = require('../../services/ocr');
const { buildDatePickerState, dateFromPickerValue } = require('../../utils/date-picker');
const { optionsWithCurrent } = require('../../utils/units');

const CATEGORIES = ['蔬菜', '肉类', '水产', '水果', '乳制品', '零食', '调料', '其他'];
const CATEGORY_ICONS = { '蔬菜': '🥬', '肉类': '🥩', '水产': '🦐', '水果': '🍎', '乳制品': '🥛', '零食': '🍪', '调料': '🧂', '其他': '📦' };
const UNITS = ['个', '枚', '根', '只', '片', '块', '颗', '把', '盒', '袋', '瓶', '包', 'g', 'kg', '斤', 'ml', 'l'];
const LOCATIONS = [
    { id: 'fridge_cold', name: '冷藏' },
    { id: 'fridge_freeze', name: '冷冻' },
    { id: 'room', name: '室温' }
];

function cloneDrafts(drafts) {
    return drafts.map((draft, index) => {
        const categoryInfo = ocrService.getCategoryInfo(ocrService.detectCategory(draft.name || ''));
        const category = draft.category || categoryInfo.name;
        const location = draft.location || 'fridge_cold';
        const unit = draft.unit || '';
        const unitOptions = optionsWithCurrent(UNITS, unit);
        return {
            key: 'draft_' + index,
            selected: true,
            source: draft.source || '手动',
            rawText: draft.rawText || '',
            name: draft.name || '',
            quantityMode: draft.quantityMode || 'unknown',
            quantity: draft.quantity !== null && draft.quantity !== undefined ? String(draft.quantity) : '',
            unit,
            unitOptions,
            unitIndex: Math.max(0, unitOptions.findIndex(option => option.value === unit)),
            category,
            categoryIcon: CATEGORY_ICONS[category] || draft.categoryIcon || categoryInfo.icon,
            categoryIndex: Math.max(0, CATEGORIES.indexOf(category)),
            location,
            locationIndex: Math.max(0, LOCATIONS.findIndex(item => item.id === location)),
            date: draft.date || inventoryDraft.estimatedDate(draft.name || ''),
            dateEstimated: draft.dateEstimated !== false,
            confirmReasons: Array.isArray(draft.confirmReasons) ? draft.confirmReasons.slice() : [],
            duplicate: !!draft.duplicate,
            unrecognized: !!draft.unrecognized,
            errors: [],
            saveError: ''
        };
    });
}

Page({
    data: {
        drafts: [],
        units: UNITS,
        categories: CATEGORIES,
        categoryOptions: CATEGORIES.map(name => ({ name, icon: CATEGORY_ICONS[name] })),
        locations: LOCATIONS,
        locationNames: LOCATIONS.map(item => item.name),
        today: '',
        source: '草稿复核',
        summary: '',
        banner: null,
        selectedCount: 0,
        failedCount: 0,
        datePickerIndex: -1,
        dateYearOptions: [],
        dateMonthOptions: [],
        dateDayOptions: [],
        datePickerValue: []
    },

    onLoad(options) {
        const app = getApp();
        let drafts = Array.isArray(app.globalData.reviewDrafts) ? app.globalData.reviewDrafts : null;
        let source = app.globalData.reviewSource || '';
        if (!drafts) {
            const lines = Array.isArray(app.globalData.ocrTextLines) ? app.globalData.ocrTextLines : [];
            const parsed = inventoryDraft.parseLines(lines, source || '小票识别');
            drafts = parsed.drafts;
            source = source || '小票识别';
        }
        const location = options && options.location && LOCATIONS.some(item => item.id === options.location)
            ? options.location : 'fridge_cold';
        const prepared = cloneDrafts(drafts || []).map(draft => {
            draft.location = location;
            draft.locationIndex = Math.max(0, LOCATIONS.findIndex(item => item.id === draft.location));
            return draft;
        });
        app.globalData.reviewDrafts = null;
        app.globalData.reviewSource = '';
        app.globalData.ocrTextLines = [];
        // 多行文本和最近添加均从添加页进入（库存 → 添加页 → 复核页），保存后直接回库存管理，不再停留在中间页
        this.returnDelta = options && (options.source === 'multi' || options.source === 'recent') ? 2 : 1;
        const today = inventoryDraft.formatLocalDate(new Date());
        this.setData({
            drafts: prepared,
            source: source || '草稿复核',
            today,
            datePickerIndex: -1,
            summary: `共 ${prepared.length} 项食材，来自${source || '手动录入'}。请核对名称、数量或只记有无，以及日期。`
        });
        this.refreshCounts();
    },

    refreshCounts() {
        const drafts = this.data.drafts;
        this.setData({
            selectedCount: drafts.filter(draft => draft.selected).length,
            failedCount: drafts.filter(draft => draft.selected && draft.saveError).length
        });
    },

    toggleSelected(e) {
        const index = Number(e.currentTarget.dataset.index);
        const drafts = this.data.drafts.slice();
        const draft = { ...drafts[index], selected: !drafts[index].selected };
        drafts[index] = draft;
        this.setData({ drafts });
        this.refreshCounts();
    },

    onNameInput(e) {
        const index = Number(e.currentTarget.dataset.index);
        const drafts = this.data.drafts.slice();
        drafts[index] = { ...drafts[index], name: e.detail.value, errors: [], saveError: '' };
        this.setData({ drafts });
    },

    setMode(e) {
        const index = Number(e.currentTarget.dataset.index);
        const mode = e.currentTarget.dataset.mode;
        const drafts = this.data.drafts.slice();
        const draft = drafts[index];
        const confirmReasons = draft.confirmReasons.filter(reason =>
            !/未标明数量|未标明单位|无法识别名称和数量/.test(reason));
        drafts[index] = {
            ...draft,
            quantityMode: mode,
            quantity: mode === 'presence' ? '' : draft.quantity,
            confirmReasons,
            errors: [],
            saveError: ''
        };
        this.setData({ drafts });
        this.refreshCounts();
    },

    onQuantityInput(e) {
        const index = Number(e.currentTarget.dataset.index);
        const drafts = this.data.drafts.slice();
        drafts[index] = { ...drafts[index], quantity: e.detail.value, errors: [], saveError: '' };
        this.setData({ drafts });
    },

    onSelectUnit(e) {
        const index = Number(e.currentTarget.dataset.index);
        const unit = e.currentTarget.dataset.unit || '';
        const drafts = this.data.drafts.slice();
        drafts[index] = {
            ...drafts[index],
            unit,
            unitIndex: Math.max(0, (drafts[index].unitOptions || []).findIndex(option => option.value === unit)),
            errors: [],
            saveError: ''
        };
        this.setData({ drafts });
    },

    onSelectCategory(e) {
        const index = Number(e.currentTarget.dataset.index);
        const category = e.currentTarget.dataset.category;
        const categoryIndex = CATEGORIES.indexOf(category);
        if (categoryIndex < 0) return;
        const drafts = this.data.drafts.slice();
        drafts[index] = {
            ...drafts[index],
            category,
            categoryIcon: CATEGORY_ICONS[category] || drafts[index].categoryIcon,
            categoryIndex
        };
        this.setData({ drafts });
    },

    onSelectLocation(e) {
        const index = Number(e.currentTarget.dataset.index);
        const location = e.currentTarget.dataset.location;
        const locationIndex = LOCATIONS.findIndex(item => item.id === location);
        if (locationIndex < 0) return;
        const drafts = this.data.drafts.slice();
        drafts[index] = { ...drafts[index], locationIndex, location, errors: [], saveError: '' };
        this.setData({ drafts });
    },

    onToggleDatePicker(e) {
        const index = Number(e.currentTarget.dataset.index);
        if (this.data.datePickerIndex === index) {
            this.setData({ datePickerIndex: -1 });
            return;
        }
        const draft = this.data.drafts[index];
        if (!draft) return;
        const state = buildDatePickerState(draft.date);
        this.setData({ datePickerIndex: index, ...state });
    },

    onDatePickerChange(e) {
        const index = this.data.datePickerIndex;
        if (index < 0) return;
        const next = dateFromPickerValue(this.data, e.detail.value);
        const drafts = this.data.drafts.slice();
        drafts[index] = {
            ...drafts[index],
            date: next.date,
            dateEstimated: false,
            errors: [],
            saveError: ''
        };
        this.setData({
            drafts,
            dateYearOptions: next.dateYearOptions,
            dateMonthOptions: next.dateMonthOptions,
            dateDayOptions: next.dateDayOptions,
            datePickerValue: next.datePickerValue
        });
    },

    onCloseDatePicker() {
        this.setData({ datePickerIndex: -1 });
    },

    onSave() {
        const drafts = this.data.drafts.slice();
        const selectedEntries = [];
        let hasErrors = false;
        drafts.forEach((draft, index) => {
            if (!draft.selected) return;
            const defaultPresence = draft.quantityMode === 'unknown';
            const working = defaultPresence
                ? {
                    ...draft,
                    quantityMode: 'presence',
                    quantity: '',
                    unit: '',
                    wasDefaulted: true,
                    confirmReasons: draft.confirmReasons.filter(reason => !/未标明数量|未标明单位/.test(reason))
                }
                : draft;
            const errors = inventoryDraft.validateDraft({
                name: working.name,
                quantityMode: working.quantityMode,
                quantity: working.quantity,
                unit: working.unit,
                date: working.date,
                location: working.location
            });
            drafts[index] = { ...draft, errors, saveError: errors.length ? draft.saveError : '' };
            if (errors.length) hasErrors = true;
            else selectedEntries.push({
                draftIndex: index,
                item: inventoryDraft.toInventoryItem(working),
                defaulted: defaultPresence || !!draft.wasDefaulted,
                working
            });
        });

        if (!selectedEntries.length && !hasErrors) {
            wx.showToast({ title: '请至少勾选一条要保存的食材', icon: 'none' });
            return;
        }
        if (hasErrors) {
            this.setData({ drafts, banner: { type: 'error', text: '有食材信息待确认，请先修正标红项；所有输入已保留。' } });
            this.refreshCounts();
            return;
        }

        selectedEntries.forEach(entry => {
            if (entry.working !== drafts[entry.draftIndex]) {
                drafts[entry.draftIndex] = { ...entry.working, errors: [], saveError: '' };
            }
        });

        const result = inventoryService.saveItems(selectedEntries.map(entry => entry.item), { mergeSameDay: true });
        const failedMap = new Map();
        (result.failed || []).forEach(failure => {
            failedMap.set(failure.index, (failure.errors || ['保存失败，请重试']).join('；'));
        });
        const savedDraftIndexes = new Set();
        let savedDefaultedCount = 0;
        selectedEntries.forEach((entry, itemIndex) => {
            if (!failedMap.has(itemIndex)) {
                savedDraftIndexes.add(entry.draftIndex);
                if (entry.defaulted) savedDefaultedCount++;
            } else {
                drafts[entry.draftIndex] = {
                    ...drafts[entry.draftIndex],
                    saveError: failedMap.get(itemIndex),
                    errors: []
                };
            }
        });
        const remaining = drafts.filter((_, index) => !savedDraftIndexes.has(index));
        const failedCount = remaining.filter(draft => draft.selected && draft.saveError).length;
        const savedCount = savedDraftIndexes.size;
        const defaultHint = savedDefaultedCount
            ? `其中 ${savedDefaultedCount} 项未确认数量，已按“只记有无”保存。`
            : '';
        let banner;
        if (failedCount) {
            banner = { type: 'error', text: `已保存 ${savedCount} 项，${failedCount} 项失败；失败项已保留，仅需重试失败项。${defaultHint}` };
        } else if (remaining.some(draft => !draft.selected)) {
            banner = { type: 'success', text: `已保存 ${savedCount} 项，未勾选的 ${remaining.length} 项已跳过。${defaultHint}` };
        } else {
            banner = { type: 'success', text: `成功保存 ${savedCount} 项。${defaultHint}` };
        }
        this.setData({ drafts: remaining, banner, datePickerIndex: -1 });
        this.refreshCounts();

        if (savedDefaultedCount) {
            wx.showToast({
                title: `${savedDefaultedCount} 项按“只记有无”保存`,
                icon: 'none',
                duration: 2000
            });
        }
        if (!failedCount && !remaining.length) {
            if (!savedDefaultedCount) {
                wx.showToast({ title: `成功保存 ${savedCount} 项`, icon: 'success' });
            }
            setTimeout(() => {
                const delta = this.returnDelta === 2 ? 2 : 1;
                if (delta === 1) {
                    wx.navigateBack();
                    return;
                }
                let safeDelta = delta;
                if (typeof getCurrentPages === 'function') {
                    const pages = getCurrentPages();
                    const maxDelta = Math.max(1, ((pages && pages.length) || 2) - 1);
                    safeDelta = Math.min(delta, maxDelta);
                }
                wx.navigateBack({ delta: safeDelta });
            }, 800);
        }
    },

    onCancel() {
        wx.navigateBack();
    }
});
