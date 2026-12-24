const test = require('node:test');
const assert = require('node:assert/strict');

let storage = {};
let writeError = false;
let readError = false;

global.wx = {
    getStorageSync(key) {
        if (readError) throw new Error('read failed');
        return storage[key];
    },
    setStorageSync(key, value) {
        if (writeError) throw new Error('write failed');
        storage[key] = value;
    }
};

const recentChoices = require('../services/recent-choices');

test.beforeEach(() => {
    storage = {};
    writeError = false;
    readError = false;
});

test('最近尝试的菜按选定时间倒序去重，并限制最多保留条数', () => {
    const originalNow = Date.now;
    let now = 1000;
    Date.now = () => now++;
    try {
        assert.equal(recentChoices.recordTriedDish({ id: 'r1', name: '番茄炒蛋' }), true);
        assert.equal(recentChoices.recordTriedDish({ id: 'r2', title: ' 红烧肉 ' }), true);
        assert.equal(recentChoices.recordTriedDish({ id: 'r1', name: '番茄炒蛋' }), true);
        const dishes = recentChoices.getTriedDishes();
        assert.deepEqual(dishes.map(item => item.name), ['番茄炒蛋', '红烧肉']);
        assert.equal(dishes[0].id, 'r1');
        assert.ok(dishes[0].chosenAt > dishes[1].chosenAt);

        for (let i = 0; i < 25; i++) recentChoices.recordTriedDish({ name: '菜' + i });
        const limited = recentChoices.getTriedDishes();
        assert.equal(limited.length, recentChoices.MAX_ITEMS);
        assert.equal(limited[0].name, '菜24');
        assert.equal(limited[limited.length - 1].name, '菜5');
    } finally {
        Date.now = originalNow;
    }
});

test('最近吃过的店只记录真实附近门店，按来源与门店 ID 去重', () => {
    assert.equal(recentChoices.recordEatenStore({ source: 'food', id: 'food_0', name: '火锅', latitude: 31, longitude: 121 }), false);
    assert.equal(recentChoices.recordEatenStore({ source: 'custom', id: 'custom_0', name: '拉面', latitude: 31, longitude: 121 }), false);
    assert.equal(recentChoices.recordEatenStore({ source: 'nearby', id: 'poi_1', name: '无坐标' }), false);
    assert.equal(storage.recentEatenStores, undefined);

    assert.equal(recentChoices.recordEatenStore({
        source: 'nearby', id: 'poi_1', name: '楼下拉面', address: '合成路 1 号', latitude: 31.1, longitude: 121.1
    }), true);
    assert.equal(recentChoices.recordEatenStore({
        source: 'nearby', id: 'poi_2', name: '街角咖啡', address: '合成路 2 号', latitude: 31.2, longitude: 121.2
    }), true);
    assert.equal(recentChoices.recordEatenStore({
        source: 'nearby', id: 'poi_1', name: '楼下拉面', address: '合成路 1 号', latitude: 31.1, longitude: 121.1
    }), true);
    const stores = recentChoices.getEatenStores();
    assert.deepEqual(stores.map(item => item.key), ['nearby:poi_1', 'nearby:poi_2']);
    assert.equal(stores[0].address, '合成路 1 号');
    assert.equal(stores[0].latitude, 31.1);
    assert.equal(stores[0].source, 'nearby');
});

test('近期选择读取异常或保存失败时安全降级', () => {
    storage.recentTriedDishes = { bad: true };
    storage.recentEatenStores = [{ source: 'nearby', id: 'poi_1', name: '楼下拉面', latitude: 31, longitude: 121 }];
    assert.deepEqual(recentChoices.getTriedDishes(), []);
    const stores = recentChoices.getEatenStores();
    assert.equal(stores.length, 1);
    assert.equal(stores[0].key, 'nearby:poi_1');

    readError = true;
    assert.deepEqual(recentChoices.getTriedDishes(), []);
    assert.deepEqual(recentChoices.getEatenStores(), []);
    readError = false;

    writeError = true;
    assert.equal(recentChoices.recordTriedDish({ name: '番茄炒蛋' }), false);
    assert.equal(recentChoices.recordEatenStore({ source: 'nearby', id: 'poi_1', name: '楼下拉面', latitude: 31, longitude: 121 }), false);
});
