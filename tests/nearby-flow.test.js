const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

let store = {};
let writeError = false;
let toasts = [];
let navs = [];
let switchTabs = [];
let openLocations = [];
let backCount = 0;
let chooseLocationImpl = null;
let avatarFiles = new Map();
let avatarFileSeq = 0;
let avatarSaveError = false;
const app = { globalData: {} };

global.wx = {
    getStorageSync(key) { return store[key]; },
    setStorageSync(key, value) {
        if (writeError) throw new Error('write failed');
        store[key] = value;
    },
    showToast(options) { toasts.push(options); },
    showModal() {},
    navigateTo(options) { navs.push(options.url); },
    navigateBack() { backCount += 1; },
    switchTab(options) { switchTabs.push(options.url); },
    openLocation(options) {
        openLocations.push(options);
        if (typeof options.success === 'function') options.success();
    },
    chooseLocation(options) {
        if (chooseLocationImpl) chooseLocationImpl(options);
    },
    getFileSystemManager() {
        return {
            saveFile({ tempFilePath, success, fail }) {
                if (avatarSaveError) {
                    if (fail) fail({ errMsg: 'saveFile:fail' });
                    return;
                }
                const savedFilePath = 'wxfile://usr/avatar_' + (++avatarFileSeq) + '.jpg';
                avatarFiles.set(savedFilePath, tempFilePath);
                if (success) success({ savedFilePath });
            },
            unlink({ filePath, success, fail }) {
                if (avatarFiles.delete(filePath)) {
                    if (success) success({});
                } else if (fail) {
                    fail({ errMsg: 'unlink:fail' });
                }
            }
        };
    },
    setNavigationBarTitle() {},
    pageScrollTo() {},
    getMenuButtonBoundingClientRect() { return { top: 25, height: 32 }; },
    createInnerAudioContext() {
        return { stop() {}, play() {}, onError() {}, destroy() {} };
    },
    onAccelerometerChange() {},
    offAccelerometerChange() {},
    startAccelerometer() {},
    stopAccelerometer() {},
    vibrateShort() {}
};
global.getApp = () => app;

const session = require('../services/outing-session');
const locationService = require('../services/location');
const storeFavorites = require('../services/store-favorites');
const turntableSettings = require('../services/turntable-settings');

let homeConfig;
let nearbyConfig;
let settingsConfig;
let myConfig;
let storeFavoritesConfig;
global.Page = definition => { homeConfig = definition; };
require('../pages/index/index');
global.Page = definition => { nearbyConfig = definition; };
require('../pages/nearby/index');
global.Page = definition => { settingsConfig = definition; };
require('../pages/settings/index');
global.Page = definition => { myConfig = definition; };
require('../pages/my/my');
global.Page = definition => { storeFavoritesConfig = definition; };
require('../pages/store-favorites/index');

const LONG_NAME = '人民广场老字号手工现包鲜肉小馄饨与现炸油条豆浆专门店（步行街总店）';
const PLACE = { label: '人民广场地铁站', latitude: 31.2304, longitude: 121.4737 };

function tap(dataset) {
    return { currentTarget: { dataset } };
}

function editInput(id, value) {
    return { currentTarget: { dataset: { id } }, detail: { value } };
}

function createPage(config) {
    const page = {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch) { Object.assign(this.data, patch); }
    };
    return page;
}

function createNearby() {
    const page = createPage(nearbyConfig);
    page.onLoad();
    page.onShow();
    return page;
}

function createHome() {
    const page = createPage(homeConfig);
    page.onLoad();
    page.onShow();
    return page;
}

function storeItem(index, extra = {}) {
    return {
        id: 'poi_' + index,
        name: index === 2 ? LONG_NAME : '示例餐厅' + index,
        type: '餐饮',
        address: '合成路 ' + index + ' 号',
        latitude: 31.2 + index * 0.0001,
        longitude: 121.4 + index * 0.0001,
        distance: (index * 100) + 'm',
        ...extra
    };
}

function makeStores(count, extra = {}) {
    return Array.from({ length: count }, (_, index) => storeItem(index + 1, extra));
}

function resetFixture() {
    store = {};
    writeError = false;
    toasts = [];
    navs = [];
    switchTabs = [];
    openLocations = [];
    backCount = 0;
    chooseLocationImpl = null;
    avatarFiles = new Map();
    avatarFileSeq = 0;
    avatarSaveError = false;
    session.reset();
    storeFavorites.items = [];
    storeFavorites.loadFromStorage();
}

async function flush() {
    await Promise.resolve();
    await new Promise(resolve => setImmediate(resolve));
}

function settingsWith(overrides = {}) {
    return {
        radius: 2000,
        refreshThreshold: 3,
        historyLimit: 5,
        customListMode: false,
        customListText: '',
        customItems: [],
        ...overrides
    };
}

async function setupNearby(t, list, options = {}) {
    resetFixture();
    if (options.settings) store.turntableSettings = options.settings;
    let response = { list, message: list.length ? '' : '周围未找到餐厅，请换个位置', reason: list.length ? 'ok' : 'empty' };
    const search = t.mock.method(locationService, 'searchNearbyRestaurants', () => Promise.resolve(response));
    const page = createNearby();
    await page.startNearbyLookup(options.place || PLACE);
    return {
        page,
        search,
        setResponse(next) { response = next; }
    };
}

test.beforeEach(() => {
    resetFixture();
});

test('转盘设置兼容旧字段、保留稳定候选 ID 并保护写入失败', () => {
    const legacy = turntableSettings.normalizeSettings({
        radius: 3000,
        refreshThreshold: 4,
        customListMode: true,
        customListText: '麦当劳\n\n沙县小吃\n',
        customItems: ['麦当劳', '沙县小吃'],
        keepMe: 'legacy-field'
    });
    assert.equal(legacy.radius, 3000);
    assert.equal(legacy.refreshThreshold, 4);
    assert.equal(legacy.customListMode, true);
    assert.equal(legacy.pawStyle, 'orange');
    assert.equal(turntableSettings.normalizeSettings({ pawStyle: 'grey' }).pawStyle, 'grey');
    assert.equal(turntableSettings.normalizeSettings({ pawStyle: 'not-exist' }).pawStyle, 'orange');
    assert.deepEqual(legacy.customListItems, [
        { id: 'custom_0', name: '麦当劳' },
        { id: 'custom_1', name: '沙县小吃' }
    ]);
    assert.deepEqual(legacy.customItems, ['麦当劳', '沙县小吃']);
    assert.equal(legacy.customListText, '麦当劳\n\n沙县小吃\n');
    assert.equal(legacy.keepMe, 'legacy-field');

    const merged = turntableSettings.mergeCustomListText(legacy.customListItems, '麦当劳改名店\n沙县小吃\n新选项');
    assert.deepEqual(merged.map(item => item.name), ['麦当劳改名店', '沙县小吃', '新选项']);
    assert.equal(merged[0].id, 'custom_0');
    assert.equal(merged[1].id, 'custom_1');
    assert.equal(merged[2].id, 'custom_2');

    const saved = turntableSettings.saveSettings({
        ...legacy,
        customListItems: merged,
        customListText: merged.map(item => item.name).join('\n')
    });
    assert.equal(saved.ok, true);
    assert.deepEqual(store.turntableSettings.customListItems, merged);
    assert.deepEqual(store.turntableSettings.customItems, ['麦当劳改名店', '沙县小吃', '新选项']);
    assert.equal(store.turntableSettings.customListText, '麦当劳改名店\n沙县小吃\n新选项');

    writeError = true;
    const failed = turntableSettings.saveSettings({
        ...legacy,
        customListItems: [{ id: 'custom_0', name: '不应写入' }]
    });
    assert.equal(failed.ok, false);
    assert.equal(store.turntableSettings.customListItems[0].name, '麦当劳改名店');
});

