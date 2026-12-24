const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const store = {};
const toasts = [];
const navs = { to: [], switchTab: [], redirect: [], back: 0 };
let writeHook = null;
const app = { globalData: {} };

global.wx = {
    getStorageSync(key) {
        return store[key];
    },
    setStorageSync(key, value) {
        if (writeHook && writeHook(key, value)) throw new Error('write failed');
        store[key] = value;
    },
    showToast(options) { toasts.push(options); },
    showModal(options) { if (options && options.success) options.success({ confirm: true }); },
    navigateTo(options) {
        navs.to.push(options.url);
        if (options && options.success) options.success();
    },
    navigateBack(options) {
        navs.back++;
        if (options && options.success) options.success();
    },
    redirectTo(options) { navs.redirect.push(options.url); },
    switchTab(options) { navs.switchTab.push(options.url); },
    setNavigationBarTitle() {},
    getMenuButtonBoundingClientRect() { return { top: 25, height: 32 }; },
    createInnerAudioContext() {
        return { stop() {}, play() {}, onError() {}, destroy() {} };
    },
    onAccelerometerChange() {},
    offAccelerometerChange() {},
    startAccelerometer() {},
    stopAccelerometer() {}
};
global.getApp = () => app;

const inventoryDraft = require('../services/inventory-draft');
const inventory = require('../services/inventory');
const shoppingList = require('../services/shopping-list');
const stockOperation = require('../services/stock-operation');

let reviewConfig;
let shoppingConfig;
let detailConfig;
let myConfig;
let homeConfig;
function loadConfig(modulePath, assign) {
    global.Page = definition => { assign(definition); };
    delete require.cache[require.resolve(modulePath)];
    require(modulePath);
}
loadConfig('../pages/purchase-review/index', config => { reviewConfig = config; });
loadConfig('../pages/shopping/shopping', config => { shoppingConfig = config; });
loadConfig('../pages/recipe-detail/index', config => { detailConfig = config; });
loadConfig('../pages/my/my', config => { myConfig = config; });
loadConfig('../pages/index/index', config => { homeConfig = config; });

function addDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return inventoryDraft.formatLocalDate(date);
}

function futureTimestamp(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.getTime();
}

function resetData(seed = {}) {
    Object.keys(store).forEach(key => { delete store[key]; });
    Object.assign(store, JSON.parse(JSON.stringify(seed)));
    writeHook = null;
    toasts.length = 0;
    navs.to.length = 0;
    navs.switchTab.length = 0;
    navs.redirect.length = 0;
    navs.back = 0;
    app.globalData = {};
    inventory.items = [];
    inventory.loadItems();
    shoppingList.items = [];
    shoppingList.loadFromStorage();
}

function baseInventory() {
    return [
        { id: 'inv_tomato', name: '番茄', quantityMode: 'exact', quantity: 2, unit: '个', location: 'fridge_cold', expireDate: futureTimestamp(2), category: '蔬菜' },
        { id: 'inv_scallion', name: '葱', quantityMode: 'exact', quantity: 1, unit: '根', location: 'fridge_cold', expireDate: futureTimestamp(4), category: '蔬菜' },
        { id: 'inv_oil', name: '油', quantityMode: 'exact', quantity: 10, unit: 'ml', location: 'room', expireDate: futureTimestamp(30), category: '调料' }
    ];
}

function createPage(config) {
    return {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch, callback) {
            Object.keys(patch).forEach(key => {
                if (patch[key] === undefined) throw new Error('undefined setData value: ' + key);
            });
            Object.assign(this.data, patch);
            if (typeof callback === 'function') callback();
        }
    };
}

function openReviewPage() {
    const page = createPage(reviewConfig);
    page.onLoad({});
    return page;
}

function seededShopping(extra = []) {
    return [
        { id: 'shop_egg', name: '鸡蛋', amount: '6', unit: '个', recipes: ['西红柿炒鸡蛋', '紫菜蛋花汤'], status: 'purchased', checked: true, addedAt: 1, updatedAt: 1 },
        ...extra
    ];
}

