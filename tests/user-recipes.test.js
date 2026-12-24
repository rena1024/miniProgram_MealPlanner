const test = require('node:test');
const assert = require('node:assert/strict');

const store = {};
const navs = [];
const redirects = [];
const toasts = [];
const modals = [];
let backs = 0;
let failWrite = false;
let failRead = false;
const noop = () => {};

global.wx = {
    getStorageSync(key) {
        if (failRead) throw new Error('read failed');
        return store[key];
    },
    setStorageSync(key, value) {
        if (failWrite) throw new Error('write failed');
        store[key] = JSON.parse(JSON.stringify(value));
    },
    showToast(options) { toasts.push(options && options.title); },
    showModal(options) {
        modals.push(options || {});
        if (options && typeof options.success === 'function') options.success({ confirm: true });
    },
    navigateTo(options) {
        navs.push(options.url);
        if (options && typeof options.success === 'function') options.success();
    },
    redirectTo(options) {
        redirects.push(options.url);
        if (options && typeof options.success === 'function') options.success();
    },
    navigateBack() { backs += 1; },
    pageScrollTo: noop,
    switchTab: noop,
    setNavigationBarTitle: noop,
    getMenuButtonBoundingClientRect: () => ({ top: 25, height: 32 }),
    createInnerAudioContext: () => ({ stop: noop, play: noop, onError: noop, destroy: noop }),
    onAccelerometerChange: noop,
    offAccelerometerChange: noop,
    startAccelerometer: noop,
    stopAccelerometer: noop,
    vibrateShort: noop
};

const userRecipes = require('../services/user-recipes');
const resolver = require('../services/recipe-resolver');
const recipes = require('../services/recipes');
const localRecipes = require('../services/local_recipes');

function loadPage(relPath) {
    let config;
    global.Page = definition => { config = definition; };
    delete require.cache[require.resolve(relPath)];
    require(relPath);
    return config;
}

const myConfig = loadPage('../pages/my/my');
const myRecipesConfig = loadPage('../pages/my-recipes/index');
const recipeEditConfig = loadPage('../pages/recipe-edit/index');
const favoritesConfig = loadPage('../pages/favorites/favorites');
const cookedConfig = loadPage('../pages/cooked/cooked');
const detailConfig = loadPage('../pages/recipe-detail/index');

function setByPath(target, path, value) {
    const tokens = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    let current = target;
    for (let i = 0; i < tokens.length - 1; i += 1) {
        if (current[tokens[i]] === undefined) current[tokens[i]] = {};
        current = current[tokens[i]];
    }
    current[tokens[tokens.length - 1]] = value;
}

function createPage(config) {
    const page = {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch, callback) {
            Object.entries(patch).forEach(([key, value]) => {
                if (value === undefined) throw new Error('undefined setData value: ' + key);
                if (key.includes('.') || key.includes('[')) setByPath(this.data, key, value);
                else this.data[key] = value;
            });
            if (typeof callback === 'function') callback();
        }
    };
    return page;
}

function clearState() {
    Object.keys(store).forEach(key => { delete store[key]; });
    navs.length = 0;
    redirects.length = 0;
    toasts.length = 0;
    modals.length = 0;
    backs = 0;
    failWrite = false;
    failRead = false;
}

function validForm(overrides = {}) {
    return {
        name: '妈妈的凉拌黄瓜',
        category: '素菜',
        cuisine: '家常菜',
        time: '10',
        estimated: false,
        servings: '2',
        difficulty: '2',
        calories: '150',
        note: '夏天开胃小菜。',
        ingredients: [
            { name: '黄瓜', amount: '1', unit: '根', unknown: false },
            { name: '香菜', amount: '', unit: '', unknown: true }
        ],
        steps: [{ text: '黄瓜拍碎切段，加调料拌匀。' }],
        ...overrides
    };
}

function fieldInput(field, value) {
    return { currentTarget: { dataset: { field } }, detail: { value } };
}

