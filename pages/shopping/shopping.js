// pages/shopping/shopping.js
const shoppingListService = require('../../services/shopping-list');
const stockOperation = require('../../services/stock-operation');
const { displayUnit, unitLabelOptions } = require('../../utils/units');

const UNITS = ['个', '枚', '根', '只', '片', '块', '颗', '把', '盒', '袋', '瓶', '包', 'g', 'kg', '斤', 'ml', 'l'];

function amountText(item) {
    if (item.status === 'processed') {
        if (item.processedQuantityMode === 'presence') return '只记有无';
        if (item.processedQuantity !== undefined && item.processedQuantity !== null) {
            return `${item.processedQuantity}${item.processedUnit ? ' ' + displayUnit(item.processedUnit) : ''}`.trim();
        }
        if (item.processedText) return item.processedText;
    }
    if (item.amount === undefined || item.amount === null || item.amount === '') {
        return item.unit ? displayUnit(normalizeUnitText(item.unit)) : '';
    }
    return `${item.amount}${item.unit ? ' ' + displayUnit(normalizeUnitText(item.unit)) : ''}`.trim();
}

function normalizeUnitText(unit) {
    const map = { '克': 'g', '千克': 'kg', '公斤': 'kg', '毫升': 'ml', '升': 'l' };
    return map[unit] || unit || '';
}

function decorate(item) {
    const status = item.status || 'pending';
    return {
        ...item,
        status,
        recipes: Array.isArray(item.recipes) ? item.recipes : [],
        amountText: amountText(item),
        isPending: status === 'pending',
        isPurchased: status === 'purchased',
        isProcessed: status === 'processed',
        isSkipped: status === 'skipped',
        isLegacy: !!item.wasLegacyChecked,
        skipReasonTag: status === 'skipped' && item.skipReason && item.skipReason !== '无需入库'
            ? item.skipReason
            : ''
    };
}

function recoveryViewModel(op) {
    if (!op) return null;
    const rows = Array.isArray(op.rows) ? op.rows : [];
    const applied = rows.filter(row => row.status === 'applied').length;
    const failed = rows.filter(row => row.status === 'failed').length;
    let text = '';
    if (op.status === 'awaiting_sync') {
        text = `上次入库还没全部完成：已有 ${applied} 项加入库存，购物清单还未更新。继续只会更新清单，不会重复加入库存。`;
    } else if (op.status === 'partial_failed') {
        text = `上次入库没有全部完成：已加入库存 ${applied} 项，失败 ${failed} 项。失败项的输入已保留，可以直接重试。`;
    } else {
        text = '上次入库还没完成，可以继续处理。';
    }
    return {
        operationId: op.operationId,
        status: op.status,
        text,
        actionLabel: op.status === 'awaiting_sync' ? '继续更新清单' : '继续入库'
    };
}