test('购物清单四态兼容旧 checked=true，计数与清理不删除库存', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'legacy_egg', name: '鸡蛋', amount: '6', unit: '个', recipes: ['西红柿炒鸡蛋'], checked: true, addedAt: 1, legacyField: 'keep' },
            { id: 'pending_potato', name: '土豆', amount: '500', unit: 'g', checked: false, addedAt: 2, extra: '保留' }
        ]
    });
    let items = shoppingList.getItems();
    const legacy = items.find(item => item.id === 'legacy_egg');
    assert.equal(legacy.status, 'purchased');
    assert.equal(legacy.checked, true);
    assert.equal(legacy.legacyField, 'keep');
    assert.equal(legacy.wasLegacyChecked, true);
    assert.equal(items.find(item => item.id === 'pending_potato').status, 'pending');

    assert.equal(shoppingList.getPendingCount(), 1);
    assert.equal(shoppingList.getPurchasedCount(), 1);
    assert.equal(shoppingList.getProcessedCount(), 0);
    assert.equal(shoppingList.getSkippedCount(), 0);
    assert.equal(shoppingList.getUncheckedCount(), 1);
    assert.equal(store.inventory_data.length, 3);

    assert.equal(shoppingList.toggleChecked('pending_potato'), true);
    assert.equal(shoppingList.getItems().find(item => item.id === 'pending_potato').status, 'purchased');
    assert.equal(shoppingList.toggleChecked('pending_potato'), true);
    assert.equal(shoppingList.getItems().find(item => item.id === 'pending_potato').status, 'pending');
    assert.equal(shoppingList.toggleChecked('legacy_egg'), true);
    assert.equal(shoppingList.getItems().find(item => item.id === 'legacy_egg').status, 'pending');
    assert.equal(shoppingList.toggleChecked('legacy_egg'), true);

    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'p', name: '待购', amount: '1', unit: '个', status: 'pending', checked: false },
            { id: 'b', name: '已购', amount: '2', unit: '个', status: 'purchased', checked: true },
            { id: 'd', name: '已入库', amount: '3', unit: '个', status: 'processed', checked: true, operationId: 'op_1', batchId: 'op_1_b1' },
            { id: 's', name: '无需入库', amount: '1', unit: '包', status: 'skipped', checked: true, operationId: 'op_1', batchId: 'op_1_b2' }
        ]
    });
    assert.equal(shoppingList.toggleChecked('d'), false);
    assert.equal(shoppingList.getItems().find(item => item.id === 'd').status, 'processed');
    assert.equal(shoppingList.clearCompleted(), true);
    assert.deepEqual(shoppingList.getItems().map(item => item.id).sort(), ['b', 'p']);
    assert.equal(store.inventory_data.length, 3);

    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'p', name: '待购', amount: '1', unit: '个', status: 'pending', checked: false },
            { id: 'b', name: '已购', amount: '2', unit: '个', status: 'purchased', checked: true },
            { id: 'd', name: '已入库', amount: '3', unit: '个', status: 'processed', checked: true }
        ]
    });
    writeHook = key => key === 'shoppingList';
    assert.equal(shoppingList.addItem('糖', '西红柿炒鸡蛋'), false);
    assert.equal(shoppingList.clearCompleted(), false);
    assert.equal(shoppingList.getItems().length, 3);
    assert.equal(store.inventory_data.length, 3);
    writeHook = null;
    assert.equal(shoppingList.clearChecked(), true);
    assert.deepEqual(shoppingList.getItems().map(item => item.id), ['p']);
    assert.equal(store.inventory_data.length, 3);
});

test('同轮待购按名称和兼容单位合并来源，已购后再次添加新建待购，单位冲突独立', () => {
    resetData({ shoppingList: [] });
    let result = shoppingList.addItems([
        { name: '鸡蛋', amount: '3', unit: '个' },
        { name: '葱', amount: '1', unit: '根' }
    ], '西红柿炒鸡蛋');
    assert.deepEqual([result.ok, result.added, result.merged, result.failed], [true, 2, 0, 0]);

    result = shoppingList.addItems([{ name: '鸡蛋', amount: '2', unit: '个' }], '紫菜蛋花汤');
    assert.deepEqual([result.ok, result.added, result.merged], [true, 0, 1]);
    let egg = shoppingList.getItems().find(item => item.name === '鸡蛋');
    assert.deepEqual(egg.recipes, ['西红柿炒鸡蛋', '紫菜蛋花汤']);
    assert.equal(egg.amount, '3');
    assert.equal(egg.status, 'pending');

    result = shoppingList.addItems([{ name: '鸡蛋', amount: '2', unit: '盒' }], '紫菜蛋花汤');
    assert.deepEqual([result.added, result.merged], [1, 0]);
    const unitRows = shoppingList.getItems().filter(item => item.name === '鸡蛋');
    assert.equal(unitRows.length, 2);
    assert.deepEqual(unitRows.map(item => item.unit).sort(), ['个', '盒']);

    shoppingList.toggleChecked(egg.id);
    result = shoppingList.addItems([{ name: '鸡蛋', amount: '6', unit: '个' }], '紫菜蛋花汤');
    assert.deepEqual([result.added, result.merged], [1, 0]);
    const afterAdd = shoppingList.getItems().filter(item => item.name === '鸡蛋');
    assert.equal(afterAdd.length, 3);
    assert.equal(afterAdd.find(item => item.id === egg.id).status, 'purchased');
    assert.equal(afterAdd.find(item => item.id === egg.id).amount, '3');
    assert.equal(afterAdd.filter(item => item.status === 'pending').length, 2);

    // 旧项的未知字段在合并时保留。
    resetData({
        shoppingList: [{ id: 'old', name: '豆腐', amount: '1', unit: '块', recipes: ['旧菜'], status: 'pending', checked: false, custom: 'keep' }]
    });
    shoppingList.addItems([{ name: '豆腐', amount: '2', unit: '块' }], '新菜');
    const tofu = shoppingList.getItems()[0];
    assert.equal(tofu.custom, 'keep');
    assert.equal(tofu.amount, '1');
    assert.deepEqual(tofu.recipes, ['旧菜', '新菜']);
});

