const test = require('node:test');
const assert = require('node:assert/strict');

const store = {};
const navs = [];
let writeError = false;

global.wx = {
    getStorageSync(key) {
        return store[key];
    },
    setStorageSync(key, value) {
        if (writeError) throw new Error('write failed');
        store[key] = value;
    },
    showToast() {},
    showModal(options) {
        if (options && options.success) options.success({ confirm: true });
    },
    navigateBack() {},
    navigateTo(options) {
        navs.push(options.url);
        if (options && options.success) options.success();
    },
    setNavigationBarTitle() {}
};

const localRecipes = require('../services/local_recipes');
const resolver = require('../services/recipe-resolver');
const recipeService = require('../services/recipes');
const recipeContent = require('../services/recipe-content');
const inventory = require('../services/inventory');
const shoppingList = require('../services/shopping-list');
const favorites = require('../services/favorites');
const cooked = require('../services/cooked');

let detailConfig;
global.Page = definition => { detailConfig = definition; };
require('../pages/recipe-detail/index');

let favoritesConfig;
global.Page = definition => { favoritesConfig = definition; };
require('../pages/favorites/favorites');

function future(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.getTime();
}

function stockItem(name, quantity, days = 2) {
    return { id: 'inv_' + name, name, quantity, unit: '份', expireDate: future(days) };
}

function createPage(config) {
    return {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch, callback) {
            Object.values(patch).forEach(value => {
                if (value === undefined) throw new Error('undefined setData value');
            });
            Object.assign(this.data, patch);
            if (typeof callback === 'function') callback();
        }
    };
}

test('本地菜谱使用固定 ID，重排数据后仍可按 ID 与名称解析', () => {
    assert.equal(localRecipes.length, 452);
    assert.equal(new Set(localRecipes.map(r => r.id)).size, localRecipes.length);
    assert.match(localRecipes[0].id, /^local_\d{3}$/);

    const original = localRecipes.slice();
    const target = localRecipes.find(recipe => recipe.name === '番茄炒蛋');
    try {
        localRecipes.reverse();
        const byId = resolver.resolveRecipe({ id: target.id });
        assert.equal(byId.status, 'found');
        assert.equal(byId.recipe.name, '番茄炒蛋');

        const byName = recipeService.resolveRecipe({ name: '番茄炒蛋' });
        assert.equal(byName.status, 'found');
        assert.equal(byName.recipe.id, target.id);

        localRecipes.push({ ...target, id: 'local_dup' });
        const ambiguous = resolver.resolveRecipe({ name: '番茄炒蛋' });
        assert.equal(ambiguous.status, 'ambiguous');
        assert.equal(resolver.resolveRecipe({ id: target.id }).status, 'found');
    } finally {
        localRecipes.length = 0;
        localRecipes.push(...original);
    }

    assert.equal(resolver.resolveRecipe({ name: '不存在的菜谱' }).status, 'notFound');
});

test('10 道样例包含结构化字段，速食包含商品本身且缺步骤不伪造步骤', () => {
    assert.equal(recipeContent.sampleIds.length, 10);
    recipeContent.sampleIds.forEach(id => {
        assert.ok(localRecipes.some(recipe => recipe.id === id), id + ' 应对应本地菜谱');
        const content = recipeContent.getContent(id);
        assert.ok(content && content.servings);
        assert.ok(Array.isArray(content.ingredientItems) && content.ingredientItems.length);
        content.ingredientItems.forEach(item => {
            assert.ok(item.name);
            assert.ok(recipeContent.formatAmount(item));
        });
    });

    const instant = recipeContent.getContent('local_059');
    assert.equal(instant.contentType, 'instant');
    assert.ok(instant.ingredientItems.some(item => /商品本身/.test(item.name)));
    assert.equal(recipeContent.stepsFor({ id: 'local_059', steps: [] }).length, 0);
    assert.equal(recipeContent.isInstant({ id: 'local_059', raw: {} }), true);

    const fallback = recipeContent.ingredientItemsFor({ id: 'unknown', ingredients: ['盐', '鸡蛋'] });
    assert.equal(fallback.length, 2);
    assert.equal(recipeContent.formatAmount(fallback[0]), '用量待确认');
});

