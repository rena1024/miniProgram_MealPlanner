const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const store = {};
const navs = [];
const backs = [];
const toasts = [];
const titles = [];
let writeError = false;
const app = { globalData: {} };

global.wx = {
    getStorageSync(key) { return store[key]; },
    setStorageSync(key, value) {
        if (writeError) throw new Error('write failed');
        store[key] = value;
    },
    showToast(options) { toasts.push(options); },
    showModal(options) { if (options && options.success) options.success({ confirm: true }); },
    showActionSheet() {},
    navigateTo(options) { navs.push(options.url); },
    navigateBack(options) { backs.push(options || {}); },
    setNavigationBarTitle(options) { titles.push(options && options.title); },
    pageScrollTo() {},
    getMenuButtonBoundingClientRect() { return { top: 25, height: 32 }; }
};
global.getApp = () => app;

const draftService = require('../services/inventory-draft');
const inventory = require('../services/inventory');
const ocrService = require('../services/ocr');
const { getItemState, analyzeStock, matchIngredients } = require('../services/ingredient-match');
const recipes = require('../services/recipes');

let inventoryConfig;
let addConfig;
let ocrConfig;
let findRecipesConfig;
global.Page = definition => { if (!inventoryConfig) inventoryConfig = definition; };
require('../pages/inventory/inventory');
global.Page = definition => { addConfig = definition; };
require('../pages/add-item/index');
global.Page = definition => { ocrConfig = definition; };
require('../pages/ocr-review/index');
global.Page = definition => { findRecipesConfig = definition; };
require('../pages/find-recipes/index');

const SAMPLE_LINES = [
    '鸡蛋6个',
    '土豆500g',
    '',
    '番茄 2个',
    '牛奶',
    '鸡蛋6个',
    '收银员：张三',
    '满减优惠 -5元',
    '??? 未知商品',
    '西兰花100克'
];

function future(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.getTime();
}

function stockItem(name, days, extra = {}) {
    return { id: 'inv_' + name, name, quantity: 2, unit: '个', category: '其他', location: 'fridge_cold', expireDate: future(days), ...extra };
}

function createPage(config) {
    return {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch, callback) {
            Object.assign(this.data, patch);
            if (typeof callback === 'function') callback();
        }
    };
}

test('多行文本解析保留原文，处理重复、空行、无法识别和未知数量', () => {
    const now = new Date(2026, 11, 14);
    const result = draftService.parseLines(SAMPLE_LINES, '多行文本', now);
    assert.equal(result.drafts.length, 7);
    assert.equal(result.skippedLines.length, 3);

    const eggFirst = result.drafts[0];
    assert.equal(eggFirst.name, '鸡蛋');
    assert.equal(eggFirst.quantityMode, 'exact');
    assert.equal(eggFirst.quantity, 6);
    assert.equal(eggFirst.unit, '个');
    assert.equal(eggFirst.rawText, '鸡蛋6个');
    assert.equal(eggFirst.date, '2026-12-21');
    assert.equal(eggFirst.dateEstimated, true);

    const potato = result.drafts[1];
    assert.equal(potato.quantity, 500);
    assert.equal(potato.unit, 'g');
    assert.equal(potato.rawText, '土豆500g');

    const vegetable = result.drafts.find(draft => draft.name === '西兰花');
    assert.equal(vegetable.quantity, 100);
    assert.equal(vegetable.unit, 'g');
    assert.equal(vegetable.date, '2026-12-21');

    const milk = result.drafts.find(draft => draft.name === '牛奶');
    assert.equal(milk.quantityMode, 'unknown');
    assert.equal(milk.quantity, null);
    assert.equal(milk.unit, '');
    assert.ok(milk.confirmReasons.some(reason => /未标明数量/.test(reason)));
    assert.notEqual(milk.quantity, 1);

    const duplicate = result.drafts.filter(draft => draft.name === '鸡蛋')[1];
    assert.equal(duplicate.duplicate, true);
    assert.ok(duplicate.confirmReasons.some(reason => /重复/.test(reason)));
    assert.equal(result.drafts.filter(draft => draft.name === '鸡蛋').length, 2);

    const unknown = result.drafts.find(draft => draft.unrecognized);
    assert.ok(unknown);
    assert.equal(unknown.rawText, '??? 未知商品');
    assert.equal(unknown.quantityMode, 'unknown');
    assert.ok(unknown.confirmReasons.some(reason => /无法识别/.test(reason)));
});

test('草稿校验拒绝未知数量和非法值，只记有无不默认数量', () => {
    const base = {
        name: '牛奶',
        quantityMode: 'unknown',
        quantity: '',
        unit: '',
        date: '2026-12-20',
        location: 'fridge_cold'
    };
    let errors = draftService.validateDraft(base);
    assert.ok(errors.some(error => /填写数量或选择只记有无/.test(error)));

    errors = draftService.validateDraft({ ...base, quantityMode: 'exact', quantity: 0, unit: '个' });
    assert.ok(errors.some(error => /数量需大于 0/.test(error)));
    errors = draftService.validateDraft({ ...base, quantityMode: 'exact', quantity: 2, unit: '' });
    assert.ok(errors.some(error => /单位/.test(error)));
    errors = draftService.validateDraft({ ...base, quantityMode: 'presence', date: 'bad' });
    assert.ok(errors.some(error => /日期/.test(error)));

    assert.deepEqual(draftService.validateDraft({
        ...base, quantityMode: 'presence', unit: '', date: '2026-12-20'
    }), []);

    const presence = draftService.toInventoryItem({
        ...base, name: '姜', quantityMode: 'presence', unit: '', date: '2026-12-20', location: 'room'
    });
    assert.equal(presence.quantityMode, 'presence');
    assert.equal(presence.quantity, null);
    assert.equal(presence.unit, '');
    assert.equal(presence.location, 'room');
    assert.equal(new Date(presence.expireDate).getDate(), 20);

    const exact = draftService.toInventoryItem({
        ...base, name: '鸡蛋', quantityMode: 'exact', quantity: '6', unit: '个', date: '2026-12-21'
    });
    assert.equal(exact.quantityMode, 'exact');
    assert.equal(exact.quantity, 6);
    assert.equal(exact.unit, '个');
});