test('菜谱详情的“已在清单”只认待购行，不把已入库历史当待购', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'old_egg', name: '鸡蛋', amount: '3', unit: '个', recipes: ['紫菜蛋花汤'], status: 'processed', checked: true, operationId: 'op_old', batchId: 'op_old_b1' }
        ]
    });
    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'soup/紫菜蛋花汤', name: encodeURIComponent('紫菜蛋花汤') });
    let egg = page.data.missingItems.find(item => item.name === '鸡蛋');
    assert.ok(egg);
    assert.equal(egg.inList, false);

    shoppingList.addItems([{ name: '鸡蛋', amount: '3', unit: '个' }], '紫菜蛋花汤');
    page.refreshView();
    egg = page.data.missingItems.find(item => item.name === '鸡蛋');
    assert.ok(egg);
    assert.equal(egg.inList, true);
});

test('统一复核带出名称数量单位，可改数量、跳过非食材、只确认部分并处理未知数量', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: seededShopping([
            { id: 'shop_tissue', name: '纸巾', amount: '1', unit: '包', recipes: [], status: 'purchased', checked: true },
            { id: 'shop_potato', name: '土豆', amount: '500', unit: 'g', recipes: [], status: 'purchased', checked: true }
        ])
    });
    let page = openReviewPage();
    assert.equal(page.data.mode, 'review');
    assert.equal(page.data.drafts.length, 3);
    const eggIndex = page.data.drafts.findIndex(item => item.name === '鸡蛋');
    const tissueIndex = page.data.drafts.findIndex(item => item.name === '纸巾');
    const potatoIndex = page.data.drafts.findIndex(item => item.name === '土豆');
    assert.equal(page.data.drafts[eggIndex].quantityMode, 'exact');
    assert.equal(page.data.drafts[eggIndex].quantity, '6');
    assert.equal(page.data.drafts[eggIndex].unit, '个');
    assert.deepEqual(page.data.drafts[eggIndex].recipes, ['西红柿炒鸡蛋', '紫菜蛋花汤']);

    page.onQuantityInput({ currentTarget: { dataset: { index: eggIndex } }, detail: { value: '0' } });
    page.onPrimary();
    assert.equal(page.data.mode, 'review');
    assert.match(page.data.banner.text, /待确认/);
    assert.ok(page.data.drafts[eggIndex].errors.some(error => /数量需大于 0/.test(error)));
    assert.equal((store.inventory_data || []).length, 3);
    assert.equal(store.stockOperations, undefined);

    page.onQuantityInput({ currentTarget: { dataset: { index: eggIndex } }, detail: { value: '6' } });
    page.onSelectUnit({ currentTarget: { dataset: { index: eggIndex, unit: '盒' } } });
    assert.equal(page.data.drafts[eggIndex].unit, '盒');
    page.onSelectUnit({ currentTarget: { dataset: { index: eggIndex, unit: '个' } } });
    assert.equal(page.data.drafts[eggIndex].unit, '个');
    page.onSelectLocation({ currentTarget: { dataset: { index: eggIndex, location: 'room' } } });
    assert.equal(page.data.drafts[eggIndex].location, 'room');
    page.onSelectLocation({ currentTarget: { dataset: { index: eggIndex, location: 'fridge_cold' } } });
    assert.equal(page.data.drafts[eggIndex].location, 'fridge_cold');
    page.onToggleDatePicker({ currentTarget: { dataset: { index: eggIndex } } });
    assert.equal(page.data.datePickerIndex, eggIndex);
    const pickedDate = page.data.drafts[eggIndex].date;
    page.onDatePickerChange({
        currentTarget: { dataset: { index: eggIndex } },
        detail: { value: page.data.drafts[eggIndex].datePickerValue }
    });
    assert.equal(page.data.drafts[eggIndex].date, pickedDate);
    assert.equal(page.data.drafts[eggIndex].dateEstimated, false);
    page.onCloseDatePicker();
    assert.equal(page.data.datePickerIndex, -1);
    page.onSkipTap({ currentTarget: { dataset: { index: tissueIndex } } });
    page.onToggleSelected({ currentTarget: { dataset: { index: potatoIndex } } });
    assert.equal(page.data.skippedCount, 1);
    assert.equal(page.data.selectedCount, 1);
    page.onPrimary();

    assert.equal(page.data.mode, 'result');
    assert.equal(page.data.result.applied, 1);
    assert.equal(page.data.result.skipped, 1);
    assert.equal(page.data.result.failed, 0);
    assert.equal(page.data.result.rows.length, 2);
    assert.equal(page.data.result.remainingPurchased, 1);
    assert.deepEqual(page.data.result.recipeActions.map(item => item.name).sort(), ['西红柿炒鸡蛋', '紫菜蛋花汤'].sort());
    assert.equal(/批次|操作号/.test(JSON.stringify(page.data.result.records)), false);

    const savedEgg = store.inventory_data.find(item => item.name === '鸡蛋');
    assert.equal(savedEgg.quantity, 6);
    assert.equal(savedEgg.unit, '个');
    assert.equal(savedEgg.quantityMode, 'exact');
    assert.equal(savedEgg.location, 'fridge_cold');
    assert.ok(savedEgg.batchId);
    assert.ok(savedEgg.sourceOperationId);
    assert.equal(store.inventory_data.length, 4);

    const items = shoppingList.getItems();
    const eggItem = items.find(item => item.id === 'shop_egg');
    const tissueItem = items.find(item => item.id === 'shop_tissue');
    const potatoItem = items.find(item => item.id === 'shop_potato');
    assert.equal(eggItem.status, 'processed');
    assert.equal(eggItem.processedQuantity, 6);
    assert.equal(eggItem.processedUnit, '个');
    assert.equal(eggItem.operationId, savedEgg.sourceOperationId);
    assert.equal(tissueItem.status, 'skipped');
    assert.match(tissueItem.skipReason, /非食材/);
    assert.equal(potatoItem.status, 'purchased');
    assert.equal(store.stockOperations.length, 1);
    assert.equal(store.stockOperations[0].status, 'completed');

    // 未知数量直接保存按“只记有无”，不默认填 1。
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'shop_milk', name: '牛奶', amount: '', unit: '', recipes: [], status: 'purchased', checked: true }
        ]
    });
    page = openReviewPage();
    assert.equal(page.data.drafts[0].quantityMode, 'unknown');
    page.onPrimary();
    assert.equal(page.data.mode, 'result');
    assert.equal(page.data.result.defaultedCount, 1);
    const milk = store.inventory_data.find(item => item.name === '牛奶');
    assert.equal(milk.quantityMode, 'presence');
    assert.equal(milk.quantity, null);
    assert.equal(milk.unit, '');
    assert.ok(toasts.some(item => /只记有无/.test(item.title)));
    assert.match(page.data.result.defaultedNotice, /只记有无/);
});