test('旧收藏与做过记录仅唯一匹配时关联稳定 ID，歧义项保留原文', () => {
    store.favorites = [
        { name: '番茄炒蛋', title: '番茄炒蛋', addedAt: 1 },
        { name: '不存在的旧菜', title: '不存在的旧菜', addedAt: 2 }
    ];
    assert.equal(favorites.loadFromStorage(), true);
    const favItems = favorites.getItems();
    assert.equal(favItems[0].id, 'local_184');
    assert.equal(favItems[1].id, undefined);
    assert.equal(favItems[1].name, '不存在的旧菜');

    store.cooked = [{ name: '蒜香鸡胸', title: '蒜香鸡胸', cookedAt: 1, count: 1 }];
    assert.equal(cooked.loadFromStorage(), true);
    assert.equal(cooked.getItems()[0].id, 'local_427');
    assert.equal(cooked.isCooked('local_427'), true);
    assert.equal(cooked.isCooked('蒜香鸡胸'), true);

    const target = localRecipes.find(recipe => recipe.name === '番茄炒蛋');
    const original = localRecipes.slice();
    try {
        localRecipes.push({ ...target, id: 'local_dup' });
        store.favorites = [{ name: '番茄炒蛋', title: '番茄炒蛋', addedAt: 1 }];
        favorites.loadFromStorage();
        assert.equal(favorites.getItems()[0].id, undefined);
        assert.equal(favorites.getItems()[0].name, '番茄炒蛋');
    } finally {
        localRecipes.length = 0;
        localRecipes.push(...original);
    }

    store.favorites = [];
    favorites.items = [];
    assert.equal(favorites.addFavorite({ id: 'local_184', name: '番茄炒蛋', title: '番茄炒蛋' }), true);
    assert.equal(favorites.isFavorite('local_184'), true);
    assert.equal(favorites.isFavorite('番茄炒蛋'), true);
    assert.equal(favorites.removeFavorite({ id: 'local_184', name: '番茄炒蛋' }), true);
    assert.equal(favorites.getItems().length, 0);
});

test('购物清单批量加入返回新增与合并数量，并保留所有来源', () => {
    store.shoppingList = [];
    shoppingList.items = [];

    let result = shoppingList.addItems([
        { name: '鸡蛋', amount: '3', unit: '个' },
        { name: '葱', amount: '1', unit: '根' }
    ], '番茄炒蛋');
    assert.deepEqual([result.ok, result.added, result.merged, result.failed], [true, 2, 0, 0]);

    result = shoppingList.addItems([{ name: '鸡蛋', amount: '2', unit: '个' }], '紫菜蛋花汤');
    assert.deepEqual([result.ok, result.added, result.merged], [true, 0, 1]);
    let items = shoppingList.getItems();
    assert.equal(items.length, 2);
    const egg = items.find(item => item.name === '鸡蛋');
    assert.deepEqual(egg.recipes, ['番茄炒蛋', '紫菜蛋花汤']);
    assert.equal(egg.amount, '3');

    result = shoppingList.addItems([{ name: '鸡蛋' }], '番茄炒蛋');
    assert.deepEqual([result.added, result.merged], [0, 1]);
    items = shoppingList.getItems();
    assert.deepEqual(items.find(item => item.name === '鸡蛋').recipes, ['番茄炒蛋', '紫菜蛋花汤']);
    assert.equal(items.length, 2);

    writeError = true;
    result = shoppingList.addItems([{ name: '糖' }], '番茄炒蛋');
    writeError = false;
    assert.equal(result.ok, false);
    assert.equal(shoppingList.getItems().length, 2);
});

