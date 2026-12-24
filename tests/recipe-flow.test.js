const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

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

let addConfig;
global.Page = definition => { addConfig = definition; };
require('../pages/add-item/index');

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

test('本地菜谱使用路径派生 ID，重排数据后仍可按 ID 与名称解析', () => {
    assert.equal(localRecipes.length, 374);
    assert.equal(new Set(localRecipes.map(r => r.id)).size, localRecipes.length);
    assert.match(localRecipes[0].id, /^[a-z-]+\/.+/);
    assert.ok(localRecipes.every(recipe => recipe.title === recipe.name));

    const original = localRecipes.slice();
    const target = localRecipes.find(recipe => recipe.name === '西红柿炒鸡蛋');
    assert.equal(target.id, 'vegetable_dish/西红柿炒鸡蛋');
    try {
        localRecipes.reverse();
        const byId = resolver.resolveRecipe({ id: target.id });
        assert.equal(byId.status, 'found');
        assert.equal(byId.recipe.name, '西红柿炒鸡蛋');

        const byName = recipeService.resolveRecipe({ name: '西红柿炒鸡蛋' });
        assert.equal(byName.status, 'found');
        assert.equal(byName.recipe.id, target.id);

        localRecipes.push({ ...target, id: 'vegetable_dish/西红柿炒鸡蛋/dup' });
        const ambiguous = resolver.resolveRecipe({ name: '西红柿炒鸡蛋' });
        assert.equal(ambiguous.status, 'ambiguous');
        assert.equal(resolver.resolveRecipe({ id: target.id }).status, 'found');
    } finally {
        localRecipes.length = 0;
        localRecipes.push(...original);
    }

    assert.equal(resolver.resolveRecipe({ id: 'local_184' }).status, 'notFound');
    assert.equal(resolver.resolveRecipe({ name: '不存在的菜谱' }).status, 'notFound');
});

test('全部记录包含结构化食材与步骤，未知用量与预估时间明确标注', () => {
    assert.equal(localRecipes.length, 374);
    localRecipes.forEach(recipe => {
        const items = recipeContent.ingredientItemsFor(recipe);
        assert.equal(items.length, recipe.ingredients.length);
        assert.ok(items.length > 0);
        items.forEach(item => {
            assert.ok(item.name);
            assert.ok(recipeContent.formatAmount(item));
            if (item.amountUnknown) assert.ok(item.confirmReason);
            else assert.ok(item.amount);
        });
        const steps = recipeContent.stepsFor(recipe);
        const optionalSteps = recipeContent.optionalGroupsFor(recipe)
            .reduce((total, group) => total + group.steps.length, 0);
        assert.equal(steps.length + optionalSteps, recipe.steps.length);
        assert.ok(steps.length > 0);
        assert.ok(recipeContent.servingsText(recipe).includes('人份'));
        assert.ok(recipeContent.artFor(recipe));
        assert.ok(recipeContent.formatTime(recipe));
    });

    const oats = localRecipes.find(recipe => recipe.id === 'breakfast/牛奶燕麦');
    assert.ok(oats);
    const oatSteps = recipeContent.stepsFor(oats);
    assert.equal(oatSteps.length, 8);
    assert.ok(oatSteps.every(step => !step.text.includes('煎蛋')));
    assert.equal(oatSteps[7].index, 8);
    const oatOptional = recipeContent.optionalGroupsFor(oats);
    assert.equal(oatOptional.length, 1);
    assert.equal(oatOptional[0].title, '煎蛋烹饪方法');
    assert.equal(oatOptional[0].steps.length, 2);
    assert.ok(oatOptional[0].steps.every(step => !step.text.includes('【')));
    assert.match(oatOptional[0].steps[0].text, /^热锅/);
    assert.equal(recipeContent.optionalGroupsFor({ ...oats, id: 'breakfast/其他' }).length, 0);
    assert.equal(recipeContent.stepsFor({ ...oats, id: 'breakfast/其他' }).length, oats.steps.length);

    const instant = localRecipes.find(recipe => recipe.contentType === 'instant');
    assert.ok(instant);
    assert.equal(recipeContent.isInstant(instant), true);
    assert.equal(recipeContent.isInstant({ contentType: 'normal' }), false);
    assert.equal(recipeContent.stepsFor({ contentType: 'instant', steps: [] }).length, 0);
    assert.equal(recipeContent.isInstant({ contentType: 'instant', steps: [] }), true);

    const unknownRecipe = localRecipes.find(recipe => recipe.ingredients.every(item => item.amountUnknown));
    assert.ok(unknownRecipe);
    assert.ok(recipeContent.ingredientItemsFor(unknownRecipe).every(item => recipeContent.formatAmount(item) === '用量待确认'));

    const estimated = localRecipes.find(recipe => recipe.timeEstimated);
    assert.ok(estimated);
    assert.equal(recipeContent.formatTime(estimated), `约 ${estimated.time} 分钟（预估）`);
    const explicit = localRecipes.find(recipe => !recipe.timeEstimated);
    assert.equal(recipeContent.formatTime(explicit), `${explicit.time} 分钟`);

    const fallback = recipeContent.ingredientItemsFor({ ingredients: ['盐', '鸡蛋'] });
    assert.equal(fallback.length, 2);
    assert.equal(fallback[0].amountUnknown, true);
    assert.equal(recipeContent.formatAmount(fallback[0]), '用量待确认');
});