test('库存已写但清单更新失败，多次点击与重启继续均不重复入库', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: seededShopping([
            { id: 'shop_potato', name: '土豆', amount: '500', unit: 'g', recipes: [], status: 'purchased', checked: true }
        ])
    });
    let page = openReviewPage();
    writeHook = key => key === 'shoppingList';
    page.onPrimary();
    page.onPrimary();
    assert.equal(page.data.mode, 'review');
    assert.equal(page.data.awaitingSync, true);
    assert.match(page.data.banner.text, /已加入库存/);
    assert.equal(/操作号|批次|op_/.test(page.data.banner.text), false);
    assert.equal(store.inventory_data.length, 5);
    const op = stockOperation.getRecoverableOperation();
    assert.ok(op);
    assert.equal(op.status, 'awaiting_sync');
    assert.equal(op.awaitingSync, true);
    const opId = op.operationId;
    assert.equal(shoppingList.getItems().filter(item => item.status === 'purchased').length, 2);
    assert.equal(shoppingList.getItems().filter(item => item.status === 'processed').length, 0);

    // 模拟退出重启后重新进入复核页。
    const restarted = openReviewPage();
    assert.equal(restarted.data.awaitingSync, true);
    assert.equal(restarted.data.operationId, opId);
    assert.equal(restarted.data.drafts.length, 2);
    assert.equal(restarted.data.locked, true);
    assert.match(restarted.data.banner.text, /还没全部完成/);
    writeHook = null;
    restarted.onPrimary();
    assert.equal(restarted.data.mode, 'result');
    assert.equal(restarted.data.result.applied, 2);
    assert.equal(store.inventory_data.length, 5);
    assert.equal(store.inventory_data.filter(item => item.name === '鸡蛋').length, 1);
    assert.equal(store.inventory_data.filter(item => item.name === '土豆').length, 1);
    assert.equal(shoppingList.getItems().filter(item => item.status === 'processed').length, 2);
    const completed = stockOperation.getOperation(opId);
    assert.equal(completed.status, 'completed');
    assert.ok(completed.rows.every(row => row.status === 'applied' && row.shoppingSynced));

    // 同一操作号相同内容再次提交不新增库存。
    const repeatedChanges = completed.rows.map(row => ({
        shoppingItemId: row.shoppingItemId,
        name: row.name,
        quantityMode: row.quantityMode,
        quantity: row.quantity,
        unit: row.unit,
        location: row.location,
        date: row.date,
        recipes: row.recipes
    }));
    const repeated = stockOperation.applyStockChange(opId, repeatedChanges);
    assert.equal(repeated.ok, true);
    assert.equal(repeated.repeated, true);
    assert.equal(store.inventory_data.length, 5);
    assert.equal(store.stockOperations.length, 1);
});

test('逐行部分失败只重试失败项并复用操作号，已完成批次不重写', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: seededShopping([
            { id: 'shop_milk', name: '牛奶', amount: '2', unit: '盒', recipes: [], status: 'purchased', checked: true }
        ])
    });
    const page = openReviewPage();
    let inventoryWrites = 0;
    writeHook = key => {
        if (key !== 'inventory_data') return false;
        inventoryWrites++;
        return inventoryWrites === 2;
    };
    page.onPrimary();
    assert.equal(page.data.mode, 'review');
    assert.equal(page.data.drafts.length, 1);
    assert.equal(page.data.drafts[0].name, '牛奶');
    assert.match(page.data.drafts[0].saveError, /保存失败/);
    assert.match(page.data.banner.text, /成功入库 1 项.*失败 1 项/);
    assert.equal(store.inventory_data.length, 4);
    assert.equal(store.inventory_data.filter(item => item.name === '鸡蛋').length, 1);
    assert.equal(store.inventory_data.filter(item => item.name === '牛奶').length, 0);
    const op = stockOperation.getRecoverableOperation();
    assert.ok(op);
    assert.equal(op.status, 'partial_failed');
    assert.deepEqual(op.rows.map(row => row.status), ['applied', 'failed']);
    const opId = op.operationId;
    const eggBatchId = op.rows[0].batchId;
    assert.equal(shoppingList.getItems().find(item => item.id === 'shop_egg').status, 'processed');
    assert.equal(shoppingList.getItems().find(item => item.id === 'shop_milk').status, 'purchased');

    writeHook = null;
    page.onPrimary();
    assert.equal(page.data.mode, 'result');
    assert.equal(page.data.result.applied, 2);
    assert.equal(page.data.result.failed, 0);
    assert.equal(store.inventory_data.length, 5);
    assert.equal(store.inventory_data.filter(item => item.name === '鸡蛋').length, 1);
    assert.equal(store.inventory_data.filter(item => item.name === '牛奶').length, 1);
    assert.equal(store.inventory_data.find(item => item.name === '鸡蛋').batchId, eggBatchId);
    assert.equal(shoppingList.getItems().filter(item => item.status === 'processed').length, 2);
    const completed = stockOperation.getOperation(opId);
    assert.equal(completed.status, 'completed');
    assert.equal(store.stockOperations.length, 1);
});

