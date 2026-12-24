const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const store = {};
const navs = [];
const toasts = [];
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
    navigateTo(options) {
        navs.push(options.url);
        if (options && typeof options.success === 'function') options.success();
    },
    showModal(options) {
        if (options && typeof options.success === 'function') options.success({ confirm: true });
    },
    navigateBack: noop,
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

const inventory = require('../services/inventory');
const recipes = require('../services/recipes');
const preferences = require('../services/preferences');
const turntableSettings = require('../services/turntable-settings');

let homeConfig;
global.Page = definition => { homeConfig = definition; };
require('../pages/index/index');

let prefConfig;
global.Page = definition => { prefConfig = definition; };
require('../pages/preferences/index');

let myConfig;
global.Page = definition => { myConfig = definition; };
require('../pages/my/my');

function clearState() {
    Object.keys(store).forEach(key => { delete store[key]; });
    inventory.items = [];
    navs.length = 0;
    toasts.length = 0;
    failWrite = false;
    failRead = false;
}

function createPage(config) {
    const page = {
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
    return page;
}

function createHome() {
    const page = createPage(homeConfig);
    page.onLoad();
    page.onShow();
    return page;
}

function createPrefs() {
    const page = createPage(prefConfig);
    page.onLoad();
    page.onShow();
    return page;
}

const tap = dataset => ({ currentTarget: { dataset } });

test('偏好数据清洗、读取异常回退与保存失败保护', () => {
    clearState();
    const day1 = new Date(2026, 11, 22, 12, 0, 0);
    const day2 = new Date(2026, 11, 23, 8, 0, 0);
    assert.equal(preferences.dateKey(day1), '2026-12-22');

    const raw = {
        cuisines: ['中餐', '火星菜', '中餐', 3],
        styles: ['家常', '多放辣', '快手'],
        todaySkips: [
            { id: 'a', name: '番茄炒蛋', date: '2026-12-22' },
            { id: 'b', name: '宫保鸡丁', date: '2026-12-21' },
            { id: 'c', name: '昨日菜', date: '2026-12-21' }
        ],
        dislikes: [
            { id: 'd', name: '红烧茄子' },
            { id: 'd', name: '红烧茄子' },
            '坏数据',
            { id: '', name: '' }
        ],
        unrelated: 'ignored'
    };
    const day1Normalized = preferences.normalizePreferences(raw, day1);
    assert.deepEqual(day1Normalized, {
        version: 1,
        cuisines: ['中餐'],
        styles: ['家常', '快手'],
        todaySkips: [{ id: 'a', name: '番茄炒蛋', date: '2026-12-22' }],
        dislikes: [{ id: 'd', name: '红烧茄子' }]
    });
    const day2Normalized = preferences.normalizePreferences(raw, day2);
    assert.deepEqual(day2Normalized.todaySkips, []);
    assert.deepEqual(day2Normalized.dislikes, [{ id: 'd', name: '红烧茄子' }]);

    // 旧数据/损坏数据读取不抛出，返回清洗后的默认结构
    store[preferences.STORAGE_KEY] = 'broken';
    assert.deepEqual(preferences.readPreferences(day1).preferences, preferences.normalizePreferences(null, day1));

    failRead = true;
    const readFailed = preferences.readPreferences(day1);
    assert.equal(readFailed.error, 'read failed');
    assert.deepEqual(readFailed.preferences, preferences.normalizePreferences(null, day1));
    failRead = false;

    const saved = preferences.savePreferences(day1Normalized, day1);
    assert.equal(saved.ok, true);
    assert.deepEqual(store[preferences.STORAGE_KEY], day1Normalized);
    failWrite = true;
    const blocked = preferences.savePreferences(preferences.toggleCuisine(day1Normalized, '西餐', day1), day1);
    assert.equal(blocked.ok, false);
    assert.match(blocked.error, /write failed/);
    assert.deepEqual(store[preferences.STORAGE_KEY], day1Normalized);
    failWrite = false;
});

test('偏好切换限制、今日排除次日失效与不喜欢可恢复', () => {
    clearState();
    const day1 = new Date(2026, 11, 22, 9, 0);
    const day2 = new Date(2026, 11, 23, 9, 0);
    const dish = recipes.localCandidates({ cuisine: '中餐' })[0];
    let prefs = preferences.normalizePreferences(null, day1);
    prefs = preferences.toggleCuisine(prefs, '中餐', day1);
    prefs = preferences.toggleStyle(prefs, '家常', day1);
    prefs = preferences.toggleCuisine(prefs, '不存在', day1);
    prefs = preferences.toggleStyle(prefs, '不存在', day1);
    assert.deepEqual(prefs.cuisines, ['中餐']);
    assert.deepEqual(prefs.styles, ['家常']);
    assert.equal(preferences.isPrefActive(prefs), true);

    prefs = preferences.addTodaySkip(prefs, dish, day1);
    assert.equal(preferences.isExcluded(dish, prefs, day1), true);
    assert.equal(preferences.isExcluded(dish, prefs, day2), false);
    assert.equal(preferences.exclusionKind(dish, prefs, day1), 'today');

    // 同一道菜改为长期不喜欢时，从当天跳过移出
    prefs = preferences.addDislike(prefs, dish, day1);
    assert.equal(prefs.todaySkips.length, 0);
    assert.equal(prefs.dislikes.length, 1);
    assert.equal(preferences.isExcluded(dish, prefs, day2), true);
    assert.equal(preferences.exclusionKind(dish, prefs, day1), 'dislike');

    prefs = preferences.addTodaySkip(prefs, dish, day1);
    assert.equal(prefs.todaySkips.length, 1);
    assert.equal(prefs.dislikes.length, 0);
    // 次日重新读取时今日跳过自动清理，长期偏好保留
    prefs = preferences.addDislike(prefs, dish, day1);
    assert.equal(preferences.normalizePreferences(prefs, day2).todaySkips.length, 0);
    assert.equal(preferences.normalizePreferences(prefs, day2).dislikes.length, 1);
    prefs = preferences.restoreDislike(prefs, dish.id, day1);
    assert.equal(preferences.isExcluded(dish, prefs, day1), false);
    prefs = preferences.toggleCuisine(prefs, '中餐', day1);
    prefs = preferences.toggleStyle(prefs, '家常', day1);
    assert.equal(preferences.isPrefActive(prefs), false);
    assert.equal(preferences.countItems(prefs), 0);
    assert.deepEqual(preferences.clearAll(), { version: 1, cuisines: [], styles: [], todaySkips: [], dislikes: [] });
});

test('推荐先排除再按偏好优先，不隐藏非偏好菜且零设置保持原顺序', async () => {
    clearState();
    const baseline = recipes.localCandidates({ cuisine: '中餐' });
    const zero = recipes.candidatesFor({ cuisine: '中餐' }, preferences.normalizePreferences(null));
    assert.equal(zero.prefActive, false);
    assert.equal(zero.excludedCount, 0);
    assert.deepEqual(zero.available.map(r => r.title), baseline.map(r => r.title));
    const zeroPicked = await recipes.recommend([], '中餐', '', 'all', { preferences: preferences.normalizePreferences(null) });
    assert.ok(baseline.some(r => r.title === zeroPicked.title));

    const prefs = preferences.normalizePreferences({ cuisines: ['中餐'], styles: ['家常'] }, new Date());
    const view = recipes.candidatesFor({ cuisine: '中餐' }, prefs);
    assert.equal(view.prefActive, true);
    assert.deepEqual(view.available.map(r => r.title).sort(), baseline.map(r => r.title).sort());
    const scores = view.available.map(r => recipes.prefScore(r, prefs));
    const topScore = scores[0];
    assert.ok(topScore >= 2);
    for (let i = 1; i < scores.length; i += 1) assert.ok(scores[i - 1] >= scores[i]);
    assert.ok(scores.every(score => score >= 2), '中餐筛选内每道都命中菜系偏好');
    // 全部菜系范围：命中偏好的菜排前，非偏好菜仍保留在列表中
    const allBase = recipes.localCandidates();
    const allView = recipes.candidatesFor({}, prefs);
    assert.equal(allView.available.length, allBase.length);
    assert.ok(allView.available.some(r => recipes.prefScore(r, prefs) === 0), '非偏好菜不被隐藏');
    assert.ok(allView.available.some(r => recipes.prefScore(r, prefs) > 0));

    for (let i = 0; i < 12; i += 1) {
        const picked = await recipes.recommend([], '中餐', '', 'all', { preferences: prefs });
        assert.equal(recipes.prefScore(picked, prefs), topScore);
        assert.ok(recipes.prefMatch(picked, prefs).length > 0);
    }

    // 偏好无任何命中时回退到全部可用候选，不造成空结果
    const noHit = preferences.normalizePreferences({ cuisines: ['东南亚'] }, new Date());
    const breakfastBase = recipes.localCandidates({ category: '早餐' });
    assert.ok(breakfastBase.length > 0);
    assert.ok(breakfastBase.every(recipe => recipes.prefMatch(recipe, noHit).length === 0));
    const breakfast = await recipes.recommend([], 'all', '', '早餐', { preferences: noHit });
    assert.ok(breakfast);
    assert.equal(breakfast.raw.category, '早餐');
    assert.equal(recipes.emptyStateInfo({ cuisine: '东南亚', category: '早餐' }, noHit).kind, 'no-match');

    // 明确排除：今天不想吃只在当天排除，不喜欢长期排除
    const day1 = new Date(2026, 11, 22, 12, 0);
    const day2 = new Date(2026, 11, 23, 9, 0);
    const west = recipes.localCandidates({ cuisine: '西餐' });
    const skip = west[0];
    const dislike = west[1];
    let excluded = preferences.normalizePreferences({ cuisines: ['西餐'] }, day1);
    excluded = preferences.addTodaySkip(excluded, skip, day1);
    excluded = preferences.addDislike(excluded, dislike, day1);
    const filtered = recipes.candidatesFor({ cuisine: '西餐' }, excluded, day1);
    assert.equal(filtered.excludedCount, 2);
    assert.ok(!filtered.available.some(r => r.title === skip.title || r.title === dislike.title));
    const nextFiltered = recipes.candidatesFor({ cuisine: '西餐' }, excluded, day2);
    assert.equal(nextFiltered.excludedCount, 1);
    assert.ok(nextFiltered.available.some(r => r.title === skip.title));
    assert.ok(!nextFiltered.available.some(r => r.title === dislike.title));
});

test('筛选结果全被排除时判为冲突且不自动放宽', async () => {
    clearState();
    const day = new Date(2026, 11, 22, 12, 0);
    const sea = recipes.localCandidates({ cuisine: '东南亚' });
    assert.equal(sea.length, 2);
    let prefs = preferences.normalizePreferences({ cuisines: ['东南亚'] }, day);
    prefs = preferences.addTodaySkip(prefs, sea[0], day);
    prefs = preferences.addDislike(prefs, sea[1], day);
    const picked = await recipes.recommend([], '东南亚', '', 'all', { preferences: prefs, now: day });
    assert.equal(picked, null);
    const info = recipes.emptyStateInfo({ cuisine: '东南亚' }, prefs, day);
    assert.equal(info.kind, 'conflict');
    assert.equal(info.total, 2);
    assert.equal(info.todayCount, 1);
    assert.equal(info.dislikeCount, 1);
    assert.deepEqual(info.excluded.map(item => item.id).sort(), sea.map(r => r.id).sort());
    assert.ok(info.excluded.every(item => item.kindLabel === '今天不想吃' || item.kindLabel === '不喜欢'));
    // 排除项只影响命中筛选的菜，其他筛选仍可选
    assert.ok(recipes.candidatesFor({ cuisine: '中餐' }, prefs, day).available.length > 0);
});

test('我的偏好页保存、失败保留原状态与重试，今日排除和不喜欢可逐项恢复', () => {
    clearState();
    const page = createPrefs();
    page.togglePref(tap({ kind: 'cuisines', value: '中餐' }));
    page.togglePref(tap({ kind: 'styles', value: '家常' }));
    assert.deepEqual(store[preferences.STORAGE_KEY].cuisines, ['中餐']);
    assert.deepEqual(store[preferences.STORAGE_KEY].styles, ['家常']);
    assert.match(page.data.prefHint, /已选 2 项/);
    assert.equal(page.data.cuisineOptions.find(item => item.value === '中餐').selected, true);

    failWrite = true;
    page.togglePref(tap({ kind: 'cuisines', value: '西餐' }));
    assert.match(page.data.saveError, /保存失败/);
    assert.equal(page.data.canRetry, true);
    assert.deepEqual(store[preferences.STORAGE_KEY].cuisines, ['中餐']);
    assert.deepEqual(page.preferences.cuisines, ['中餐']);
    assert.equal(page.data.cuisineOptions.find(item => item.value === '西餐').selected, false);

    page.retrySave();
    assert.match(page.data.saveError, /仍然保存失败/);
    assert.equal(page.data.canRetry, true);
    assert.deepEqual(store[preferences.STORAGE_KEY].cuisines, ['中餐']);
    failWrite = false;
    page.retrySave();
    assert.equal(page.data.saveError, '');
    assert.equal(page.data.canRetry, false);
    assert.deepEqual(store[preferences.STORAGE_KEY].cuisines, ['中餐', '西餐']);
    assert.equal(page.data.cuisineOptions.find(item => item.value === '西餐').selected, true);

    // 写入今日跳过与不喜欢，逐项恢复
    const now = new Date();
    const dayKey = preferences.dateKey(now);
    const dishA = recipes.localCandidates({ cuisine: '中餐' })[0];
    const dishB = recipes.localCandidates({ cuisine: '西餐' })[0];
    let prefs = preferences.readPreferences(now).preferences;
    prefs = preferences.addTodaySkip(prefs, dishA, now);
    prefs = preferences.addDislike(prefs, dishB, now);
    preferences.savePreferences(prefs, now);
    const page2 = createPrefs();
    assert.equal(page2.data.todaySkips.length, 1);
    assert.equal(page2.data.todaySkips[0].id, dishA.id);
    assert.equal(page2.data.todaySkips[0].date, dayKey);
    assert.equal(page2.data.todaySkips[0].name, dishA.title);
    assert.equal(page2.data.dislikes.length, 1);
    assert.equal(page2.data.resetTotal, 5);

    page2.restoreTodaySkip(tap({ id: dishA.id }));
    assert.equal(page2.data.todaySkips.length, 0);
    assert.equal(page2.data.dislikes.length, 1);
    page2.restoreDislike(tap({ id: dishB.id }));
    assert.equal(page2.data.dislikes.length, 0);
    assert.equal(page2.data.resetTotal, 3);

    // 昨天的「今天不想吃」不显示也不生效，长期不喜欢保留
    const yesterday = new Date(now.getTime() - 86400000);
    store[preferences.STORAGE_KEY] = {
        version: 1,
        cuisines: [],
        styles: [],
        todaySkips: [{ id: dishA.id, name: dishA.title, date: preferences.dateKey(yesterday) }],
        dislikes: [{ id: dishB.id, name: dishB.title }]
    };
    const page3 = createPrefs();
    assert.equal(page3.data.todaySkips.length, 0);
    assert.equal(page3.data.dislikes.length, 1);
    assert.equal(preferences.readPreferences(now).preferences.todaySkips.length, 0);
    assert.equal(preferences.isExcluded(dishA, preferences.readPreferences(now).preferences, now), false);
});

test('重置偏好清除全部偏好记录且不改动库存、收藏、记录、选择与转盘设置', () => {
    clearState();
    const now = new Date();
    const dishA = recipes.localCandidates({ cuisine: '中餐' })[0];
    const dishB = recipes.localCandidates({ cuisine: '西餐' })[0];
    inventory.items = [{ id: 'inv_1', name: '鸡蛋', quantity: 2, unit: '个', expireDate: now.getTime() + 86400000 }];
    store.favorites = [{ id: 'fav_1', title: '番茄炒蛋' }];
    store.cooked = [{ id: 'cooked_1', title: '做过的菜' }];
    store.recipeHistory = [{ id: 'history_1', title: '最近推荐' }];
    store.turntableSettings = turntableSettings.normalizeSettings({ pawStyle: 'grey', radius: 3000 });
    store.mealChoice = { key: 'home:其他菜', at: now.getTime() };
    const snapshot = () => JSON.stringify({
        inventory: store.inventory_data,
        favorites: store.favorites,
        cooked: store.cooked,
        history: store.recipeHistory,
        settings: store.turntableSettings,
        choice: store.mealChoice
    });
    const before = snapshot();

    let prefs = preferences.normalizePreferences({ cuisines: ['中餐'], styles: ['家常'] }, now);
    prefs = preferences.addTodaySkip(prefs, dishA, now);
    prefs = preferences.addDislike(prefs, dishB, now);
    preferences.savePreferences(prefs, now);

    const page = createPrefs();
    page.openReset();
    assert.equal(page.data.resetVisible, true);
    assert.equal(page.data.resetTotal, 4);

    // 重置保存失败：弹层保留并报错，偏好不变
    failWrite = true;
    page.confirmReset();
    assert.equal(page.data.resetVisible, true);
    assert.match(page.data.resetError, /保存失败/);
    assert.equal(store[preferences.STORAGE_KEY].cuisines.length, 1);
    assert.equal(page.data.cuisineOptions.find(item => item.value === '中餐').selected, true);

    failWrite = false;
    page.confirmReset();
    assert.equal(page.data.resetVisible, false);
    assert.equal(page.data.resetError, '');
    assert.deepEqual(store[preferences.STORAGE_KEY], {
        version: 1, cuisines: [], styles: [], todaySkips: [], dislikes: []
    });
    assert.equal(page.data.todaySkips.length, 0);
    assert.equal(page.data.dislikes.length, 0);
    assert.equal(page.data.prefCount, 0);
    assert.equal(page.data.resetResult.title.includes('清除 4 项记录'), true);
    assert.equal(page.data.resetResult.desc.includes('库存 1 样'), true);
    assert.equal(page.data.resetResult.desc.includes('收藏 1 道'), true);
    assert.equal(page.data.resetResult.desc.includes('推荐记录 1 条'), true);
    assert.equal(page.data.resetResult.desc.includes('转盘设置「灰虎斑猫爪」'), true);
    assert.equal(snapshot(), before);

    // 取消重置不写入
    page.openReset();
    page.closeReset();
    assert.equal(page.data.resetVisible, false);
});

test('我的页面提供独立「我的偏好」入口与摘要，设置页不承载偏好', () => {
    clearState();
    const now = new Date();
    let prefs = preferences.normalizePreferences({ cuisines: ['中餐'] }, now);
    const dish = recipes.localCandidates({ cuisine: '西餐' })[0];
    prefs = preferences.addDislike(prefs, dish, now);
    preferences.savePreferences(prefs, now);

    const page = createPage(myConfig);
    page.onLoad();
    page.onShow();
    const item = page.data.menuItems.find(entry => entry.type === 'preferences');
    assert.ok(item, '我的页面缺少我的偏好入口');
    assert.equal(item.title, '我的偏好');
    assert.equal(item.desc, '已选 1 项偏好 · 排除 1 道菜');
    const settings = page.data.menuItems.find(entry => entry.type === 'settings');
    assert.ok(settings);
    assert.ok(page.data.menuItems.indexOf(item) < page.data.menuItems.indexOf(settings));
    navs.length = 0;
    page.onMenuTap(tap({ type: 'preferences' }));
    assert.deepEqual(navs, ['/pages/preferences/index']);

    clearState();
    const page2 = createPage(myConfig);
    page2.onLoad();
    page2.onShow();
    assert.equal(page2.data.menuItems.find(entry => entry.type === 'preferences').desc, '口味偏好、今天不想吃与不喜欢');

    const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'));
    assert.ok(appJson.pages.includes('pages/preferences/index'));
    const settingsJs = fs.readFileSync(path.join(__dirname, '../pages/settings/index.js'), 'utf8');
    const settingsWxml = fs.readFileSync(path.join(__dirname, '../pages/settings/index.wxml'), 'utf8');
    assert.equal(settingsJs.includes('preferences'), false);
    assert.equal(settingsWxml.includes('我的偏好'), false);
    const prefWxml = fs.readFileSync(path.join(__dirname, '../pages/preferences/index.wxml'), 'utf8');
    assert.ok(prefWxml.includes('我的偏好'));
    assert.ok(prefWxml.includes('不能作为过敏或严格忌口保证'));
    assert.ok(prefWxml.includes('可在首页结果卡点「不想吃这道？」添加'));
    // 结果卡反馈入口为有边框底色的整行按钮，不再是裸文本链接
    const homeWxml = fs.readFileSync(path.join(__dirname, '../pages/index/index.wxml'), 'utf8');
    const homeWxss = fs.readFileSync(path.join(__dirname, '../pages/index/index.wxss'), 'utf8');
    assert.ok(homeWxml.includes('class="feedback-btn"'));
    assert.ok(homeWxml.includes('不想吃这道？'));
    assert.equal(homeWxml.includes('feedback-link'), false);
    assert.ok(homeWxss.includes('.feedback-btn {'));
    assert.ok(homeWxss.includes('.feedback-btn-hover'));
});

test('首页偏好生效后优先推荐并在结果与摘要中展示，零设置不显示偏好条', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    clearState();

    const zero = createHome();
    assert.equal(zero.data.prefStripVisible, false);
    assert.equal(zero.data.prefsActive, false);
    await zero.reveal();
    t.mock.timers.tick(800);
    assert.ok(zero.data.result && zero.data.result.title);
    assert.equal(zero.data.result.prefReason, '');
    zero.choose();
    assert.ok(store.mealChoice && store.mealChoice.key.startsWith('home:'));
    assert.ok(store.cooked && store.cooked.some(item => item.name === zero.data.result.title));
    assert.equal(store.inventory_data, undefined);
    zero.onUnload();

    preferences.savePreferences(preferences.normalizePreferences({ cuisines: ['中餐'], styles: ['家常'] }, new Date()), new Date());
    const page = createHome();
    assert.equal(page.data.prefStripVisible, true);
    assert.equal(page.data.prefSummary, '已启用偏好：菜系 中餐 · 口味 家常');
    assert.equal(page.data.exclusionSummary, '');
    await page.reveal();
    t.mock.timers.tick(800);
    const result = page.data.result;
    assert.ok(result.title);
    assert.match(result.prefReason, /^符合你的.+偏好$/);
    assert.ok(result.reason.length > 0, '库存或时间理由仍保留');

    // 清除偏好后返回首页：当前结果保留，但偏好理由与摘要更新
    preferences.savePreferences(preferences.clearAll(), new Date());
    page.onShow();
    assert.equal(page.data.prefStripVisible, false);
    assert.equal(page.data.result.title, result.title);
    assert.equal(page.data.result.prefReason, '');
    page.onUnload();
});

