const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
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

test('首页筛选选项对齐当前菜谱分类与菜系，菜系与分类同时满足、偏好任一满足', async () => {
    inventory.items = [];
    const { cuisines, categories, preferences } = recipes.filterOptions;
    assert.deepEqual(cuisines, ['全部', '中餐', '西餐', '日韩', '东南亚', '其他']);
    assert.deepEqual(categories, ['全部', '荤菜', '素菜', '水产', '主食', '汤与粥', '早餐', '甜品', '饮品', '调料', '半成品加工']);
    assert.deepEqual(preferences, ['清库存', '快手', '速食', '家常', '减脂', '快乐餐', '辣', '面']);

    const all = recipes.localCandidates();
    const dataGroups = new Set(all.map(r => r.raw.cuisineGroup));
    cuisines.filter(v => v !== '全部').forEach(v => {
        assert.ok(dataGroups.has(v), '菜谱缺少菜系 ' + v);
        assert.ok(recipes.localCandidates({ cuisine: v }).length > 0, v);
    });
    const dataCategories = Array.from(new Set(all.map(r => r.raw.category))).sort();
    assert.deepEqual(dataCategories, categories.filter(v => v !== '全部').slice().sort());
    categories.filter(v => v !== '全部').forEach(v => {
        const list = recipes.localCandidates({ category: v });
        assert.ok(list.length > 0, v);
        assert.ok(list.every(r => r.raw.category === v));
    });
    preferences.forEach(tag => {
        const list = recipes.localCandidates({ tags: [tag] });
        if (tag === '清库存') assert.equal(list.length, 0);
        else assert.ok(list.length > 0, tag);
    });

    // 菜系与分类是跨组同时满足；场景与偏好同组多选为任一满足（OR）。
    const base = { cuisine: '中餐', category: '主食' };
    const spicy = recipes.localCandidates({ ...base, tags: ['辣'] }).map(r => r.title);
    const noodle = recipes.localCandidates({ ...base, tags: ['面'] }).map(r => r.title);
    const expected = Array.from(new Set([...spicy, ...noodle])).sort();
    const combo = recipes.localCandidates({ ...base, tags: ['辣', '面'] });
    assert.equal(combo.length, 20);
    assert.deepEqual(combo.map(r => r.title).sort(), expected);
    assert.ok(combo.some(r => r.title === '炒凉粉'));
    assert.ok(combo.some(r => r.title === '葱油拌面'));
    combo.forEach(r => {
        assert.equal(r.raw.cuisineGroup, '中餐');
        assert.equal(r.raw.category, '主食');
    });

    const picked = await recipes.recommend(['辣', '面'], '中餐', '', '主食');
    assert.equal(picked.raw.category, '主食');
    assert.equal(picked.raw.cuisineGroup, '中餐');
    assert.ok(expected.includes(picked.title));
});

test('在线菜谱补充已停用，本地候选保持不变且不发起外部请求', async t => {
    const request = t.mock.method(api, 'fetchFoodMenu');
    const one = recipes.localCandidates({ query: '葱油拌面' }).slice(0, 1);
    assert.equal(one.length, 1);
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

const { greeting, card } = require('../pages/index/home');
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
    page.searchInput({detail:{value:'西红柿炒鸡蛋'}});
    assert.ok(page.data.rows.some(r => r.title === '西红柿炒鸡蛋'));
    page.onUnload();
});