test('未完成操作内容变化时拒绝旧操作号，重新预览后生成新操作号且不重复', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: seededShopping([
            { id: 'shop_milk', name: '牛奶', amount: '2', unit: '盒', recipes: [], status: 'purchased', checked: true }
        ])
    });
    const page = openReviewPage();
    let inventoryWrites = 0;
    writeHook = key => {
        if (key !== 'inventory_data') return false;
        inventoryWrites++;
        return inventoryWrites === 2;
    };
    page.onPrimary();
    const oldOp = stockOperation.getRecoverableOperation();
    assert.ok(oldOp);
    const oldOpId = oldOp.operationId;
    writeHook = null;
    page.onQuantityInput({ currentTarget: { dataset: { index: 0 } }, detail: { value: '3' } });
    page.onPrimary();
    assert.equal(page.data.mode, 'review');
    assert.equal(page.data.needsRepreview, true);
    assert.match(page.data.banner.text, /内容已变化/);
    assert.equal(page.data.operationId, oldOpId);
    assert.equal(store.inventory_data.length, 4);
    assert.equal(stockOperation.getOperation(oldOpId).status, 'partial_failed');

    page.onPrimary();
    assert.equal(page.data.mode, 'result');
    assert.equal(page.data.result.applied, 1);
    const oldAfter = stockOperation.getOperation(oldOpId);
    assert.equal(oldAfter.status, 'superseded');
    const newOps = stockOperation.getOperations().filter(op => op.status === 'completed');
    assert.equal(newOps.length, 1);
    assert.notEqual(newOps[0].operationId, oldOpId);
    assert.equal(store.inventory_data.length, 5);
    assert.equal(store.inventory_data.find(item => item.name === '牛奶').quantity, 3);
    assert.equal(store.inventory_data.filter(item => item.name === '鸡蛋').length, 1);
    assert.equal(store.inventory_data.filter(item => item.name === '牛奶').length, 1);
});

test('入库成功后菜谱重算缺料、我的与首页待办数量刷新，查看库存可用', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: seededShopping([
            { id: 'shop_tissue', name: '纸巾', amount: '1', unit: '包', recipes: [], status: 'purchased', checked: true },
            { id: 'shop_potato', name: '土豆', amount: '500', unit: 'g', recipes: [], status: 'pending', checked: false }
        ])
    });
    const page = openReviewPage();
    const tissueIndex = page.data.drafts.findIndex(item => item.name === '纸巾');
    page.onToggleSelected({ currentTarget: { dataset: { index: tissueIndex } } });
    page.onPrimary();
    assert.equal(page.data.mode, 'result');
    assert.equal(page.data.result.remainingPurchased, 1);
    assert.deepEqual(page.data.result.recipeActions.map(item => item.name), ['西红柿炒鸡蛋', '紫菜蛋花汤']);
    assert.equal(shoppingList.getPendingCount(), 1);
    assert.equal(shoppingList.getPurchasedCount(), 1);

    navs.to.length = 0;
    page.onBackToRecipe({ currentTarget: { dataset: { name: '西红柿炒鸡蛋' } } });
    assert.equal(navs.to.length, 1);
    assert.ok(navs.to[0].startsWith('/pages/recipe-detail/index?id=' + encodeURIComponent('vegetable_dish/西红柿炒鸡蛋')));
    assert.ok(navs.to[0].includes('name=' + encodeURIComponent('西红柿炒鸡蛋')));

    const detail = createPage(detailConfig);
    detail.missingSelected = {};
    detail.confirmChoices = {};
    detail.manualHave = {};
    detail.progressMap = {};
    detail.onLoad({ id: 'soup/紫菜蛋花汤' });
    assert.equal(detail.data.missingItems.some(item => item.name === '鸡蛋'), false);
    assert.ok(detail.data.haveItems.some(item => item.name === '鸡蛋'));
    assert.equal(detail.data.missingItems.some(item => item.name === '鸡蛋' && item.inList), false);

    page.onViewInventory();
    assert.deepEqual(navs.switchTab, ['/pages/inventory/inventory']);
    navs.back = 0;
    page.onBackToShopping();
    assert.equal(navs.back, 1);

    const myPage = createPage(myConfig);
    myPage.onShow();
    assert.equal(myPage.data.shoppingCount, 1);

    const homePage = createPage(homeConfig);
    homePage.onLoad();
    homePage.onShow();
    assert.equal(homePage.data.shoppingPending, 1);
    assert.equal(homePage.data.shoppingPurchased, 1);
    homePage.onUnload();
});