test('旧收藏与做过记录仅唯一匹配时关联稳定 ID，歧义项保留原文', () => {
    const target = localRecipes.find(recipe => recipe.name === '西红柿炒鸡蛋');
    const shrimp = localRecipes.find(recipe => recipe.name === '白灼虾');
    store.favorites = [
        { name: '西红柿炒鸡蛋', title: '西红柿炒鸡蛋', addedAt: 1 },
        { name: '不存在的旧菜', title: '不存在的旧菜', addedAt: 2 }
    ];
    assert.equal(favorites.loadFromStorage(), true);
    const favItems = favorites.getItems();
    assert.equal(favItems[0].id, target.id);
    assert.equal(favItems[1].id, undefined);
    assert.equal(favItems[1].name, '不存在的旧菜');

    store.cooked = [{ name: '白灼虾', title: '白灼虾', cookedAt: 1, count: 1 }];
    assert.equal(cooked.loadFromStorage(), true);
    assert.equal(cooked.getItems()[0].id, shrimp.id);
    assert.equal(cooked.isCooked(shrimp.id), true);
    assert.equal(cooked.isCooked('白灼虾'), true);

    const original = localRecipes.slice();
    try {
        localRecipes.push({ ...target, id: 'vegetable_dish/西红柿炒鸡蛋/dup' });
        store.favorites = [{ name: '西红柿炒鸡蛋', title: '西红柿炒鸡蛋', addedAt: 1 }];
        favorites.loadFromStorage();
        assert.equal(favorites.getItems()[0].id, undefined);
        assert.equal(favorites.getItems()[0].name, '西红柿炒鸡蛋');
    } finally {
        localRecipes.length = 0;
        localRecipes.push(...original);
    }

    store.favorites = [];
    favorites.items = [];
    assert.equal(favorites.addFavorite({ id: target.id, name: target.name, title: target.name }), true);
    assert.equal(favorites.isFavorite(target.id), true);
    assert.equal(favorites.isFavorite('西红柿炒鸡蛋'), true);
    assert.equal(favorites.removeFavorite({ id: target.id, name: target.name }), true);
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
        stockItem('鲈鱼', 1, 1),
        stockItem('香葱', 3, 2),
        {
            id: 'inv_姜',
            name: '姜',
            quantityMode: 'presence',
            quantity: null,
            unit: '',
            category: '其他',
            location: 'fridge_cold',
            expireDate: future(3)
        }
    ];
    navs.length = 0;

    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'aquatic/清蒸鲈鱼/清蒸鲈鱼', name: encodeURIComponent('清蒸鲈鱼') });

    assert.equal(page.data.loading, false);
    assert.equal(page.data.recipeText.title, '清蒸鲈鱼');
    assert.equal(page.data.recipeText.time, '30 分钟');
    assert.equal(page.data.recipeText.servings, '2 人份');
    assert.equal(page.data.haveItems.length, 2);
    // 菜谱未写明确用量的 4 项进入还缺，用量只提示“按需”。
    assert.equal(page.data.missingItems.length, 4);
    assert.ok(page.data.missingItems.every(item => item.amountText === '按需' && item.reason === ''));
    // 姜用量明确但库存只有“只记有无”，进入需确认并提示库存数量未记录。
    assert.equal(page.data.confirmItems.length, 1);
    assert.equal(page.data.confirmItems[0].name, '姜');
    assert.equal(page.data.confirmItems[0].reason, '库存数量未记录');
    assert.equal(page.data.confirmItems[0].amountText, '1 块');
    assert.equal(page.data.amountNote, '');
    assert.equal(page.data.addCount, 4);
    assert.ok(page.data.haveItems.every(item => item.reason !== '日期有效'));
    assert.ok(page.data.missingItems.every(item => item.reason !== '库存未登记'));
    assert.equal(page.data.canStart, false);
    assert.equal(page.data.primaryType, 'add');
    assert.equal(page.data.steps.length, 9);
    assert.equal(page.data.steps[0].text, '姜切片切丝、香葱的葱白切段，葱绿切丝，切丝后放入冷水浸泡备用。');
    assert.equal(page.data.steps[8].index, 9);
    page.startCooking();
    assert.equal(page.data.cookingActive, true);
    page.exitCooking();

    const oil = page.data.missingItems[0];
    const ginger = page.data.confirmItems[0];
    page.markMissingHave({ currentTarget: { dataset: { index: oil.index } } });
    assert.equal(page.data.missingItems.length, 3);
    assert.equal(page.data.haveItems.some(item => item.manual && item.name === '食用油'), true);
    assert.equal(page.data.addCount, 3);
    page.clearManualHave({ currentTarget: { dataset: { index: oil.index } } });
    assert.equal(page.data.missingItems.length, 4);

    page.setConfirm({ currentTarget: { dataset: { index: ginger.index, choice: 'buy' } } });
    assert.equal(page.data.addCount, 5);
    page.setConfirm({ currentTarget: { dataset: { index: ginger.index, choice: 'buy' } } });
    assert.equal(page.data.addCount, 4);
    page.setConfirm({ currentTarget: { dataset: { index: ginger.index, choice: 'buy' } } });
    page.addToShopping();
    assert.match(page.data.banner.text, /新增 5 项/);
    assert.equal(shoppingList.getItems().length, 5);
    assert.equal(shoppingList.getItems().find(item => item.name === '姜').recipes[0], '清蒸鲈鱼');

    page.addToShopping();
    assert.match(page.data.banner.text, /新增 0 项，合并 5 项/);
    assert.equal(shoppingList.getItems().length, 5);

    page.setConfirm({ currentTarget: { dataset: { index: ginger.index, choice: 'have' } } });
    page.data.missingItems.forEach(item => {
        page.markMissingHave({ currentTarget: { dataset: { index: item.index } } });
    });
    assert.equal(page.data.missingItems.length, 0);
    assert.equal(page.data.canStart, true);
    assert.equal(page.data.primaryType, 'start');
    assert.equal(page.data.primaryLabel, '开始做');
    page.clearManualHave({ currentTarget: { dataset: { index: oil.index } } });
    assert.equal(page.data.missingItems.length, 1);
    assert.equal(page.data.canStart, false);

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
    page.onLoad({ id: 'staple/蛋炒饭' });

    assert.equal(page.data.loading, false);
    assert.equal(page.data.haveItems.length, 0);
    assert.equal(page.data.confirmItems.length, 0);
    assert.equal(page.data.missingItems.length, 10);
    assert.equal(page.data.amountNote, '菜谱未标注具体用量，请按实际需要准备。');
    const allItems = page.data.haveItems.concat(page.data.missingItems, page.data.confirmItems);
    assert.equal(allItems.length, 10);
    assert.ok(allItems.every(item => item.amountText === '按需' && item.amountUnknown === true && item.reason === ''));
    assert.equal(recipeContent.formatAmount(recipeContent.ingredientItemsFor(page.recipe)[0]), '用量待确认');
});

