// pages/purchase-review/index.js
// Unified purchase check-in review backed by recoverable stock operations.

const inventoryService = require('../../services/inventory');
const shoppingListService = require('../../services/shopping-list');
const stockOperation = require('../../services/stock-operation');
const inventoryDraft = require('../../services/inventory-draft');
const recipeService = require('../../services/recipes');
const { displayUnit, optionsWithCurrent } = require('../../utils/units');

const BASE_UNITS = ['个', '枚', '根', '只', '片', '块', '颗', '把', '盒', '袋', '瓶', '包', 'g', 'kg', '斤', 'ml', 'l'];
const LOCATIONS = [
    { id: 'fridge_cold', name: '冷藏' },
    { id: 'fridge_freeze', name: '冷冻' },
    { id: 'room', name: '室温' }
];

function normalizeUnit(unit) {
    return inventoryDraft.normalizeUnit(unit || '');
}

function parseShoppingAmount(amount) {
    const text = amount === undefined || amount === null ? '' : String(amount).trim();
    if (!text) return { quantityMode: 'unknown', quantity: '' };
    const number = Number(text);
    if (Number.isFinite(number) && number > 0) {
        return { quantityMode: 'exact', quantity: text };
    }
    return { quantityMode: 'unknown', quantity: '' };
}

function makeUnitOptions(unit) {
    return optionsWithCurrent(BASE_UNITS, unit);
}

function unitIndexFor(options, unit) {
    return Math.max(0, (Array.isArray(options) ? options : []).findIndex(option => option.value === unit));
}

function pad2(value) {
    return String(value).padStart(2, '0');
}

function buildDatePickerState(dateText) {
    const parsed = inventoryDraft.parseLocalDate(dateText);
    const base = parsed || new Date();
    const year = base.getFullYear();
    const month = base.getMonth() + 1;
    const day = base.getDate();
    const currentYear = new Date().getFullYear();
    const yearSet = new Set();
    for (let y = currentYear; y <= currentYear + 5; y++) yearSet.add(y);
    yearSet.add(year);
    const years = Array.from(yearSet).sort((a, b) => a - b);
    const daysInMonth = new Date(year, month, 0).getDate();
    return {
        dateYearOptions: years.map(value => `${value}年`),
        dateMonthOptions: Array.from({ length: 12 }, (_, index) => `${index + 1}月`),
        dateDayOptions: Array.from({ length: daysInMonth }, (_, index) => `${index + 1}日`),
        datePickerValue: [
            Math.max(0, years.indexOf(year)),
            month - 1,
            Math.max(0, Math.min(day - 1, daysInMonth - 1))
        ]
    };
}

function withDatePickerState(draft) {
    return { ...draft, ...buildDatePickerState(draft.date) };
}

function needsDateNotice(drafts) {
    return (Array.isArray(drafts) ? drafts : []).some(draft => !draft.skip && draft.selected && draft.dateEstimated);
}

function makeDraftFromItem(item) {
    const parsed = parseShoppingAmount(item.amount);
    const unit = normalizeUnit(item.unit || '');
    const unitOptions = makeUnitOptions(unit);
    const location = 'fridge_cold';
    const date = inventoryDraft.estimatedDate(item.name || '');
    return withDatePickerState({
        key: 'draft_' + item.id,
        itemId: item.id,
        name: item.name || '',
        recipes: Array.isArray(item.recipes) ? item.recipes.slice() : [],
        legacyChecked: !!item.wasLegacyChecked,
        selected: true,
        skip: false,
        skipReason: '非食材/无需入库',
        quantityMode: parsed.quantityMode,
        quantity: parsed.quantity,
        unit,
        unitOptions,
        unitIndex: unitIndexFor(unitOptions, unit),
        location,
        locationIndex: Math.max(0, LOCATIONS.findIndex(entry => entry.id === location)),
        date,
        dateEstimated: true,
        errors: [],
        saveError: ''
    });
}