test('购物清单页区分四态、自由添加、继续未完成操作与清理记录', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'p', name: '土豆', amount: '500', unit: 'g', recipes: [], status: 'pending', checked: false },
            { id: 'b', name: '牛奶', amount: '2', unit: '盒', recipes: ['西红柿炒鸡蛋'], status: 'purchased', checked: true },
            { id: 'd', name: '鸡蛋', amount: '3', unit: '个', recipes: ['西红柿炒鸡蛋'], status: 'processed', checked: true, operationId: 'op_done', batchId: 'op_done_b1', processedQuantity: 6, processedUnit: '个' },
            { id: 's', name: '纸巾', amount: '1', unit: '包', recipes: [], status: 'skipped', checked: true, skipReason: '非食材/无需入库' }
        ]
    });
    const page = createPage(shoppingConfig);
    page.onShow();
    assert.equal(page.data.counts.pending, 1);
    assert.equal(page.data.counts.purchased, 1);
    assert.equal(page.data.counts.processed, 1);
    assert.equal(page.data.counts.skipped, 1);
    assert.equal(page.data.pendingItems.length, 1);
    assert.equal(page.data.processedItems[0].amountText, '6 个');

    page.onToggleCheck({ currentTarget: { dataset: { id: 'p' } } });
    assert.equal(page.data.counts.pending, 0);
    assert.equal(page.data.counts.purchased, 2);
    page.onToggleCheck({ currentTarget: { dataset: { id: 'd' } } });
    assert.equal(page.data.counts.processed, 1);
    assert.ok(toasts.some(item => /不能取消勾选/.test(item.title)));

    navs.to.length = 0;
    page.onOpenReview();
    assert.deepEqual(navs.to, ['/pages/purchase-review/index']);

    page.onAddFree();
    page.onAddNameInput({ detail: { value: '豆腐' } });
    page.onAddAmountInput({ detail: { value: '2' } });
    page.onAddUnitSelect({ currentTarget: { dataset: { index: 5 } } });
    page.onSubmitAdd();
    assert.equal(page.data.showAddSheet, false);
    assert.equal(shoppingList.getPendingCount(), 1);
    assert.ok(shoppingList.getItems().some(item => item.name === '豆腐' && item.unit === '块'));

    page.onClearCompleted();
    assert.equal(page.data.counts.processed, 0);
    assert.equal(page.data.counts.skipped, 0);
    assert.equal(store.inventory_data.length, 3);
    assert.equal(page.data.banner.type, 'success');
});

test('购物清单全选与取消全选批量勾选，已处理项不受影响，写入失败不误报', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'p1', name: '土豆', amount: '500', unit: 'g', recipes: [], status: 'pending', checked: false },
            { id: 'p2', name: '番茄', amount: '2', unit: '个', recipes: [], status: 'pending', checked: false },
            { id: 'b', name: '牛奶', amount: '2', unit: '盒', recipes: ['西红柿炒鸡蛋'], status: 'purchased', checked: true },
            { id: 'd', name: '鸡蛋', amount: '3', unit: '个', recipes: ['西红柿炒鸡蛋'], status: 'processed', checked: true, operationId: 'op_done', batchId: 'op_done_b1', processedQuantity: 6, processedUnit: '个' },
            { id: 's', name: '纸巾', amount: '1', unit: '包', recipes: [], status: 'skipped', checked: true, skipReason: '非食材/无需入库' }
        ]
    });
    const page = createPage(shoppingConfig);
    page.onShow();
    assert.equal(page.data.counts.pending, 2);
    assert.equal(page.data.counts.purchased, 1);

    page.onSelectAll();
    assert.equal(page.data.counts.pending, 0);
    assert.equal(page.data.counts.purchased, 3);
    assert.equal(page.data.counts.processed, 1);
    assert.equal(page.data.counts.skipped, 1);
    assert.equal(shoppingList.getItems().find(item => item.id === 'p1').checked, true);
    assert.ok(toasts.some(item => /已勾选 2 样/.test(item.title)));

    page.onSelectAll();
    assert.equal(page.data.counts.purchased, 3);

    page.onCancelSelectAll();
    assert.equal(page.data.counts.pending, 3);
    assert.equal(page.data.counts.purchased, 0);
    assert.equal(shoppingList.getItems().find(item => item.id === 'p1').checked, false);
    assert.equal(shoppingList.getItems().find(item => item.id === 'd').status, 'processed');
    assert.equal(shoppingList.getItems().find(item => item.id === 's').status, 'skipped');
    assert.ok(toasts.some(item => /已退回 3 项/.test(item.title)));

    writeHook = key => key === 'shoppingList';
    page.onSelectAll();
    assert.equal(page.data.counts.pending, 3);
    assert.equal(page.data.counts.purchased, 0);
    assert.ok(toasts.some(item => /批量勾选失败/.test(item.title)));
    writeHook = null;
});