test('详情页实现已有/还缺/需确认、手动我有和加入清单合并反馈', () => {
    store.cookingProgress = undefined;
    store.shoppingList = [];
    shoppingList.items = [];
    inventory.items = [
        stockItem('番茄', 2, 1),
        stockItem('葱', 1, 2),
        stockItem('油', 1, 5)
    ];
    navs.length = 0;

    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'local_184', name: encodeURIComponent('番茄炒蛋') });

    assert.equal(page.data.loading, false);
    assert.equal(page.data.recipeText.title, '番茄炒蛋');
    assert.equal(page.data.haveItems.length, 3);
    assert.equal(page.data.missingItems.length, 1);
    assert.equal(page.data.confirmItems.length, 2);
    assert.equal(page.data.amountNote, '');
    assert.equal(page.data.missingItems[0].amountText, '3 个');
    assert.equal(page.data.confirmItems[0].amountText, '适量');
    assert.equal(page.data.addCount, 1);
    assert.ok(page.data.haveItems.every(item => item.reason !== '日期有效'));
    assert.ok(page.data.missingItems.every(item => item.reason !== '库存未登记'));
    assert.equal(page.data.canStart, false);
    assert.equal(page.data.primaryType, 'add');
    assert.equal(page.data.steps.length, 4);
    assert.equal(page.data.steps[0].text, '鸡蛋炒熟盛出');
    assert.equal(page.data.steps[3].index, 4);
    page.startCooking();
    assert.equal(page.data.cookingActive, true);
    page.exitCooking();

    const egg = page.data.missingItems[0];
    const salt = page.data.confirmItems[0];
    const sugar = page.data.confirmItems[1];

    page.markMissingHave({ currentTarget: { dataset: { index: egg.index } } });
    assert.equal(page.data.missingItems.length, 0);
    assert.equal(page.data.haveItems.some(item => item.manual && item.name === '鸡蛋'), true);
    assert.equal(page.data.addCount, 0);

    page.setConfirm({ currentTarget: { dataset: { index: salt.index, choice: 'have' } } });
    page.setConfirm({ currentTarget: { dataset: { index: sugar.index, choice: 'have' } } });
    assert.equal(page.data.canStart, true);
    assert.equal(page.data.primaryType, 'start');
    assert.equal(page.data.primaryLabel, '开始做');

    page.clearManualHave({ currentTarget: { dataset: { index: egg.index } } });
    page.setConfirm({ currentTarget: { dataset: { index: salt.index, choice: 'buy' } } });
    page.setConfirm({ currentTarget: { dataset: { index: sugar.index, choice: 'buy' } } });
    assert.equal(page.data.addCount, 3);

    page.setConfirm({ currentTarget: { dataset: { index: sugar.index, choice: 'buy' } } });
    assert.equal(page.data.addCount, 2);
    page.addToShopping();
    assert.match(page.data.banner.text, /新增 2 项/);
    assert.equal(shoppingList.getItems().length, 2);
    assert.equal(shoppingList.getItems().find(item => item.name === '鸡蛋').recipes[0], '番茄炒蛋');

    page.addToShopping();
    assert.match(page.data.banner.text, /新增 0 项，合并 2 项/);
    assert.equal(shoppingList.getItems().length, 2);

    const scrolls = [];
    global.wx.createSelectorQuery = () => ({
        in() { return this; },
        select() { return this; },
        selectViewport() { return this; },
        boundingClientRect() { return this; },
        scrollOffset() { return this; },
        exec(callback) { callback([{ top: 800 }, { scrollTop: 200 }]); }
    });
    global.wx.pageScrollTo = options => scrolls.push(options);
    page.continueReading();
    assert.equal(page.data.banner, null);
    assert.equal(scrolls.length, 1);
    assert.equal(scrolls[0].scrollTop, 980);
    delete global.wx.createSelectorQuery;
    delete global.wx.pageScrollTo;
});