test('明确只记有无视为可用但数量未记录，旧缺失数量仍为待确认', () => {
    const now = new Date();
    const items = [
        stockItem('番茄', 2),
        stockItem('姜', 3, { quantityMode: 'presence', quantity: null, unit: '' }),
        stockItem('虾皮', 3, { quantity: null, unit: 'g' })
    ];
    const ginger = getItemState(items[1], now);
    assert.equal(ginger.status, 'available');
    assert.equal(ginger.presence, true);
    const shrimp = getItemState(items[2], now);
    assert.equal(shrimp.status, 'unknownQuantity');

    const analysis = analyzeStock(items, now);
    assert.equal(analysis.stock.has('姜'), true);
    assert.equal(analysis.stock.get('姜').presence, true);
    assert.equal(analysis.stock.has('虾皮'), false);
    const matched = matchIngredients(['番茄', '姜', '虾皮'], analysis.stock, analysis.issues);
    assert.deepEqual(matched.ingredientsStatus.map(i => [i.name, i.has, i.status]), [
        ['番茄', true, 'has'],
        ['姜', true, 'has'],
        ['虾皮', false, 'unknownQuantity']
    ]);
});

test('库存批量保存逐项返回校验失败，写入失败不新增数据', () => {
    store.inventory_data = [];
    inventory.items = [];
    const result = inventory.saveItems([
        { name: '鸡蛋', quantityMode: 'exact', quantity: 6, unit: '个', location: 'fridge_cold', expireDate: future(3), category: '其他' },
        { name: '牛奶', quantityMode: 'exact', quantity: 0, unit: '盒', location: 'fridge_cold', expireDate: future(2), category: '乳制品' },
        { name: '姜', quantityMode: 'presence', unit: '', location: 'fridge_cold', expireDate: future(4), category: '蔬菜' },
        { name: '面包', quantityMode: 'exact', quantity: 1, unit: '袋', location: '', expireDate: NaN, category: '其他' }
    ]);
    assert.equal(result.ok, false);
    assert.equal(result.saved.length, 2);
    assert.deepEqual(result.failed.map(item => item.index), [1, 3]);
    assert.ok(result.failed[0].errors.some(error => /数量需大于 0/.test(error)));
    assert.ok(result.failed[1].errors.some(error => /日期/.test(error)));
    assert.equal(inventory.getItems().length, 2);
    assert.equal(inventory.getItems().find(item => item.name === '姜').quantityMode, 'presence');

    writeError = true;
    const failedWrite = inventory.saveItems([
        { name: '豆腐', quantityMode: 'exact', quantity: 1, unit: '块', location: 'fridge_cold', expireDate: future(2), category: '其他' }
    ]);
    writeError = false;
    assert.equal(failedWrite.ok, false);
    assert.equal(failedWrite.saved.length, 0);
    assert.ok(failedWrite.failed[0].errors.some(error => /保存失败/.test(error)));
    assert.equal(inventory.getItems().length, 2);
});

test('同一天添加同名同单位同位置同到期日食材合并数量，不同批次或单位保留独立记录', () => {
    store.inventory_data = [];
    inventory.loadItems();
    const today = future(3);
    const base = { quantityMode: 'exact', unit: '个', location: 'fridge_cold', expireDate: today, category: '蔬菜' };
    const first = inventory.addItem({ ...base, name: '番茄', quantity: 2 });
    assert.ok(first);
    const second = inventory.addItem({ ...base, name: '西红柿', quantity: 3 });
    assert.ok(second);
    assert.equal(inventory.getItems().length, 1);
    assert.equal(second.id, first.id);
    assert.equal(inventory.getItems()[0].quantity, 5);
    assert.equal(inventory.getItems()[0].name, '番茄');

    // 只记有无同日同名合并为一条；与具体数量不互算
    inventory.addItem({ ...base, name: '姜', quantityMode: 'presence', quantity: null, unit: '' });
    inventory.addItem({ ...base, name: '姜', quantityMode: 'presence', quantity: null, unit: '' });
    assert.equal(inventory.getItems().filter(item => item.name === '姜').length, 1);
    inventory.addItem({ ...base, name: '姜', quantity: 2 });
    assert.equal(inventory.getItems().filter(item => item.name === '姜').length, 2);

    // 单位不同/到期日不同/位置不同/非当天添加不合并
    inventory.addItem({ ...base, name: '土豆', quantity: 2, unit: '个' });
    inventory.addItem({ ...base, name: '土豆', quantity: 3, unit: '袋' });
    assert.equal(inventory.getItems().filter(item => item.name === '土豆').length, 2);
    inventory.addItem({ ...base, name: '牛奶', quantity: 1, unit: '盒', expireDate: future(2) });
    inventory.addItem({ ...base, name: '牛奶', quantity: 2, unit: '盒', expireDate: future(4) });
    assert.equal(inventory.getItems().filter(item => item.name === '牛奶').length, 2);
    inventory.addItem({ ...base, name: '豆腐', quantity: 1, unit: '块', location: 'room' });
    inventory.addItem({ ...base, name: '豆腐', quantity: 2, unit: '块', location: 'fridge_cold' });
    assert.equal(inventory.getItems().filter(item => item.name === '豆腐').length, 2);
    const oldItem = inventory.addItem({ ...base, name: '鸡蛋', quantity: 2 });
    inventory.updateItem(oldItem.id, { addDate: Date.now() - 24 * 3600 * 1000 });
    inventory.addItem({ ...base, name: '鸡蛋', quantity: 3 });
    assert.equal(inventory.getItems().filter(item => item.name === '鸡蛋').length, 2);

    // 批量确认当天重复行与当天已有记录合并；不传选项保持独立批次（采购入库依赖批次号）
    store.inventory_data = [];
    inventory.loadItems();
    inventory.addItem({ ...base, name: '鸡蛋', quantity: 2 });
    const merged = inventory.saveItems([
        { ...base, name: '鸡蛋', quantity: 3, quantityMode: 'exact' },
        { ...base, name: '鸡蛋', quantity: 4, quantityMode: 'exact' }
    ], { mergeSameDay: true });
    assert.equal(merged.ok, true);
    assert.equal(merged.saved.length, 2);
    assert.equal(inventory.getItems().filter(item => item.name === '鸡蛋').length, 1);
    assert.equal(inventory.getItems()[0].quantity, 9);
    const separate = inventory.saveItems([
        { ...base, name: '鸭蛋', quantity: 1, quantityMode: 'exact' },
        { ...base, name: '鸭蛋', quantity: 2, quantityMode: 'exact' }
    ]);
    assert.equal(separate.ok, true);
    assert.equal(inventory.getItems().filter(item => item.name === '鸭蛋').length, 2);

    // 写入失败保留原数量
    const beforeCount = inventory.getItems().length;
    const beforeQty = inventory.getItems().find(item => item.name === '鸡蛋').quantity;
    writeError = true;
    const failed = inventory.addItem({ ...base, name: '鸡蛋', quantity: 5 });
    writeError = false;
    assert.equal(failed, null);
    assert.equal(inventory.getItems().length, beforeCount);
    assert.equal(inventory.getItems().find(item => item.name === '鸡蛋').quantity, beforeQty);
});