test('全选后批量删除只清已购待处理，菜谱标签数据保留，取消/失败/未完成操作不误删', () => {
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'p', name: '土豆', amount: '500', unit: 'g', recipes: ['香煎土豆饼'], status: 'pending', checked: false },
            { id: 'b1', name: '鸡蛋', amount: '6', unit: '个', recipes: ['西红柿炒鸡蛋', '紫菜蛋花汤'], status: 'purchased', checked: true },
            { id: 'b2', name: '牛奶', amount: '2', unit: '盒', recipes: [], status: 'purchased', checked: true },
            { id: 'd', name: '已入库', amount: '1', unit: '个', recipes: ['西红柿炒鸡蛋'], status: 'processed', checked: true, operationId: 'op_done' },
            { id: 's', name: '纸巾', amount: '1', unit: '包', recipes: [], status: 'skipped', checked: true, custom: 'keep', skipReason: '非食材' }
        ]
    });
    const page = createPage(shoppingConfig);
    page.onShow();
    assert.deepEqual(page.data.pendingItems[0].recipes, ['香煎土豆饼']);
    assert.deepEqual(page.data.purchasedItems[0].recipes, ['西红柿炒鸡蛋', '紫菜蛋花汤']);
    assert.deepEqual(page.data.processedItems[0].recipes, ['西红柿炒鸡蛋']);
    assert.deepEqual(page.data.skippedItems[0].recipes, []);
    assert.equal(page.data.purchasedItems[0].metaText, undefined);
    assert.equal(page.data.skippedItems[0].skipReasonTag, '非食材');

    page.onSelectAll();
    assert.equal(page.data.counts.purchased, 3);
    page.onRemoveSelected();
    assert.equal(page.data.counts.purchased, 0);
    assert.equal(page.data.counts.pending, 0);
    assert.equal(page.data.counts.processed, 1);
    assert.equal(page.data.counts.skipped, 1);
    assert.deepEqual(store.shoppingList.map(item => item.id), ['d', 's']);
    assert.equal(store.shoppingList.find(item => item.id === 's').custom, 'keep');
    assert.equal(store.inventory_data.length, 3);
    assert.ok(toasts.some(item => /已删除 3 项/.test(item.title)));

    toasts.length = 0;
    page.onRemoveSelected();
    assert.ok(toasts.some(item => /没有已购待处理项/.test(item.title)));
    assert.equal(store.shoppingList.length, 2);

    // 取消确认不删除任何记录。
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'b', name: '牛奶', amount: '2', unit: '盒', recipes: [], status: 'purchased', checked: true }
        ]
    });
    const cancelPage = createPage(shoppingConfig);
    cancelPage.onShow();
    const originalModal = global.wx.showModal;
    global.wx.showModal = options => options.success({ confirm: false });
    cancelPage.onRemoveSelected();
    global.wx.showModal = originalModal;
    assert.equal(store.shoppingList.length, 1);
    assert.equal(cancelPage.data.counts.purchased, 1);

    // 写入失败保留数据，不误报删除成功。
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'p', name: '土豆', amount: '1', unit: '个', recipes: [], status: 'pending', checked: false },
            { id: 'b', name: '牛奶', amount: '2', unit: '盒', recipes: [], status: 'purchased', checked: true }
        ]
    });
    const failPage = createPage(shoppingConfig);
    failPage.onShow();
    writeHook = key => key === 'shoppingList';
    failPage.onRemoveSelected();
    assert.ok(toasts.some(item => /删除失败/.test(item.title)));
    assert.deepEqual(store.shoppingList.map(item => item.id), ['p', 'b']);
    assert.equal(failPage.data.counts.purchased, 1);
    assert.equal(store.inventory_data.length, 3);
    writeHook = null;

    // 未完成入库操作占用同一批清单项时，批量删除不可用。
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'b', name: '牛奶', amount: '2', unit: '盒', recipes: [], status: 'purchased', checked: true }
        ],
        stockOperations: [{ operationId: 'op_unfinished', status: 'awaiting_sync', rows: [] }]
    });
    const guardedPage = createPage(shoppingConfig);
    guardedPage.onShow();
    assert.ok(guardedPage.data.recoverable);
    toasts.length = 0;
    guardedPage.onRemoveSelected();
    assert.ok(toasts.some(item => /请先完成上次的入库/.test(item.title)));
    assert.equal(store.shoppingList.length, 1);
});