test('首页反馈今天不想吃自动换菜，保存失败保留原结果并可重试', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    clearState();
    preferences.savePreferences(preferences.normalizePreferences({ cuisines: ['中餐'], styles: ['家常'] }, new Date()), new Date());
    const page = createHome();
    await page.reveal();
    t.mock.timers.tick(800);
    const first = { id: page.current.id, title: page.current.title };

    page.openFeedback(tap(first));
    assert.equal(page.data.sheet, 'feedback');
    assert.equal(page.data.feedbackTitle, first.title);
    assert.match(page.data.feedbackSub, /自动换一道/);
    assert.match(page.data.feedbackDate, /^\d{4}-\d{2}-\d{2}$/);

    // 保存失败：弹层保留、结果与偏好不变
    failWrite = true;
    await page.submitFeedback('today');
    assert.equal(page.data.sheet, 'feedback');
    assert.match(page.data.feedbackError, /保存失败/);
    assert.equal(preferences.readPreferences().preferences.todaySkips.length, 0);
    assert.equal(page.data.result.title, first.title);
    assert.equal(page.data.exclusionSummary, '');

    await page.feedbackRetry();
    assert.match(page.data.feedbackError, /仍然保存失败/);
    assert.equal(page.data.sheet, 'feedback');
    assert.equal(page.data.result.title, first.title);

    failWrite = false;
    await page.feedbackRetry();
    assert.equal(page.data.sheet, '');
    assert.equal(page.data.feedbackError, '');
    const stored = store[preferences.STORAGE_KEY];
    assert.equal(stored.todaySkips.length, 1);
    assert.equal(stored.todaySkips[0].id, first.id);
    assert.equal(stored.todaySkips[0].name, first.title);
    assert.ok(page.data.result);
    assert.notEqual(page.data.result.title, first.title);
    assert.equal(page.data.exclusionSummary, '今天不想吃 1 道');
    assert.equal(store.cooked, undefined);
    assert.equal(store.inventory_data, undefined);
    assert.equal(store.favorites, undefined);

    // 当天已排除的菜在继续揭晓时不会回来
    page.current = null;
    page.setData({ result: null });
    await page.reveal();
    t.mock.timers.tick(800);
    assert.ok(page.data.result);
    assert.notEqual(page.data.result.title, first.title);
    page.onUnload();
});

