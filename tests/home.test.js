const test = require('node:test');
const assert = require('node:assert/strict');
global.wx = { getStorageSync: () => null };
const inventory = require('../services/inventory');
const recipes = require('../services/recipes');
const api = require('../services/api');
const location = require('../services/location');
const { matchIngredients, prepareStock } = require('../services/ingredient-match');

function item(name, days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return { name, quantity: 1, expireDate: date.getTime() };
}

test('仅匹配未过期的完整食材名称及别名', () => {
    const stock = prepareStock([item('西红柿', 0), item('牛奶', -1), item('鸡蛋', 3)]);
    const result = matchIngredients(['番茄 200克', '牛奶', '鸡', '鸡蛋'], stock);
    assert.deepEqual(result.ingredientsStatus.map(i => i.has), [true, false, false, true]);
    assert.equal(result.missingCount, 2);
    assert.equal(result.score, 5);
});

test('筛选、搜索、临期优先与连续去重', () => {
    inventory.items = [item('番茄', 1), item('米饭', 3)];
    const list = recipes.localCandidates({ tags: ['清库存'] });
    assert.ok(list.length && list.every(r => r.score > 0));
    assert.equal(list[0].score, Math.max(...list.map(r => r.score)));
    assert.ok(recipes.localCandidates({ query: '西红柿' }).some(r => r.title.includes('番茄')));
    assert.ok(recipes.localCandidates({ tags: ['快手'] }).every(r => r.time <= 15));
    assert.ok(!recipes.localCandidates({ tags: ['面'] }).some(r => r.title === '巧克力饼干'));
    assert.ok(recipes.localCandidates({ tags: ['早餐'] }).length);
    assert.notEqual(recipes.pick(list, list[0].title, true).title, list[0].title);
    assert.equal(recipes.pick([], ''), null);
});

test('在线菜谱补充已停用，本地候选保持不变且不发起外部请求', async t => {
    const request = t.mock.method(api, 'fetchFoodMenu');
    const one = recipes.localCandidates({ query: '红豆沙' }).slice(0, 1);
    assert.deepEqual(await recipes.supplement(one, {tags: ['甜点']}), one);
    assert.deepEqual(await recipes.supplement([], {tags: ['甜点']}), []);
    assert.equal(request.mock.callCount(), 0);
    await assert.rejects(api.fetchFoodMenu('甜点'), /停用/);
});

test('附近查找失败不虚构距离，真实餐厅保留地址和坐标', async () => {
    assert.ok(location.foodTypes().every(r => !r.distance));
    wx.request = o => o.fail({errMsg: 'offline'});
    assert.equal((await location.searchNearbyRestaurants(31, 121)).list.length, 0);
    wx.request = o => o.success({data: {status: 0, data: [{title:'店',address:'路',location:{lat:31,lng:121},_distance:85}]}});
    const [r] = (await location.searchNearbyRestaurants(31, 121)).list;
    assert.deepEqual([r.latitude, r.longitude, r.address, r.distance], [31,121,'路','85m']);
});

const { greeting } = require('../pages/index/home');
let config;
global.Page = definition => { config = definition; };
require('../pages/index/index');

function createHome() {
    const storage = {};
    const nav = [];
    const noop = () => {};
    global.wx = {
        getStorageSync: key => storage[key],
        setStorageSync: (key, value) => { storage[key] = value; },
        getMenuButtonBoundingClientRect: () => ({ top: 25, height: 32 }),
        createInnerAudioContext: () => ({ stop: noop, play: noop, onError: noop, destroy: noop }),
        onAccelerometerChange: noop, offAccelerometerChange: noop,
        startAccelerometer: noop, stopAccelerometer: noop,
        showToast: noop, vibrateShort: noop,
        navigateTo: options => nav.push(options.url)
    };
    const page = {
        ...config, data: JSON.parse(JSON.stringify(config.data)),
        setData(patch) { Object.assign(this.data, patch); }
    };
    page.onLoad();
    page.onShow();
    return { page, storage, nav };
}

const tap = dataset => ({ currentTarget: { dataset } });

