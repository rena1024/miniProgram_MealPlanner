const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let store = {};
let files = new Map();
let fileSeq = 0;
let writeError = false;
let saveFileError = false;
let toasts = [];
let modals = [];
let modalResponses = [];
let chooseMediaImpl = null;
let loadingCount = 0;

global.wx = {
    getStorageSync(key) {
        return store[key];
    },
    setStorageSync(key, value) {
        if (writeError) throw new Error('write failed');
        store[key] = value;
    },
    showToast(options) {
        toasts.push(options);
    },
    showModal(options) {
        modals.push(options);
        const response = modalResponses.shift() || { confirm: true, cancel: false };
        if (options && typeof options.success === 'function') options.success(response);
    },
    showLoading() {
        loadingCount += 1;
    },
    hideLoading() {
        loadingCount -= 1;
    },
    chooseMedia(options) {
        if (chooseMediaImpl) chooseMediaImpl(options);
        else if (options && options.fail) options.fail({ errMsg: 'chooseMedia:fail cancel' });
    },
    getFileSystemManager() {
        return {
            saveFile({ tempFilePath, success, fail }) {
                if (saveFileError) {
                    if (fail) fail({ errMsg: 'saveFile:fail' });
                    return;
                }
                const savedFilePath = 'wxfile://usr/dish_' + (++fileSeq) + '.jpg';
                files.set(savedFilePath, tempFilePath);
                if (success) success({ savedFilePath });
            },
            access({ path: filePath, success, fail }) {
                if (files.has(filePath)) {
                    if (success) success({});
                } else if (fail) {
                    fail({ errMsg: 'access:fail no such file or directory' });
                }
            },
            unlink({ filePath, success, fail }) {
                if (files.delete(filePath)) {
                    if (success) success({});
                } else if (fail) {
                    fail({ errMsg: 'unlink:fail' });
                }
            }
        };
    },
    setNavigationBarTitle() {},
    navigateBack() {},
    navigateTo() {},
    pageScrollTo() {}
};

const localRecipes = require('../services/local_recipes');
const dishPhotos = require('../services/dish-photos');
const inventory = require('../services/inventory');
const shoppingList = require('../services/shopping-list');
const cooked = require('../services/cooked');

let detailConfig;
global.Page = definition => {
    detailConfig = definition;
};
require('../pages/recipe-detail/index');