function makeDraftFromOperationRow(row, item) {
    const unit = normalizeUnit(row.unit || '');
    const unitOptions = makeUnitOptions(unit);
    const location = row.location || 'fridge_cold';
    const quantityMode = row.skipped ? 'presence' : (row.quantityMode === 'exact' ? 'exact' : 'presence');
    const date = row.date || inventoryDraft.estimatedDate(row.name || '');
    return withDatePickerState({
        key: 'draft_' + (row.shoppingItemId || row.lineId),
        itemId: row.shoppingItemId,
        name: row.name || (item && item.name) || '',
        recipes: Array.isArray(row.recipes) && row.recipes.length
            ? row.recipes.slice()
            : (item && Array.isArray(item.recipes) ? item.recipes.slice() : []),
        legacyChecked: !!(item && item.wasLegacyChecked),
        selected: true,
        skip: !!row.skipped,
        skipReason: row.skipReason || '非食材/无需入库',
        quantityMode,
        quantity: row.quantity === undefined || row.quantity === null ? '' : String(row.quantity),
        unit,
        unitOptions,
        unitIndex: unitIndexFor(unitOptions, unit),
        location,
        locationIndex: Math.max(0, LOCATIONS.findIndex(entry => entry.id === location)),
        date,
        dateEstimated: !row.date,
        errors: [],
        saveError: row.error || ''
    });
}

function countOperationRows(rows) {
    const list = Array.isArray(rows) ? rows : [];
    return {
        applied: list.filter(row => row.status === 'applied').length,
        skipped: list.filter(row => row.status === 'skipped').length,
        failed: list.filter(row => row.status === 'failed').length
    };
}

function recoveryBanner(op) {
    const counts = countOperationRows(op.rows);
    if (op.status === 'awaiting_sync') {
        return {
            type: 'error',
            text: `发现未完成入库：库存已写入 ${counts.applied} 项，清单仍未更新。继续完成只更新清单，不会重复入库。`,
            action: 'retry',
            actionText: '继续更新清单'
        };
    }
    if (op.status === 'partial_failed') {
        return {
            type: 'error',
            text: `发现未完成入库：已入库 ${counts.applied} 项，失败 ${counts.failed} 项。失败项已保留输入，可直接重试。`,
            action: '',
            actionText: ''
        };
    }
    return {
        type: 'info',
        text: '发现未完成入库，可继续完成。',
        action: '',
        actionText: ''
    };
}

function resultRecords(rows) {
    return (Array.isArray(rows) ? rows : [])
        .filter(row => row.status === 'applied' || row.status === 'skipped')
        .map(row => {
            const skipped = row.status === 'skipped';
            const quantityText = row.quantityMode === 'presence'
                ? '只记有无'
                : `${row.quantity}${row.unit ? ' ' + displayUnit(normalizeUnit(row.unit)) : ''}`;
            const location = LOCATIONS.find(entry => entry.id === row.location);
            const locationText = location ? location.name : '位置待确认';
            const recipes = Array.isArray(row.recipes) ? row.recipes : [];
            const sourceText = recipes.length ? `来源：${recipes.join('、')}` : '自由添加';
            return {
                key: row.lineId || row.batchId || row.shoppingItemId,
                name: row.name,
                statusText: skipped ? '无需入库' : '已入库',
                statusType: skipped ? 'muted' : 'success',
                detailText: skipped
                    ? `不新增库存 · 跳过原因：${row.skipReason || '无需入库'}`
                    : `${quantityText} · ${locationText} · ${row.date}${row.defaulted ? ' · 未填数量已按只记有无保存' : ''}`,
                sourceText
            };
        });
}