test('按已选食材返回全部命中与部分命中，并标明用上和缺少', () => {
    const all = recipes.findByIngredients(['西红柿', '鸡蛋', '食用油', '盐', '糖', '葱花']);
    const tomatoEgg = all.allHits.find(recipe => recipe.title === '西红柿炒鸡蛋');
    assert.ok(tomatoEgg);
    assert.equal(tomatoEgg.missing.length, 0);
    assert.ok(tomatoEgg.used.includes('西红柿'));

    const zicai = all.partialHits.find(recipe => recipe.title === '紫菜蛋花汤');
    assert.ok(zicai);
    assert.ok(zicai.used.includes('鸡蛋'));
    assert.ok(zicai.used.includes('盐'));
    assert.ok(zicai.missing.includes('干紫菜'));

    const partial = recipes.findByIngredients(['西红柿', '鸡蛋']);
    assert.ok(!partial.allHits.some(recipe => recipe.title === '西红柿炒鸡蛋'));
    const partialTomatoEgg = partial.partialHits.find(recipe => recipe.title === '西红柿炒鸡蛋');
    assert.ok(partialTomatoEgg);
    assert.deepEqual(partialTomatoEgg.used.slice().sort(), ['西红柿', '鸡蛋'].sort());
    assert.ok(partialTomatoEgg.missing.includes('食用油'));
});

test('库存页区分管理与选食材做菜，过期/零数量/未知项不可选且结果联动', () => {
    inventory.items = [
        stockItem('番茄', 1, { category: '蔬菜' }),
        stockItem('鸡蛋', 3, { category: '肉类' }),
        stockItem('酸奶', -1),
        stockItem('米饭', 0, { quantity: 0 }),
        stockItem('面包', 2, { expireDate: undefined }),
        stockItem('姜', 2, { quantityMode: 'presence', quantity: null, unit: '' })
    ];
    const page = createPage(inventoryConfig);
    page.cookSelected = new Set();
    page.manageSelected = new Set();
    page.scrollTop = 0;
    page.onLoad();

    assert.equal(page.data.mode, 'manage');
    assert.equal(page.data.items.length, 6);
    assert.equal(page.data.fabVisible, true);
    page.onInventoryScroll({ detail: { scrollTop: 120 } });
    assert.equal(page.data.fabVisible, false);
    page.onInventoryScroll({ detail: { scrollTop: 60 } });
    assert.equal(page.data.fabVisible, true);
    navs.length = 0;
    page.onAddTap();
    assert.deepEqual(navs, ['/pages/add-item/index']);
    page.switchMode({ currentTarget: { dataset: { mode: 'cook' } } });
    assert.equal(page.data.mode, 'cook');
    assert.equal(page.data.items.find(item => item.name === '酸奶').selectable, false);
    assert.equal(page.data.items.find(item => item.name === '米饭').selectable, false);
    assert.equal(page.data.items.find(item => item.name === '面包').selectable, false);
    assert.equal(page.data.items.find(item => item.name === '姜').selectable, true);
    assert.equal(page.data.items.find(item => item.name === '姜').quantityText, '有 · 数量未记录');

    const expiredIndex = page.data.items.findIndex(item => item.name === '酸奶');
    page.onItemTap({ currentTarget: { dataset: { index: expiredIndex } } });
    assert.equal(page.data.cookSelectedCount, 0);
    const tomatoIndex = page.data.items.findIndex(item => item.name === '番茄');
    page.onItemTap({ currentTarget: { dataset: { index: tomatoIndex } } });
    const eggIndex = page.data.items.findIndex(item => item.name === '鸡蛋');
    page.onItemTap({ currentTarget: { dataset: { index: eggIndex } } });
    assert.equal(page.data.cookSelectedCount, 2);

    page.switchTab({ currentTarget: { dataset: { tab: 'vegetable' } } });
    assert.deepEqual(page.data.items.map(item => item.name), ['番茄']);
    page.switchTab({ currentTarget: { dataset: { tab: 'all' } } });
    assert.equal(page.data.items.length, 6);
    assert.equal(page.data.cookSelectedCount, 2);

    navs.length = 0;
    page.onFindRecipes();
    assert.deepEqual(navs, ['/pages/find-recipes/index']);
    assert.deepEqual(app.globalData.findRecipesNames, ['番茄', '鸡蛋']);
    const findPage = createPage(findRecipesConfig);
    findPage.onLoad();
    assert.equal(app.globalData.findRecipesNames, null);
    assert.deepEqual(findPage.data.resultSelectedNames, ['番茄', '鸡蛋']);
    assert.equal(findPage.data.resultTab, findPage.data.allHits.length ? 'all' : 'partial');
    const partial = findPage.data.partialHits.find(recipe => recipe.title === '西红柿炒鸡蛋');
    assert.ok(partial);
    assert.ok(partial.usedText.includes('西红柿'));
    assert.ok(partial.missingText.includes('葱花'));
    findPage.switchResultTab({ currentTarget: { dataset: { tab: 'partial' } } });
    assert.equal(findPage.data.resultTab, 'partial');
    navs.length = 0;
    findPage.openResultRecipe({ currentTarget: { dataset: { id: partial.id, name: partial.title } } });
    assert.equal(navs.length, 1);
    assert.ok(navs[0].startsWith('/pages/recipe-detail/index?'));
    const emptyFindPage = createPage(findRecipesConfig);
    emptyFindPage.onLoad();
    assert.equal(emptyFindPage.data.resultSelectedNames.length, 0);
    assert.equal(page.data.cookSelectedCount, 2);

    const originalNavigateTo = wx.navigateTo;
    let failedUrl = '';
    wx.navigateTo = options => {
        failedUrl = options.url;
        if (options.fail) options.fail({ errMsg: 'navigateTo:fail' });
    };
    page.onFindRecipes();
    assert.equal(failedUrl, '/pages/find-recipes/index');
    assert.equal(page.data.showResults, true);
    assert.equal(page.data.resultSelectedNames.length, 2);
    const fallbackPartial = page.data.partialHits.find(recipe => recipe.title === '西红柿炒鸡蛋');
    assert.ok(fallbackPartial);
    page.closeResults();
    assert.equal(page.data.showResults, false);
    assert.equal(page.data.cookSelectedCount, 2);
    wx.navigateTo = originalNavigateTo;

    page.switchMode({ currentTarget: { dataset: { mode: 'manage' } } });
    page.toggleSelectionMode();
    assert.equal(page.data.isSelectionMode, true);
    page.onSelectAll();
    assert.equal(page.data.manageSelectedCount, 6);
    page.toggleSelectionMode();
    assert.equal(page.data.manageSelectedCount, 0);
});

