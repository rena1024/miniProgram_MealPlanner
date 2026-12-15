const test = require('node:test');
const assert = require('node:assert/strict');

const store = {};
const navs = [];
const toasts = [];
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
    navigateBack() {},
    setNavigationBarTitle() {},
    pageScrollTo() {},
    getMenuButtonBoundingClientRect() { return { top: 25, height: 32 }; }
};
global.getApp = () => app;

const draftService = require('../services/inventory-draft');
const inventory = require('../services/inventory');
const { getItemState, analyzeStock, matchIngredients } = require('../services/ingredient-match');
const recipes = require('../services/recipes');

let inventoryConfig;
let addConfig;
let ocrConfig;
global.Page = definition => { if (!inventoryConfig) inventoryConfig = definition; };
require('../pages/inventory/inventory');
global.Page = definition => { addConfig = definition; };
require('../pages/add-item/index');
global.Page = definition => { ocrConfig = definition; };
require('../pages/ocr-review/index');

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

test('按已选食材返回全部命中与部分命中，并标明用上和缺少', () => {
    const all = recipes.findByIngredients(['番茄', '鸡蛋', '葱', '盐', '糖', '油']);
    const fanqie = all.allHits.find(recipe => recipe.title === '番茄炒蛋');
    assert.ok(fanqie);
    assert.equal(fanqie.missing.length, 0);
    assert.ok(fanqie.used.includes('番茄'));

    const zicai = all.partialHits.find(recipe => recipe.title === '紫菜蛋花汤');
    assert.ok(zicai);
    assert.ok(zicai.used.includes('鸡蛋'));
    assert.ok(zicai.missing.includes('紫菜'));
    assert.ok(zicai.missing.includes('水'));

    const partial = recipes.findByIngredients(['番茄', '鸡蛋']);
    assert.equal(partial.allHits.length, 0);
    const tomatoEgg = partial.partialHits.find(recipe => recipe.title === '番茄炒蛋');
    assert.ok(tomatoEgg);
    assert.deepEqual(tomatoEgg.used.slice().sort(), ['番茄', '鸡蛋'].sort());
    assert.ok(tomatoEgg.missing.includes('葱'));
});

test('库存页区分管理与选食材做菜，过期/零数量/未知项不可选且结果联动', () => {
    inventory.items = [
        stockItem('番茄', 1),
        stockItem('鸡蛋', 3),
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

    page.switchTab({ currentTarget: { dataset: { tab: 'room' } } });
    page.switchTab({ currentTarget: { dataset: { tab: 'all' } } });
    assert.equal(page.data.cookSelectedCount, 2);

    page.onFindRecipes();
    assert.equal(page.data.showResults, true);
    assert.ok(page.data.resultSelectedNames.length === 2);
    const partial = page.data.partialHits.find(recipe => recipe.title === '番茄炒蛋');
    assert.ok(partial);
    assert.ok(partial.usedText.includes('番茄'));
    assert.ok(partial.missingText.includes('葱'));
    page.closeResults();
    assert.equal(page.data.cookSelectedCount, 2);

    page.switchMode({ currentTarget: { dataset: { mode: 'manage' } } });
    page.toggleSelectionMode();
    assert.equal(page.data.isSelectionMode, true);
    page.onSelectAll();
    assert.equal(page.data.manageSelectedCount, 6);
    page.toggleSelectionMode();
    assert.equal(page.data.manageSelectedCount, 0);
});

test('添加页多行文本解析后进入统一草稿复核，小票失败可保留已确认草稿', () => {
    store.inventory_data = [];
    inventory.items = [];
    app.globalData = {};
    const entryPage = createPage(addConfig);
    entryPage.onLoad({});
    assert.equal(entryPage.data.mode, 'entry');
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
    ocrPage.onLoad({ location: 'fridge_cold' });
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

    // 小票识别失败转手动且保留已确认草稿时，复核页直接继承原始草稿。
    app.globalData.reviewDrafts = draftService.buildDrafts(['鸡蛋6个'], '小票识别失败转手动');
    app.globalData.reviewSource = '小票识别失败转手动';
    const failedOcrPage = createPage(ocrConfig);
    failedOcrPage.onLoad({ location: 'fridge_cold' });
    assert.equal(failedOcrPage.data.drafts.length, 1);
    assert.equal(failedOcrPage.data.drafts[0].rawText, '鸡蛋6个');
});