test('附近页展示三类来源与数量，美食类型不显示地址或距离', async t => {
    resetFixture();
    const page = createNearby();
    assert.deepEqual(page.data.sourceTabs.map(item => [item.key, item.label, item.count]), [
        ['food', '美食类型', 20],
        ['nearby', '附近门店', '—'],
        ['custom', '我的候选', 0]
    ]);
    assert.equal(page.data.source, 'nearby');
    page.changeSource('food');
    assert.equal(page.data.source, 'food');
    assert.equal(page.data.pawStyle, 'orange');
    assert.equal(page.data.pawSrc, '/assets/home/paws/paw-orange.png');
    assert.equal(page.data.layout, 'multi');
    assert.equal(page.data.wheelRestaurants.length, 10);
    const clipPoints = page.data.wheelRestaurants[0].clipPath.replace(/^polygon\(|\)$/g, '').split(',');
    assert.ok(clipPoints.length >= 10, '扇区应由多段圆弧点组成完整扇形');
    assert.equal(clipPoints[0], '50% 50%');
    assert.ok(clipPoints.some(point => point.trim().startsWith('100.') || point.trim().startsWith('7')));
    assert.ok(page.data.listRows.every(item => !item.hasAddress && !item.hasDistance && !item.isStore));
    assert.ok(page.data.wheelRestaurants.every(item => !item.distance && !item.address));

    page.changeSource('custom');
    assert.equal(page.data.source, 'custom');
    assert.equal(page.data.layout, 'empty');
    assert.equal(page.data.emptyTitle, '我的候选还是空的');
    const openBlank = page.openEditSheetWithBlank;
    assert.equal(typeof openBlank, 'function');
});

test('附近门店 0/1/2/多项分别使用空状态、单项确认、两选一、转盘与直接列表', async t => {
    const emptySetup = await setupNearby(t, []);
    assert.equal(emptySetup.page.data.source, 'nearby');
    assert.equal(emptySetup.page.data.layout, 'empty');
    assert.equal(emptySetup.page.data.nearbyEmpty, true);
    assert.equal(emptySetup.page.data.emptyTitle, '附近没有找到门店');
    assert.equal(emptySetup.page.data.wheelRestaurants.length, 0);

    emptySetup.setResponse({ list: makeStores(2), message: '', reason: 'ok' });
    await emptySetup.page.retryNearby();
    assert.equal(emptySetup.page.data.layout, 'two');
    assert.equal(emptySetup.page.data.twoList.length, 2);
    assert.equal(emptySetup.page.data.twoList[1].name, LONG_NAME);
    assert.equal(emptySetup.page.data.twoList[1].isStore, true);
    assert.equal(emptySetup.page.data.twoList[1].hasDistance, true);
    assert.equal(emptySetup.page.data.twoList[1].distanceText, '约 200m');

    resetFixture();
    let response = { list: [storeItem(1)], message: '', reason: 'ok' };
    t.mock.method(locationService, 'searchNearbyRestaurants', () => Promise.resolve(response));
    const onePage = createNearby();
    await onePage.startNearbyLookup(PLACE);
    assert.equal(onePage.data.layout, 'single');
    assert.equal(onePage.data.single.name, '示例餐厅1');
    assert.equal(onePage.data.wheelRestaurants.length, 0);
    onePage.chooseCandidate(tap({ id: 'poi_1' }));
    assert.equal(onePage.data.showResult, true);
    assert.equal(onePage.data.result.name, '示例餐厅1');
    onePage.chooseResult();
    assert.equal(store.mealChoice.key, 'out:示例餐厅1');
    assert.equal(store.cooked, undefined);
    assert.equal(store.inventory_data, undefined);
    assert.equal(store.recentEatenStores.length, 1);
    assert.equal(store.recentEatenStores[0].key, 'nearby:poi_1');
    assert.equal(store.recentEatenStores[0].name, '示例餐厅1');
    assert.ok(Math.abs(store.recentEatenStores[0].latitude - 31.2001) < 1e-9);

    const manySetup = await setupNearby(t, makeStores(12));
    const many = manySetup.page;
    assert.equal(many.data.totalCount, 12);
    assert.equal(many.data.groupCount, 10);
    assert.equal(many.data.wheelRestaurants.length, 10);
    assert.equal(many.data.layout, 'multi');
    many.setView(tap({ view: 'list' }));
    assert.equal(many.data.view, 'list');
    assert.equal(many.data.listRows.length, 12);
    assert.ok(many.data.listRows.some(item => item.name === LONG_NAME));
    assert.ok(many.data.listRows.every(item => item.source === 'nearby'));
});

test('附近查询消耗真实来源：失败清空旧候选，无有效距离不显示距离', async t => {
    const setup = await setupNearby(t, makeStores(3));
    const page = setup.page;
    assert.equal(page.data.layout, 'multi');
    assert.equal(session.getNearby().candidates.length, 3);

    const nextPlace = { label: '静安寺步行街', latitude: 31.2231, longitude: 121.4453 };
    setup.setResponse({ list: [], message: '网络异常，请重试', reason: 'error' });
    await page.startNearbyLookup(nextPlace);
    assert.equal(page.data.layout, 'error');
    assert.equal(page.data.errorMessage, '网络异常，请重试');
    assert.equal(page.data.wheelRestaurants.length, 0);
    assert.equal(page.data.listRows.length, 0);
    assert.equal(session.getNearby().status, 'error');
    assert.equal(session.getNearby().candidates.length, 0);
    assert.equal(session.getNearby().location.label, '静安寺步行街');

    setup.setResponse({
        list: [storeItem(5, { distance: '' }), storeItem(6, { distance: '' })],
        message: '',
        reason: 'ok'
    });
    await page.retryNearby();
    assert.equal(page.data.layout, 'two');
    assert.equal(page.data.twoList.length, 2);
    assert.ok(page.data.twoList.every(item => item.hasDistance === false && item.distanceText === ''));
    assert.ok(page.data.twoList.every(item => item.distanceHint === '未返回可用距离'));
    assert.ok(Math.abs(page.data.twoList[0].latitude - 31.2005) < 1e-9);
});