test('选食材做菜按食材属性筛选，首位临期，管理模式仍按存放位置', () => {
    inventory.items = [
        stockItem('番茄', 1, { category: '蔬菜' }),
        stockItem('鸡蛋', 2, { category: '肉类' }),
        stockItem('鲈鱼', 5, { category: '水产' }),
        stockItem('牛奶', -1, { category: '乳制品' }),
        stockItem('面包', 3),
        stockItem('土豆', 10, { category: '蔬菜', location: 'room' })
    ];
    const page = createPage(inventoryConfig);
    page.cookSelected = new Set();
    page.manageSelected = new Set();
    page.scrollTop = 0;
    page.onLoad();

    // 管理模式仍按存放位置展示全部食材。
    assert.equal(page.data.mode, 'manage');
    assert.equal(page.data.items.length, 6);
    assert.equal(page.data.counts.fridge_cold, 5);
    assert.equal(page.data.counts.room, 1);

    page.switchMode({ currentTarget: { dataset: { mode: 'cook' } } });
    assert.deepEqual(page.data.cookTabs.map(tab => tab.id), ['urgent', 'all', 'meat', 'vegetable', 'seafood', 'fruit', 'dairy', 'snack', 'spice', 'other']);
    assert.equal(page.data.cookTabs[0].name, '临期');
    const countById = Object.fromEntries(page.data.cookTabs.map(tab => [tab.id, tab.count]));
    assert.equal(countById.all, 6);
    assert.equal(countById.urgent, 3);
    assert.equal(countById.meat, 1);
    assert.equal(countById.vegetable, 2);
    assert.equal(countById.seafood, 1);
    assert.equal(countById.other, 1);
    assert.equal(page.data.cookTab, 'all');
    assert.equal(page.data.items.length, 6);

    const tomatoIndex = page.data.items.findIndex(item => item.name === '番茄');
    page.onItemTap({ currentTarget: { dataset: { index: tomatoIndex } } });
    page.switchTab({ currentTarget: { dataset: { tab: 'urgent' } } });
    assert.deepEqual(page.data.items.map(item => item.name).sort(), ['番茄', '鸡蛋', '面包'].sort());
    assert.equal(page.data.items.some(item => item.name === '牛奶'), false);
    assert.equal(page.data.cookSelectedCount, 1);

    page.switchTab({ currentTarget: { dataset: { tab: 'seafood' } } });
    assert.deepEqual(page.data.items.map(item => item.name), ['鲈鱼']);
    page.switchTab({ currentTarget: { dataset: { tab: 'other' } } });
    assert.deepEqual(page.data.items.map(item => item.name), ['面包']);
    page.switchTab({ currentTarget: { dataset: { tab: 'vegetable' } } });
    assert.deepEqual(page.data.items.map(item => item.name).sort(), ['番茄', '土豆'].sort());
    assert.equal(page.data.cookSelectedCount, 1);

    // 管理模式按位置切换不受影响；切回做菜保留选中的分类。
    page.switchMode({ currentTarget: { dataset: { mode: 'manage' } } });
    assert.equal(page.data.currentTab, 'all');
    page.switchTab({ currentTarget: { dataset: { tab: 'room' } } });
    assert.deepEqual(page.data.items.map(item => item.name), ['土豆']);
    page.switchMode({ currentTarget: { dataset: { mode: 'cook' } } });
    assert.equal(page.data.cookTab, 'vegetable');
    assert.deepEqual(page.data.items.map(item => item.name).sort(), ['番茄', '土豆'].sort());

    // 新增“水产”分类同步到添加、复核、批量编辑与自动识别。
    assert.equal(ocrService.detectCategory('鲈鱼'), 'seafood');
    assert.equal(ocrService.detectCategory('虾仁'), 'seafood');
    assert.equal(ocrService.detectCategory('鸡胸肉'), 'meat');
    assert.equal(ocrService.getCategoryInfo('seafood').name, '水产');
    assert.ok(addConfig.data.categories.some(category => category.name === '水产'));
    assert.ok(ocrConfig.data.categories.includes('水产'));
    page.handleBatchEdit(0, ['inv_番茄']);
    assert.ok(page.data.categories.some(category => category.name === '水产'));
});