function resetFixture() {
    store = {};
    files = new Map();
    fileSeq = 0;
    writeError = false;
    saveFileError = false;
    toasts = [];
    modals = [];
    modalResponses = [];
    chooseMediaImpl = null;
    loadingCount = 0;
    dishPhotos.photos = {};
    inventory.items = [];
    shoppingList.items = [];
    cooked.items = [];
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

async function flush() {
    await Promise.resolve();
    await new Promise(resolve => setImmediate(resolve));
}

function pickReturns(tempFilePath) {
    chooseMediaImpl = options => {
        if (tempFilePath) options.success({ tempFiles: [{ tempFilePath }] });
        else options.fail({ errMsg: 'chooseMedia:fail cancel' });
    };
}

test('成品照服务按菜谱保存单张照片，替换与删除时清理旧文件', async () => {
    resetFixture();
    const soup = localRecipes.find(recipe => recipe.name === '紫菜蛋花汤') || localRecipes[0];
    const fish = localRecipes.find(recipe => recipe.name === '清蒸鲈鱼') || localRecipes[1];

    const first = await dishPhotos.savePhoto(soup.id, 'wxfile://tmp/a.jpg');
    assert.equal(first.ok, true);
    assert.equal(dishPhotos.getPhoto(soup.id).path, first.photo.path);
    assert.equal(files.get(first.photo.path), 'wxfile://tmp/a.jpg');
    assert.equal(store.dishPhotos[soup.id].path, first.photo.path);

    const fishSave = await dishPhotos.savePhoto(fish.id, 'wxfile://tmp/b.jpg');
    assert.equal(fishSave.ok, true);
    assert.equal(dishPhotos.getPhoto(soup.id).path, first.photo.path);
    assert.notEqual(dishPhotos.getPhoto(fish.id).path, first.photo.path);

    const replaced = await dishPhotos.savePhoto(soup.id, 'wxfile://tmp/c.jpg');
    assert.equal(replaced.ok, true);
    assert.notEqual(replaced.photo.path, first.photo.path);
    assert.equal(files.has(first.photo.path), false);
    assert.equal(files.has(replaced.photo.path), true);
    assert.equal(dishPhotos.getPhoto(soup.id).path, replaced.photo.path);

    const deleted = await dishPhotos.deletePhoto(fish.id);
    assert.equal(deleted.ok, true);
    assert.equal(dishPhotos.getPhoto(fish.id), null);
    assert.equal(files.has(fishSave.photo.path), false);
    assert.equal(dishPhotos.getPhoto(soup.id).path, replaced.photo.path);
    assert.equal(files.has(replaced.photo.path), true);
});

test('成品照服务写入失败保留原状态并清理未生效的新文件', async () => {
    resetFixture();
    const recipe = localRecipes[0];
    const first = await dishPhotos.savePhoto(recipe.id, 'wxfile://tmp/first.jpg');
    assert.equal(first.ok, true);

    writeError = true;
    const replaced = await dishPhotos.savePhoto(recipe.id, 'wxfile://tmp/second.jpg');
    writeError = false;
    assert.equal(replaced.ok, false);
    assert.equal(dishPhotos.getPhoto(recipe.id).path, first.photo.path);
    assert.equal(store.dishPhotos[recipe.id].path, first.photo.path);
    assert.equal(files.has(first.photo.path), true);
    assert.equal(files.size, 1);

    writeError = true;
    const failedDelete = await dishPhotos.deletePhoto(recipe.id);
    writeError = false;
    assert.equal(failedDelete.ok, false);
    assert.equal(dishPhotos.getPhoto(recipe.id).path, first.photo.path);
    assert.equal(files.has(first.photo.path), true);

    const other = localRecipes[1];
    writeError = true;
    const failedNew = await dishPhotos.savePhoto(other.id, 'wxfile://tmp/new.jpg');
    writeError = false;
    assert.equal(failedNew.ok, false);
    assert.equal(dishPhotos.getPhoto(other.id), null);
    assert.equal(files.size, 1);

    saveFileError = true;
    const fileFail = await dishPhotos.savePhoto(other.id, 'wxfile://tmp/new.jpg');
    saveFileError = false;
    assert.equal(fileFail.ok, false);
    assert.equal(dishPhotos.getPhoto(other.id), null);
    assert.equal(files.size, 1);
});

test('成品照服务识别丢失文件并清理无效索引，忽略损坏数据', async () => {
    resetFixture();
    const recipe = localRecipes[0];
    assert.deepEqual(await dishPhotos.checkPhoto(recipe.id), { status: 'none' });

    const saved = await dishPhotos.savePhoto(recipe.id, 'wxfile://tmp/a.jpg');
    assert.equal((await dishPhotos.checkPhoto(recipe.id)).status, 'ok');

    files.delete(saved.photo.path);
    const missing = await dishPhotos.checkPhoto(recipe.id);
    assert.equal(missing.status, 'missing');
    assert.equal(missing.cleaned, true);
    assert.equal(dishPhotos.getPhoto(recipe.id), null);
    assert.equal(store.dishPhotos[recipe.id], undefined);
    assert.equal((await dishPhotos.checkPhoto(recipe.id)).status, 'none');

    const savedAgain = await dishPhotos.savePhoto(recipe.id, 'wxfile://tmp/b.jpg');
    files.delete(savedAgain.photo.path);
    writeError = true;
    const missingNotCleaned = await dishPhotos.checkPhoto(recipe.id);
    writeError = false;
    assert.equal(missingNotCleaned.status, 'missing');
    assert.equal(missingNotCleaned.cleaned, false);
    assert.ok(dishPhotos.getPhoto(recipe.id));

    store.dishPhotos = ['bad'];
    assert.equal(dishPhotos.loadFromStorage(), false);
    assert.equal(dishPhotos.getPhoto(recipe.id), null);

    store.dishPhotos = {
        [recipe.id]: { path: '' },
        valid: { path: 'wxfile://usr/x.jpg', savedAt: '5' }
    };
    assert.equal(dishPhotos.loadFromStorage(), true);
    assert.equal(dishPhotos.getPhoto(recipe.id), null);
    assert.deepEqual(dishPhotos.getPhoto('valid'), { path: 'wxfile://usr/x.jpg', savedAt: 5 });
});

test('详情页默认显示分类插画，可上传、更换并确认删除成品照', async () => {
    resetFixture();
    const recipe = localRecipes.find(item => item.name === '清蒸鲈鱼');
    const page = createPage(detailConfig);
    pickReturns(null);
    await page.onLoad({ id: recipe.id });
    await flush();
    assert.equal(page.data.loading, false);
    assert.equal(page.data.photo, null);
    assert.equal(page.data.recipeText.art, '🦐');

    pickReturns('wxfile://tmp/one.jpg');
    await page.onChoosePhoto();
    assert.equal(page.data.photoSaving, false);
    assert.ok(page.data.photo && page.data.photo.path);
    assert.equal(files.get(page.data.photo.path), 'wxfile://tmp/one.jpg');
    assert.equal(modals.length, 0);
    assert.equal(toasts[toasts.length - 1].title, '成品照已保存，仅保存在本机');
    // 上传成品照算做过；记录包含菜谱名称与次数 1。
    assert.equal(cooked.getItems().length, 1);
    assert.equal(cooked.isCooked(recipe.id), true);
    assert.equal(cooked.getItems()[0].count, 1);

    const oldPath = page.data.photo.path;
    modalResponses.push({ confirm: false, cancel: true });
    pickReturns('wxfile://tmp/two.jpg');
    await page.onChoosePhoto();
    assert.equal(modals.length, 1);
    assert.equal(modals[0].title, '更换成品照？');
    assert.equal(page.data.photo.path, oldPath);
    assert.equal(files.has(oldPath), true);

    pickReturns('wxfile://tmp/three.jpg');
    await page.onChoosePhoto();
    await flush();
    assert.equal(modals.length, 2);
    assert.notEqual(page.data.photo.path, oldPath);
    assert.equal(files.has(oldPath), false);
    assert.equal(toasts[toasts.length - 1].title, '成品照已更换，仅保存在本机');
    // 更换成品照不新增做过的次数。
    assert.equal(cooked.getItems().length, 1);
    assert.equal(cooked.getItems()[0].count, 1);

    const currentPath = page.data.photo.path;
    modalResponses.push({ confirm: false, cancel: true });
    page.onDeletePhoto();
    assert.equal(modals.length, 3);
    assert.equal(modals[2].title, '删除成品照？');
    assert.equal(page.data.photo.path, currentPath);

    modalResponses.push({ confirm: true, cancel: false });
    page.onDeletePhoto();
    await flush();
    assert.equal(page.data.photo, null);
    assert.equal(dishPhotos.getPhoto(recipe.id), null);
    assert.equal(files.has(currentPath), false);
    assert.equal(toasts[toasts.length - 1].title, '已删除成品照，恢复默认插画');
    // 删除成品照后保留做过记录。
    assert.equal(cooked.isCooked(recipe.id), true);
});

test('详情页选图取消与权限拒绝保留原状态，保存失败可重试', async () => {
    resetFixture();
    const recipe = localRecipes.find(item => item.name === '清蒸鲈鱼');
    const page = createPage(detailConfig);
    await page.onLoad({ id: recipe.id });
    await flush();

    chooseMediaImpl = options => options.fail({ errMsg: 'chooseMedia:fail cancel' });
    await page.onChoosePhoto();
    assert.equal(page.data.photo, null);
    assert.equal(page.data.photoBanner, null);

    chooseMediaImpl = options => options.fail({ errMsg: 'chooseMedia:fail auth deny' });
    await page.onChoosePhoto();
    assert.equal(page.data.photo, null);
    assert.equal(page.data.photoBanner.type, 'error');
    assert.match(page.data.photoBanner.text, /未获得相册权限/);
    assert.match(page.data.photoBanner.text, /当前显示保持不变/);
    page.dismissPhotoBanner();
    assert.equal(page.data.photoBanner, null);

    pickReturns('wxfile://tmp/retry.jpg');
    writeError = true;
    await page.onChoosePhoto();
    writeError = false;
    assert.equal(page.data.photo, null);
    assert.equal(page.data.photoSaving, false);
    assert.equal(page.data.photoBanner.type, 'error');
    assert.equal(page.data.photoBanner.retry, true);
    assert.equal(files.size, 0);
    assert.equal(loadingCount, 0);

    page.onRetryPhotoSave();
    await flush();
    assert.ok(page.data.photo);
    assert.equal(page.data.photoBanner, null);
    assert.equal(files.size, 1);
    assert.equal(toasts[toasts.length - 1].title, '成品照已保存，仅保存在本机');

    const existingPath = page.data.photo.path;
    chooseMediaImpl = options => options.fail({ errMsg: 'chooseMedia:fail auth deny' });
    await page.onChoosePhoto();
    assert.equal(page.data.photo.path, existingPath);
    assert.match(page.data.photoBanner.text, /无法选择新的成品照/);
    assert.equal(page.data.photoBanner.retry, false);
    page.dismissPhotoBanner();

    pickReturns('wxfile://tmp/replace-fail.jpg');
    writeError = true;
    await page.onChoosePhoto();
    await flush();
    writeError = false;
    assert.equal(page.data.photo.path, existingPath);
    assert.equal(page.data.photoBanner.retry, true);
    assert.equal(files.has(existingPath), true);

    page.onRetryPhotoSave();
    await flush();
    assert.notEqual(page.data.photo.path, existingPath);
    assert.equal(files.has(existingPath), false);
    assert.equal(page.data.photoBanner, null);
    assert.equal(toasts[toasts.length - 1].title, '成品照已更换，仅保存在本机');
});

test('详情页照片文件丢失回退默认插画，做饭完成卡片可上传成品照', async () => {
    resetFixture();
    const recipe = localRecipes.find(item => item.name === '清蒸鲈鱼');
    const saved = await dishPhotos.savePhoto(recipe.id, 'wxfile://tmp/lost.jpg');
    files.delete(saved.photo.path);

    const page = createPage(detailConfig);
    await page.onLoad({ id: recipe.id });
    await flush();
    assert.equal(page.data.photo, null);
    assert.equal(dishPhotos.getPhoto(recipe.id), null);
    assert.equal(store.dishPhotos[recipe.id], undefined);
    assert.equal(page.data.photoBanner.type, 'info');
    assert.match(page.data.photoBanner.text, /成品照文件已不存在/);
    assert.match(page.data.photoBanner.text, /默认分类插画/);
    assert.ok(page.data.photoBanner.text.includes(page.data.recipeText.art));
    page.dismissPhotoBanner();

    page.startCooking();
    while (!page.data.cookingFinished) page.nextCookingStep();
    assert.equal(page.data.cookingFinished, true);
    assert.equal(page.data.photo, null);

    pickReturns('wxfile://tmp/finish.jpg');
    await page.onChoosePhoto();
    assert.ok(page.data.photo && page.data.photo.path);
    assert.equal(files.get(page.data.photo.path), 'wxfile://tmp/finish.jpg');
    assert.equal(cooked.getItems().length, 1);
    assert.equal(cooked.isCooked(recipe.id), true);
    page.exitCooking();
    assert.equal(page.data.cookingActive, false);
    assert.equal(page.data.photo.path, files.keys().next().value);

    const wxml = fs.readFileSync(path.join(__dirname, '../pages/recipe-detail/index.wxml'), 'utf8');
    ['默认插画', '上传成品照', '我的成品照', '更换', '删除', 'finish-strip', '重试保存'].forEach(text => {
        assert.ok(wxml.includes(text), `missing ${text}`);
    });
});

test('成品照保存成功但做过记录写入失败时提示且不阻断', async () => {
    resetFixture();
    const recipe = localRecipes.find(item => item.name === '紫菜蛋花汤') || localRecipes[0];
    const page = createPage(detailConfig);
    await page.onLoad({ id: recipe.id });
    await flush();

    const originalSet = global.wx.setStorageSync;
    global.wx.setStorageSync = (key, value) => {
        if (key === 'cooked') throw new Error('cooked quota');
        return originalSet(key, value);
    };
    pickReturns('wxfile://tmp/cooked-fail.jpg');
    await page.onChoosePhoto();
    global.wx.setStorageSync = originalSet;

    assert.ok(page.data.photo && page.data.photo.path);
    assert.equal(page.data.photoSaving, false);
    assert.ok(dishPhotos.getPhoto(recipe.id));
    assert.equal(cooked.getItems().length, 0);
    assert.ok(toasts[toasts.length - 1].title.includes('做过记录未保存'));
});