test('拒绝定位与取消选址保留当前来源、位置和候选；查询中切换来源丢弃旧响应', async t => {
    const ready = await setupNearby(t, makeStores(4));
    const page = ready.page;

    toasts = [];
    chooseLocationImpl = options => options.fail({ errMsg: 'chooseLocation:fail auth deny' });
    page.chooseLocation();
    assert.equal(page.data.locationDenied, true);
    assert.ok(toasts.some(item => /定位权限/.test(item.title)));
    assert.equal(page.data.source, 'nearby');
    assert.equal(session.getNearby().candidates.length, 4);
    assert.equal(session.getNearby().location.label, PLACE.label);
    assert.equal(page.data.layout, 'multi');

    toasts = [];
    chooseLocationImpl = options => options.fail({ errMsg: 'chooseLocation:fail cancel' });
    page.chooseLocation();
    assert.equal(toasts.length, 0);
    assert.equal(session.getNearby().candidates.length, 4);
    assert.equal(page.data.locationDenied, true);
    page.dismissDenied();

    chooseLocationImpl = options => options.success({
        name: '静安寺步行街', address: '合成地址', latitude: 31.2231, longitude: 121.4453
    });
    page.chooseLocation();
    await flush();
    assert.equal(session.getNearby().location.label, '静安寺步行街');
    assert.equal(session.getNearby().candidates.length, 4);
    assert.equal(page.data.contextTitle, '静安寺步行街 · 2km 内');

    resetFixture();
    let resolveOld;
    let callCount = 0;
    t.mock.method(locationService, 'searchNearbyRestaurants', () => {
        callCount += 1;
        if (callCount === 1) return new Promise(resolve => { resolveOld = resolve; });
        return Promise.resolve({ list: [], message: '网络异常，请重试', reason: 'error' });
    });
    store.turntableSettings = settingsWith({
        customListItems: [{ id: 'custom_1', name: '楼下拉面' }],
        customItems: ['楼下拉面'],
        customListText: '楼下拉面'
    });
    const racePage = createNearby();
    const pending = racePage.startNearbyLookup(PLACE);
    assert.equal(racePage.data.layout, 'loading');
    assert.equal(racePage.data.sourceTabs.find(item => item.key === 'nearby').count, '…');
    racePage.changeSource('custom');
    assert.equal(racePage.data.source, 'custom');
    assert.equal(racePage.data.layout, 'single');
    resolveOld({ list: makeStores(5), message: '', reason: 'ok' });
    await pending;
    assert.equal(racePage.data.source, 'custom');
    assert.equal(racePage.data.single.name, '楼下拉面');
    assert.equal(session.getNearby().status, 'idle');
    assert.equal(session.getNearby().candidates.length, 0);
});

test('抽取期间锁定来源与候选；达到刷新次数时一次点击完成换组并抽取；隐藏页面取消旧动画', async t => {
    resetFixture();
    store.turntableSettings = settingsWith({ refreshThreshold: 2 });
    t.mock.method(locationService, 'searchNearbyRestaurants', () => Promise.resolve({
        list: makeStores(14), message: '', reason: 'ok'
    }));
    const page = createNearby();
    await page.startNearbyLookup(PLACE);
    assert.equal(page.data.layout, 'multi');

    t.mock.method(Math, 'random', () => 0);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const oldGroup = page.data.wheelRestaurants.map(item => item.id);

    page.startSpin();
    assert.equal(page.data.isSpinning, true);
    assert.equal(page.data.spinCount, 1);
    page.changeSource('custom');
    assert.equal(page.data.source, 'nearby');
    page.openEditSheet();
    assert.equal(page.data.showEditSheet, false);
    page.setView(tap({ view: 'list' }));
    assert.equal(page.data.view, 'wheel');
    page.startSpin();
    assert.equal(page.data.spinCount, 1);
    t.mock.timers.tick(3000);
    assert.equal(page.data.isSpinning, false);
    assert.equal(page.data.showResult, true);
    assert.equal(page.data.result.id, 'poi_1');
    page.closeResult();

    page.startSpin();
    assert.equal(page.data.isSpinning, true);
    assert.equal(page.data.spinCount, 2);
    t.mock.timers.tick(3000);
    page.closeResult();

    let startedAtRefresh = false;
    let refreshedNotice = '';
    let selectedAfterRefresh = '';
    page.startSpin();
    assert.equal(page.data.isSpinning, true);
    startedAtRefresh = page.data.isSpinning;
    refreshedNotice = page.data.notice;
    assert.equal(page.data.spinCount, 1);
    const newGroup = page.data.wheelRestaurants.map(item => item.id);
    assert.notDeepEqual(newGroup, oldGroup);
    assert.ok(page.data.spinLabel.includes('抽取中'));
    t.mock.timers.tick(3000);
    assert.equal(page.data.showResult, true);
    assert.equal(page.data.result.fromRefresh, true);
    selectedAfterRefresh = page.data.result.id;
    assert.ok(startedAtRefresh);
    assert.ok(refreshedNotice.includes('换组'));
    assert.ok(newGroup.includes(selectedAfterRefresh));
    assert.ok(!oldGroup.includes(selectedAfterRefresh));
    page.closeResult();

    page.startSpin();
    assert.equal(page.data.isSpinning, true);
    page.onHide();
    assert.equal(page.data.isSpinning, false);
    t.mock.timers.tick(3000);
    assert.equal(page.data.showResult, false);
});

test('旧动画令牌与页面隐藏后的响应不覆盖新来源', async t => {
    resetFixture();
    let resolveLookup;
    let calls = 0;
    t.mock.method(locationService, 'searchNearbyRestaurants', () => {
        calls += 1;
        if (calls === 1) return Promise.resolve({ list: makeStores(3), message: '', reason: 'ok' });
        return new Promise(resolve => { resolveLookup = resolve; });
    });
    store.turntableSettings = settingsWith({
        customListItems: [{ id: 'custom_1', name: '面馆' }],
        customItems: ['面馆'],
        customListText: '面馆'
    });
    const page = createNearby();
    await page.startNearbyLookup(PLACE);
    assert.equal(page.data.layout, 'multi');
    const pending = page.startNearbyLookup({ label: '别处', latitude: 31.1, longitude: 121.1 });
    page.onHide();
    resolveLookup({ list: makeStores(6), message: '', reason: 'ok' });
    await pending;
    assert.equal(page.data.source, 'nearby');
    assert.equal(session.getNearby().location.label, PLACE.label);
    assert.equal(session.getNearby().candidates.length, 3);
    assert.equal(page.data.layout, 'multi');
});

test('首页出去吃保留快速揭晓与主动进入附近两条路径，并复用来源位置候选', async t => {
    resetFixture();
    let searchCalls = 0;
    t.mock.method(locationService, 'searchNearbyRestaurants', () => {
        searchCalls += 1;
        return Promise.resolve({ list: makeStores(14), message: '', reason: 'ok' });
    });
    const home = createHome();

    home.switchMode(tap({ mode: 'out' }));
    assert.equal(home.data.out, true);
    assert.equal(home.data.outSource, 'food');
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const revealPromise = home.reveal();
    t.mock.timers.tick(800);
    await revealPromise;
    assert.equal(home.data.out, true);
    assert.equal(home.data.result.canNavigate, false);
    assert.ok(home.data.result.reason.includes('随机美食类型'));
    assert.equal(switchTabs.length, 0);
    home.cover();

    const placeResult = await home.searchPlace({ name: '人民广场地铁站', latitude: 31.2304, longitude: 121.4737 });
    assert.equal(placeResult, undefined);
    assert.equal(searchCalls, 1);
    assert.equal(session.getSource(), 'nearby');
    assert.equal(home.data.outSource, 'nearby');
    assert.equal(home.data.place, '人民广场地铁站');
    assert.equal(home.data.locationError, '');
    assert.equal(session.getNearby().candidates.length, 14);
    assert.equal(switchTabs.length, 0);

    home.nearby();
    assert.deepEqual(switchTabs, ['/pages/nearby/index']);
    const nearby = createNearby();
    assert.equal(searchCalls, 1);
    assert.equal(nearby.data.source, 'nearby');
    assert.equal(nearby.data.contextTitle, '人民广场地铁站 · 2km 内');
    assert.equal(nearby.data.totalCount, 14);
    assert.equal(nearby.data.wheelRestaurants.length, 10);
    assert.equal(nearby.data.reusedFromHome, true);
    assert.ok(nearby.data.reusedText.includes('沿用首页'));
    assert.equal(session.consumeReusedFromHome(), false);

    nearby.changeSource('custom');
    assert.equal(nearby.data.source, 'custom');
    assert.equal(session.getSource(), 'custom');
});