test('添加与复核页的单位、分类、位置、日期均使用页内选项与页内日期选择', () => {
    inventory.items = [];
    app.globalData = {};
    const addPage = createPage(addConfig);
    addPage.onLoad({});
    addPage.onSelectMethod({ currentTarget: { dataset: { method: 'manual' } } });
    addPage.onNameInput({ detail: { value: '鸡蛋' } });
    addPage.onQuantityInput({ detail: { value: '6' } });
    addPage.selectUnit({ currentTarget: { dataset: { index: 8 } } });
    addPage.selectCategory({ currentTarget: { dataset: { index: 3 } } });
    addPage.selectLocation({ currentTarget: { dataset: { index: 2 } } });
    assert.equal(addPage.data.units[addPage.data.unitIndex], '盒');
    assert.ok(addPage.data.unitLabels.includes('G') && addPage.data.unitLabels.includes('KG') && addPage.data.unitLabels.includes('ML') && addPage.data.unitLabels.includes('L'));
    assert.equal(addPage.data.categories[addPage.data.categoryIndex].name, '水果');
    assert.ok(addPage.data.categories.some(category => category.name === '水产'));
    assert.equal(addPage.data.locations[addPage.data.locationIndex].id, 'room');
    addPage.onToggleDatePicker();
    assert.equal(addPage.data.datePickerOpen, true);
    assert.equal(addPage.data.dateYearOptions.length >= 5, true);
    addPage.onDatePickerChange({ detail: { value: addPage.data.datePickerValue } });
    assert.equal(addPage.data.dateEstimated, false);
    addPage.onCloseDatePicker();
    assert.equal(addPage.data.datePickerOpen, false);

    app.globalData.reviewDrafts = draftService.buildDrafts(['鸡蛋6个'], '多行文本');
    app.globalData.reviewSource = '多行文本';
    store.inventory_data = [];
    const reviewPage = createPage(ocrConfig);
    reviewPage.onLoad({ location: 'fridge_cold' });
    assert.equal(reviewPage.data.drafts.length, 1);
    assert.equal(reviewPage.data.datePickerIndex, -1);
    assert.equal(reviewPage.data.drafts[0].unitOptions.find(option => option.value === 'g').label, 'G');
    reviewPage.onSelectUnit({ currentTarget: { dataset: { index: 0, unit: '盒' } } });
    reviewPage.onSelectCategory({ currentTarget: { dataset: { index: 0, category: '肉类' } } });
    reviewPage.onSelectLocation({ currentTarget: { dataset: { index: 0, location: 'room' } } });
    assert.equal(reviewPage.data.drafts[0].unit, '盒');
    assert.equal(reviewPage.data.drafts[0].category, '肉类');
    assert.equal(reviewPage.data.drafts[0].location, 'room');
    reviewPage.onToggleDatePicker({ currentTarget: { dataset: { index: 0 } } });
    assert.equal(reviewPage.data.datePickerIndex, 0);
    assert.equal(Array.isArray(reviewPage.data.datePickerValue), true);
    const nextValue = reviewPage.data.datePickerValue.slice();
    nextValue[2] = 0;
    reviewPage.onDatePickerChange({ detail: { value: nextValue } });
    assert.equal(reviewPage.data.drafts[0].dateEstimated, false);
    assert.match(reviewPage.data.drafts[0].date, /-01$/);
    reviewPage.onCloseDatePicker();
    assert.equal(reviewPage.data.datePickerIndex, -1);
});

test('库存批量编辑不再提供数量修改，保留分类、位置和日期', () => {
    inventory.items = [stockItem('番茄', 2), stockItem('姜', 3, { quantityMode: 'presence', quantity: null, unit: '' })];
    const page = createPage(inventoryConfig);
    page.scrollTop = 0;
    page.onLoad();
    page.manageSelected = new Set(['inv_番茄', 'inv_姜']);
    let sheetItems = null;
    global.wx.showActionSheet = options => { sheetItems = options.itemList.slice(); };
    page.onBatchEdit();
    assert.deepEqual(sheetItems, ['修改分类', '修改位置', '修改过期时间']);
    assert.equal(sheetItems.includes('修改数量'), false);
    assert.equal(typeof page.confirmBatchEditQuantity, 'undefined');
    assert.equal(typeof page.onBatchQuantityInput, 'undefined');

    // 批量修改分类/位置仍可用，并保留“只记有无”的数量模式。
    page.handleBatchEdit(1, ['inv_番茄', 'inv_姜']);
    page.confirmBatchEdit({ currentTarget: { dataset: { value: { id: 'fridge_freeze' } } } });
    assert.equal(inventory.getItems().every(item => item.location === 'fridge_freeze'), true);
    const ginger = inventory.getItems().find(item => item.name === '姜');
    assert.equal(ginger.quantityMode, 'presence');
    assert.equal(ginger.quantity, null);
});