test('分时段问候，筛选不揭晓，可直接搜索和分批加载', () => {
    assert.deepEqual([4, 5, 10, 14, 17, 21].map(greeting), [
        '夜宵吃点什么？', '早饭吃点什么？', '午饭吃点什么？',
        '下午吃点什么？', '晚饭吃点什么？', '夜宵吃点什么？'
    ]);
    inventory.items = [];
    const { page } = createHome();
    page.quickFilter(tap({index: 1}));
    assert.equal(page.data.result, null);
    page.openList(tap({type:'list'}));
    assert.equal(page.data.rows.length, 16);
    assert.ok(page.data.rows.every(r => !r.label.includes('未记录可用库存')));
    assert.ok(page.list.every(r => r.time <= 15));
    page.moreRows();
    assert.equal(page.data.rows.length, 32);
    page.lastTrigger = 0;
    page.motion({x: 3, y: 1, z: 0});
    assert.equal(page.data.busy, false);
    page.openList(tap({type:'search'}));
    page.searchInput({detail:{value:'红豆沙'}});
    assert.ok(page.data.rows.some(r => r.title === '红豆沙'));
    page.onUnload();
});

test('连续触发只抽取一次，切换模式后丢弃迟到的菜谱和地点', async t => {
    const { page, storage } = createHome();
    let resolveRecipe, resolvePlaces;
    const request = t.mock.method(recipes, 'recommend', () => new Promise(resolve => { resolveRecipe = resolve; }));
    const pending = page.reveal();
    await page.reveal();
    assert.equal(request.mock.callCount(), 1);
    page.switchMode(tap({mode:'out'}));
    resolveRecipe(recipes.localCandidates()[0]);
    await pending;
    assert.equal(page.data.busy, false);
    assert.equal(page.data.result, null);
    assert.equal(storage.recipeHistory, undefined);
    t.mock.method(location, 'searchNearbyRestaurants', () => new Promise(resolve => { resolvePlaces = resolve; }));
    const lookup = page.searchPlace({ latitude: 31, longitude: 121, name: '旧地址' });
    page.switchMode(tap({mode:'home'}));
    resolvePlaces({ list:[{ name:'旧位置' }], message:'' });
    await lookup;
    assert.equal(page.data.place, '');
    assert.equal(page.data.locating, false);
    page.onUnload();
});

test('传感器触发、首抽与换菜时长、选定和历史分离、退出清理', async t => {
    const { page, storage } = createHome();
    t.mock.timers.enable({apis:['setTimeout']});
    page.lastTrigger = 0;
    page.motion({x:2,y:1,z:0});
    await new Promise(resolve => setImmediate(resolve));
    t.mock.timers.tick(600);
    assert.equal(page.data.result, null);
    t.mock.timers.tick(200);
    const first = page.data.result.title;
    assert.equal(storage.recipeHistory[0].title, first);
    assert.equal(storage.mealChoice, undefined);
    page.choose();
    assert.equal(storage.mealChoice.key, 'home:' + first);
    assert.equal(storage.cooked, undefined);
    assert.equal(storage.inventory_data, undefined);
    await page.reveal();
    t.mock.timers.tick(301);
    assert.notEqual(page.data.result.title, first);
    await page.reveal();
    page.onHide();
    t.mock.timers.tick(1000);
    assert.equal(page.data.result, null);
    assert.equal(storage.recipeHistory.length, 2);
    page.onUnload();
});

test('在家做选定后进入菜谱详情，出去吃暂不跳转', () => {
    inventory.items = [];
    const { page, storage, nav } = createHome();
    const recipe = recipes.localCandidates()[0];
    page.current = recipe;
    page.setData({ out: false, result: { title: recipe.title, reason: '', art: '' } });
    page.choose();
    assert.equal(storage.mealChoice.key, 'home:' + recipe.title);
    assert.deepEqual(nav, ['/pages/recipe-detail/index?id=' + encodeURIComponent(recipe.id) + '&name=' + encodeURIComponent(recipe.title)]);

    nav.length = 0;
    page.setData({ out: true, result: { title: '火锅', reason: '', art: '' } });
    page.choose();
    assert.equal(storage.mealChoice.key, 'out:火锅');
    assert.equal(nav.length, 0);

    nav.length = 0;
    global.wx.setStorageSync = () => { throw new Error('full'); };
    page.setData({ out: false, result: { title: recipe.title, reason: '', art: '' } });
    page.choose();
    assert.equal(nav.length, 0);
    page.onUnload();
});

test('清库存只用有效库存，优先消耗今天到期的食材', () => {
    inventory.items = [item('米饭', -1), item('番茄', 0), item('青椒', 3)];
    const list = recipes.localCandidates({tags:['清库存']});
    assert.ok(list.length);
    assert.ok(list.every(r => !r.urgent.some(i => i.name === '米饭')));
    assert.equal(recipes.pick(list, '', true).urgent[0].name, '番茄');
    const { page } = createHome();
    page.urgentTap(tap({type:'urgent'}));
    assert.equal(page.data.total, page.data.useCount);
    assert.equal(page.data.expired, 1);
    page.onUnload();
});