test('详情页做饭模式支持进度续看、完成与无步骤禁用开始', () => {
    store.cookingProgress = undefined;
    store.shoppingList = [];
    store.cooked = [];
    shoppingList.items = [];
    cooked.items = [];
    const noodle = localRecipes.find(recipe => recipe.name === '葱油拌面');
    inventory.items = noodle.ingredients.map(item => stockItem(item.name, 1, 5));

    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: noodle.id });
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

    const instantRecipe = localRecipes.find(recipe => recipe.contentType === 'instant');
    const instant = createPage(detailConfig);
    instant.missingSelected = {};
    instant.confirmChoices = {};
    instant.manualHave = {};
    instant.progressMap = {};
    instant.onLoad({ id: instantRecipe.id });
    assert.equal(instant.data.isInstant, true);
    assert.equal(instant.data.hasSteps, true);
    assert.equal(instant.data.stepsCount, instantRecipe.steps.length);

    const original = localRecipes.slice();
    try {
        localRecipes.push({
            ...instantRecipe,
            id: 'test/no-steps',
            name: '无步骤速食',
            title: '无步骤速食',
            steps: []
        });
        const noSteps = createPage(detailConfig);
        noSteps.missingSelected = {};
        noSteps.confirmChoices = {};
        noSteps.manualHave = {};
        noSteps.progressMap = {};
        noSteps.onLoad({ id: 'test/no-steps' });
        assert.equal(noSteps.data.isInstant, true);
        assert.equal(noSteps.data.hasSteps, false);
        assert.equal(noSteps.data.primaryType, '');
        assert.equal(noSteps.data.primaryLabel, '');
    } finally {
        localRecipes.length = 0;
        localRecipes.push(...original);
    }
});