test('首页迟到的地点响应不写入会话，首页失败明确回退美食类型', async t => {
    resetFixture();
    let resolveSearch;
    t.mock.method(locationService, 'searchNearbyRestaurants', () => new Promise(resolve => { resolveSearch = resolve; }));
    const home = createHome();
    home.switchMode(tap({ mode: 'out' }));
    const pending = home.searchPlace({ name: '旧地址', latitude: 31, longitude: 121 });
    home.switchMode(tap({ mode: 'home' }));
    resolveSearch({ list: makeStores(3), message: '', reason: 'ok' });
    await pending;
    assert.equal(session.getNearby().status, 'idle');
    assert.equal(session.getNearby().candidates.length, 0);
    assert.equal(home.data.place, '');

    home.switchMode(tap({ mode: 'out' }));
    resetFixture();
    t.mock.method(locationService, 'searchNearbyRestaurants', () => Promise.resolve({
        list: [], message: '网络异常，请重试', reason: 'error'
    }));
    const home2 = createHome();
    home2.switchMode(tap({ mode: 'out' }));
    await home2.searchPlace({ name: '人民广场', latitude: 31, longitude: 121 });
    assert.equal(home2.data.place, '');
    assert.equal(home2.data.locationError, '网络异常，请重试');
    assert.equal(home2.data.outSource, 'food');
    assert.equal(session.getNearby().status, 'error');
    assert.equal(session.getNearby().candidates.length, 0);
    assert.equal(session.getSource(), 'food');
    const nearbyAfterError = createNearby();
    assert.equal(nearbyAfterError.data.source, 'food');
    nearbyAfterError.changeSource('nearby');
    assert.equal(nearbyAfterError.data.layout, 'error');
    assert.equal(nearbyAfterError.data.errorMessage, '网络异常，请重试');
});

test('我的候选编辑草稿、临时排除、恢复与保存失败保留输入', async t => {
    resetFixture();
    store.turntableSettings = settingsWith({
        customListMode: true,
        customListText: '楼下拉面\n沙县小吃\n麦当劳',
        customItems: ['楼下拉面', '沙县小吃', '麦当劳']
    });
    const page = createNearby();
    assert.equal(page.data.source, 'custom');
    assert.deepEqual(page.data.listRows.map(item => item.id), ['custom_0', 'custom_1', 'custom_2']);

    page.openEditSheet();
    assert.equal(page.data.showEditSheet, true);
    assert.equal(page.data.editDraft.length, 3);
    page.onEditInput(editInput('custom_0', '楼下改名拉面'));
    page.toggleEditExclude(tap({ id: 'custom_1' }));
    assert.equal(page.data.editDraft.find(item => item.id === 'custom_1').excluded, true);
    assert.equal(page.data.draftAvailable, 2);
    page.cancelEditSheet();
    assert.equal(session.getCustomItems()[0].name, '楼下拉面');
    assert.deepEqual(session.getCustomExcluded(), []);

    page.openEditSheet();
    page.onEditInput(editInput('custom_0', '楼下改名拉面'));
    page.toggleEditExclude(tap({ id: 'custom_1' }));
    page.addEditCandidate();
    assert.equal(page.data.editDraft.length, 4);
    const newId = page.data.editDraft[3].id;
    assert.equal(newId, 'custom_3');
    page.onEditInput(editInput(newId, '新店'));
    page.saveEditSheet();
    assert.equal(page.data.showEditSheet, false);
    assert.equal(store.turntableSettings.customListItems.length, 4);
    assert.equal(store.turntableSettings.customListItems[0].id, 'custom_0');
    assert.equal(store.turntableSettings.customListItems[0].name, '楼下改名拉面');
    assert.equal(store.turntableSettings.customListItems[1].id, 'custom_1');
    assert.deepEqual(session.getCustomExcluded(), ['custom_1']);
    assert.equal(page.data.layout, 'multi');
    assert.equal(page.data.totalCount, 3);
    assert.equal('customExcluded' in store.turntableSettings, false);

    page.restoreAllExcluded();
    assert.deepEqual(session.getCustomExcluded(), []);
    assert.equal(page.data.totalCount, 4);
    assert.equal(session.getCustomItems()[0].name, '楼下改名拉面');

    page.openEditSheet();
    page.onEditInput(editInput('custom_0', '未保存草稿'));
    page.cancelEditSheet();
    assert.equal(session.getCustomItems()[0].name, '楼下改名拉面');
    assert.equal(page.data.showEditSheet, false);

    page.openEditSheet();
    writeError = true;
    page.toggleEditExclude(tap({ id: 'custom_2' }));
    page.saveEditSheet();
    assert.equal(page.data.showEditSheet, true);
    assert.ok(page.data.editError.includes('修改和输入已保留'));
    assert.equal(page.data.editDraft[0].name, '楼下改名拉面');
    assert.equal(page.data.editDraft.find(item => item.id === 'custom_2').excluded, true);
    assert.equal(store.turntableSettings.customListItems.length, 4);
    writeError = false;
    page.saveEditSheet();
    assert.equal(page.data.showEditSheet, false);
    assert.deepEqual(session.getCustomExcluded(), ['custom_2']);

    page.openEditSheet();
    page.toggleEditExclude(tap({ id: 'custom_2' }));
    page.toggleEditExclude(tap({ id: 'custom_3' }));
    page.saveEditSheet();
    assert.deepEqual(session.getCustomExcluded(), ['custom_3']);
});