test('库存页悬浮按钮在连续小幅滚动时累计距离隐藏，向上滚动恢复', () => {
    inventory.items = [stockItem('番茄', 2), stockItem('鸡蛋', 3), stockItem('葱', 4)];
    const page = createPage(inventoryConfig);
    page.cookSelected = new Set();
    page.manageSelected = new Set();
    page.scrollTop = 0;
    page.onLoad();
    assert.equal(page.data.fabVisible, true);

    // 模拟触控板/平滑滚动：每次事件位移很小，但累计超过阈值后应隐藏。
    [5, 10, 15, 20, 24, 28, 33].forEach(top => {
        page.onInventoryScroll({ detail: { scrollTop: top } });
    });
    assert.equal(page.data.fabVisible, false);
    // 继续向下滚动保持隐藏。
    page.onInventoryScroll({ detail: { scrollTop: 40 } });
    assert.equal(page.data.fabVisible, false);
    // 向上累计超过阈值后恢复。
    [38, 35, 32, 29, 26, 23, 20].forEach(top => {
        page.onInventoryScroll({ detail: { scrollTop: top } });
    });
    assert.equal(page.data.fabVisible, true);
    // 回到顶部附近也一定可见。
    page.onInventoryScroll({ detail: { scrollTop: 120 } });
    assert.equal(page.data.fabVisible, false);
    page.onInventoryScroll({ detail: { scrollTop: 10 } });
    assert.equal(page.data.fabVisible, true);

    // 页面级滚动同样驱动悬浮按钮显隐，并记录恢复位置。
    page.onPageScroll({ scrollTop: 100 });
    assert.equal(page.data.fabVisible, false);
    assert.equal(page.scrollTop, 100);
    page.onPageScroll({ scrollTop: 40 });
    assert.equal(page.data.fabVisible, true);
    page.onPageScroll({ scrollTop: 10 });
    assert.equal(page.data.fabVisible, true);
});

test('添加页多行文本解析后进入统一草稿复核，小票失败可保留已确认草稿', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    store.inventory_data = [];
    inventory.items = [];
    app.globalData = {};
    const entryPage = createPage(addConfig);
    entryPage.onLoad({});
    assert.equal(entryPage.data.mode, 'entry');
    // 各添加方式页面不再出现「选择其他方式」按钮，入口页方式卡片仍保留
    const addWxml = fs.readFileSync(path.join(__dirname, '../pages/add-item/index.wxml'), 'utf8');
    assert.equal(addWxml.includes('选择其他方式'), false);
    assert.equal(addWxml.includes('back-to-entry'), false);
    assert.ok(addWxml.includes('onSelectMethod'));
    entryPage.onSelectMethod({ currentTarget: { dataset: { method: 'manual' } } });
    assert.equal(entryPage.data.mode, 'manual');
    assert.equal(entryPage.data.fromEntry, true);
    entryPage.onBackToEntry();
    assert.equal(entryPage.data.mode, 'entry');
    entryPage.onSelectMethod({ currentTarget: { dataset: { method: 'multi' } } });
    assert.equal(entryPage.data.mode, 'multi');

    inventory.items = [
        { id: 'edit_1', name: '番茄', quantity: 2, unit: '个', category: '蔬菜', location: 'fridge_cold', expireDate: future(2) }
    ];
    const editPage = createPage(addConfig);
    editPage.onLoad({ id: 'edit_1' });
    assert.equal(editPage.data.mode, 'manual');
    assert.equal(editPage.data.editId, 'edit_1');
    assert.equal(editPage.data.name, '番茄');
    assert.equal(editPage.data.quantity, 2);
    inventory.items = [];

    const addPage = createPage(addConfig);
    addPage.onLoad({ mode: 'multi' });
    assert.equal(addPage.data.mode, 'multi');
    addPage.onMultiInput({ detail: { value: '鸡蛋6个\n牛奶\n收银员：张三' } });
    navs.length = 0;
    addPage.onParseMulti();
    assert.equal(app.globalData.reviewDrafts.length, 2);
    assert.equal(app.globalData.reviewSource, '多行文本');
    assert.ok(navs[0].startsWith('/pages/ocr-review/index?'));

    const ocrPage = createPage(ocrConfig);
    ocrPage.onLoad({ source: 'multi', location: 'fridge_cold' });
    assert.equal(ocrPage.data.drafts.length, 2);
    const milkIndex = ocrPage.data.drafts.findIndex(draft => draft.name === '牛奶');
    assert.equal(ocrPage.data.drafts[milkIndex].quantityMode, 'unknown');

    // 名称缺失等硬错误仍会阻止保存并保留输入；数量未确认本身默认为只记有无。
    ocrPage.onNameInput({ currentTarget: { dataset: { index: milkIndex } }, detail: { value: '' } });
    ocrPage.onSave();
    assert.equal(ocrPage.data.drafts.length, 2);
    assert.ok(ocrPage.data.drafts[milkIndex].errors.some(error => /名称/.test(error)));
    assert.equal(ocrPage.data.drafts[milkIndex].quantityMode, 'unknown');
    assert.match(ocrPage.data.banner.text, /待确认/);

    ocrPage.onNameInput({ currentTarget: { dataset: { index: milkIndex } }, detail: { value: '牛奶' } });
    toasts.length = 0;
    ocrPage.onSave();
    assert.equal(ocrPage.data.drafts.length, 0);
    assert.equal(store.inventory_data.length, 2);
    const savedMilk = store.inventory_data.find(item => item.name === '牛奶');
    assert.equal(savedMilk.quantityMode, 'presence');
    assert.equal(savedMilk.quantity, null);
    assert.ok(toasts.some(toast => /只记有无/.test(toast.title)));
    assert.match(ocrPage.data.banner.text, /只记有无/);
    // 多行录入复核确认后直接回库存管理页（跨过仍在栈中的多行输入页）
    backs.length = 0;
    t.mock.timers.tick(800);
    assert.equal(backs.length, 1);
    assert.equal(backs[0].delta, 2);

    // 小票识别失败转手动且保留已确认草稿时，复核页直接继承原始草稿。
    app.globalData.reviewDrafts = draftService.buildDrafts(['鸡蛋6个'], '小票识别失败转手动');
    app.globalData.reviewSource = '小票识别失败转手动';
    const failedOcrPage = createPage(ocrConfig);
    failedOcrPage.onLoad({ location: 'fridge_cold' });
    assert.equal(failedOcrPage.data.drafts.length, 1);
    assert.equal(failedOcrPage.data.drafts[0].rawText, '鸡蛋6个');
});