test('详情页把牛奶燕麦拆为两种做法版本，煎蛋保持可选搭配且不计入分步做', () => {
    store.cookingProgress = undefined;
    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'breakfast/牛奶燕麦' });

    assert.equal(page.data.hasSteps, true);
    assert.deepEqual(page.data.stepVersions.map(item => [item.title, item.stepCount]), [
        ['燕麦烹饪常规方法', 4],
        ['燕麦烹饪快速方法', 4]
    ]);
    assert.equal(page.data.currentVersionId, 'oat-regular');
    assert.equal(page.data.stepsCount, 4);
    assert.equal(page.data.steps.length, 4);
    assert.ok(page.data.steps.every(step => !step.text.includes('煎蛋')));
    assert.ok(page.data.steps.every(step => !step.text.includes('【')));
    assert.equal(page.data.steps[3].index, 4);
    assert.equal(page.data.optionalStepGroups.length, 1);
    assert.equal(page.data.optionalStepGroups[0].title, '煎蛋烹饪方法');
    assert.equal(page.data.optionalStepGroups[0].steps.length, 2);
    assert.equal(page.data.optionalStepGroups[0].steps[0].index, 1);
    assert.match(page.data.optionalStepGroups[0].steps[0].text, /^热锅/);
    assert.ok(page.data.optionalStepGroups[0].steps.every(step => !step.text.includes('【')));

    page.onSelectVersion({ currentTarget: { dataset: { versionId: 'oat-quick' } } });
    assert.equal(page.data.currentVersionId, 'oat-quick');
    assert.equal(page.data.stepsCount, 4);
    assert.match(page.data.steps[0].text, /快煮燕麦/);
    assert.ok(page.data.steps.every(step => !step.text.includes('煎蛋')));

    page.startCooking();
    assert.equal(page.data.cookingActive, true);
    assert.equal(page.data.cookingVersionTitle, '燕麦烹饪快速方法');
    assert.equal(page.data.cookingTotal, 4);
    assert.equal(page.data.cookingDots.length, 4);
    for (let i = 0; i < 4; i += 1) {
        assert.ok(!page.data.cookingStep.includes('煎蛋'));
        if (i < 3) page.nextCookingStep();
    }
    assert.equal(page.data.cookingStepNumber, 4);
    page.nextCookingStep();
    assert.equal(page.data.cookingFinished, true);
    page.exitCooking();
});

test('多版本菜谱按显式清单拆分版本与阶段，其余菜谱保持平铺', () => {
    const expected = {
        'breakfast/太阳蛋': [['可控火候微波炉', 4], ['不可控火候微波炉', 5]],
        'breakfast/牛奶燕麦': [['燕麦烹饪常规方法', 4], ['燕麦烹饪快速方法', 4]],
        'meat_dish/宫保鸡丁/宫保鸡丁': [['简易版本', 9], ['稍加复杂但是更加令人垂涎欲滴的版本', 12]],
        'meat_dish/回锅肉/回锅肉': [['常规版本', 16], ['简易版本', 7]],
        'meat_dish/青椒酿/青椒酿': [['猪肉版本', 16], ['虾滑版本', 6]],
        'semi-finished/半成品意面': [['方法一 - 平底锅', 5], ['方法二 - 微波炉', 5]]
    };
    Object.keys(expected).forEach(id => {
        const recipe = localRecipes.find(item => item.id === id);
        assert.ok(recipe, id);
        const versions = recipeContent.stepVersionsFor(recipe);
        assert.deepEqual(versions.map(version => [version.title, version.steps.length]), expected[id]);
        versions.forEach(version => {
            assert.ok(version.id);
            assert.ok(version.hint);
            assert.ok(version.steps.every(step => !step.text.includes('【')));
            const stageTotal = version.stages.reduce((sum, stage) => sum + stage.steps.length, 0);
            assert.equal(stageTotal, version.steps.length);
        });
    });

    const huiguo = recipeContent.stepVersionsFor(localRecipes.find(item => item.id === 'meat_dish/回锅肉/回锅肉'));
    assert.deepEqual(huiguo[0].stages.map(stage => stage.title), ['五花肉一段处理', '配菜处理', '五花肉二段处理', '开始炒肉']);
    assert.ok(huiguo[0].steps.every(step => !step.text.includes('【五花肉一段处理】')));
    const qingjiao = recipeContent.stepVersionsFor(localRecipes.find(item => item.id === 'meat_dish/青椒酿/青椒酿'));
    assert.deepEqual(qingjiao[0].stages.map(stage => stage.title), ['准备馅料', '处理青椒', '酿入肉馅', '调酱汁', '煎制焖煮']);
    const oats = localRecipes.find(item => item.id === 'breakfast/牛奶燕麦');
    const oatsVersions = recipeContent.stepVersionsFor(oats);
    assert.ok(oatsVersions.every(version => version.steps.every(step => !step.text.includes('煎蛋'))));

    const withVersions = localRecipes.filter(recipe => recipeContent.stepVersionsFor(recipe).length > 1);
    assert.deepEqual(withVersions.map(recipe => recipe.id).sort(), Object.keys(expected).sort());
    assert.equal(recipeContent.stepVersionsFor(localRecipes.find(item => item.id === 'dessert/戚风蛋糕/戚风蛋糕')).length, 0);
    assert.equal(recipeContent.stepVersionsFor(localRecipes.find(item => item.id === 'drink/酒酿醪糟/酒酿醪糟')).length, 0);

    const broken = { ...oats, steps: oats.steps.concat([{ text: '【未登记分组】额外步骤', index: 11 }]) };
    assert.deepEqual(recipeContent.stepVersionsFor(broken), []);
    assert.equal(recipeContent.stepsFor(broken).length, 9);
});