test('我的候选可逐项删除、留空白行保存时忽略，并允许清空到空列表', () => {
    resetFixture();
    store.turntableSettings = settingsWith({
        customListMode: true,
        customListItems: [
            { id: 'custom_0', name: '楼下拉面' },
            { id: 'custom_1', name: '沙县小吃' },
            { id: 'custom_2', name: '麦当劳' }
        ],
        customListText: '楼下拉面\n沙县小吃\n麦当劳',
        customItems: ['楼下拉面', '沙县小吃', '麦当劳']
    });
    const page = createNearby();
    assert.equal(page.data.source, 'custom');

    page.openEditSheet();
    assert.equal(page.data.editDraft.length, 3);
    assert.ok(page.data.editDraft.every(item => !item.metaText.includes('ID')));
    assert.ok(page.data.editDraft.every(item => ['暂时排除', '可抽取'].includes(item.metaText)));
    page.removeEditCandidate(tap({ id: 'custom_1' }));
    assert.equal(page.data.editDraft.length, 2);
    assert.equal(store.turntableSettings.customListItems.length, 3);
    assert.equal(page.data.editDraft.some(item => item.id === 'custom_1'), false);

    page.addEditCandidate();
    assert.equal(page.data.editDraft.length, 3);
    page.saveEditSheet();
    assert.equal(page.data.showEditSheet, false);
    assert.deepEqual(store.turntableSettings.customItems, ['楼下拉面', '麦当劳']);
    assert.equal(page.data.totalCount, 2);

    page.openEditSheet();
    page.removeEditCandidate(tap({ id: 'custom_0' }));
    page.removeEditCandidate(tap({ id: 'custom_2' }));
    assert.equal(page.data.editDraft.length, 0);
    assert.equal(store.turntableSettings.customListItems.length, 2);
    page.saveEditSheet();
    assert.equal(page.data.showEditSheet, false);
    assert.deepEqual(store.turntableSettings.customItems, []);
    assert.equal(store.turntableSettings.customListText, '');
    assert.equal(page.data.layout, 'empty');
    assert.equal(page.data.emptyTitle, '我的候选还是空的');
    assert.deepEqual(session.getCustomExcluded(), []);
});

test('我的候选为空可添加并保存，旧 customListMode 只决定新会话默认来源', async t => {
    resetFixture();
    store.turntableSettings = settingsWith({
        customListMode: true,
        customListItems: [],
        customItems: [],
        customListText: ''
    });
    const page = createNearby();
    assert.equal(page.data.source, 'custom');
    assert.equal(page.data.layout, 'empty');
    assert.equal(page.data.emptyTitle, '我的候选还是空的');
    page.openEditSheetWithBlank();
    assert.equal(page.data.editDraft.length, 1);
    assert.equal(page.data.editDraft[0].id, 'custom_0');
    page.onEditInput(editInput('custom_0', '路口煎饼'));
    page.saveEditSheet();
    assert.equal(page.data.layout, 'single');
    assert.equal(page.data.single.name, '路口煎饼');
    assert.equal(page.data.single.isStore, false);

    page.changeSource('food');
    assert.equal(page.data.source, 'food');
    page.onShow();
    assert.equal(page.data.source, 'food');
    assert.equal(store.turntableSettings.customListMode, true);

    session.reset();
    const fresh = createNearby();
    assert.equal(fresh.data.source, 'custom');
    assert.equal(session.getCustomExcluded().length, 0);
    assert.equal(fresh.data.single.name, '路口煎饼');
});

test('进入去哪吃页默认附近门店，customListMode 开启时仍优先我的候选', () => {
    resetFixture();
    const page = createNearby();
    assert.equal(page.data.source, 'nearby');
    assert.equal(page.data.layout, 'idle');
    assert.equal(session.getSource(), 'nearby');

    session.reset();
    store.turntableSettings = settingsWith({
        customListMode: true,
        customListText: '楼下拉面',
        customItems: ['楼下拉面']
    });
    const customPage = createNearby();
    assert.equal(customPage.data.source, 'custom');
});

test('快捷生成按单一来源替换我的候选并展示，三个来源互不混用', () => {
    resetFixture();
    store.recentTriedDishes = [
        { id: 'r1', name: '番茄炒蛋', chosenAt: 1000 },
        { id: 'r2', name: '红烧肉', chosenAt: 3000 },
        { id: 'r3', name: '番茄炒蛋', chosenAt: 5000 }
    ];
    store.recentEatenStores = [
        { source: 'nearby', storeId: 'poi_1', name: '楼下拉面', chosenAt: 2000, latitude: 31, longitude: 121, address: '合成路 1 号' },
        { source: 'nearby', storeId: 'poi_2', name: '街角咖啡', chosenAt: 4000, latitude: 31, longitude: 121, address: '合成路 2 号' }
    ];
    store.storeFavorites = [
        { key: 'nearby:poi_1', source: 'nearby', storeId: 'poi_1', name: '楼下拉面', savedAt: 2000, latitude: 31, longitude: 121, address: '合成路 1 号' },
        { key: 'nearby:poi_2', source: 'nearby', storeId: 'poi_2', name: '番茄炒蛋', savedAt: 4000, latitude: 31, longitude: 121, address: '合成路 2 号' }
    ];
    store.turntableSettings = settingsWith({
        customListItems: [{ id: 'custom_0', name: '旧候选' }],
        customItems: ['旧候选'],
        customListText: '旧候选'
    });
    const page = createNearby();
    assert.equal(page.data.source, 'nearby');
    session.setCustomExcluded(['custom_0']);

    page.replaceCustomFromSource(tap({ source: 'storeFavorites' }));
    assert.equal(session.getSource(), 'custom');
    assert.deepEqual(store.turntableSettings.customItems, ['番茄炒蛋', '楼下拉面']);
    assert.deepEqual(store.turntableSettings.customListItems.map(item => item.id), ['custom_0', 'custom_1']);
    assert.equal(store.turntableSettings.customListText, '番茄炒蛋\n楼下拉面');
    assert.deepEqual(session.getCustomExcluded(), []);
    assert.equal(page.data.layout, 'two');
    assert.ok(page.data.notice.includes('我收藏的店'));
    assert.ok(page.data.notice.includes('不代表实际吃过'));
    assert.ok(toasts.some(item => item.title.includes('已替换为 2 项候选')));

    page.replaceCustomFromSource(tap({ source: 'recentDishes' }));
    assert.deepEqual(store.turntableSettings.customItems, ['番茄炒蛋', '红烧肉']);
    assert.ok(page.data.notice.includes('最近尝试的菜'));
    assert.ok(page.data.notice.includes('来自首页在家点「就吃这个」的菜谱记录'));

    page.replaceCustomFromSource(tap({ source: 'recentStores' }));
    assert.deepEqual(store.turntableSettings.customItems, ['街角咖啡', '楼下拉面']);
    assert.ok(page.data.notice.includes('最近吃过的店'));
    assert.ok(page.data.notice.includes('不代表实际到店'));

    const wxml = fs.readFileSync(path.join(__dirname, '../pages/nearby/index.wxml'), 'utf8');
    assert.ok(wxml.includes('最近尝试的菜') && wxml.includes('最近吃过的店') && wxml.includes('我收藏的店'));
    assert.ok(wxml.includes('wx:if="{{source === \'custom\'}}" class="custom-quick"'));
    assert.ok(!wxml.includes('importRecentFavorites') && !wxml.includes('最近常吃的店/菜'));
});

