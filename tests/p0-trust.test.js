const test = require('node:test');
const assert = require('node:assert/strict');

global.wx = { getStorageSync: () => null, setStorageSync: () => {} };
const { analyzeStock, prepareStock, matchIngredients } = require('../services/ingredient-match');
const inventory = require('../services/inventory');
const recipes = require('../services/recipes');
const api = require('../services/api');
const shoppingList = require('../services/shopping-list');
const favorites = require('../services/favorites');
const cooked = require('../services/cooked');
const home = require('../pages/index/home');

function ts(year, month, day) {
    return new Date(year, month - 1, day).getTime();
}

test('统一日历判断并区分未知日期与未知数量', () => {
    const now = new Date(2026, 11, 14, 15, 30);
    const items = [
        { name: '番茄', quantity: 2, expireDate: ts(2026, 12, 14) },
        { name: '番茄', quantity: 1, expireDate: ts(2026, 12, 15) },
        { name: '牛奶', quantity: 1, expireDate: ts(2026, 12, 13) },
        { name: '鸡蛋', quantity: 0, expireDate: ts(2026, 12, 14) },
        { name: '豆腐', quantity: 1 },
        { name: '牛肉', expireDate: ts(2026, 12, 14) },
        { name: '西红柿', quantity: 1, expireDate: ts(2026, 12, 16) },
        { name: '土豆', quantity: 1, expireDate: '2026-12-16' }
    ];

    const analysis = analyzeStock(items, now);
    assert.equal(analysis.stock.get('番茄').daysLeft, 0);
    assert.equal(analysis.stock.get('番茄').quantity, 2);
    assert.equal(analysis.stock.has('牛奶'), false);
    assert.equal(analysis.stock.has('鸡蛋'), false);
    assert.equal(analysis.stock.has('豆腐'), false);
    assert.equal(analysis.stock.has('牛肉'), false);
    assert.equal(analysis.stock.get('土豆').daysLeft, 2);
    assert.equal(analysis.expired.length, 1);
    assert.equal(analysis.zeroQuantity.length, 1);
    assert.equal(analysis.unknownDate.length, 1);
    assert.equal(analysis.unknownQuantity.length, 1);
    assert.equal(analysis.issues.get('豆腐'), 'unknownDate');
    assert.equal(analysis.issues.get('牛肉'), 'unknownQuantity');

    const result = matchIngredients(['番茄', '鸡蛋', '豆腐', '牛肉', '牛奶', '西红柿'], analysis.stock, analysis.issues);
    assert.deepEqual(result.ingredientsStatus.map(i => [i.name, i.has, i.status]), [
        ['番茄', true, 'has'],
        ['鸡蛋', false, 'missing'],
        ['豆腐', false, 'unknownDate'],
        ['牛肉', false, 'unknownQuantity'],
        ['牛奶', false, 'missing'],
        ['西红柿', true, 'has']
    ]);
    assert.equal(result.score, 4);
    assert.equal(prepareStock(items, now).get('土豆').daysLeft, 2);
});

test('首页库存摘要统计未知日期与未知数量', () => {
    inventory.items = [
        { name: '豆腐', quantity: 1 },
        { name: '牛肉', expireDate: ts(2026, 12, 14) }
    ];
    const info = home.stockInfo(new Date(2026, 11, 14, 12));
    assert.equal(info.unknownDate, 1);
    assert.equal(info.unknownQuantity, 1);
    assert.equal(info.stock.size, 0);
});

test('六类筛选保留正反例并修正汤类误判', () => {
    inventory.items = [];
    const titles = options => recipes.localCandidates(options).map(r => r.title);

    const breakfast = titles({ tags: ['早餐'] });
    assert.ok(breakfast.includes('茶叶蛋'));
    assert.ok(breakfast.includes('鸡蛋三明治'));
    assert.ok(!breakfast.includes('水煮鱼'));

    const noodles = titles({ tags: ['面'] });
    assert.ok(noodles.includes('葱油拌面'));
    assert.ok(noodles.includes('炒方便面'));
    ['戚风蛋糕', '玛格丽特饼干', '基础牛奶面包'].forEach(title => assert.ok(!noodles.includes(title)));

    const soup = titles({ tags: ['汤'] });
    assert.ok(soup.includes('奶油蘑菇汤'));
    assert.ok(soup.includes('银耳莲子粥'));
    assert.ok(!soup.some(title => /酸梅汤|金汤力|速冻汤圆|汤面/.test(title)));

    const vegetarian = titles({ tags: ['素'] });
    assert.ok(vegetarian.includes('蒜蓉西兰花'));
    assert.ok(vegetarian.includes('西红柿炒鸡蛋'));
    assert.ok(!vegetarian.includes('辣椒炒肉'));
    assert.ok(!vegetarian.includes('清蒸生蚝'));
    assert.ok(!vegetarian.includes('水煮鱼'));

    const quick = titles({ tags: ['快手'] });
    assert.ok(quick.length > 0);
    assert.ok(quick.every(title => recipes.localCandidates({ tags: ['快手'] }).find(r => r.title === title).time <= 15));
    assert.ok(quick.some(title => recipes.localCandidates({ tags: ['快手'] }).find(r => r.title === title).timeEstimated));
    assert.equal(recipes.matches({
        title: '慢炖牛腩', ingredients: [], tags: [], raw: { category: '家常' }, time: 30
    }, { tags: ['快手'] }), false);

    const homeStyle = titles({ tags: ['家常'] });
    assert.ok(homeStyle.includes('西红柿炒鸡蛋'));
    assert.ok(homeStyle.every(title => {
        const recipe = recipes.localCandidates({ tags: ['家常'] }).find(r => r.title === title);
        return recipe.cuisine === '家常菜';
    }));

    const western = titles({ cuisine: '西餐' });
    assert.ok(western.includes('奶油蘑菇汤'));
    assert.ok(western.includes('玛格丽特饼干'));
    assert.ok(!western.includes('西红柿鸡蛋汤'));
});