test('详情页多版本切换、阶段标题与按版本独立保存进度', () => {
    store.cookingProgress = undefined;
    inventory.items = [
        stockItem('鸡蛋', 3, 5),
        stockItem('盐', 1, 5),
        stockItem('油', 1, 5)
    ];
    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'breakfast/太阳蛋' });

    assert.deepEqual(page.data.stepVersions.map(item => [item.id, item.stepCount, item.savedStep]), [
        ['controllable', 4, 0],
        ['uncontrollable', 5, 0]
    ]);
    assert.equal(page.data.currentVersionId, 'controllable');
    assert.equal(page.data.primaryLabel, '开始做');
    assert.match(page.data.footerNote, /可控火候微波炉/);

    page.startCooking();
    assert.equal(page.data.cookingVersionTitle, '可控火候微波炉');
    assert.equal(page.data.cookingTotal, 4);
    page.nextCookingStep();
    page.exitCooking();
    assert.equal(store.cookingProgress['breakfast/太阳蛋#controllable'], 1);
    assert.equal(page.data.savedStep, 1);
    assert.equal(page.data.primaryLabel, '继续第 2 步');
    assert.equal(page.data.stepVersions[0].savedStep, 1);
    assert.equal(page.data.stepVersions[1].savedStep, 0);

    page.onSelectVersion({ currentTarget: { dataset: { versionId: 'uncontrollable' } } });
    assert.equal(page.data.currentVersionId, 'uncontrollable');
    assert.equal(page.data.stepsCount, 5);
    assert.equal(page.data.savedStep, 0);
    assert.equal(page.data.primaryLabel, '开始做');
    assert.match(page.data.footerNote, /不可控火候微波炉/);
    assert.equal(page.data.stepVersions[0].savedStep, 1);

    page.startCooking();
    assert.equal(page.data.cookingVersionTitle, '不可控火候微波炉');
    assert.equal(page.data.cookingTotal, 5);
    page.nextCookingStep();
    page.nextCookingStep();
    page.exitCooking();
    assert.equal(store.cookingProgress['breakfast/太阳蛋#uncontrollable'], 2);
    assert.equal(store.cookingProgress['breakfast/太阳蛋#controllable'], 1);
    assert.equal(page.data.stepVersions[1].savedStep, 2);
    assert.equal(page.data.stepVersions[0].savedStep, 1);
    assert.equal(page.data.primaryLabel, '继续第 3 步');

    page.onSelectVersion({ currentTarget: { dataset: { versionId: 'controllable' } } });
    assert.equal(page.data.primaryLabel, '继续第 2 步');
    page.startCooking();
    assert.equal(page.data.cookingIndex, 1);
    assert.equal(page.data.cookingStepNumber, 2);
    while (!page.data.cookingFinished) page.nextCookingStep();
    assert.equal(page.data.cookingFinished, true);
    assert.equal(page.data.cookingVersionTitle, '可控火候微波炉');
    page.exitCooking();
    assert.equal(store.cookingProgress['breakfast/太阳蛋#controllable'], undefined);
    assert.equal(store.cookingProgress['breakfast/太阳蛋#uncontrollable'], 2);
    assert.equal(page.data.stepVersions[0].savedStep, 0);
    assert.equal(page.data.stepVersions[1].savedStep, 2);

    store.cookingProgress = { 'breakfast/太阳蛋': 2 };
    inventory.items = [
        stockItem('鸡蛋', 3, 5),
        stockItem('盐', 1, 5),
        stockItem('油', 1, 5)
    ];
    const legacy = createPage(detailConfig);
    legacy.missingSelected = {};
    legacy.confirmChoices = {};
    legacy.manualHave = {};
    legacy.progressMap = {};
    legacy.onLoad({ id: 'breakfast/太阳蛋' });
    assert.equal(legacy.data.savedStep, 0);
    assert.equal(legacy.data.primaryLabel, '开始做');
});