Page({
    data: {
        mode: 'review',
        drafts: [],
        today: '',
        locationOptions: LOCATIONS,
        summary: '',
        draftCount: 0,
        banner: null,
        bannerAction: '',
        bannerActionText: '',
        selectedCount: 0,
        skippedCount: 0,
        failedCount: 0,
        saving: false,
        locked: false,
        awaitingSync: false,
        needsRepreview: false,
        hasEstimatedDates: false,
        datePickerIndex: -1,
        operationId: '',
        primaryText: '',
        primaryDisabled: true,
        footerTitle: '',
        footerSub: '',
        result: null
    },

    onLoad() {
        this.saving = false;
        this.operationId = '';
        const today = inventoryDraft.formatLocalDate(new Date());
        const op = stockOperation.getRecoverableOperation();
        let drafts = [];
        if (op) {
            const items = shoppingListService.getItems();
            const itemMap = new Map(items.map(item => [item.id, item]));
            const pendingRows = (Array.isArray(op.rows) ? op.rows : []).filter(row => !row.shoppingSynced);
            drafts = pendingRows.map(row => makeDraftFromOperationRow(row, itemMap.get(row.shoppingItemId) || null));
        } else {
            const purchased = shoppingListService.getItems().filter(item => item.status === 'purchased');
            drafts = purchased.map(makeDraftFromItem);
        }
        const awaitingSync = !!(op && op.status === 'awaiting_sync');
        const banner = op ? recoveryBanner(op) : null;
        this.operationId = op ? op.operationId : '';
        this.setData({
            mode: 'review',
            today,
            drafts,
            result: null,
            operationId: this.operationId,
            awaitingSync,
            needsRepreview: false,
            saving: false,
            locked: awaitingSync,
            datePickerIndex: -1,
            banner: banner ? { type: banner.type, text: banner.text } : null,
            bannerAction: banner ? banner.action : '',
            bannerActionText: banner ? banner.actionText : '',
            summary: `共 ${drafts.length} 项已购待处理；带出名称、数量和单位，可修改位置、日期或取消勾选。`
        });
        this.refreshCounts();
    },

    refreshCounts(extra = {}) {
        const drafts = this.data.drafts;
        const selectedCount = drafts.filter(draft => !draft.skip && draft.selected).length;
        const skippedCount = drafts.filter(draft => draft.skip).length;
        const failedCount = drafts.filter(draft => draft.saveError).length;
        const saving = !!this.data.saving;
        const awaitingSync = !!this.data.awaitingSync;
        const needsRepreview = !!this.data.needsRepreview;
        const locked = saving || awaitingSync;
        const total = selectedCount + skippedCount;
        let primaryText = '';
        if (saving) primaryText = '保存中，请勿重复点击…';
        else if (awaitingSync) primaryText = `继续更新清单（${total}）`;
        else if (needsRepreview) primaryText = `重新预览并确认（${total}）`;
        else if (failedCount) primaryText = `重试失败项（${failedCount}）`;
        else if (selectedCount) primaryText = `确认入库（${selectedCount}）`;
        else if (skippedCount) primaryText = `确认跳过（${skippedCount}）`;
        else primaryText = '请选择要处理的食材';

        let footerSub = '库存成功写入后再更新清单';
        if (saving) footerSub = '保存中，按钮已锁定';
        else if (awaitingSync) footerSub = '库存已写入，继续只更新清单';
        else if (failedCount) footerSub = '失败项已保留，可直接重试';
        const hasEstimatedDates = needsDateNotice(drafts);

        this.setData({
            draftCount: drafts.length,
            selectedCount,
            skippedCount,
            failedCount,
            hasEstimatedDates,
            locked,
            primaryText,
            primaryDisabled: saving || total === 0,
            footerTitle: `将入库 ${selectedCount} 项${skippedCount ? ` · 跳过 ${skippedCount} 项` : ''}`,
            footerSub,
            ...extra
        });
    },

    patchDraft(index, patch, extra = {}) {
        const drafts = this.data.drafts.slice();
        if (!drafts[index]) return;
        drafts[index] = { ...drafts[index], errors: [], ...patch };
        this.setData({
            drafts,
            hasEstimatedDates: needsDateNotice(drafts),
            ...extra
        });
    },

    indexOf(e) {
        return Number(e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.index : -1);
    },

    onToggleSelected(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || draft.skip || this.data.locked || this.saving) return;
        this.patchDraft(index, { selected: !draft.selected }, { datePickerIndex: -1 });
        this.refreshCounts();
    },

    onSkipTap(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || this.data.locked || this.saving) return;
        this.patchDraft(index, {
            skip: !draft.skip,
            errors: [],
            saveError: draft.skip ? draft.saveError : ''
        }, { datePickerIndex: -1 });
        this.refreshCounts();
    },

    onNameInput(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || draft.skip || this.data.locked) return;
        draft.name = e.detail.value;
        draft.errors = [];
    },

    onQuantityInput(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || draft.skip || this.data.locked) return;
        draft.quantity = e.detail.value;
        draft.errors = [];
    },

    onSelectUnit(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || this.data.locked) return;
        const unit = e.currentTarget.dataset.unit || '';
        const unitIndex = unitIndexFor(draft.unitOptions, unit);
        this.patchDraft(index, { unit, unitIndex });
    },

    onSelectLocation(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || this.data.locked) return;
        const location = e.currentTarget.dataset.location;
        const locationIndex = LOCATIONS.findIndex(entry => entry.id === location);
        if (locationIndex < 0) return;
        this.patchDraft(index, { locationIndex, location });
    },

    onToggleDatePicker(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || this.data.locked || this.saving) return;
        const opening = this.data.datePickerIndex !== index;
        if (opening) {
            const state = buildDatePickerState(draft.date);
            this.patchDraft(index, state, { datePickerIndex: index });
        } else {
            this.setData({ datePickerIndex: -1 });
        }
    },

    onDatePickerChange(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || this.data.locked) return;
        const values = Array.isArray(e.detail.value) ? e.detail.value : draft.datePickerValue;
        const yearText = String(draft.dateYearOptions[values[0]] || '');
        const year = parseInt(yearText, 10) || new Date().getFullYear();
        const month = Math.max(1, Math.min(12, Number(values[1]) + 1));
        const maxDay = new Date(year, month, 0).getDate();
        const day = Math.max(1, Math.min(maxDay, Number(values[2]) + 1));
        const date = `${year}-${pad2(month)}-${pad2(day)}`;
        const state = buildDatePickerState(date);
        this.patchDraft(index, {
            date,
            dateEstimated: false,
            ...state
        });
    },

    onCloseDatePicker() {
        this.setData({ datePickerIndex: -1 });
    },

    setMode(e) {
        const index = this.indexOf(e);
        const draft = this.data.drafts[index];
        if (!draft || this.data.locked) return;
        const mode = e.currentTarget.dataset.mode;
        if (mode !== 'exact' && mode !== 'presence') return;
        this.patchDraft(index, {
            quantityMode: mode,
            quantity: mode === 'presence' ? '' : draft.quantity
        }, { datePickerIndex: -1 });
        this.refreshCounts();
    },

    onBannerAction() {
        if (this.data.saving || this.data.mode !== 'review') return;
        this.onPrimary();
    },

    onPrimary() {
        if (this.data.saving || this.data.mode !== 'review') return;
        if (this.data.needsRepreview) {
            this.confirmReview(true);
            return;
        }
        this.confirmReview(false);
    },

    confirmReview(forceNew) {
        if (this.saving || this.data.saving || this.data.mode !== 'review') return;
        const drafts = this.data.drafts;
        const included = drafts.filter(draft => draft.skip || draft.selected);
        if (!included.length) {
            this.setData({
                banner: { type: 'error', text: '请至少勾选一项要入库的食材，或跳过非食材；全部取消时请返回清单。' },
                bannerAction: '',
                bannerActionText: ''
            });
            this.refreshCounts();
            return;
        }

        let hasErrors = false;
        drafts.forEach(draft => {
            if (draft.skip || !draft.selected) {
                draft.errors = [];
                return;
            }
            const mode = draft.quantityMode === 'unknown' ? 'presence' : draft.quantityMode;
            draft.errors = inventoryDraft.validateDraft({
                name: String(draft.name || '').trim(),
                quantityMode: mode,
                quantity: mode === 'exact' ? draft.quantity : '',
                unit: mode === 'exact' ? draft.unit : '',
                date: draft.date,
                location: draft.location
            });
            if (draft.errors.length) hasErrors = true;
        });
        if (hasErrors) {
            this.setData({
                drafts: drafts.slice(),
                banner: { type: 'error', text: '有食材字段待确认，请先修正标红项；所有输入已保留。' },
                bannerAction: '',
                bannerActionText: ''
            });
            this.refreshCounts();
            return;
        }

        const existingOp = stockOperation.getRecoverableOperation();
        let operationId = this.operationId || (existingOp ? existingOp.operationId : '');
        if (forceNew && existingOp) {
            if (existingOp.status === 'awaiting_sync') {
                this.setData({
                    banner: { type: 'error', text: '库存已写入，当前只能继续更新清单，不能修改后新建操作。' }
                });
                this.refreshCounts();
                return;
            }
            if (!stockOperation.supersedeOperation(existingOp.operationId)) {
                this.setData({
                    banner: { type: 'error', text: '旧操作暂时无法结束，请稍后重试；输入已保留。' }
                });
                this.refreshCounts();
                return;
            }
            operationId = '';
            this.operationId = '';
        }
        if (!operationId) operationId = stockOperation.createOperationId();
        this.operationId = operationId;

        const lines = included.map(draft => {
            if (draft.skip) {
                return {
                    shoppingItemId: draft.itemId,
                    skipped: true,
                    skipReason: draft.skipReason || '非食材/无需入库',
                    name: draft.name,
                    recipes: draft.recipes
                };
            }
            return {
                shoppingItemId: draft.itemId,
                name: String(draft.name || '').trim(),
                quantityMode: draft.quantityMode,
                quantity: draft.quantity,
                unit: draft.unit,
                location: draft.location,
                date: draft.date,
                recipes: draft.recipes
            };
        });
        const preview = stockOperation.previewStockChange(lines, inventoryService.getItems(), operationId);
        if (!preview.ok) {
            let lineIndex = 0;
            drafts.forEach(draft => {
                if (!draft.skip && !draft.selected) return;
                const failure = preview.errors.find(item => item.index === lineIndex);
                draft.errors = failure ? failure.errors : [];
                lineIndex++;
            });
            this.setData({
                drafts: drafts.slice(),
                banner: { type: 'error', text: '有食材字段待确认，请先修正标红项；所有输入已保留。' },
                bannerAction: '',
                bannerActionText: ''
            });
            this.refreshCounts();
            return;
        }

        const defaultedCount = included.filter(draft =>
            !draft.skip && draft.selected && draft.quantityMode === 'unknown'
        ).length;
        this.saving = true;
        this.setData({
            saving: true,
            needsRepreview: false,
                datePickerIndex: -1,
            banner: null,
            bannerAction: '',
            bannerActionText: '',
            operationId,
            drafts: drafts.slice()
        });
        this.refreshCounts();

        const result = stockOperation.applyStockChange(operationId, preview.rows);
        this.saving = false;
        this.handleApplyResult(result, defaultedCount);
    },

    handleApplyResult(result, defaultedCount) {
        if (!result) {
            this.setData({
                saving: false,
                banner: { type: 'error', text: '保存失败，请重试；所有输入已保留。' },
                bannerAction: '',
                bannerActionText: ''
            });
            this.refreshCounts();
            return;
        }
        if (result.status === 'changed') {
            this.setData({
                saving: false,
                needsRepreview: true,
                operationId: this.operationId,
                banner: { type: 'error', text: '内容已变化，请重新核对后再确认；已入库的食材不会重复增加。' },
                bannerAction: 'repreview',
                bannerActionText: '重新核对并确认'
            });
            this.refreshCounts();
            return;
        }
        if (result.status === 'awaiting_sync') {
            const message = result.message
                || (Array.isArray(result.errors) ? result.errors.join('；') : '')
                || '库存已写入，但清单更新失败，请重试。';
            this.operationId = result.operationId || this.operationId;
            this.setData({
                saving: false,
                awaitingSync: true,
                needsRepreview: false,
                operationId: this.operationId,
                banner: { type: 'error', text: message },
                bannerAction: 'retry',
                bannerActionText: '继续更新清单'
            });
            this.refreshCounts();
            return;
        }
        if (result.status === 'partial_failed') {
            const rows = Array.isArray(result.rows) ? result.rows : [];
            const doneIds = new Set(rows
                .filter(row => row.status === 'applied' || row.status === 'skipped')
                .map(row => row.shoppingItemId));
            const failedMap = new Map(rows
                .filter(row => row.status === 'failed')
                .map(row => [row.shoppingItemId, row.error || '保存失败，请重试']));
            const drafts = this.data.drafts
                .filter(draft => !doneIds.has(draft.itemId))
                .map(draft => failedMap.has(draft.itemId)
                    ? { ...draft, saveError: failedMap.get(draft.itemId), errors: [] }
                    : draft);
            const counts = countOperationRows(rows);
            this.operationId = result.operationId || this.operationId;
            this.setData({
                drafts,
                saving: false,
                awaitingSync: false,
                needsRepreview: false,
                operationId: this.operationId,
                banner: {
                    type: 'error',
                    text: `成功入库 ${counts.applied} 项，跳过 ${counts.skipped} 项，失败 ${counts.failed} 项。失败项已保留输入，可直接重试。`
                },
                bannerAction: '',
                bannerActionText: ''
            });
            this.refreshCounts();
            return;
        }
        if (result.status === 'completed') {
            this.finishToResult(result, defaultedCount);
            return;
        }
        const message = result.message
            || (Array.isArray(result.errors)
                ? result.errors.map(item => typeof item === 'string' ? item : (item && item.errors ? item.errors.join('；') : '')).filter(Boolean).join('；')
                : '')
            || '保存失败，请重试；所有输入已保留。';
        this.setData({
            saving: false,
            banner: { type: 'error', text: message },
            bannerAction: '',
            bannerActionText: ''
        });
        this.refreshCounts();
    },

    finishToResult(result, defaultedCount) {
        const rows = Array.isArray(result.rows) ? result.rows : [];
        const appliedRows = rows.filter(row => row.status === 'applied');
        const skippedRows = rows.filter(row => row.status === 'skipped');
        const defaultedTotal = appliedRows.filter(row => row.defaulted).length;
        const recipeNames = [];
        appliedRows.concat(skippedRows).forEach(row => {
            (Array.isArray(row.recipes) ? row.recipes : []).forEach(name => {
                if (name && !recipeNames.includes(name)) recipeNames.push(name);
            });
        });
        const remainingPurchased = shoppingListService.getPurchasedCount();
        const pendingCount = shoppingListService.getPendingCount();
        const defaultedNotice = defaultedTotal
            ? `提示：其中 ${defaultedTotal} 项未填写数量，已按“只记有无”保存（未默认填 1）。`
            : '';
        if ((defaultedCount || defaultedTotal) && typeof wx.showToast === 'function') {
            wx.showToast({
                title: `${defaultedCount || defaultedTotal} 项按“只记有无”保存`,
                icon: 'none',
                duration: 2000
            });
        }
        const resultView = {
            operationId: result.operationId,
            rows: appliedRows.concat(skippedRows),
            applied: appliedRows.length,
            skipped: skippedRows.length,
            failed: 0,
            defaultedCount: defaultedTotal,
            defaultedNotice,
            records: resultRecords(rows),
            recipeActions: recipeNames.map(name => ({ name, label: `回到${name}` })),
            remainingPurchased,
            remainingNotice: remainingPurchased
                ? `还有 ${remainingPurchased} 项已购待处理保留在清单，未纳入本次操作；可继续复核入库。`
                : '',
            todoNotice: `待购数量已更新：待购 ${pendingCount} 样${remainingPurchased ? ` · 已购待处理 ${remainingPurchased} 项` : ''}。取消已购勾选不能撤销已完成入库。`,
            backLabel: remainingPurchased
                ? `继续处理剩余已购（${remainingPurchased}）`
                : '返回购物清单'
        };
        if (typeof wx.setNavigationBarTitle === 'function') {
            wx.setNavigationBarTitle({ title: '入库结果' });
        }
        this.setData({
            mode: 'result',
            drafts: [],
            result: resultView,
            saving: false,
            locked: false,
            awaitingSync: false,
            needsRepreview: false,
            hasEstimatedDates: false,
                datePickerIndex: -1,
            banner: null,
            bannerAction: '',
            bannerActionText: '',
            operationId: result.operationId
        });
        this.refreshCounts();
    },

    onViewInventory() {
        wx.switchTab({ url: '/pages/inventory/inventory' });
    },

    onBackToRecipe(e) {
        const name = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.name : '';
        if (!name) return;
        const resolved = recipeService.resolveRecipe({ name });
        let url = `/pages/recipe-detail/index?name=${encodeURIComponent(name)}`;
        if (resolved && resolved.status === 'found' && resolved.recipe) {
            const recipe = resolved.recipe;
            url = `/pages/recipe-detail/index?id=${encodeURIComponent(recipe.id)}&name=${encodeURIComponent(recipe.name || recipe.title || name)}`;
        }
        wx.navigateTo({
            url,
            fail: () => wx.showToast({ title: '无法打开菜谱', icon: 'none' })
        });
    },

    onBackToShopping() {
        wx.navigateBack({
            fail: () => wx.redirectTo({ url: '/pages/shopping/shopping' })
        });
    }
});