test('详情页对未提供用量的菜谱只提示一次，不逐项重复用量待确认', () => {
    store.cookingProgress = undefined;
    store.shoppingList = [];
    shoppingList.items = [];
    inventory.items = [];

    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'local_001' });

    assert.equal(page.data.loading, false);
    assert.equal(page.data.missingItems.length, 3);
    assert.equal(page.data.amountNote, '菜谱未标注具体用量，请按实际需要准备。');
    const allItems = page.data.haveItems.concat(page.data.missingItems, page.data.confirmItems);
    assert.equal(allItems.length, 3);
    assert.ok(allItems.every(item => item.amountText === '' && item.amountUnknown === true));
    assert.equal(recipeContent.formatAmount(recipeContent.ingredientItemsFor(page.recipe)[0]), '用量待确认');
});

test('详情页做饭模式支持进度续看、完成与无步骤禁用开始', () => {
    store.cookingProgress = undefined;
    store.shoppingList = [];
    store.cooked = [];
    shoppingList.items = [];
    cooked.items = [];
    inventory.items = [
        stockItem('鸡胸肉', 1, 2),
        stockItem('蒜', 2, 5),
        stockItem('盐', 1, 30),
        stockItem('油', 1, 30)
    ];

    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'local_427' });
    assert.equal(page.data.canStart, true);
    assert.equal(page.data.hasSteps, true);
    assert.equal(page.data.isCooked, undefined);

    page.startCooking();
    assert.equal(page.data.cookingActive, true);
    assert.equal(page.data.cookingIndex, 0);
    page.nextCookingStep();
    assert.equal(page.data.cookingIndex, 1);
    page.exitCooking();
    assert.equal(page.data.cookingActive, false);
    assert.equal(page.data.savedStep, 1);
    assert.equal(page.data.primaryLabel, '继续第 2 步');

    page.startCooking();
    assert.equal(page.data.cookingIndex, 1);
    while (!page.data.cookingFinished) page.nextCookingStep();
    assert.equal(page.data.cookingFinished, true);
    assert.equal(cooked.getItems().length, 0);
    assert.equal(store.cooked.length, 0);
    page.exitCooking();

    const instant = createPage(detailConfig);
    instant.missingSelected = {};
    instant.confirmChoices = {};
    instant.manualHave = {};
    instant.progressMap = {};
    instant.onLoad({ id: 'local_059' });
    assert.equal(instant.data.isInstant, true);
    assert.equal(instant.data.hasSteps, false);
    assert.equal(instant.data.primaryType, '');
    assert.equal(instant.data.primaryLabel, '');
});

test('收藏页支持搜索、筛选、取消与撤销，并保留无法匹配的旧记录', () => {
    store.favorites = [
        { id: 'local_184', name: '番茄炒蛋', title: '番茄炒蛋', time: 15 },
        { name: '不存在的旧菜', title: '不存在的旧菜' }
    ];
    inventory.items = [stockItem('番茄', 2, 1), stockItem('葱', 1, 2), stockItem('油', 1, 5)];

    const page = createPage(favoritesConfig);
    page.onShow();
    assert.equal(page.data.totalCount, 2);
    assert.equal(page.data.favorites.length, 2);
    assert.equal(page.data.favorites[0].id, 'local_184');
    assert.match(page.data.favorites[0].statusText, /缺|需确认|齐备/);
    assert.equal(page.data.favorites[1].invalid, true);

    page.onFilterTap({ currentTarget: { dataset: { filter: 'complete' } } });
    assert.equal(page.data.favorites.length, 0);
    page.onFilterTap({ currentTarget: { dataset: { filter: 'all' } } });
    page.onSearchInput({ detail: { value: '番茄' } });
    assert.equal(page.data.favorites.length, 1);
    assert.equal(page.data.favorites[0].name, '番茄炒蛋');

    const validKey = page.data.favorites[0].key;
    page.onRemoveFavorite({ currentTarget: { dataset: { key: validKey } } });
    assert.equal(page.data.totalCount, 1);
    assert.equal(page.data.banner.undo, true);
    page.onUndoRemove();
    assert.equal(page.data.totalCount, 2);
});