test('详情页多阶段版本显示阶段标题，切换版本同步步骤与分步做标题', () => {
    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'meat_dish/回锅肉/回锅肉' });

    assert.deepEqual(page.data.stepVersions.map(item => [item.title, item.stepCount]), [
        ['常规版本', 16],
        ['简易版本', 7]
    ]);
    assert.equal(page.data.currentVersionId, 'classic');
    assert.equal(page.data.steps.length, 16);
    assert.deepEqual(page.data.steps.filter(step => step.stageTitle).map(step => step.stageTitle), [
        '五花肉一段处理',
        '配菜处理',
        '五花肉二段处理',
        '开始炒肉'
    ]);
    assert.ok(page.data.steps.every(step => !step.text.includes('【')));

    page.onSelectVersion({ currentTarget: { dataset: { versionId: 'easy' } } });
    assert.equal(page.data.stepsCount, 7);
    assert.equal(page.data.steps.filter(step => step.stageTitle).length, 0);
    page.startCooking();
    assert.equal(page.data.cookingVersionTitle, '简易版本');
    assert.equal(page.data.cookingTotal, 7);
    assert.ok(!page.data.cookingStep.includes('【'));
    assert.equal(page.data.cookingStageTitle, '');
    page.exitCooking();

    page.onSelectVersion({ currentTarget: { dataset: { versionId: 'classic' } } });
    page.startCooking();
    assert.equal(page.data.cookingVersionTitle, '常规版本');
    assert.equal(page.data.cookingTotal, 16);
    assert.equal(page.data.cookingStageTitle, '五花肉一段处理');
    page.exitCooking();

    const longName = createPage(detailConfig);
    longName.missingSelected = {};
    longName.confirmChoices = {};
    longName.manualHave = {};
    longName.progressMap = {};
    longName.onLoad({ id: 'meat_dish/宫保鸡丁/宫保鸡丁' });
    assert.equal(longName.data.stepVersions[1].title, '稍加复杂但是更加令人垂涎欲滴的版本');
    longName.onSelectVersion({ currentTarget: { dataset: { versionId: 'complex' } } });
    assert.equal(longName.data.stepsCount, 12);
    longName.startCooking();
    assert.equal(longName.data.cookingVersionTitle, '稍加复杂但是更加令人垂涎欲滴的版本');
    longName.exitCooking();

    const pepper = createPage(detailConfig);
    pepper.missingSelected = {};
    pepper.confirmChoices = {};
    pepper.manualHave = {};
    pepper.progressMap = {};
    pepper.onLoad({ id: 'meat_dish/青椒酿/青椒酿' });
    assert.equal(pepper.data.stepVersions[0].title, '猪肉版本');
    assert.deepEqual(pepper.data.steps.filter(step => step.stageTitle).map(step => step.stageTitle), [
        '准备馅料',
        '处理青椒',
        '酿入肉馅',
        '调酱汁',
        '煎制焖煮'
    ]);
    pepper.onSelectVersion({ currentTarget: { dataset: { versionId: 'shrimp' } } });
    assert.equal(pepper.data.stepsCount, 6);
    pepper.startCooking();
    assert.equal(pepper.data.cookingVersionTitle, '虾滑版本');
    assert.equal(pepper.data.cookingTotal, 6);
    pepper.exitCooking();
});

test('收藏页支持搜索、筛选、取消与撤销，并保留无法匹配的旧记录', () => {
    const target = localRecipes.find(recipe => recipe.name === '清蒸鲈鱼');
    store.favorites = [
        { id: target.id, name: target.name, title: target.name, time: target.time },
        { name: '不存在的旧菜', title: '不存在的旧菜' }
    ];
    inventory.items = [stockItem('番茄', 2, 1), stockItem('葱', 1, 2), stockItem('油', 1, 5)];

    const page = createPage(favoritesConfig);
    page.onShow();
    assert.equal(page.data.totalCount, 2);
    assert.equal(page.data.favorites.length, 2);
    assert.equal(page.data.favorites[0].id, target.id);
    assert.match(page.data.favorites[0].statusText, /缺|需确认|齐备/);
    assert.equal(page.data.favorites[1].invalid, true);

    page.onFilterTap({ currentTarget: { dataset: { filter: 'complete' } } });
    assert.equal(page.data.favorites.length, 0);
    page.onFilterTap({ currentTarget: { dataset: { filter: 'all' } } });
    page.onSearchInput({ detail: { value: '鲈鱼' } });
    assert.equal(page.data.favorites.length, 1);
    assert.equal(page.data.favorites[0].name, '清蒸鲈鱼');

    const validKey = page.data.favorites[0].key;
    page.onRemoveFavorite({ currentTarget: { dataset: { key: validKey } } });
    assert.equal(page.data.totalCount, 1);
    assert.equal(page.data.banner.undo, true);
    page.onUndoRemove();
    assert.equal(page.data.totalCount, 2);
});

test('二级页面统一使用原生导航返回键，导航栏不显示页面标题', () => {
    const recipeJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../pages/recipe-detail/index.json'), 'utf8'));
    assert.equal(recipeJson.navigationStyle, undefined);
    assert.equal(recipeJson.navigationBarTitleText, '');
    const wxml = fs.readFileSync(path.join(__dirname, '../pages/recipe-detail/index.wxml'), 'utf8');
    assert.ok(!wxml.includes('detail-nav'));
    assert.ok(!wxml.includes('‹ 退出并保留进度'));
    assert.ok(!wxml.includes('‹ 返回详情'));
    assert.ok(!wxml.includes('bindtap="goBack"'));
    assert.ok(!wxml.includes('cook-top'));
    assert.ok(!wxml.includes('cook-title'));
    assert.ok(!wxml.includes('cook-back'));

    const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'));
    assert.ok(appJson.pages.includes('pages/find-recipes/index'));
    ['favorites/favorites', 'cooked/cooked', 'shopping/shopping', 'settings/index', 'add-item/index', 'ocr-review/index', 'purchase-review/index', 'find-recipes/index'].forEach(relative => {
        const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../pages', relative + '.json'), 'utf8'));
        assert.equal(config.navigationStyle, undefined, relative);
        assert.equal(config.navigationBarTitleText, '', relative);
        assert.equal(config.navigationBarBackgroundColor, '#FFFCF6', relative);
        assert.equal(config.navigationBarTextStyle, 'black', relative);
        assert.equal(config.backgroundColor, '#FFFCF6', relative);
    });

    // 添加食材与确认入库不再运行时改写原生标题，避免与“隐藏导航标题 + 页内标题”口径冲突
    ['add-item/index.js', 'purchase-review/index.js'].forEach(relative => {
        const source = fs.readFileSync(path.join(__dirname, '../pages', relative), 'utf8');
        assert.equal(source.includes('setNavigationBarTitle'), false, relative);
    });

    // 设置页补齐页内标题并引入主题
    const settingsWxml = fs.readFileSync(path.join(__dirname, '../pages/settings/index.wxml'), 'utf8');
    const settingsWxss = fs.readFileSync(path.join(__dirname, '../pages/settings/index.wxss'), 'utf8');
    assert.ok(settingsWxml.includes('ui-page-title'));
    assert.ok(settingsWxml.includes('设置'));
    assert.ok(settingsWxss.includes('@import "../../styles/theme.wxss";'));
    assert.ok(settingsWxml.includes('ui-btn ui-btn-primary'));
    assert.equal(settingsWxml.includes('btn-save'), false);
});