test('快捷来源为空或保存失败时给出明确提示，不覆盖也不切换', () => {
    resetFixture();
    const empty = createNearby();
    empty.replaceCustomFromSource(tap({ source: 'recentDishes' }));
    assert.ok(empty.data.notice.includes('还没有最近尝试的菜'));
    empty.replaceCustomFromSource(tap({ source: 'recentStores' }));
    assert.ok(empty.data.notice.includes('还没有最近吃过的店'));
    empty.replaceCustomFromSource(tap({ source: 'storeFavorites' }));
    assert.ok(empty.data.notice.includes('还没有收藏的店'));
    assert.equal(store.turntableSettings, undefined);
    assert.equal(session.getSource(), 'nearby');

    resetFixture();
    store.recentTriedDishes = [{ id: 'r1', name: '番茄炒蛋', chosenAt: 1 }];
    store.turntableSettings = settingsWith({
        customListItems: [{ id: 'custom_0', name: '原有候选' }],
        customItems: ['原有候选'],
        customListText: '原有候选'
    });
    const failed = createNearby();
    writeError = true;
    failed.replaceCustomFromSource(tap({ source: 'recentDishes' }));
    writeError = false;
    assert.ok(failed.data.notice.includes('生成候选失败'));
    assert.deepEqual(store.turntableSettings.customItems, ['原有候选']);
    assert.equal(session.getSource(), 'nearby');

    failed.changeSource('custom');
    assert.equal(failed.data.source, 'custom');
    const spinningPage = createNearby();
    spinningPage.ui.isSpinning = true;
    spinningPage.replaceCustomFromSource(tap({ source: 'recentDishes' }));
    assert.ok(toasts.some(item => item.title.includes('抽取中')));
});

test('门店收藏按来源与门店 ID 独立保存，不碰菜谱收藏并处理写入失败', async t => {
    resetFixture();
    store.favorites = [{ id: 'recipe_1', name: '番茄炒蛋', title: '番茄炒蛋' }];
    const setup = await setupNearby(t, makeStores(3));
    const page = setup.page;
    assert.equal(page.data.layout, 'multi');
    const beforeFavorites = JSON.stringify(store.favorites);

    page.toggleStoreFavorite(tap({ id: 'poi_1', source: 'nearby' }));
    assert.equal(store.storeFavorites.length, 1);
    assert.deepEqual(
        [store.storeFavorites[0].source, store.storeFavorites[0].storeId, store.storeFavorites[0].key],
        ['nearby', 'poi_1', 'nearby:poi_1']
    );
    assert.equal(store.storeFavorites[0].name, '示例餐厅1');
    assert.equal(JSON.stringify(store.favorites), beforeFavorites);
    assert.equal(page.data.listRows.find(item => item.id === 'poi_1').favorite, true);
    assert.equal(storeFavorites.isFavorite('nearby', 'poi_1'), true);
    assert.equal(storeFavorites.isFavorite('custom', 'poi_1'), false);
    assert.equal(storeFavorites.isFavorite({ source: 'food', id: 'food_0' }), false);

    page.toggleStoreFavorite(tap({ id: 'poi_1', source: 'nearby' }));
    assert.equal(store.storeFavorites.length, 0);
    assert.equal(JSON.stringify(store.favorites), beforeFavorites);

    writeError = true;
    page.toggleStoreFavorite(tap({ id: 'poi_2', source: 'nearby' }));
    assert.equal(store.storeFavorites.length, 0);
    assert.equal(storeFavorites.getCount(), 0);
    assert.ok(toasts.some(item => item.title.includes('收藏门店失败')));
    writeError = false;

    assert.equal(storeFavorites.addFavorite({ source: 'food', id: 'food_0', name: '火锅', latitude: 1, longitude: 1 }), false);
    assert.equal(storeFavorites.addFavorite({ source: 'custom', id: 'custom_0', name: '拉面', latitude: 1, longitude: 1 }), false);
    assert.equal(storeFavorites.addFavorite({ source: 'nearby', id: 'poi_9', name: '无坐标' }), false);

    page.chooseCandidate(tap({ id: 'poi_2' }));
    assert.equal(page.data.result.isStore, true);
    page.navigateResult();
    assert.equal(openLocations.length, 1);
    assert.ok(Math.abs(openLocations[0].latitude - 31.2002) < 1e-9);
    assert.ok(Math.abs(openLocations[0].longitude - 121.4002) < 1e-9);
    assert.equal(openLocations[0].name, LONG_NAME);
    assert.equal(page.data.showResult, false);

    page.changeSource('food');
    assert.equal(page.data.listRows[0].canFavorite, false);
    page.chooseCandidate(tap({ id: 'food_0' }));
    assert.equal(page.data.result.canFavorite, false);
    page.navigateResult();
    assert.equal(openLocations.length, 1);
});

test('选定门店记入最近吃过的店，美食类型不记录且重复选定去重', async t => {
    const setup = await setupNearby(t, makeStores(3));
    const page = setup.page;
    page.chooseCandidate(tap({ id: 'poi_1' }));
    page.chooseResult();
    assert.equal(store.recentEatenStores.length, 1);
    assert.equal(store.recentEatenStores[0].key, 'nearby:poi_1');
    assert.equal(store.recentEatenStores[0].address, '合成路 1 号');

    page.chooseCandidate(tap({ id: 'poi_2' }));
    page.chooseResult();
    assert.deepEqual(store.recentEatenStores.map(item => item.name), [LONG_NAME, '示例餐厅1']);

    page.chooseCandidate(tap({ id: 'poi_1' }));
    page.chooseResult();
    assert.deepEqual(store.recentEatenStores.map(item => item.name), ['示例餐厅1', LONG_NAME]);

    page.changeSource('food');
    page.chooseCandidate(tap({ id: 'food_0' }));
    page.chooseResult();
    assert.deepEqual(store.recentEatenStores.map(item => item.name), ['示例餐厅1', LONG_NAME]);
});

test('最近吃过的店保存失败时仍保留本次选定并明确提示', async t => {
    const setup = await setupNearby(t, makeStores(2));
    const page = setup.page;
    const originalSet = global.wx.setStorageSync;
    global.wx.setStorageSync = (key, value) => {
        if (key === 'recentEatenStores') throw new Error('quota');
        return originalSet(key, value);
    };
    try {
        page.chooseCandidate(tap({ id: 'poi_1' }));
        page.chooseResult();
    } finally {
        global.wx.setStorageSync = originalSet;
    }
    assert.equal(store.mealChoice.key, 'out:示例餐厅1');
    assert.equal(page.data.result.chosen, true);
    assert.equal(store.recentEatenStores, undefined);
    assert.ok(toasts.some(item => item.title.includes('最近吃过的店未保存')));
});

test('首页快速揭晓真实门店保留地址距离导航与独立门店收藏', async t => {
    resetFixture();
    store.favorites = [{ id: 'recipe_1', name: '番茄炒蛋', title: '番茄炒蛋' }];
    t.mock.method(locationService, 'searchNearbyRestaurants', () => Promise.resolve({
        list: makeStores(3), message: '', reason: 'ok'
    }));
    const home = createHome();
    home.switchMode(tap({ mode: 'out' }));
    await home.searchPlace({ name: '人民广场地铁站', latitude: 31.2304, longitude: 121.4737 });
    t.mock.method(Math, 'random', () => 0);
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const revealPromise = home.reveal();
    t.mock.timers.tick(800);
    await revealPromise;
    assert.equal(home.data.result.title, '示例餐厅1');
    assert.equal(home.data.result.canNavigate, true);
    assert.equal(home.data.result.meta, '100m');
    assert.ok(home.data.result.reason.includes('合成路 1 号'));
    assert.equal(home.data.favorite, false);
    const beforeRecipeFavorites = JSON.stringify(store.favorites);

    home.toggleFavorite();
    assert.equal(store.storeFavorites.length, 1);
    assert.equal(store.storeFavorites[0].key, 'nearby:poi_1');
    assert.equal(JSON.stringify(store.favorites), beforeRecipeFavorites);
    assert.equal(home.data.favorite, true);
    home.toggleFavorite();
    assert.equal(store.storeFavorites.length, 0);
    assert.equal(home.data.favorite, false);

    home.navigate();
    assert.equal(openLocations.length, 1);
    assert.equal(openLocations[0].name, '示例餐厅1');
    assert.equal(switchTabs.length, 0);
});