test('预览校验、损坏存储与写入失败不崩溃、不误报成功、不丢原数据', () => {
    resetData({ inventory_data: baseInventory() });
    const date = addDays(7);
    let preview = stockOperation.previewStockChange([
        { shoppingItemId: 'a', name: '', quantityMode: 'exact', quantity: 1, unit: '个', location: 'fridge_cold', date },
        { shoppingItemId: 'b', name: '鸡蛋', quantityMode: 'exact', quantity: 0, unit: '个', location: 'fridge_cold', date },
        { shoppingItemId: 'c', name: '牛奶', quantityMode: 'exact', quantity: 2, unit: '', location: 'fridge_cold', date },
        { shoppingItemId: 'd', name: '豆腐', quantityMode: 'presence', unit: '', location: 'bad', date: 'bad-date' },
        { shoppingItemId: 'e', name: '纸巾', skipped: true, skipReason: '非食材/无需入库', recipes: [] }
    ], inventory.getItems(), 'op_preview');
    assert.equal(preview.ok, false);
    assert.equal(preview.errors.length, 4);
    assert.ok(preview.errors.find(item => item.index === 0).errors.some(error => /名称/.test(error)));
    assert.ok(preview.errors.find(item => item.index === 1).errors.some(error => /数量需大于 0/.test(error)));
    assert.ok(preview.errors.find(item => item.index === 2).errors.some(error => /单位/.test(error)));
    assert.ok(preview.errors.find(item => item.index === 3).errors.some(error => /日期/.test(error)));
    assert.ok(preview.errors.find(item => item.index === 3).errors.some(error => /存放位置/.test(error)));
    assert.equal(preview.rows[4].skipped, true);
    assert.equal(store.inventory_data.length, 3);
    assert.equal(store.stockOperations, undefined);

    const invalid = stockOperation.applyStockChange('op_invalid', [
        { shoppingItemId: 'x', name: '', quantityMode: 'exact', quantity: 1, unit: '个', location: 'fridge_cold', date }
    ]);
    assert.equal(invalid.ok, false);
    assert.equal(invalid.status, 'invalid');
    assert.equal(store.inventory_data.length, 3);

    // 库存数据损坏时不覆盖原数据，失败原因可诊断，清单保持已购。
    resetData({
        inventory_data: 'broken',
        shoppingList: [
            { id: 'shop_egg', name: '鸡蛋', amount: '6', unit: '个', recipes: ['西红柿炒鸡蛋'], status: 'purchased', checked: true }
        ]
    });
    const page = openReviewPage();
    page.onPrimary();
    assert.equal(page.data.mode, 'review');
    assert.match(page.data.drafts[0].saveError, /库存数据读取失败/);
    assert.equal(store.inventory_data, 'broken');
    assert.equal(shoppingList.getItems()[0].status, 'purchased');
    assert.equal(stockOperation.getRecoverableOperation().status, 'partial_failed');

    // 损坏的购物清单与操作存储不导致崩溃。
    resetData({ shoppingList: 'broken', stockOperations: 'broken', inventory_data: baseInventory() });
    assert.equal(shoppingList.loadFromStorage(), false);
    assert.equal(Array.isArray(shoppingList.getItems()), true);
    assert.equal(stockOperation.getRecoverableOperation(), null);
    assert.equal(Array.isArray(stockOperation.getOperations()), true);

    // 库存写失败时保留待处理操作与输入，不误报完成。
    resetData({
        inventory_data: baseInventory(),
        shoppingList: [
            { id: 'shop_egg', name: '鸡蛋', amount: '6', unit: '个', recipes: ['西红柿炒鸡蛋'], status: 'purchased', checked: true }
        ]
    });
    const failPage = openReviewPage();
    writeHook = key => key === 'inventory_data';
    failPage.onPrimary();
    assert.equal(failPage.data.mode, 'review');
    assert.match(failPage.data.drafts[0].saveError, /保存失败/);
    assert.equal(store.inventory_data.length, 3);
    assert.equal(shoppingList.getItems()[0].status, 'purchased');
    assert.equal(stockOperation.getRecoverableOperation().status, 'partial_failed');
});

test('核对食材与确认入库页分段控件、选项 chip 档位统一', () => {
    ['pages/ocr-review/index.wxss', 'pages/purchase-review/index.wxss'].forEach(relative => {
        const css = fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');
        assert.match(css, /\.mode-toggle\s*\{[^}]*gap:\s*6rpx;[^}]*padding:\s*6rpx;[^}]*border-radius:\s*20rpx;[^}]*background-color:\s*#f1ede6/, relative);
        assert.match(css, /\.mode-toggle button\s*\{[^}]*min-height:\s*64rpx;[^}]*border:\s*none;[^}]*background-color:\s*transparent/, relative);
        assert.match(css, /\.mode-toggle button\.active\s*\{[^}]*background-color:\s*#eb502c;[^}]*color:\s*#ffffff/, relative);
        assert.match(css, /\.mode-toggle button\.active\.presence\s*\{[^}]*background-color:\s*#327450;[^}]*color:\s*#ffffff/, relative);
        assert.match(css, /\.option-chip\s*\{[^}]*min-height:\s*56rpx;[^}]*padding:\s*0 18rpx;[^}]*border-radius:\s*16rpx;[^}]*font-size:\s*23rpx;[^}]*font-weight:\s*550/, relative);
    });
    const addCss = fs.readFileSync(path.join(__dirname, '../pages/add-item/index.wxss'), 'utf8');
    assert.match(addCss, /\.option-chip\s*\{[^}]*min-height:\s*56rpx;[^}]*padding:\s*0 18rpx;[^}]*border-radius:\s*16rpx;[^}]*font-size:\s*23rpx;[^}]*font-weight:\s*550/);
    assert.match(addCss, /\.option-chip\.active\s*\{[^}]*font-weight:\s*650/);
    const shoppingCss = fs.readFileSync(path.join(__dirname, '../pages/shopping/shopping.wxss'), 'utf8');
    assert.match(shoppingCss, /\.unit-chip\s*\{[^}]*min-height:\s*56rpx;[^}]*padding:\s*0 18rpx;[^}]*border-radius:\s*16rpx;[^}]*font-size:\s*23rpx;[^}]*font-weight:\s*550/);
});