test('最近添加支持多选并进入批量复核，单项带入仍保留', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    app.globalData = {};
    inventory.items = [
        stockItem('番茄', 2, { addDate: Date.now() - 3 * 86400000, quantity: 2, unit: '个', category: '蔬菜', location: 'fridge_cold' }),
        stockItem('鸡蛋', 3, { addDate: Date.now() - 2 * 86400000, quantityMode: 'presence', quantity: null, unit: '', category: '其他', location: 'room', categoryIcon: '📦' })
    ];

    const page = createPage(addConfig);
    page.onLoad({});
    page.onSelectMethod({ currentTarget: { dataset: { method: 'recent' } } });
    assert.equal(page.data.mode, 'recent');
    assert.deepEqual(page.data.recentItems.map(item => item.name), ['鸡蛋', '番茄']);
    assert.equal(page.data.recentSelectedCount, 0);

    // 未勾选任何食材时不进入复核页
    navs.length = 0;
    page.onRecentBatchAdd();
    assert.equal(navs.length, 0);

    // 左侧复选框切换选中状态
    page.onRecentToggle({ currentTarget: { dataset: { index: 0 } } });
    page.onRecentToggle({ currentTarget: { dataset: { index: 1 } } });
    assert.equal(page.data.recentSelectedCount, 2);
    page.onRecentToggle({ currentTarget: { dataset: { index: 1 } } });
    assert.equal(page.data.recentSelectedCount, 1);
    page.onRecentToggle({ currentTarget: { dataset: { index: 1 } } });
    assert.equal(page.data.recentSelectedCount, 2);

    navs.length = 0;
    page.onRecentBatchAdd();
    assert.equal(navs.length, 1);
    assert.ok(navs[0].startsWith('/pages/ocr-review/index?source=recent&'));
    assert.equal(app.globalData.reviewSource, '最近添加');
    assert.equal(app.globalData.reviewDrafts.length, 2);
    const eggDraft = app.globalData.reviewDrafts.find(draft => draft.name === '鸡蛋');
    const tomatoDraft = app.globalData.reviewDrafts.find(draft => draft.name === '番茄');
    assert.equal(eggDraft.quantityMode, 'presence');
    assert.equal(eggDraft.rawText, '最近添加：鸡蛋');
    assert.equal(eggDraft.location, 'room');
    assert.equal(tomatoDraft.quantityMode, 'exact');
    assert.equal(tomatoDraft.quantity, 2);
    assert.equal(tomatoDraft.unit, '个');
    assert.equal(tomatoDraft.category, '蔬菜');

    // 复核页批量保存后写入库存并直接返回库存管理页
    store.inventory_data = [];
    inventory.items = [];
    const reviewPage = createPage(ocrConfig);
    reviewPage.onLoad({ source: 'recent', location: 'fridge_cold' });
    assert.equal(reviewPage.data.drafts.length, 2);
    assert.equal(reviewPage.data.drafts.every(draft => draft.selected), true);
    reviewPage.onSave();
    assert.equal(reviewPage.data.drafts.length, 0);
    assert.equal(store.inventory_data.length, 2);
    assert.equal(store.inventory_data.some(item => item.name === '鸡蛋' && item.quantityMode === 'presence'), true);
    assert.equal(store.inventory_data.some(item => item.name === '番茄' && item.quantity === 2), true);
    backs.length = 0;
    t.mock.timers.tick(800);
    assert.equal(backs.length, 1);
    assert.equal(backs[0].delta, 2);

    // 点击列表项本身仍带入单条手动表单
    const singlePage = createPage(addConfig);
    singlePage.onLoad({});
    singlePage.onSelectMethod({ currentTarget: { dataset: { method: 'recent' } } });
    singlePage.onRecentPick({ currentTarget: { dataset: { name: '番茄' } } });
    assert.equal(singlePage.data.mode, 'manual');
    assert.equal(singlePage.data.isRecent, true);
    assert.equal(singlePage.data.name, '番茄');
    assert.equal(singlePage.data.quantity, 2);
});

test('菜谱去库存确认带入中文名称不编码乱码，添加与编辑页不再动态设置原生标题', () => {
    inventory.items = [
        stockItem('鸡蛋', 3, { id: 'inv_egg', quantityMode: 'presence', quantity: null, unit: '' })
    ];
    titles.length = 0;

    const addPage = createPage(addConfig);
    addPage.onLoad({ name: encodeURIComponent('西红柿') });
    assert.equal(addPage.data.mode, 'manual');
    assert.equal(addPage.data.editId, null);
    assert.equal(addPage.data.name, '西红柿');
    assert.equal(addPage.data.name.includes('%'), false);
    assert.equal(typeof addPage.onShow, 'undefined');
    assert.deepEqual(titles, []);

    // 非法百分号编码不应抛出异常，保留原文继续表单流程。
    const badPage = createPage(addConfig);
    badPage.onLoad({ name: '%E7%' });
    assert.equal(badPage.data.mode, 'manual');
    assert.equal(badPage.data.name, '%E7%');

    const editPage = createPage(addConfig);
    editPage.onLoad({ id: 'inv_egg' });
    assert.equal(editPage.data.mode, 'manual');
    assert.equal(editPage.data.editId, 'inv_egg');
    assert.equal(editPage.data.name, '鸡蛋');
    assert.equal(editPage.data.quantityMode, 'presence');
    assert.deepEqual(titles, []);

    // 添加页各模式标题改由页内 ui-page-title 承担，与二级页“隐藏原生标题”口径一致
    const addWxml = fs.readFileSync(path.join(__dirname, '../pages/add-item/index.wxml'), 'utf8');
    const addJs = fs.readFileSync(path.join(__dirname, '../pages/add-item/index.js'), 'utf8');
    assert.equal(addJs.includes('setNavigationBarTitle'), false);
    assert.ok(addWxml.includes('mode-head'));
    assert.ok(addWxml.includes("editId ? '编辑食材' : isRecent ? '最近添加' : '手动录入'"));
    assert.ok(addWxml.includes('最近添加'));
    assert.ok(addWxml.includes('多行文本录入'));
});