test('筛选面板按菜系、菜品分类同时满足与偏好多选任一满足', () => {
    inventory.items = [];
    const { page } = createHome();
    page.openFilters();
    page.setCuisine(tap({value: '中餐'}));
    page.setCategory(tap({value: '主食'}));
    page.toggleTag(tap({tag: '辣'}));
    page.toggleTag(tap({tag: '面'}));
    assert.deepEqual(page.data.tags, []);
    assert.deepEqual(page.options(), { tags: [], cuisine: 'all', category: 'all' });
    page.confirmFilters();
    assert.equal(page.data.sheet, '');
    assert.deepEqual(page.options(), { tags: ['辣', '面'], cuisine: '中餐', category: '主食' });
    assert.equal(page.data.filterText, '中餐 · 主食 · 辣 · 面');

    const expected = recipes.localCandidates({ cuisine: '中餐', category: '主食', tags: ['辣', '面'] })
        .map(r => r.title).sort();
    page.openList(tap({type: 'list'}));
    assert.equal(page.data.total, 20);
    assert.equal(page.data.rows.length, 16);
    assert.ok(page.data.rows.every(r => expected.includes(r.title)));
    page.moreRows();
    assert.deepEqual(page.data.rows.map(r => r.title).sort(), expected);
    assert.ok(expected.includes('葱油拌面'));
    assert.ok(expected.includes('炒凉粉'));
    page.closeSheet();

    page.openFilters();
    page.clearFilters();
    page.toggleTag(tap({tag: '快手'}));
    page.closeSheet();
    assert.deepEqual(page.options(), { tags: ['辣', '面'], cuisine: '中餐', category: '主食' });

    page.quickFilter(tap({index: 1}));
    assert.deepEqual(page.options(), { tags: ['快手'], cuisine: 'all', category: 'all' });
    assert.equal(page.data.filterText, '快手');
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

test('出去吃使用另一只猫的餐盖，在家做保留橘猫餐盖', () => {
    const wxml = fs.readFileSync(path.join(__dirname, '../pages/index/index.wxml'), 'utf8');
    const lid = wxml.match(/<image[^>]*class="lid"[^>]*>/);
    assert.ok(lid, '缺少餐盖图片');
    assert.match(lid[0], /src="\{\{out \? '\/assets\/home\/cat-out\.png' : '\/assets\/home\/cat\.png'\}\}"/);

    // 两张餐盖图保持同一画布尺寸，揭晓动画的定位与餐盘叠放不变。
    ['../assets/home/cat.png', '../assets/home/cat-out.png'].forEach(relative => {
        const buffer = fs.readFileSync(path.join(__dirname, relative));
        assert.equal(buffer.slice(0, 8).toString('hex'), '89504e470d0a1a0a', relative + ' 不是 PNG');
        assert.equal(buffer.readUInt32BE(16), 800, relative + ' 宽度应为 800');
        assert.equal(buffer.readUInt32BE(20), 525, relative + ' 高度应为 525');
    });

    inventory.items = [];
    const { page } = createHome();
    assert.equal(page.data.out, false);
    page.switchMode(tap({ mode: 'out' }));
    assert.equal(page.data.out, true);
    assert.equal(page.data.result, null);
    page.switchMode(tap({ mode: 'home' }));
    assert.equal(page.data.out, false);
    page.onUnload();
});

test('首页合并提示全部临期食材，推荐列表可按临期食材多选', () => {
    inventory.items = [
        item('玉米', 0),
        item('牛奶', 1),
        item('鸡蛋', 2),
        item('番茄', -1)
    ];
    const { page } = createHome();
    assert.equal(page.data.expired, 1);
    assert.equal(page.data.urgentCount, 3);
    assert.deepEqual(page.data.urgentItems.map(i => i.name), ['玉米', '牛奶', '鸡蛋']);
    assert.equal(page.data.urgentLabel, '玉米、牛奶、鸡蛋');

    const allUrgent = recipes.localCandidates({ tags: ['清库存'] });
    assert.equal(page.data.useCount, allUrgent.length);
    assert.ok(page.data.useCount > recipes.localCandidates({ ingredient: '玉米' }).length);
    const multi = allUrgent.find(r => r.urgent.length >= 2);
    assert.ok(multi);
    const dishCard = card(multi, 1);
    multi.urgent.forEach(u => assert.ok(dishCard.reason.includes(u.name)));

    page.urgentTap(tap({ type: 'urgent' }));
    assert.equal(page.data.sheet, 'list');
    assert.equal(page.data.listMode, 'urgent');
    assert.equal(page.data.listTitle, '用临期食材做什么');
    assert.equal(page.data.total, allUrgent.length);
    assert.deepEqual(page.data.urgentPicked, []);

    page.toggleUrgent(tap({ name: '牛奶' }));
    assert.deepEqual(page.data.urgentPicked, ['牛奶']);
    const milkList = recipes.localCandidates({ tags: ['清库存'], ingredient: ['牛奶'] });
    assert.equal(page.data.total, milkList.length);
    assert.ok(milkList.length > 0 && milkList.every(r => r.ingredients.includes('牛奶')));

    page.toggleUrgent(tap({ name: '玉米' }));
    assert.deepEqual(page.data.urgentPicked, ['牛奶', '玉米']);
    const pickedList = recipes.localCandidates({ tags: ['清库存'], ingredient: ['牛奶', '玉米'] });
    assert.equal(page.data.total, pickedList.length);
    assert.ok(pickedList.length > milkList.length);
    assert.ok(pickedList.some(r => r.title === '玉米排骨汤'));
    assert.ok(pickedList.every(r => r.ingredients.some(i => i === '牛奶' || i === '玉米')));

    page.pickAllUrgent();
    assert.deepEqual(page.data.urgentPicked, []);
    assert.equal(page.data.total, allUrgent.length);
    page.closeSheet();
    assert.equal(page.data.listMode, '');
    page.onUnload();
});