test('首页冲突与无匹配空状态提供调整筛选、清空筛选与管理排除项入口', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    clearState();
    const now = new Date();
    const sea = recipes.localCandidates({ cuisine: '东南亚' });
    assert.equal(sea.length, 2);
    let prefs = preferences.normalizePreferences({ cuisines: ['东南亚'] }, now);
    prefs = preferences.addTodaySkip(prefs, sea[0], now);
    prefs = preferences.addDislike(prefs, sea[1], now);
    preferences.savePreferences(prefs, now);

    const page = createHome();
    assert.equal(page.data.exclusionSummary, '今天不想吃 1 道 · 不喜欢 1 道');
    page.openFilters();
    page.setCuisine(tap({ value: '东南亚' }));
    page.confirmFilters();
    assert.equal(page.data.sheet, '');
    await page.reveal();
    t.mock.timers.tick(800);
    assert.equal(page.data.result, null);
    assert.equal(page.data.error, '符合当前筛选的菜都被排除了');
    assert.equal(page.data.emptyKind, 'conflict');
    assert.equal(page.data.conflictRows.length, 2);
    assert.deepEqual(page.data.conflictRows.map(item => item.kind).sort(), ['dislike', 'today']);
    assert.match(page.data.conflictDesc, /2 道菜/);
    assert.match(page.data.conflictNote, /不会自动放宽/);
    assert.equal(store.inventory_data, undefined);
    navs.length = 0;
    page.openPreferences();
    assert.deepEqual(navs, ['/pages/preferences/index']);

    // 恢复一项后可重新揭晓，不必清空筛选
    preferences.savePreferences(preferences.restoreTodaySkip(prefs, sea[0].id, now), now);
    page.onShow();
    assert.equal(page.data.exclusionSummary, '不喜欢 1 道');
    await page.reveal();
    t.mock.timers.tick(800);
    assert.equal(page.data.result.title, sea[0].title);

    // 无匹配空结果：调整筛选后清空筛选回到待揭晓
    page.openFilters();
    page.setCuisine(tap({ value: '东南亚' }));
    page.setCategory(tap({ value: '早餐' }));
    page.confirmFilters();
    assert.equal(page.data.result, null);
    await page.reveal();
    t.mock.timers.tick(800);
    assert.equal(page.data.error, '没有同时符合这些条件的菜谱');
    assert.equal(page.data.emptyKind, 'no-match');
    assert.match(page.data.conflictDesc, /东南亚 · 早餐/);
    assert.equal(page.data.conflictRows.length, 0);
    page.clearAllFilters();
    assert.equal(page.data.filterText, '');
    assert.equal(page.data.error, '');
    assert.equal(page.data.result, null);
    page.onUnload();
});