test('详情页菜谱未写明确用量的食材归还缺并只提示按需，库存只记有无归需确认且编辑返回后刷新', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    store.cookingProgress = undefined;
    store.shoppingList = [];
    shoppingList.items = [];

    // 西红柿炒鸡蛋的食材都是公式/份数用量，即使库存有该食材也归入还缺，用量只提示“按需”。
    inventory.items = [
        {
            id: 'inv_egg',
            name: '鸡蛋',
            quantityMode: 'presence',
            quantity: null,
            unit: '',
            category: '其他',
            location: 'fridge_cold',
            expireDate: future(2)
        }
    ];
    const formulaPage = createPage(detailConfig);
    formulaPage.missingSelected = {};
    formulaPage.confirmChoices = {};
    formulaPage.manualHave = {};
    formulaPage.progressMap = {};
    formulaPage.onLoad({ id: 'vegetable_dish/西红柿炒鸡蛋' });
    assert.equal(formulaPage.data.haveItems.length, 0);
    assert.equal(formulaPage.data.confirmItems.length, 0);
    assert.equal(formulaPage.data.missingItems.length, 6);
    assert.ok(formulaPage.data.missingItems.every(item => item.amountText === '按需' && item.reason === ''));

    // 清蒸鲈鱼：用量明确的姜库存只有只记有无，进入需确认；菜谱未写明确用量的食用油即使库存有记录也归还缺。
    const presenceGinger = {
        id: 'inv_ginger',
        name: '姜',
        quantityMode: 'presence',
        quantity: null,
        unit: '',
        category: '其他',
        location: 'fridge_cold',
        expireDate: future(2)
    };
    inventory.items = [
        presenceGinger,
        {
            id: 'inv_oil_presence',
            name: '食用油',
            quantityMode: 'presence',
            quantity: null,
            unit: '',
            category: '调料',
            location: 'fridge_cold',
            expireDate: future(3)
        },
        {
            id: 'inv_soy',
            name: '蒸鱼豉油',
            quantityMode: 'exact',
            quantity: 20,
            unit: 'ml',
            category: '调料',
            location: 'fridge_cold',
            expireDate: future(3)
        }
    ];
    const page = createPage(detailConfig);
    page.missingSelected = {};
    page.confirmChoices = {};
    page.manualHave = {};
    page.progressMap = {};
    page.onLoad({ id: 'aquatic/清蒸鲈鱼/清蒸鲈鱼' });
    assert.equal(page.data.haveItems.length, 0);
    assert.equal(page.data.confirmItems.length, 1);
    assert.equal(page.data.confirmItems[0].name, '姜');
    assert.equal(page.data.confirmItems[0].reason, '库存数量未记录');
    assert.equal(page.data.missingItems.length, 6);
    const missingOil = page.data.missingItems.find(item => item.name === '食用油');
    const missingSoy = page.data.missingItems.find(item => item.name === '蒸鱼豉油');
    assert.equal(missingOil.amountText, '按需');
    assert.equal(missingSoy.amountText, '按需');
    assert.equal(page.data.missingItems.find(item => item.name === '鲈鱼').amountText, '1 条');
    assert.ok(page.data.missingItems.every(item => !/公式|请按需确认|范围/.test(item.reason)));
    assert.ok(page.data.confirmItems.every(item => !/公式|请按需确认|范围/.test(item.reason)));

    // 点击需确认项进入库存编辑：已有记录走 id。
    navs.length = 0;
    page.goInventoryConfirm({ currentTarget: { dataset: { index: page.data.confirmItems[0].index } } });
    assert.deepEqual(navs, ['/pages/add-item/index?id=inv_ginger']);

    // 在编辑食材页保存明确数量后，返回详情 onShow 刷新应移出需确认。
    const editPage = createPage(addConfig);
    editPage.onLoad({ id: 'inv_ginger' });
    assert.equal(editPage.data.mode, 'manual');
    assert.equal(editPage.data.editId, 'inv_ginger');
    assert.equal(editPage.data.name, '姜');
    assert.equal(editPage.data.quantityMode, 'presence');
    editPage.setData({ quantityMode: 'exact', quantity: '5', unitIndex: 0 });
    editPage.onSave();
    assert.equal(inventory.getItems().find(item => item.id === 'inv_ginger').quantity, 5);
    assert.equal(inventory.getItems().find(item => item.id === 'inv_ginger').quantityMode, 'exact');

    page.onShow();
    assert.equal(page.data.confirmItems.length, 0);
    const gingerHave = page.data.haveItems.find(item => item.name === '姜');
    assert.ok(gingerHave);
    assert.equal(gingerHave.reason, '2天后到期');

    // 用量明确的食材若库存旧记录数量未知，进入需确认并提示库存数量未知，补齐数量后刷新归入已有。
    inventory.items = [
        {
            id: 'inv_egg_unknown',
            name: '鸡蛋',
            quantityMode: 'exact',
            quantity: null,
            unit: '个',
            category: '其他',
            location: 'fridge_cold',
            expireDate: future(2)
        },
        stockItem('盐', 1, 5),
        stockItem('油', 1, 5)
    ];
    const explicitPage = createPage(detailConfig);
    explicitPage.missingSelected = {};
    explicitPage.confirmChoices = {};
    explicitPage.manualHave = {};
    explicitPage.progressMap = {};
    explicitPage.onLoad({ id: 'breakfast/太阳蛋' });
    assert.equal(explicitPage.data.confirmItems.length, 1);
    assert.equal(explicitPage.data.confirmItems[0].name, '鸡蛋');
    assert.equal(explicitPage.data.confirmItems[0].reason, '库存数量未知');
    inventory.updateItem('inv_egg_unknown', { quantity: 3 });
    explicitPage.onShow();
    assert.equal(explicitPage.data.confirmItems.length, 0);
    assert.ok(explicitPage.data.haveItems.some(item => item.name === '鸡蛋'));

    // 同一食材同时存在「只记有无」和明确数量记录时，优先按明确数量归入已有。
    inventory.items = [
        {
            id: 'inv_egg_presence',
            name: '鸡蛋',
            quantityMode: 'presence',
            quantity: null,
            unit: '',
            category: '其他',
            location: 'fridge_cold',
            expireDate: future(1)
        },
        {
            id: 'inv_egg_exact',
            name: '鸡蛋',
            quantityMode: 'exact',
            quantity: 4,
            unit: '个',
            category: '其他',
            location: 'fridge_cold',
            expireDate: future(5)
        },
        stockItem('盐', 1, 5),
        stockItem('油', 1, 5)
    ];
    explicitPage.onShow();
    assert.ok(explicitPage.data.haveItems.some(item => item.name === '鸡蛋'));
    assert.equal(explicitPage.data.confirmItems.some(item => item.name === '鸡蛋'), false);
    t.mock.timers.tick(800);
});