test('专属菜单服务：校验、保存、编辑、删除与本机存储失败保护', () => {
    clearState();
    const empty = userRecipes.saveRecipe({});
    assert.equal(empty.ok, false);
    const emptyKeys = empty.errors.map(item => item.key);
    assert.ok(emptyKeys.includes('name'));
    assert.ok(emptyKeys.includes('category'));
    assert.ok(emptyKeys.includes('ingredients'));
    assert.ok(emptyKeys.includes('steps'));
    assert.match(empty.summary, /处需要补充/);

    const officialName = localRecipes[0].name;
    const clash = userRecipes.validateInput(validForm({ name: officialName }));
    assert.ok(clash.some(item => item.key === 'name' && /同名/.test(item.message)));

    const badTime = userRecipes.validateInput(validForm({ time: '12', estimated: true }));
    assert.ok(badTime.some(item => item.key === 'time' && /5 分钟取整/.test(item.message)));
    const estimatedOk = userRecipes.validateInput(validForm({ time: '15', estimated: true }));
    assert.deepEqual(estimatedOk, []);
    const noTimeEstimated = userRecipes.validateInput(validForm({ time: '', estimated: true }));
    assert.ok(noTimeEstimated.some(item => item.key === 'time'));
    const badAmount = userRecipes.validateInput(validForm({
        ingredients: [{ name: '黄瓜', amount: '大半根', unit: '', unknown: false }]
    }));
    assert.ok(badAmount.some(item => item.key === 'ing-0' && /数字开头/.test(item.message)));
    const unknownAmountOk = userRecipes.validateInput(validForm({
        ingredients: [{ name: '盐', amount: '随意', unit: '', unknown: true }]
    }));
    assert.deepEqual(unknownAmountOk, []);

    const saved = userRecipes.saveRecipe(validForm());
    assert.equal(saved.ok, true);
    assert.equal(saved.created, true);
    assert.match(saved.recipe.id, /^user\//);
    assert.equal(saved.recipe.category, '素菜');
    assert.equal(saved.recipe.cuisineGroup, '中餐');
    assert.equal(saved.recipe.time, 10);
    assert.equal(saved.recipe.timeEstimated, false);
    assert.equal(saved.recipe.timeSource, 'explicit');
    assert.equal(saved.recipe.servings, 2);
    assert.equal(saved.recipe.difficulty, 2);
    assert.equal(saved.recipe.calories, 150);
    assert.deepEqual(saved.recipe.steps, [{ text: '黄瓜拍碎切段，加调料拌匀。', index: 1 }]);
    assert.equal(saved.recipe.source.origin, 'user');
    assert.deepEqual(saved.recipe.ingredients[0], {
        name: '黄瓜',
        amount: '1',
        unit: '根',
        rawText: '黄瓜 1 根',
        amountUnknown: false
    });
    assert.equal(saved.recipe.ingredients[1].amountUnknown, true);
    assert.equal(saved.recipe.ingredients[1].amount, '');
    assert.equal(saved.recipe.ingredients[1].rawText, '香菜 适量');
    assert.match(saved.recipe.ingredients[1].confirmReason, /用量未标明/);

    const duplicate = userRecipes.saveRecipe(validForm());
    assert.equal(duplicate.ok, false);
    assert.ok(duplicate.errors.some(item => item.key === 'name' && /同名/.test(item.message)));
    assert.equal(userRecipes.getCount(), 1);

    const id = saved.recipe.id;
    assert.equal(resolver.findById(id).name, '妈妈的凉拌黄瓜');
    const byId = resolver.resolveRecipe({ id });
    assert.equal(byId.status, 'found');
    assert.equal(byId.matchedBy, 'id');
    const byName = resolver.resolveRecipe({ name: '妈妈的凉拌黄瓜' });
    assert.equal(byName.status, 'found');
    assert.equal(byName.matchedBy, 'name');

    assert.ok(recipes.localCandidates({ category: '素菜' }).some(item => item.id === id));
    assert.ok(recipes.localCandidates({ tags: ['家常'] }).some(item => item.id === id));
    assert.equal(recipes.localCandidates({ category: '荤菜' }).some(item => item.id === id), false);
    const partial = recipes.findByIngredients(['黄瓜']);
    assert.ok(partial.partialHits.some(item => item.id === id));
    const all = recipes.findByIngredients(['黄瓜', '香菜']);
    assert.ok(all.allHits.some(item => item.id === id));

    const edited = userRecipes.saveRecipe(validForm({
        name: '妈妈的凉拌青瓜',
        time: '20',
        estimated: true,
        calories: ''
    }), { id });
    assert.equal(edited.ok, true);
    assert.equal(edited.created, false);
    assert.equal(userRecipes.getCount(), 1);
    assert.equal(edited.recipe.id, id);
    assert.equal(edited.recipe.name, '妈妈的凉拌青瓜');
    assert.equal(edited.recipe.timeSource, 'estimated');
    assert.equal(edited.recipe.timeEstimated, true);
    assert.equal(edited.recipe.calories, null);
    assert.equal(resolver.findByExactName('妈妈的凉拌黄瓜').length, 0);
    assert.equal(resolver.findByExactName('妈妈的凉拌青瓜').length, 1);

    const missingEdit = userRecipes.saveRecipe(validForm({ name: '不存在的菜谱' }), { id: 'user/missing' });
    assert.equal(missingEdit.ok, false);
    assert.match(missingEdit.error, /不存在或已删除/);
    const missingDelete = userRecipes.removeRecipe('user/missing');
    assert.equal(missingDelete.ok, false);

    // 写入失败时不覆盖原有数据，页面可重试。
    failWrite = true;
    const failedSave = userRecipes.saveRecipe(validForm({ name: '存储失败测试菜' }));
    assert.equal(failedSave.ok, false);
    assert.equal(failedSave.storageError, true);
    assert.match(failedSave.error, /本机存储暂时不可用/);
    assert.equal(userRecipes.getCount(), 1);
    const failedDelete = userRecipes.removeRecipe(id);
    assert.equal(failedDelete.ok, false);
    assert.equal(failedDelete.storageError, true);
    assert.equal(userRecipes.getCount(), 1);
    failWrite = false;

    const removed = userRecipes.removeRecipe(id);
    assert.equal(removed.ok, true);
    assert.equal(userRecipes.getCount(), 0);
    assert.equal(userRecipes.getById(id), null);
    assert.equal(resolver.resolveRecipe({ id }).status, 'notFound');
    assert.equal(recipes.localCandidates({ category: '素菜' }).some(item => item.id === id), false);
    assert.equal(recipes.findByIngredients(['黄瓜']).allHits.some(item => item.id === id), false);
    assert.equal(recipes.findByIngredients(['黄瓜']).partialHits.some(item => item.id === id), false);

    // 存储中损坏或非 user/ 命名空间的记录被忽略，不影响官方菜谱。
    store.userRecipes = [
        null,
        'bad',
        { id: 'meat_dish/伪造官方菜', name: '伪造官方菜', category: '荤菜', ingredients: [{ name: '肉', amount: '1', unit: '克' }], steps: [{ text: '做' }] },
        { id: 'user/broken', name: '', category: '素菜', ingredients: [], steps: [] }
    ];
    assert.deepEqual(userRecipes.list(), []);
    assert.equal(resolver.findByExactName('伪造官方菜').length, 0);
    assert.equal(resolver.findById('meat_dish/伪造官方菜'), null);

    // 读取异常时返回空列表与错误，不抛异常；此时保存/删除也不覆盖原数据。
    failRead = true;
    const failedRead = userRecipes.readStored();
    assert.deepEqual(failedRead.recipes, []);
    assert.ok(failedRead.error);
    const saveOnReadError = userRecipes.saveRecipe(validForm({ name: '读取失败测试菜' }));
    assert.equal(saveOnReadError.ok, false);
    assert.equal(saveOnReadError.storageError, true);
    const deleteOnReadError = userRecipes.removeRecipe('user/any');
    assert.equal(deleteOnReadError.ok, false);
    assert.equal(deleteOnReadError.storageError, true);
    failRead = false;
    assert.equal(localRecipes.some(recipe => recipe.id.startsWith('user/')), false);
});

test('我的页面入口、列表页与新增/编辑页流程', () => {
    clearState();
    const myPage = createPage(myConfig);
    myPage.onLoad();
    myPage.onShow();
    const entry = myPage.data.menuItems.find(item => item.type === 'myRecipes');
    assert.ok(entry, '我的页面缺少我的菜谱入口');
    assert.equal(entry.title, '我的菜谱');
    assert.equal(entry.desc, '我的专属菜单 · 仅本机');
    const settingsEntry = myPage.data.menuItems.find(item => item.type === 'settings');
    assert.ok(myPage.data.menuItems.indexOf(entry) < myPage.data.menuItems.indexOf(settingsEntry));
    myPage.onMenuTap({ currentTarget: { dataset: { type: 'myRecipes' } } });
    assert.equal(navs[navs.length - 1], '/pages/my-recipes/index');

    const listPage = createPage(myRecipesConfig);
    listPage.onShow();
    assert.equal(listPage.data.recipes.length, 0);
    listPage.onAdd();
    assert.equal(navs[navs.length - 1], '/pages/recipe-edit/index');

    const editPage = createPage(recipeEditConfig);
    editPage.onLoad({});
    assert.equal(editPage.data.title, '新增菜谱');
    assert.equal(editPage.data.editing, false);
    editPage.onSave();
    assert.ok(editPage.data.errors.name);
    assert.ok(editPage.data.errors.category);
    assert.ok(editPage.data.errors.ingredients);
    assert.ok(editPage.data.errors.steps);
    assert.match(editPage.data.summaryError, /处需要补充/);
    assert.equal(redirects.length, 0);

    editPage.onFieldInput(fieldInput('name', '妈妈的凉拌黄瓜'));
    editPage.onCategoryTap({ currentTarget: { dataset: { value: '素菜' } } });
    editPage.onCuisineTap({ currentTarget: { dataset: { value: '家常菜' } } });
    assert.equal(editPage.data.form.cuisine, '家常菜');
    assert.equal(
        editPage.data.cuisineGroups.find(g => g.group === '中餐').options.find(o => o.value === '家常菜').selected,
        true
    );
    editPage.onFieldInput(fieldInput('time', '10'));
    editPage.onFieldInput(fieldInput('servings', '2'));
    editPage.onFieldInput(fieldInput('calories', '150'));
    editPage.onDifficultyTap({ currentTarget: { dataset: { value: '2' } } });
    editPage.onFieldInput(fieldInput('note', '夏天开胃小菜。'));
    editPage.onIngredientInput({ currentTarget: { dataset: { index: 0, field: 'name' } }, detail: { value: '黄瓜' } });
    editPage.onIngredientInput({ currentTarget: { dataset: { index: 0, field: 'amount' } }, detail: { value: '1' } });
    editPage.onIngredientInput({ currentTarget: { dataset: { index: 0, field: 'unit' } }, detail: { value: '根' } });
    editPage.addIngredient();
    editPage.onIngredientInput({ currentTarget: { dataset: { index: 1, field: 'name' } }, detail: { value: '香菜' } });
    editPage.toggleUnknown({ currentTarget: { dataset: { index: 1 } } });
    editPage.onStepInput({ currentTarget: { dataset: { index: 0 } }, detail: { value: '黄瓜拍碎切段，加调料拌匀。' } });

    failWrite = true;
    editPage.onSave();
    assert.match(editPage.data.summaryError, /保存失败：本机存储暂时不可用/);
    assert.equal(editPage.data.form.name, '妈妈的凉拌黄瓜');
    assert.equal(redirects.length, 0);
    failWrite = false;

    editPage.onSave();
    assert.equal(redirects.length, 1);
    assert.match(redirects[0], /^\/pages\/recipe-detail\/index\?id=user%2F/);
    assert.equal(userRecipes.getCount(), 1);
    const savedId = userRecipes.list()[0].id;
    assert.equal(redirects[0], '/pages/recipe-detail/index?id=' + encodeURIComponent(savedId));

    const listPage2 = createPage(myRecipesConfig);
    listPage2.onShow();
    assert.equal(listPage2.data.recipes.length, 1);
    assert.equal(listPage2.data.recipes[0].id, savedId);
    assert.match(listPage2.data.recipes[0].metaText, /家常菜/);
    assert.match(listPage2.data.recipes[0].metaText, /10 分钟/);
    assert.match(listPage2.data.recipes[0].metaText, /2 人份/);
    listPage2.onView({ currentTarget: { dataset: { id: savedId } } });
    assert.equal(navs[navs.length - 1], '/pages/recipe-detail/index?id=' + encodeURIComponent(savedId));
    listPage2.onEdit({ currentTarget: { dataset: { id: savedId } } });
    assert.equal(navs[navs.length - 1], '/pages/recipe-edit/index?id=' + encodeURIComponent(savedId));

    const editExisting = createPage(recipeEditConfig);
    editExisting.onLoad({ id: encodeURIComponent(savedId) });
    assert.equal(editExisting.data.title, '编辑菜谱');
    assert.equal(editExisting.data.editing, true);
    assert.equal(editExisting.data.form.name, '妈妈的凉拌黄瓜');
    assert.equal(editExisting.data.cuisineGroups.find(g => g.group === '中餐').options.find(o => o.value === '家常菜').selected, true);
    editExisting.onCuisineTap({ currentTarget: { dataset: { value: '' } } });
    assert.equal(editExisting.data.form.cuisine, '');
    assert.equal(editExisting.data.cuisineGroups.some(g => g.options.some(o => o.selected)), false);
    editExisting.onCuisineTap({ currentTarget: { dataset: { value: '家常菜' } } });
    assert.equal(editExisting.data.form.ingredients[1].unknown, true);
    editExisting.onFieldInput(fieldInput('name', '妈妈的凉拌青瓜'));
    const beforeRedirects = redirects.length;
    editExisting.onSave();
    assert.equal(redirects.length, beforeRedirects + 1);
    assert.equal(redirects[redirects.length - 1], '/pages/recipe-detail/index?id=' + encodeURIComponent(savedId));
    assert.equal(userRecipes.getCount(), 1);
    assert.equal(userRecipes.list()[0].name, '妈妈的凉拌青瓜');

    const missingEdit = createPage(recipeEditConfig);
    missingEdit.onLoad({ id: 'user%2Fmissing' });
    assert.equal(toasts[toasts.length - 1], '菜谱不存在或已删除');
    assert.equal(backs, 1);

    const myPage2 = createPage(myConfig);
    myPage2.onLoad();
    myPage2.onShow();
    assert.equal(myPage2.data.menuItems.find(item => item.type === 'myRecipes').desc, '我的专属菜单 · 已建 1 道');

    // 删除失败保留弹层可重试，成功后列表清空。
    const deletePage = createPage(myRecipesConfig);
    deletePage.onShow();
    deletePage.onAskDelete({ currentTarget: { dataset: { id: savedId } } });
    assert.equal(deletePage.data.pending.id, savedId);
    failWrite = true;
    deletePage.onConfirmDelete();
    assert.ok(deletePage.data.pending);
    assert.match(deletePage.data.deleteError, /删除失败/);
    failWrite = false;
    deletePage.onConfirmDelete();
    assert.equal(deletePage.data.pending, null);
    assert.equal(deletePage.data.recipes.length, 0);
    assert.equal(userRecipes.getCount(), 0);

    editExisting.onCancel();
    assert.equal(redirects[redirects.length - 1], '/pages/my-recipes/index');

    // 模板与样式回归：菜系改为页内分组直选，输入框不再叠加垂直内边距。
    const fs = require('node:fs');
    const path = require('node:path');
    const wxml = fs.readFileSync(path.join(__dirname, '../pages/recipe-edit/index.wxml'), 'utf8');
    const wxss = fs.readFileSync(path.join(__dirname, '../pages/recipe-edit/index.wxss'), 'utf8');
    assert.ok(wxml.includes('cuisineGroups'));
    assert.ok(wxml.includes('bindtap="onCuisineTap"'));
    assert.equal(wxml.includes('<picker'), false);
    assert.match(wxss, /\.field-input\s*\{[^}]*padding:\s*0\s+22rpx/);
    assert.match(wxss, /\.field-input\s*\{[^}]*line-height:\s*80rpx/);
    assert.match(wxss, /\.ing-row\s+\.field-input\s*\{[^}]*padding:\s*0\s+16rpx/);

    // 我的菜谱列表：点击菜谱主体进详情，不再有独立「看详情」按钮或「仅本机」标签；编辑/删除与菜名同行。
    const listWxml = fs.readFileSync(path.join(__dirname, '../pages/my-recipes/index.wxml'), 'utf8');
    const listWxss = fs.readFileSync(path.join(__dirname, '../pages/my-recipes/index.wxss'), 'utf8');
    assert.equal(listWxml.includes('看详情'), false);
    assert.equal(listWxml.includes('仅本机'), false);
    assert.equal(listWxml.includes('card-badge'), false);
    assert.ok(listWxml.includes('<button class="recipe-main" data-id="{{item.id}}" bindtap="onView"'));
    assert.ok(listWxml.includes('aria-label="查看{{item.name}}详情"'));
    assert.ok(listWxml.includes('class="recipe-actions"'));
    assert.ok(listWxml.includes('catchtap="onEdit"') && listWxml.includes('catchtap="onAskDelete"'));
    assert.match(listWxss, /\.recipe-top\s*\{[^}]*display:\s*flex;\s*align-items:\s*flex-start/);
    assert.match(listWxss, /\.recipe-actions\s*\{[^}]*flex-shrink:\s*0/);
    assert.equal(listWxss.includes('.card-badge'), false);
});

test('删除本地菜谱后的收藏、做过与详情降级提示', async () => {
    clearState();
    const saved = userRecipes.saveRecipe(validForm());
    assert.equal(saved.ok, true);
    const id = saved.recipe.id;
    assert.equal(userRecipes.removeRecipe(id).ok, true);

    store.favorites = [{ id, name: '妈妈的凉拌黄瓜', title: '妈妈的凉拌黄瓜', addedAt: Date.now() }];
    const favPage = createPage(favoritesConfig);
    favPage.onShow();
    const invalidItem = favPage.data.favorites.find(item => item.id === id);
    assert.ok(invalidItem);
    assert.equal(invalidItem.invalid, true);
    assert.equal(invalidItem.invalidReason, '本地菜谱已删除');
    favPage.onRecipeTap({ currentTarget: { dataset: { id, name: saved.recipe.name, invalid: '1' } } });
    assert.equal(modals[modals.length - 1].title, '本地菜谱已删除');
    assert.match(modals[modals.length - 1].content, /只保存在本机/);

    const cookedPage = createPage(cookedConfig);
    cookedPage.onRecipeTap({ currentTarget: { dataset: { id, name: saved.recipe.name } } });
    assert.equal(navs[navs.length - 1], '/pages/recipe-detail/index?id=' + encodeURIComponent(id) + '&name=' + encodeURIComponent(saved.recipe.name));

    const detailPage = createPage(detailConfig);
    await detailPage.onLoad({ id: encodeURIComponent(id) });
    assert.equal(modals[modals.length - 1].title, '🐱');
    assert.equal(modals[modals.length - 1].content, '这道本地菜谱已删除，无法再打开做法。');

    // 用户菜谱存在时详情页正常加载并带本地标识。
    const second = userRecipes.saveRecipe(validForm({ name: '周末番茄牛腩煲', category: '荤菜' }));
    assert.equal(second.ok, true);
    const detailOk = createPage(detailConfig);
    await detailOk.onLoad({ id: encodeURIComponent(second.recipe.id) });
    assert.equal(detailOk.data.isUserRecipe, true);
    assert.equal(detailOk.data.recipeText.title, '周末番茄牛腩煲');
    assert.equal(detailOk.data.recipeText.time, '10 分钟');
    assert.equal(detailOk.data.recipeText.servings, '2 人份');
});