test('首页列表按偏好排除与优先排序，列表反馈移除条目且主动搜索不受影响', async () => {
    clearState();
    const now = new Date();
    const cn = recipes.localCandidates({ cuisine: '中餐' });
    const disliked = cn.find(recipe => !recipes.matches(recipe, { tags: ['家常'] })) || cn[0];
    let prefs = preferences.normalizePreferences({ cuisines: ['中餐'], styles: ['家常'] }, now);
    prefs = preferences.addDislike(prefs, disliked, now);
    preferences.savePreferences(prefs, now);

    const page = createHome();
    assert.equal(page.data.prefSummary, '已启用偏好：菜系 中餐 · 口味 家常');
    page.openList(tap({ type: 'list' }));
    assert.equal(page.data.sheet, 'list');
    assert.equal(page.data.listExcludedCount, 1);
    assert.match(page.data.listNote, /已按偏好优先排序/);
    assert.ok(page.list.every(recipe => recipe.title !== disliked.title));
    assert.equal(page.data.rows.every(row => row.title !== disliked.title), true);
    const scores = page.list.map(recipe => recipes.prefScore(recipe, prefs));
    for (let i = 1; i < scores.length; i += 1) assert.ok(scores[i - 1] >= scores[i]);
    assert.ok(page.data.rows.every(row => row.prefBadge && row.prefBadge.startsWith('符合偏好：')));
    assert.ok(page.list.some(recipe => recipes.prefScore(recipe, prefs) === 0), '非偏好菜仍保留在完整列表中');

    // 从列表反馈：取消返回列表且不保存；确认后返回列表并移除该条
    const target = page.data.rows[0];
    page.openFeedback(tap({ id: target.id, name: target.title }));
    assert.equal(page.data.sheet, 'feedback');
    assert.match(page.data.feedbackSub, /当前列表移除/);
    page.closeSheet();
    assert.equal(page.data.sheet, 'list');
    assert.ok(page.data.rows.length > 0);
    assert.equal(store[preferences.STORAGE_KEY].todaySkips.length, 0);

    page.openFeedback(tap({ id: target.id, name: target.title }));
    await page.submitFeedback('today');
    assert.equal(page.data.sheet, 'list');
    assert.equal(store[preferences.STORAGE_KEY].todaySkips.length, 1);
    assert.equal(page.data.listExcludedCount, 2);
    assert.equal(page.data.rows.some(row => row.title === target.title), false);
    assert.ok(!page.list.some(recipe => recipe.title === target.title));
    page.closeSheet();

    // 主动搜索仍可找到已标记不喜欢的菜（点选与推荐排除彼此独立）
    page.openList(tap({ type: 'search' }));
    page.searchInput({ detail: { value: disliked.title } });
    assert.ok(page.data.rows.some(row => row.title === disliked.title));
    page.closeSheet();
    page.onUnload();
});