test('详情还缺与手动已有行单行显示，我有与还缺按钮同档', () => {
    const wxml = fs.readFileSync(path.join(__dirname, '../pages/recipe-detail/index.wxml'), 'utf8');
    const wxss = fs.readFileSync(path.join(__dirname, '../pages/recipe-detail/index.wxss'), 'utf8');

    const haveBlock = wxml.slice(wxml.indexOf('class="ing-row have"'), wxml.indexOf('sub-title">还缺'));
    assert.ok(haveBlock.indexOf('mark-box checked') < haveBlock.indexOf('ing-name'));
    assert.ok(haveBlock.indexOf('ing-name') < haveBlock.indexOf('ing-amount'));
    assert.ok(haveBlock.indexOf('ing-amount') < haveBlock.indexOf('clearManualHave'));
    assert.ok(haveBlock.includes('class="action-btn row-action-btn" data-index="{{item.index}}" bindtap="clearManualHave">还缺</button>'));
    assert.equal(haveBlock.includes('ing-actions-row'), false);

    const missingBlock = wxml.slice(wxml.indexOf('class="ing-row missing'), wxml.indexOf('sub-title">需确认'));
    assert.ok(missingBlock.indexOf('mark-btn') < missingBlock.indexOf('ing-name'));
    assert.ok(missingBlock.indexOf('ing-name') < missingBlock.indexOf('ing-amount'));
    assert.ok(missingBlock.indexOf('ing-amount') < missingBlock.indexOf('markMissingHave'));
    assert.ok(missingBlock.includes('class="action-btn row-action-btn" data-index="{{item.index}}" bindtap="markMissingHave">我有</button>'));
    assert.equal(missingBlock.includes('ing-meta-line'), false);

    assert.equal(wxml.includes('改回还缺'), false);
    assert.equal(wxml.includes('have-btn'), false);
    assert.ok(wxss.includes('.row-action-btn { flex-shrink: 0; min-width: 112rpx; margin: 0; }'));
    assert.ok(wxss.includes('.ing-line { display: flex; align-items: center; gap: 16rpx; width: 100%; flex-wrap: nowrap; }'));
});
