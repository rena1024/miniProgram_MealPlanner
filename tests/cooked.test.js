const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const store = {};
let writeError = false;

global.wx = {
    getStorageSync(key) {
        return store[key];
    },
    setStorageSync(key, value) {
        if (writeError) throw new Error('write failed');
        store[key] = JSON.parse(JSON.stringify(value));
    }
};

const localRecipes = require('../services/local_recipes');
const cooked = require('../services/cooked');

function reset() {
    Object.keys(store).forEach(key => { delete store[key]; });
    cooked.items = [];
    writeError = false;
}

function distinctRecipes() {
    const list = [];
    const seen = new Set();
    localRecipes.forEach(item => {
        if (seen.has(item.name)) return;
        seen.add(item.name);
        list.push(item);
    });
    return list;
}

test('成品照 touchCooked 不累加次数，首页重复 addCooked 累加次数', () => {
    reset();
    const [first, second] = distinctRecipes();

    assert.equal(cooked.touchCooked(first), true);
    assert.equal(cooked.getItems().length, 1);
    assert.equal(cooked.getItems()[0].count, 1);
    assert.equal(cooked.getItems()[0].name, first.name);
    assert.deepEqual(
        cooked.getItems()[0].tags,
        [first.category, first.cuisine].filter((tag, index, list) => tag && list.indexOf(tag) === index)
    );
    assert.equal(cooked.isCooked(first.id), true);

    // 更换成品照只刷新最近时间，次数保持 1。
    assert.equal(cooked.touchCooked(first), true);
    assert.equal(cooked.getItems().length, 1);
    assert.equal(cooked.getItems()[0].count, 1);

    assert.equal(cooked.addCooked({ id: second.id, name: second.title, title: second.title, tags: ['家常'] }), true);
    assert.equal(cooked.addCooked({ id: second.id, name: second.title, title: second.title }), true);
    assert.equal(cooked.getItems().find(item => item.id === second.id).count, 2);

    writeError = true;
    assert.equal(cooked.touchCooked(first), false);
    assert.equal(cooked.getItems().find(item => item.id === first.id).count, 1);
    writeError = false;
});

test('升级后回填旧最近尝试菜谱与成品照：去重、保留已有记录、跳过无法解析的菜谱', () => {
    reset();
    const [existing, recent, photo] = distinctRecipes();
    store.cooked = [{
        id: existing.id,
        name: existing.name,
        title: existing.title,
        tags: [],
        cookedAt: 100,
        count: 3
    }];
    store.recentTriedDishes = [
        { id: recent.id, name: recent.name, chosenAt: 1000 },
        { name: photo.name, chosenAt: 1200 }
    ];
    store.dishPhotos = {
        [existing.id]: { path: 'wxfile://usr/a.jpg', savedAt: 2000 },
        [photo.id]: { path: 'wxfile://usr/b.jpg', savedAt: 1500 },
        'user/deleted-recipe': { path: 'wxfile://usr/c.jpg', savedAt: 1500 }
    };

    assert.equal(cooked.loadFromStorage(), true);
    const items = cooked.getItems();
    assert.equal(items.length, 3);
    const kept = items.find(item => item.id === existing.id);
    assert.equal(kept.cookedAt, 100);
    assert.equal(kept.count, 3);
    const recentItem = items.find(item => item.id === recent.id);
    assert.ok(recentItem);
    assert.equal(recentItem.cookedAt, 1000);
    assert.equal(recentItem.count, 1);
    // 同一道菜同时出现在最近尝试与成品照中只保留一行，取较新的成品照时间。
    const photoItems = items.filter(item => item.id === photo.id);
    assert.equal(photoItems.length, 1);
    assert.equal(photoItems[0].cookedAt, 1500);
    assert.equal(photoItems[0].count, 1);
    assert.equal(items.some(item => item.id === 'user/deleted-recipe'), false);
    assert.equal(store.cookedBackfillV1, true);

    // 用户删除后再次启动不会从旧来源补回。
    assert.equal(cooked.removeCooked(recent.id), true);
    assert.equal(cooked.loadFromStorage(), true);
    assert.equal(cooked.getItems().some(item => item.id === recent.id), false);
});

test('回填遇损坏数据或写入失败时保留原数据并可下次重试', () => {
    reset();
    const [recipe] = distinctRecipes();
    store.cooked = 'bad';
    store.recentTriedDishes = [{ id: recipe.id, name: recipe.name, chosenAt: 100 }];
    assert.equal(cooked.loadFromStorage(), false);
    assert.equal(store.cooked, 'bad');
    assert.equal(store.cookedBackfillV1, undefined);

    reset();
    store.recentTriedDishes = [{ id: recipe.id, name: recipe.name, chosenAt: 100 }];
    writeError = true;
    assert.equal(cooked.loadFromStorage(), true);
    assert.equal(cooked.getItems().length, 0);
    assert.equal(store.cooked, undefined);
    assert.equal(store.cookedBackfillV1, undefined);
    writeError = false;
    assert.equal(cooked.loadFromStorage(), true);
    assert.equal(cooked.getItems().length, 1);
    assert.equal(cooked.getItems()[0].id, recipe.id);
    assert.equal(store.cookedBackfillV1, true);
});

test('做过的菜把菜谱类型放在菜名后，次数与最近时间同一行展示', () => {
    reset();
    const [recipe] = distinctRecipes();
    const tags = [recipe.category, recipe.cuisine].filter(Boolean);
    cooked.items = [{
        id: recipe.id,
        name: recipe.name,
        title: recipe.name,
        tags,
        cookedAt: Date.now(),
        count: 2
    }];
    let config;
    global.Page = definition => { config = definition; };
    delete require.cache[require.resolve('../pages/cooked/cooked')];
    require('../pages/cooked/cooked');
    const page = {
        ...config,
        data: JSON.parse(JSON.stringify(config.data)),
        setData(patch) { Object.assign(this.data, patch); }
    };
    page.onShow();
    assert.equal(page.data.cooked[0].tagsText, tags.join('·'));

    const wxml = fs.readFileSync(path.join(__dirname, '../pages/cooked/cooked.wxml'), 'utf8');
    const wxss = fs.readFileSync(path.join(__dirname, '../pages/cooked/cooked.wxss'), 'utf8');
    const order = ['recipe-line', 'recipe-name', 'recipe-type', 'recipe-meta'].map(key => wxml.indexOf(key));
    assert.ok(order.every(index => index >= 0));
    assert.ok(order[0] < order[1] && order[1] < order[2] && order[2] < order[3]);
    assert.equal(wxml.includes('recipe-tags'), false);
    assert.ok(wxml.includes('做过{{item.count || 1}}次'));
    assert.ok(wxml.includes('{{utils.formatDate(item.cookedAt)}}'));
    assert.match(wxss, /\.recipe-line\s*\{[^}]*display:\s*flex/);
    assert.match(wxss, /\.recipe-line\s*\{[^}]*flex-wrap:\s*wrap/);
    assert.match(wxss, /\.recipe-meta\s*\{[^}]*white-space:\s*nowrap/);
});