test('我的页面常用入口在有记录时显示收藏与做过数量', () => {
    clearState();
    const favoritesService = require('../services/favorites');
    const cookedService = require('../services/cooked');
    favoritesService.loadFromStorage();
    cookedService.loadFromStorage();

    const page = createPage(myConfig);
    page.onLoad();
    page.onShow();
    assert.equal(page.data.menuItems.find(item => item.type === 'favorites').desc, '查看收藏的菜谱');
    assert.equal(page.data.menuItems.find(item => item.type === 'cooked').desc, '查看烹饪历史');

    store.favorites = [
        { id: 'fav_1', name: '番茄炒蛋', title: '番茄炒蛋' },
        { id: 'fav_2', name: '宫保鸡丁', title: '宫保鸡丁' }
    ];
    store.cooked = [
        { id: 'dish_1', name: '番茄炒蛋', title: '番茄炒蛋', tags: [], cookedAt: 100, count: 2 },
        { id: 'dish_2', name: '宫保鸡丁', title: '宫保鸡丁', tags: [], cookedAt: 200, count: 1 },
        { id: 'dish_3', name: '回锅肉', title: '回锅肉', tags: [], cookedAt: 300, count: 3 }
    ];
    favoritesService.loadFromStorage();
    cookedService.loadFromStorage();

    const page2 = createPage(myConfig);
    page2.onLoad();
    page2.onShow();
    assert.equal(page2.data.favoriteCount, 2);
    assert.equal(page2.data.cookedCount, 3);
    assert.equal(page2.data.menuItems.find(item => item.type === 'favorites').desc, '已收藏 2 道菜谱');
    assert.equal(page2.data.menuItems.find(item => item.type === 'cooked').desc, '已做过 3 道菜谱');

    // 清空记录后恢复默认引导文案。
    store.favorites = [];
    store.cooked = [];
    favoritesService.loadFromStorage();
    cookedService.loadFromStorage();
    page2.onShow();
    assert.equal(page2.data.menuItems.find(item => item.type === 'favorites').desc, '查看收藏的菜谱');
    assert.equal(page2.data.menuItems.find(item => item.type === 'cooked').desc, '查看烹饪历史');
});