test('库存管理页 FAB 预留底部空间，关键勾选与小按钮命中区扩大且视觉不变', () => {
    const invWxml = fs.readFileSync(path.join(__dirname, '../pages/inventory/inventory.wxml'), 'utf8');
    const invWxss = fs.readFileSync(path.join(__dirname, '../pages/inventory/inventory.wxss'), 'utf8');
    assert.ok(invWxml.includes("mode === 'manage' && !isSelectionMode ? 'has-fab' : ''"));
    assert.match(invWxss, /\.inventory-page\.has-fab\s*\{[^}]*padding-bottom:\s*calc\(150rpx \+ env\(safe-area-inset-bottom\)\)/);

    const rules = [
        ['pages/add-item/index.wxss', /\.recent-check\s*\{[^}]*width:\s*88rpx;[^}]*height:\s*88rpx;[^}]*border:\s*22rpx solid transparent/],
        ['pages/ocr-review/index.wxss', /\.draft-checkbox\s*\{[^}]*width:\s*88rpx;[^}]*height:\s*88rpx;[^}]*border:\s*22rpx solid transparent/],
        ['pages/purchase-review/index.wxss', /\.draft-check\s*\{[^}]*width:\s*88rpx;[^}]*height:\s*88rpx;[^}]*border:\s*22rpx solid transparent/],
        ['pages/shopping/shopping.wxss', /\.shopping-check\s*\{[^}]*width:\s*88rpx;[^}]*height:\s*88rpx;[^}]*border:\s*22rpx solid transparent/],
        ['pages/recipe-detail/index.wxss', /\.mark-btn\s*\{[^}]*width:\s*88rpx;[^}]*height:\s*88rpx/]
    ];
    rules.forEach(([relative, pattern]) => {
        assert.match(fs.readFileSync(path.join(__dirname, '..', relative), 'utf8'), pattern, relative);
    });
    // 文本/图标类小按钮通过伪元素扩展命中区，不改变布局占位
    const pseudoTargets = [
        ['pages/shopping/shopping.wxss', '.select-all-btn::before'],
        ['pages/shopping/shopping.wxss', '.remove-btn::before'],
        ['pages/favorites/favorites.wxss', '.remove-btn::before'],
        ['pages/store-favorites/index.wxss', '.store-btn::before'],
        ['pages/nearby/index.wxss', '.fav-icon::before']
    ];
    pseudoTargets.forEach(([relative, selector]) => {
        assert.ok(fs.readFileSync(path.join(__dirname, '..', relative), 'utf8').includes(selector), relative + ' ' + selector);
    });

    // 添加页与收藏页补齐底部安全区，保存按钮统一使用主题主按钮
    const addWxss = fs.readFileSync(path.join(__dirname, '../pages/add-item/index.wxss'), 'utf8');
    const addWxml = fs.readFileSync(path.join(__dirname, '../pages/add-item/index.wxml'), 'utf8');
    assert.match(addWxss, /\.add-page\s*\{[^}]*calc\(60rpx \+ env\(safe-area-inset-bottom\)\)/);
    assert.match(fs.readFileSync(path.join(__dirname, '../pages/favorites/favorites.wxss'), 'utf8'), /\.favorites-page\s*\{[^}]*calc\(60rpx \+ env\(safe-area-inset-bottom\)\)/);
    assert.ok(addWxml.includes('ui-btn ui-btn-primary'));
    assert.equal(addWxml.includes('btn-save'), false);
});

test('常用入口列表统一卡片式：我的收藏与购物清单分组卡片', () => {
    const favWxml = fs.readFileSync(path.join(__dirname, '../pages/favorites/favorites.wxml'), 'utf8');
    const favWxss = fs.readFileSync(path.join(__dirname, '../pages/favorites/favorites.wxss'), 'utf8');
    assert.ok(favWxml.includes('class="favorite-row ui-card"'));
    assert.match(favWxss, /\.favorite-row\s*\{[^}]*padding:\s*26rpx;[^}]*border-radius:\s*34rpx/);
    assert.equal(favWxss.includes('border-bottom'), false);

    const shoppingWxml = fs.readFileSync(path.join(__dirname, '../pages/shopping/shopping.wxml'), 'utf8');
    const shoppingWxss = fs.readFileSync(path.join(__dirname, '../pages/shopping/shopping.wxss'), 'utf8');
    const groupCount = (shoppingWxml.match(/class="group ui-card"/g) || []).length;
    assert.ok(groupCount >= 4, '待购/已购待处理/已入库/无需入库分组使用卡片容器');
    assert.equal(shoppingWxml.includes('class="group"'), false);
    assert.match(shoppingWxss, /\.group\s*\{[^}]*padding:\s*4rpx 24rpx 6rpx;[^}]*border-radius:\s*34rpx/);
    assert.match(shoppingWxss, /\.shopping-row:last-child\s*\{\s*border-bottom:\s*none;\s*\}/);

    // 其余常用入口页保持既有卡片样式，防止回退为平铺行。
    const cardRules = [
        ['pages/cooked/cooked.wxss', /\.item-wrapper\s*\{[^}]*border-radius:\s*28rpx/],
        ['pages/my-recipes/index.wxss', /\.recipe-card\s*\{[^}]*border-radius:\s*34rpx/],
        ['pages/preferences/index.wxml', /ui-card pref-card/],
        ['pages/settings/index.wxss', /\.section\s*\{[^}]*border-radius:\s*32rpx/]
    ];
    cardRules.forEach(([relative, pattern]) => {
        assert.match(fs.readFileSync(path.join(__dirname, '..', relative), 'utf8'), pattern, relative);
    });
});