test('首页附近空结果回退美食类型，附近页对应显示空状态而非查询失败', async t => {
    resetFixture();
    t.mock.method(locationService, 'searchNearbyRestaurants', () => Promise.resolve({
        list: [], message: '周围未找到餐厅，请换个位置', reason: 'empty'
    }));
    const home = createHome();
    home.switchMode(tap({ mode: 'out' }));
    await home.searchPlace({ name: '滨江公园北门', latitude: 31.2409, longitude: 121.4903 });
    assert.equal(home.data.outSource, 'food');
    assert.equal(home.data.locationError, '周围未找到餐厅，请换个位置');
    assert.equal(home.data.place, '');
    assert.equal(session.getNearby().status, 'ready');
    assert.equal(session.getNearby().candidates.length, 0);
    assert.equal(session.getNearby().location.label, '滨江公园北门');

    const nearby = createNearby();
    nearby.changeSource('nearby');
    assert.equal(nearby.data.layout, 'empty');
    assert.equal(nearby.data.nearbyEmpty, true);
    assert.equal(nearby.data.emptyTitle, '附近没有找到门店');
    assert.equal(nearby.data.contextTitle, '滨江公园北门 · 2km 内');
    assert.equal(nearby.data.wheelRestaurants.length, 0);
});

test('设置页兼容新旧自定义列表，保存失败保留输入且完成按钮不误返回', async t => {
    resetFixture();
    store.turntableSettings = {
        radius: 3000,
        refreshThreshold: 4,
        historyLimit: 6,
        customListMode: true,
        customListText: '麦当劳\n沙县小吃',
        customItems: ['麦当劳', '沙县小吃'],
        extra: 'keep'
    };
    const page = createPage(settingsConfig);
    page.onLoad();
    assert.equal(page.data.radius, 3000);
    assert.equal(page.data.refreshThreshold, 4);
    assert.equal(page.data.customItemsCount, 2);
    assert.equal(page.data.pawStyle, 'orange');
    assert.equal(page.data.pawStyles.length, 6);
    assert.equal(page.data.pawAllThumbs.length, 5);
    assert.deepEqual(page.customListItems.map(item => item.id), ['custom_0', 'custom_1']);

    page.onPawStyleChange(tap({ value: 'all' }));
    assert.equal(page.data.pawStyle, 'all');
    assert.equal(store.turntableSettings.pawStyle, 'all');
    const nearbyPage = createNearby();
    assert.equal(nearbyPage.data.pawStyle, 'all');
    assert.equal(nearbyPage.data.pawIsAll, true);
    assert.equal(nearbyPage.data.pawRow.length, 5);
    assert.deepEqual(nearbyPage.data.pawRow.map(item => item.key), ['white', 'white-grey', 'orange', 'calico', 'grey']);
    assert.equal(nearbyPage.data.pawRow[2].key, 'orange');
    assert.equal(nearbyPage.data.pawRowHeight, 136);

    page.onPawStyleChange(tap({ value: 'grey' }));
    assert.equal(store.turntableSettings.pawStyle, 'grey');
    nearbyPage.onShow();
    assert.equal(nearbyPage.data.pawStyle, 'grey');
    assert.equal(nearbyPage.data.pawIsAll, false);
    assert.equal(nearbyPage.data.pawSrc, '/assets/home/paws/paw-grey.png');
    assert.equal(nearbyPage.data.pawWidth, 144);

    page.onCustomListInput({ detail: { value: '麦当劳\n沙县小吃\n新店' } });
    assert.equal(page.data.customItemsCount, 3);
    page.onRadiusChange(tap({ value: '5000' }));
    assert.equal(store.turntableSettings.radius, 5000);
    assert.equal(store.turntableSettings.extra, 'keep');
    assert.deepEqual(store.turntableSettings.customListItems.map(item => item.name), ['麦当劳', '沙县小吃', '新店']);
    assert.equal(store.turntableSettings.customListItems[0].id, 'custom_0');
    assert.equal(store.turntableSettings.customListItems[1].id, 'custom_1');

    writeError = true;
    page.onCustomListInput({ detail: { value: '保存失败也要保留\n新店' } });
    assert.equal(page.autoSaveSettings(), false);
    assert.equal(page.data.customListText, '保存失败也要保留\n新店');
    assert.ok(toasts.some(item => item.title.includes('保存失败')));
    page.goBack();
    assert.equal(backCount, 0);
    assert.equal(page.data.customListText, '保存失败也要保留\n新店');
    writeError = false;
    page.goBack();
    assert.equal(backCount, 1);
    assert.deepEqual(store.turntableSettings.customListItems.map(item => item.name), ['保存失败也要保留', '新店']);
    if (page.autoSaveTimer) clearTimeout(page.autoSaveTimer);
});

