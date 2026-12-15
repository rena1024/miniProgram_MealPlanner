// pages/ocr-review/index.js
const inventoryService = require('../../services/inventory');
const inventoryDraft = require('../../services/inventory-draft');
const ocrService = require('../../services/ocr');

const CATEGORIES = ['蔬菜', '肉类', '水果', '乳制品', '零食', '调料', '其他'];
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
        return {
            key: 'draft_' + index,
            selected: true,
            source: draft.source || '手动',
            rawText: draft.rawText || '',
            name: draft.name || '',
            quantityMode: draft.quantityMode || 'unknown',
            quantity: draft.quantity !== null && draft.quantity !== undefined ? String(draft.quantity) : '',
            unit,
            unitIndex: Math.max(0, ['个', '根', '只', '盒', '袋', '瓶', '包', 'g', 'kg', '斤', 'ml', 'l'].indexOf(unit)),
            category,
            categoryIcon: draft.categoryIcon || categoryInfo.icon,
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
        units: ['个', '根', '只', '盒', '袋', '瓶', '包', 'g', 'kg', '斤', 'ml', 'l'],
        categories: CATEGORIES,
        locations: LOCATIONS,
        locationNames: LOCATIONS.map(item => item.name),
        today: '',
        source: '草稿复核',
        summary: '',
        banner: null,
        selectedCount: 0,
        failedCount: 0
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
        const today = inventoryDraft.formatLocalDate(new Date());
        this.setData({
            drafts: prepared,
            source: source || '草稿复核',
            today,
            summary: `共 ${prepared.length} 条草稿；来源：${source || '草稿复核'}。请核对名称、数量或只记有无，以及估算日期。`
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

    onUnitChange(e) {
        const index = Number(e.currentTarget.dataset.index);
        const unitIndex = Number(e.detail.value);
        const drafts = this.data.drafts.slice();
        drafts[index] = { ...drafts[index], unit: this.data.units[unitIndex], unitIndex, errors: [], saveError: '' };
        this.setData({ drafts });
    },

    onDateChange(e) {
        const index = Number(e.currentTarget.dataset.index);
        const drafts = this.data.drafts.slice();
        drafts[index] = { ...drafts[index], date: e.detail.value, dateEstimated: false, errors: [], saveError: '' };
        this.setData({ drafts });
    },

    onCategoryChange(e) {
        const index = Number(e.currentTarget.dataset.index);
        const categoryIndex = Number(e.detail.value);
        const drafts = this.data.drafts.slice();
        drafts[index] = {
            ...drafts[index],
            category: CATEGORIES[categoryIndex],
            categoryIcon: ocrService.getCategoryInfo(ocrService.detectCategory(drafts[index].name || '')).icon,
            categoryIndex
        };
        this.setData({ drafts });
    },

    onLocationChange(e) {
        const index = Number(e.currentTarget.dataset.index);
        const locationIndex = Number(e.detail.value);
        const drafts = this.data.drafts.slice();
        drafts[index] = { ...drafts[index], locationIndex, location: LOCATIONS[locationIndex].id, errors: [], saveError: '' };
        this.setData({ drafts });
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
            wx.showToast({ title: '请至少勾选一条要保存的草稿', icon: 'none' });
            return;
        }
        if (hasErrors) {
            this.setData({ drafts, banner: { type: 'error', text: '有草稿字段待确认，请先修正标红项；所有输入已保留。' } });
            this.refreshCounts();
            return;
        }

        selectedEntries.forEach(entry => {
            if (entry.working !== drafts[entry.draftIndex]) {
                drafts[entry.draftIndex] = { ...entry.working, errors: [], saveError: '' };
            }
        });

        const result = inventoryService.saveItems(selectedEntries.map(entry => entry.item));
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
        this.setData({ drafts: remaining, banner });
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
            setTimeout(() => wx.navigateBack(), 800);
        }
    },

    onCancel() {
        wx.navigateBack();
    }
});