test('在线菜谱停用后筛选保持本地规则且不发起外部请求', async t => {
    inventory.items = [];
    const request = t.mock.method(api, 'fetchFoodMenu');
    const local = recipes.localCandidates({ tags: ['素'] });
    const result = await recipes.supplement(local, { tags: ['素'] });
    assert.equal(result, local);
    assert.equal(request.mock.callCount(), 0);
    assert.ok(result.length > 0);
    assert.ok(result.every(recipe => recipes.matches(recipe, { tags: ['素'] })));
    assert.ok(!result.some(recipe => recipe.title === '红烧鸡块'));
    await assert.rejects(api.fetchFoodMenu('甜点'), /停用/);
});

test('本地存储损坏数据不崩溃，写入失败保留原数据和输入', () => {
    global.wx = {
        getStorageSync: () => 'broken',
        setStorageSync: () => {}
    };
    inventory.items = [{ id: 'keep', name: '番茄', quantity: 1 }];
    assert.equal(inventory.loadItems(), false);
    assert.equal(inventory.getItems().length, 1);

    global.wx = {
        getStorageSync: () => [{ id: 'old1', name: '番茄' }],
        setStorageSync: () => { throw new Error('quota'); }
    };
    assert.equal(inventory.loadItems(), true);
    assert.equal(inventory.getItems().length, 1);
    const before = inventory.getItems().slice();
    assert.equal(inventory.addItem({ name: '鸡蛋', quantity: 2, expireDate: ts(2026, 12, 14) }), null);
    assert.equal(inventory.updateItem('old1', { quantity: 9 }), false);
    assert.equal(inventory.removeItem('old1'), false);
    assert.equal(inventory.items.length, before.length);
    assert.equal(inventory.items[0].quantity, undefined);

    global.wx = {
        getStorageSync: () => [],
        setStorageSync: () => { throw new Error('quota'); }
    };
    shoppingList.items = [];
    favorites.items = [];
    cooked.items = [];
    assert.equal(shoppingList.addItem('鸡蛋', '番茄炒蛋'), false);
    assert.equal(shoppingList.items.length, 0);
    assert.equal(favorites.addFavorite({ name: '番茄炒蛋', title: '番茄炒蛋' }), false);
    assert.equal(favorites.items.length, 0);
    assert.equal(cooked.addCooked({ name: '番茄炒蛋', title: '番茄炒蛋' }), false);
    assert.equal(cooked.items.length, 0);
});

test('添加食材保存失败时保留输入且不自动返回', () => {
    let config;
    global.Page = definition => { config = definition; };
    delete require.cache[require.resolve('../pages/add-item/index')];
    require('../pages/add-item/index');

    const toasts = [];
    let backCount = 0;
    global.wx = {
        getStorageSync: () => [],
        setStorageSync: () => { throw new Error('full'); },
        showToast: options => toasts.push(options),
        navigateBack: () => { backCount++; },
        setNavigationBarTitle: () => {}
    };
    inventory.items = [];
    const page = {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch) { Object.assign(this.data, patch); }
    };
    page.onLoad({});
    page.data.date = '2026-12-14';
    page.onNameInput({ detail: { value: '鸡蛋' } });
    page.onQuantityInput({ detail: { value: '2' } });
    assert.equal(page.onSave(), undefined);
    assert.equal(backCount, 0);
    assert.equal(page.data.name, '鸡蛋');
    assert.equal(page.data.quantity, '2');
    assert.ok(toasts.some(t => /保存失败/.test(t.title)));
});