test('我的页面提供我收藏的店入口，独立页点击店名导航、取消收藏可撤销并保留空状态', () => {
    resetFixture();
    store.storeFavorites = [
        { key: 'nearby:poi_1', source: 'nearby', storeId: 'poi_1', name: '楼下拉面', address: '合成路 1 号', latitude: 31.1, longitude: 121.1, savedAt: 1000 },
        { key: 'nearby:poi_2', source: 'nearby', storeId: 'poi_2', name: '街角咖啡', address: '', latitude: 31.2, longitude: 121.2, savedAt: 2000 }
    ];
    const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../app.json'), 'utf8'));
    assert.ok(appJson.pages.includes('pages/store-favorites/index'));

    const myPage = createPage(myConfig);
    myPage.onLoad();
    myPage.onShow();
    const entry = myPage.data.menuItems.find(item => item.type === 'storeFavorites');
    assert.ok(entry, '我的页面缺少我收藏的店入口');
    assert.equal(entry.title, '我收藏的店');
    assert.equal(entry.desc, '已收藏 2 家门店');
    assert.ok(myPage.data.menuItems.findIndex(item => item.type === 'favorites') <
        myPage.data.menuItems.indexOf(entry));
    myPage.onMenuTap(tap({ type: 'storeFavorites' }));
    assert.deepEqual(navs, ['/pages/store-favorites/index']);
    const myWxml = fs.readFileSync(path.join(__dirname, '../pages/my/my.wxml'), 'utf8');
    assert.equal(myWxml.includes('我收藏的店'), false);
    const settingsWxml = fs.readFileSync(path.join(__dirname, '../pages/settings/index.wxml'), 'utf8');
    assert.equal(settingsWxml.includes('我收藏的店'), false);

    const page = createPage(storeFavoritesConfig);
    page.onLoad();
    page.onShow();
    assert.equal(page.data.totalCount, 2);
    assert.deepEqual(page.data.stores.map(item => item.name), ['街角咖啡', '楼下拉面']);
    assert.equal(page.data.stores[0].addressText, '地址未提供');
    assert.ok(page.data.stores.every(item => item.hasLocation));

    page.openStoreLocation(tap({ key: 'nearby:poi_1' }));
    assert.equal(openLocations.length, 1);
    assert.equal(openLocations[0].latitude, 31.1);
    assert.equal(openLocations[0].name, '楼下拉面');

    writeError = true;
    page.removeStoreFavorite(tap({ key: 'nearby:poi_1' }));
    writeError = false;
    assert.equal(store.storeFavorites.length, 2);
    assert.ok(toasts.some(item => item.title.includes('取消收藏失败')));

    page.removeStoreFavorite(tap({ key: 'nearby:poi_1' }));
    assert.equal(store.storeFavorites.length, 1);
    assert.deepEqual(page.data.stores.map(item => item.name), ['街角咖啡']);
    assert.ok(page.data.banner && page.data.banner.undo);
    assert.ok(page.data.banner.text.includes('已取消收藏「楼下拉面」'));

    // 撤销失败保留提示与原状态，恢复后保留原收藏时间与顺序。
    writeError = true;
    page.onUndoRemove();
    writeError = false;
    assert.equal(store.storeFavorites.length, 1);
    assert.ok(toasts.some(item => item.title.includes('恢复失败')));
    assert.ok(page.data.banner && page.data.banner.undo);
    page.onUndoRemove();
    assert.equal(store.storeFavorites.length, 2);
    assert.equal(page.data.banner, null);
    assert.deepEqual(page.data.stores.map(item => item.name), ['街角咖啡', '楼下拉面']);
    assert.equal(page.data.stores.find(item => item.key === 'nearby:poi_1').hasLocation, true);

    page.removeStoreFavorite(tap({ key: 'nearby:poi_1' }));
    page.clearBanner();
    assert.equal(page.data.banner, null);
    assert.deepEqual(page.data.stores.map(item => item.name), ['街角咖啡']);

    store.storeFavorites = [{ key: 'nearby:poi_3', source: 'nearby', storeId: 'poi_3', name: '无坐标店', address: '合成路 3 号', savedAt: 1 }];
    page.onShow();
    assert.equal(page.data.stores[0].hasLocation, false);
    page.openStoreLocation(tap({ key: 'nearby:poi_3' }));
    assert.equal(openLocations.length, 1);
    assert.ok(toasts.some(item => item.title.includes('缺少位置信息')));

    store.storeFavorites = [];
    myPage.onShow();
    assert.equal(myPage.data.menuItems.find(item => item.type === 'storeFavorites').desc, '查看收藏的门店');
    page.onShow();
    assert.equal(page.data.totalCount, 0);
    const pageWxml = fs.readFileSync(path.join(__dirname, '../pages/store-favorites/index.wxml'), 'utf8');
    assert.ok(pageWxml.includes('我收藏的店') && pageWxml.includes('还没有收藏的门店'));
    assert.ok(pageWxml.includes('<button class="store-main" data-key="{{item.key}}" bindtap="openStoreLocation">'));
    assert.ok(pageWxml.includes('class="store-card ui-card"'), '我收藏的店使用与常用入口一致的卡片式店铺行');
    assert.equal(pageWxml.includes('store-row'), false);
    const pageWxss = fs.readFileSync(path.join(__dirname, '../pages/store-favorites/index.wxss'), 'utf8');
    assert.match(pageWxss, /\.store-card\s*\{[^}]*border-radius:\s*34rpx/);
    assert.ok(pageWxml.includes('<text class="store-name">{{item.name}}</text>'));
    assert.equal(pageWxml.includes('store-btn-nav'), false, '门店收藏页不再提供独立地图导航按钮');
    assert.equal(pageWxml.includes('地图导航</button>'), false);
    assert.ok(pageWxml.includes('bindtap="removeStoreFavorite"') && pageWxml.includes('取消收藏'));
    assert.ok(pageWxml.includes('onUndoRemove') && pageWxml.includes('clearBanner'));
});

test('我的页面默认头像可见、失效头像回退默认并清理存储、选择头像持久化', async () => {
    resetFixture();
    const myWxml = fs.readFileSync(path.join(__dirname, '../pages/my/my.wxml'), 'utf8');
    const myWxss = fs.readFileSync(path.join(__dirname, '../pages/my/my.wxss'), 'utf8');
    assert.ok(myWxml.includes('binderror="onAvatarError"'));
    assert.ok(myWxss.includes('.avatar { width: 112rpx; height: 112rpx;'));

    // 无存储资料时显示默认头像
    const page = createPage(myConfig);
    page.onLoad();
    assert.equal(page.data.userInfo.avatarUrl, '/assets/home/logo.png');

    // 选中头像先显示临时路径，保存成功后改为持久化路径并写入资料
    page.onChooseAvatar({ detail: { avatarUrl: 'wxfile://tmp_avatar_1.jpg' } });
    assert.equal(page.data.userInfo.avatarUrl, 'wxfile://tmp_avatar_1.jpg');
    await flush();
    const savedPath = page.data.userInfo.avatarUrl;
    assert.equal(savedPath, 'wxfile://usr/avatar_1.jpg');
    assert.equal(store.userInfo.avatarUrl, savedPath);

    // 更换头像后清理旧文件，新路径生效
    page.onChooseAvatar({ detail: { avatarUrl: 'wxfile://tmp_avatar_2.jpg' } });
    await flush();
    const secondPath = page.data.userInfo.avatarUrl;
    assert.equal(secondPath, 'wxfile://usr/avatar_2.jpg');
    assert.equal(avatarFiles.has(savedPath), false);
    assert.equal(avatarFiles.has(secondPath), true);
    assert.equal(store.userInfo.avatarUrl, secondPath);

    // 存储头像加载失败时回退默认头像并写回存储，默认头像自身失败不重复触发
    const stalePage = createPage(myConfig);
    stalePage.onLoad();
    assert.equal(stalePage.data.userInfo.avatarUrl, secondPath);
    stalePage.onAvatarError();
    assert.equal(stalePage.data.userInfo.avatarUrl, '/assets/home/logo.png');
    assert.equal(store.userInfo.avatarUrl, '/assets/home/logo.png');
    const snapshot = JSON.stringify(store.userInfo);
    stalePage.onAvatarError();
    assert.equal(JSON.stringify(store.userInfo), snapshot);

    // 文件保存失败时保留本次会话显示并提示，不误报已持久化
    store.userInfo = { avatarUrl: '/assets/home/logo.png', nickName: '测试' };
    avatarSaveError = true;
    const failPage = createPage(myConfig);
    failPage.onLoad();
    toasts.length = 0;
    failPage.onChooseAvatar({ detail: { avatarUrl: 'wxfile://tmp_avatar_3.jpg' } });
    await flush();
    assert.equal(failPage.data.userInfo.avatarUrl, 'wxfile://tmp_avatar_3.jpg');
    assert.equal(store.userInfo.avatarUrl, 'wxfile://tmp_avatar_3.jpg');
    assert.ok(toasts.some(item => String(item.title).includes('仅本次生效')));
});