Page({
    data: {
        items: [],
        pendingItems: [],
        purchasedItems: [],
        processedItems: [],
        skippedItems: [],
        counts: { pending: 0, purchased: 0, processed: 0, skipped: 0, total: 0 },
        uncheckedCount: 0,
        recoverable: null,
        banner: null,
        showAddSheet: false,
        addName: '',
        addAmount: '',
        addUnits: UNITS,
        addUnitLabels: unitLabelOptions(UNITS),
        addUnitIndex: 0
    },

    onShow() {
        this.loadItems();
    },

    loadItems() {
        const rawItems = shoppingListService.getItems();
        const items = rawItems.map(decorate);
        const pendingItems = items.filter(item => item.isPending);
        const purchasedItems = items.filter(item => item.isPurchased);
        const processedItems = items.filter(item => item.isProcessed);
        const skippedItems = items.filter(item => item.isSkipped);
        const recoverable = recoveryViewModel(stockOperation.getRecoverableOperation());
        this.setData({
            items,
            pendingItems,
            purchasedItems,
            processedItems,
            skippedItems,
            counts: {
                pending: pendingItems.length,
                purchased: purchasedItems.length,
                processed: processedItems.length,
                skipped: skippedItems.length,
                total: items.length
            },
            uncheckedCount: pendingItems.length,
            recoverable
        });
    },

    onToggleCheck(e) {
        const id = e.currentTarget.dataset.id;
        const item = this.data.items.find(entry => entry.id === id);
        if (!item) return;
        if (item.isProcessed || item.isSkipped) {
            wx.showToast({ title: '已处理的记录不能取消勾选', icon: 'none' });
            return;
        }
        const saved = shoppingListService.toggleChecked(id);
        if (!saved) {
            wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        } else if (item.isPending) {
            wx.showToast({ title: '已标记为已购，待复核入库', icon: 'none' });
        } else {
            wx.showToast({ title: '已取消已购，回到待购', icon: 'none' });
        }
        this.loadItems();
    },

    onSelectAll() {
        const result = shoppingListService.setCheckedForAll(true);
        if (!result.ok) {
            wx.showToast({ title: '批量勾选失败，请重试', icon: 'none' });
            return;
        }
        this.loadItems();
        if (result.changed) {
            wx.showToast({ title: `已勾选 ${result.changed} 样，待复核入库`, icon: 'none' });
        } else {
            wx.showToast({ title: '没有待购食材', icon: 'none' });
        }
    },

    onCancelSelectAll() {
        const result = shoppingListService.setCheckedForAll(false);
        if (!result.ok) {
            wx.showToast({ title: '取消勾选失败，请重试', icon: 'none' });
            return;
        }
        this.loadItems();
        if (result.changed) {
            wx.showToast({ title: `已退回 ${result.changed} 项到待购`, icon: 'none' });
        } else {
            wx.showToast({ title: '没有已购待处理项', icon: 'none' });
        }
    },

    onRemoveSelected() {
        const count = this.data.counts.purchased || 0;
        if (!count) {
            wx.showToast({ title: '没有已购待处理项', icon: 'none' });
            return;
        }
        if (this.data.recoverable) {
            wx.showToast({ title: '请先完成上次的入库', icon: 'none' });
            return;
        }
        wx.showModal({
            title: '删除所选',
            content: `将移除 ${count} 条已购待处理记录，不会改变库存；待购、已入库和无需入库记录保留。`,
            success: (res) => {
                if (!res.confirm) return;
                const result = shoppingListService.removePurchased();
                this.loadItems();
                if (!result.ok) {
                    wx.showToast({ title: '删除失败，请重试', icon: 'none' });
                } else if (result.removed) {
                    wx.showToast({ title: `已删除 ${result.removed} 项`, icon: 'success' });
                } else {
                    wx.showToast({ title: '没有可删除的已购项', icon: 'none' });
                }
            }
        });
    },

    onRemove(e) {
        const id = e.currentTarget.dataset.id;
        const item = this.data.items.find(entry => entry.id === id);
        if (!item) return;
        const isProcessed = item.isProcessed;
        wx.showModal({
            title: '确认删除',
            content: isProcessed
                ? `确定从清单移除「${item.name}」吗？只删除清单记录，不会删除已入库的库存。`
                : `确定从清单移除「${item.name}」吗？不会改变库存。`,
            success: (res) => {
                if (res.confirm) {
                    const saved = shoppingListService.removeItem(id);
                    this.loadItems();
                    wx.showToast(saved
                        ? { title: '已删除', icon: 'success' }
                        : { title: '删除失败，请重试', icon: 'none' });
                }
            }
        });
    },

    onClearCompleted() {
        const count = (this.data.counts.processed || 0) + (this.data.counts.skipped || 0);
        if (count === 0) {
            wx.showToast({ title: '没有已处理记录', icon: 'none' });
            return;
        }
        wx.showModal({
            title: '清理已处理记录',
            content: `将移除 ${count} 条已入库/无需入库的清单记录，库存中的食材不会被删除。`,
            success: (res) => {
                if (res.confirm) {
                    const saved = shoppingListService.clearCompleted();
                    this.loadItems();
                    if (saved) {
                        this.setData({
                            banner: { type: 'success', text: `已清理 ${count} 条已处理记录；库存未改变。` }
                        });
                        wx.showToast({ title: '已清理', icon: 'success' });
                    } else {
                        wx.showToast({ title: '清理失败，请重试', icon: 'none' });
                    }
                }
            }
        });
    },

    onOpenReview() {
        if (!this.data.counts.purchased) {
            wx.showToast({ title: '请先勾选已买食材', icon: 'none' });
            return;
        }
        wx.navigateTo({
            url: '/pages/purchase-review/index',
            fail: () => wx.showToast({ title: '无法打开复核页', icon: 'none' })
        });
    },

    onContinueOperation() {
        wx.navigateTo({
            url: '/pages/purchase-review/index',
            fail: () => wx.showToast({ title: '无法打开复核页', icon: 'none' })
        });
    },

    onAddFree() {
        this.setData({
            showAddSheet: true,
            addName: '',
            addAmount: '',
            addUnitIndex: 0
        });
    },

    onCloseAdd() {
        this.setData({ showAddSheet: false });
    },

    onAddNameInput(e) {
        this.setData({ addName: e.detail.value });
    },

    onAddAmountInput(e) {
        this.setData({ addAmount: e.detail.value });
    },

    onAddUnitSelect(e) {
        this.setData({ addUnitIndex: Number(e.currentTarget.dataset.index) });
    },

    onSubmitAdd() {
        const name = String(this.data.addName || '').trim();
        if (!name) {
            wx.showToast({ title: '请填写食材名称', icon: 'none' });
            return;
        }
        const amount = String(this.data.addAmount || '').trim();
        const unit = this.data.addUnits[this.data.addUnitIndex] || '';
        const result = shoppingListService.addItems([{ name, amount, unit }], '');
        if (!result.ok) {
            wx.showToast({ title: '添加失败，请重试', icon: 'none' });
            return;
        }
        const merged = result.merged > 0;
        this.setData({
            showAddSheet: false,
            banner: {
                type: 'success',
                text: merged ? `已合并到待购中的「${name}」` : `已自由添加「${name}」`
            }
        });
        this.loadItems();
    },

    stopPropagation() {}
});
