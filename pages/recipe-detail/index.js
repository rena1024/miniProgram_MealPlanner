// pages/recipe-detail/index.js
const { analyzeStock, normalize } = require('../../services/ingredient-match');
const recipeService = require('../../services/recipes');
const recipeContent = require('../../services/recipe-content');
const inventoryService = require('../../services/inventory');
const shoppingListService = require('../../services/shopping-list');
const favoritesService = require('../../services/favorites');
const dishPhotosService = require('../../services/dish-photos');
const cookedService = require('../../services/cooked');

const PROGRESS_KEY = 'cookingProgress';

function readProgressMap() {
    try {
        const data = wx.getStorageSync(PROGRESS_KEY);
        return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (err) {
        console.warn('做饭进度读取失败', err && (err.message || err.errMsg));
        return {};
    }
}

function writeProgressMap(map) {
    try {
        wx.setStorageSync(PROGRESS_KEY, map);
        return true;
    } catch (err) {
        console.warn('做饭进度保存失败', err && (err.message || err.errMsg));
        return false;
    }
}

function toast(title) {
    wx.showToast({ title, icon: 'none' });
}

function classifyItem(item, stock, issues) {
    // 菜谱本身没有明确用量（公式、范围、按份数/人数、未标明等）统一归入还缺，不再由菜谱提示占满需确认列表。
    if (item.confirmReason) return { kind: 'missing', reason: '' };
    const key = normalize(item.name);
    const stockItem = stock.get(key);
    if (stockItem) {
        // 只记有无：库存有食材但未记录数量，放到需确认列表。
        if (stockItem.presence) return { kind: 'confirm', reason: '库存数量未记录' };
        let reason = '';
        if (stockItem.daysLeft === 0) reason = '今天到期';
        else if (stockItem.daysLeft === 1) reason = '明天到期';
        else if (stockItem.daysLeft <= 3) reason = stockItem.daysLeft + '天后到期';
        return { kind: 'have', reason };
    }
    const issue = issues.get(key);
    if (issue === 'unknownDate') return { kind: 'confirm', reason: '库存日期待确认' };
    if (issue === 'unknownQuantity') return { kind: 'confirm', reason: '库存数量未知' };
    return { kind: 'missing', reason: '' };
}

Page({
    data: {
        loading: true,
        recipe: null,
        isUserRecipe: false,
        recipeText: { title: '', time: '', servings: '', note: '', tags: [], art: '🍲' },
        isFavorite: false,
        banner: null,
        modal: null,
        haveItems: [],
        missingItems: [],
        confirmItems: [],
        amountNote: '',
        addCount: 0,
        canStart: false,
        hasSteps: false,
        stepsCount: 0,
        steps: [],
        stepVersions: [],
        currentVersionId: '',
        optionalStepGroups: [],
        isInstant: false,
        savedStep: 0,
        primaryType: '',
        primaryLabel: '',
        footerNote: '',
        cookingActive: false,
        cookingFinished: false,
        cookingIndex: 0,
        cookingTotal: 0,
        cookingStepNumber: 1,
        cookingStep: '',
        cookingStageTitle: '',
        cookingVersionTitle: '',
        cookingDots: [],
        photo: null,
        photoSaving: false,
        photoBanner: null
    },

    async onLoad(options) {
        this.unloaded = false;
        this.pendingPhotoPath = '';
        this.photoSeq = 0;
        this.query = {
            id: options && options.id ? decodeURIComponent(options.id) : '',
            name: options && options.name ? decodeURIComponent(options.name) : ''
        };
        this.missingSelected = {};
        this.confirmChoices = {};
        this.manualHave = {};
        this.progressMap = readProgressMap();
        if (!this.query.id && !this.query.name) {
            toast('菜谱信息缺失');
            this.setData({ loading: false });
            return;
        }
        const result = recipeService.resolveRecipe(this.query);
        if (result.status !== 'found') {
            this.setData({ loading: false });
            const deletedUserRecipe = result.status === 'notFound' && this.query.id.startsWith('user/');
            wx.showModal({
                title: '🐱',
                content: deletedUserRecipe
                    ? '这道本地菜谱已删除，无法再打开做法。'
                    : (result.status === 'ambiguous' ? '存在多道同名菜谱，无法唯一匹配，请返回重新选择。' : '喵呜～这道菜本喵还不会做呢～'),
                showCancel: false,
                confirmText: '好的',
                success: () => wx.navigateBack()
            });
            return;
        }
        this.recipe = result.recipe;
        const stepContent = this.buildStepContent();
        const optionalStepGroups = recipeContent.optionalGroupsFor(this.recipe).map(group => ({
            id: group.id,
            title: group.title,
            steps: group.steps.map((step, index) => ({
                id: index,
                index: index + 1,
                text: step.text
            }))
        }));
        this.setData({
            loading: false,
            isUserRecipe: !!(this.recipe.raw && this.recipe.raw.source && this.recipe.raw.source.origin === 'user')
                || (typeof this.recipe.id === 'string' && this.recipe.id.startsWith('user/')),
            recipeText: {
                title: this.recipe.title,
                time: recipeContent.formatTime(this.recipe),
                servings: recipeContent.servingsText(this.recipe),
                note: this.recipe.note || '',
                tags: this.recipe.tags || [],
                art: recipeContent.artFor(this.recipe)
            },
            stepsCount: stepContent.stepsCount,
            hasSteps: stepContent.stepsCount > 0,
            steps: stepContent.steps,
            stepVersions: stepContent.stepVersions,
            currentVersionId: stepContent.currentVersionId,
            optionalStepGroups,
            isInstant: recipeContent.isInstant(this.recipe)
        });
        this.refreshMeta();
        this.refreshView();
        await this.refreshPhoto();
    },

    onShow() {
        if (!this.recipe || this.data.loading) return;
        this.progressMap = readProgressMap();
        this.refreshMeta();
        this.refreshView();
        this.refreshPhoto();
    },

    onUnload() {
        this.unloaded = true;
        if (this.data.cookingActive && !this.data.cookingFinished && this.recipe && this.data.cookingIndex > 0) {
            this.saveProgress(this.data.cookingIndex);
        }
    },

    async refreshPhoto() {
        if (!this.recipe) return;
        const recipeId = this.recipe.id;
        const seq = (this.photoSeq || 0) + 1;
        this.photoSeq = seq;
        const result = await dishPhotosService.checkPhoto(recipeId);
        if (this.unloaded || seq !== this.photoSeq || !this.recipe || this.recipe.id !== recipeId) return;
        if (result.status === 'ok') {
            this.setData({ photo: result.photo });
            return;
        }
        if (result.status === 'missing') {
            const art = this.data.recipeText.art;
            const text = result.cleaned === false
                ? `成品照文件已不存在（可能被系统清理），已回退为默认分类插画 ${art}；下次打开时会再次检查。`
                : `成品照文件已不存在（可能被系统清理），已回退为默认分类插画 ${art}。`;
            this.setData({
                photo: null,
                photoBanner: { type: 'info', text, retry: false }
            });
            return;
        }
        this.setData({ photo: null });
    },

    async onChoosePhoto() {
        if (!this.recipe || this.data.photoSaving || this.choosingPhoto) return;
        const hadPhoto = Boolean(this.data.photo);
        this.pendingPhotoPath = '';
        if (this.data.photoBanner) this.setData({ photoBanner: null });
        this.choosingPhoto = true;
        let picked;
        try {
            picked = await dishPhotosService.pickPhoto();
        } finally {
            this.choosingPhoto = false;
        }
        if (this.unloaded || !this.recipe) return;
        if (!picked.ok) {
            if (picked.canceled) return;
            let text;
            if (picked.reason === 'unsupported') {
                text = '当前微信版本不支持选择照片，请升级后重试；当前显示保持不变。';
            } else if (picked.reason === 'permission') {
                text = hadPhoto
                    ? '未获得相册权限，无法选择新的成品照；当前成品照保持不变。请在系统设置中允许相册/相机权限后重试。'
                    : '未获得相册权限，无法选择成品照；当前显示保持不变。请在系统设置中允许相册/相机权限后重试。';
            } else {
                text = hadPhoto
                    ? '选择照片失败，当前成品照保持不变，请重试。'
                    : '选择照片失败，当前显示保持不变，请重试。';
            }
            this.setData({ photoBanner: { type: 'error', text, retry: false } });
            return;
        }
        if (this.data.photo) {
            wx.showModal({
                title: '更换成品照？',
                content: '将用所选照片替换当前成品照。旧照片会从本机移除，删除后无法恢复。每道菜只保留一张成品照，仅保存在当前设备。',
                confirmText: '更换',
                cancelText: '取消',
                confirmColor: '#EB502C',
                success: res => {
                    if (res && res.confirm) this.savePickedPhoto(picked.tempFilePath);
                }
            });
            return;
        }
        await this.savePickedPhoto(picked.tempFilePath);
    },

    async savePickedPhoto(tempFilePath) {
        if (!this.recipe || this.data.photoSaving) return;
        const recipeId = this.recipe.id;
        const replacing = Boolean(this.data.photo);
        this.pendingPhotoPath = tempFilePath;
        this.photoSeq = (this.photoSeq || 0) + 1;
        this.setData({ photoSaving: true, photoBanner: null });
        if (typeof wx.showLoading === 'function') {
            wx.showLoading({ title: replacing ? '正在更换…' : '正在保存…', mask: true });
        }
        const result = await dishPhotosService.savePhoto(recipeId, tempFilePath);
        if (typeof wx.hideLoading === 'function') wx.hideLoading();
        if (this.unloaded || !this.recipe || this.recipe.id !== recipeId) return;
        if (!result.ok) {
            this.setData({
                photoSaving: false,
                photoBanner: {
                    type: 'error',
                    text: '保存失败：本次未保存新照片，当前展示保持不变。请检查本地空间后重试。',
                    retry: true
                }
            });
            return;
        }
        this.pendingPhotoPath = '';
        this.setData({
            photo: result.photo,
            photoSaving: false,
            photoBanner: null
        });
        const cookedSaved = cookedService.touchCooked(this.recipe);
        const savedText = replacing ? '成品照已更换，仅保存在本机' : '成品照已保存，仅保存在本机';
        if (!cookedSaved) console.warn('成品照已保存，但做过记录保存失败');
        toast(cookedSaved ? savedText : savedText + '，但做过记录未保存');
    },

    onRetryPhotoSave() {
        if (this.data.photoSaving) return;
        const path = this.pendingPhotoPath;
        if (!path) {
            this.setData({ photoBanner: null });
            return;
        }
        this.savePickedPhoto(path);
    },

    onDeletePhoto() {
        if (!this.recipe || this.data.photoSaving || !this.data.photo) return;
        wx.showModal({
            title: '删除成品照？',
            content: `删除后「${this.data.recipeText.title}」将恢复默认分类插画（${this.data.recipeText.art}）。照片只保存在本机，删除后无法恢复。`,
            confirmText: '删除',
            cancelText: '取消',
            confirmColor: '#EB502C',
            success: res => {
                if (res && res.confirm) this.confirmDeletePhoto();
            }
        });
    },

    async confirmDeletePhoto() {
        if (!this.recipe || this.data.photoSaving) return;
        const recipeId = this.recipe.id;
        this.photoSeq = (this.photoSeq || 0) + 1;
        this.pendingPhotoPath = '';
        this.setData({ photoSaving: true, photoBanner: null });
        const result = await dishPhotosService.deletePhoto(recipeId);
        if (this.unloaded || !this.recipe || this.recipe.id !== recipeId) return;
        if (!result.ok) {
            this.setData({
                photoSaving: false,
                photoBanner: { type: 'error', text: '删除失败：当前成品照保持不变，请重试。', retry: false }
            });
            return;
        }
        this.setData({ photo: null, photoSaving: false, photoBanner: null });
        toast('已删除成品照，恢复默认插画');
    },

    dismissPhotoBanner() {
        this.pendingPhotoPath = '';
        this.setData({ photoBanner: null });
    },

    buildStepContent() {
        const versions = recipeContent.stepVersionsFor(this.recipe);
        this.versionStepsMap = {};
        if (versions.length < 2) {
            this.versionCardsMeta = [];
            const flat = recipeContent.stepsFor(this.recipe).map(step => ({ text: step.text, stageTitle: '' }));
            return {
                steps: this.toDisplaySteps(flat),
                stepsCount: flat.length,
                stepVersions: [],
                currentVersionId: ''
            };
        }
        const cards = versions.map(version => {
            const flat = version.steps.map(step => ({ text: step.text, stageTitle: step.stageTitle || '' }));
            this.versionStepsMap[version.id] = flat;
            return {
                id: version.id,
                title: version.title,
                hint: version.hint || '',
                stepCount: flat.length
            };
        });
        this.versionCardsMeta = cards;
        const currentVersionId = cards[0].id;
        const flat = this.versionStepsMap[currentVersionId];
        return {
            steps: this.toDisplaySteps(flat),
            stepsCount: flat.length,
            stepVersions: this.versionCardsWithProgress(),
            currentVersionId
        };
    },

    toDisplaySteps(flatSteps) {
        return flatSteps.map((step, index) => {
            const showStage = step.stageTitle && (index === 0 || flatSteps[index - 1].stageTitle !== step.stageTitle);
            return {
                id: index,
                index: index + 1,
                text: step.text,
                stageTitle: showStage ? step.stageTitle : ''
            };
        });
    },

    currentVersionSteps(versionId) {
        const key = versionId || this.data.currentVersionId;
        if (key && this.versionStepsMap && Array.isArray(this.versionStepsMap[key])) {
            return this.versionStepsMap[key];
        }
        return recipeContent.stepsFor(this.recipe).map(step => ({ text: step.text, stageTitle: '' }));
    },

    currentVersionTitle() {
        const id = this.data.currentVersionId;
        if (!id) return '';
        const card = (this.versionCardsMeta || []).find(item => item.id === id);
        return card ? card.title : '';
    },

    progressKeyFor(recipeId, versionId) {
        return versionId ? `${recipeId}#${versionId}` : recipeId;
    },

    savedStepForKey(key, stepsCount) {
        const value = this.progressMap ? this.progressMap[key] : 0;
        const index = Number(value);
        return Number.isInteger(index) && index > 0 && index < stepsCount ? index : 0;
    },

    versionCardsWithProgress() {
        const recipeId = this.recipe ? this.recipe.id : '';
        return (this.versionCardsMeta || []).map(card => ({
            id: card.id,
            title: card.title,
            hint: card.hint,
            stepCount: card.stepCount,
            savedStep: this.savedStepForKey(this.progressKeyFor(recipeId, card.id), card.stepCount)
        }));
    },

    onSelectVersion(e) {
        const versionId = e && e.currentTarget && e.currentTarget.dataset
            ? e.currentTarget.dataset.versionId
            : '';
        if (!versionId || versionId === this.data.currentVersionId) return;
        const flat = this.versionStepsMap ? this.versionStepsMap[versionId] : null;
        if (!Array.isArray(flat)) return;
        this.setData({
            currentVersionId: versionId,
            steps: this.toDisplaySteps(flat),
            stepsCount: flat.length,
            hasSteps: flat.length > 0
        });
        this.refreshView();
    },

    refreshMeta() {
        if (!this.recipe) return;
        this.setData({
            isFavorite: favoritesService.isFavorite(this.recipe)
        });
    },

    refreshView() {
        if (!this.recipe) return;
        const items = recipeContent.ingredientItemsFor(this.recipe);
        const { stock, issues } = analyzeStock(inventoryService.getItems());
        const shoppingNames = new Set(
            shoppingListService.getItems()
                .filter(item => item.status === 'pending')
                .map(item => normalize(item.name))
        );
        const have = [];
        const missing = [];
        const confirm = [];
        let knownAmountCount = 0;
        let unknownAmountCount = 0;

        items.forEach((item, index) => {
            const amountKnown = !item.amountUnknown && item.amount !== undefined && item.amount !== null && item.amount !== '';
            if (amountKnown) knownAmountCount += 1;
            else unknownAmountCount += 1;
            const info = classifyItem(item, stock, issues);
            const base = {
                index,
                name: item.name,
                // 菜谱未写明确数量的食材统一只提示“按需”，不展示公式/范围等技术说明。
                amountText: item.confirmReason ? '按需' : (amountKnown ? recipeContent.formatAmount(item) : ''),
                amountUnknown: !amountKnown,
                rawAmount: item.amount || '',
                rawUnit: item.unit || '',
                inList: shoppingNames.has(normalize(item.name))
            };
            if (info.kind === 'have') {
                have.push({ ...base, reason: info.reason, manual: false });
            } else if (info.kind === 'missing') {
                if (this.manualHave[index]) {
                    have.push({ ...base, reason: '', manual: true });
                } else {
                    missing.push({
                        ...base,
                        reason: info.reason,
                        selected: this.missingSelected[index] !== false
                    });
                }
            } else {
                const choice = this.confirmChoices[index] || '';
                confirm.push({
                    ...base,
                    reason: info.reason,
                    choice,
                    choiceHave: choice === 'have',
                    choiceBuy: choice === 'buy'
                });
            }
        });

        const amountNote = unknownAmountCount === 0
            ? ''
            : (knownAmountCount === 0
                ? '菜谱未标注具体用量，请按实际需要准备。'
                : '部分食材未标注具体用量，请按实际需要准备。');
        const addCount = missing.filter(item => item.selected).length + confirm.filter(item => item.choice === 'buy').length;
        const hasSteps = this.data.stepsCount > 0;
        const canStart = hasSteps && missing.length === 0 && confirm.every(item => item.choice === 'have');
        const savedStep = this.getSavedStep();
        const versionTitle = this.currentVersionTitle();
        let primaryType = '';
        let primaryLabel = '';
        let footerNote = '';
        if (!hasSteps) {
            footerNote = '步骤资料不足，暂不能开始做';
        } else if (canStart) {
            primaryType = 'start';
            primaryLabel = savedStep > 0 ? `继续第 ${savedStep + 1} 步` : '开始做';
            if (savedStep > 0) {
                footerNote = versionTitle ? `已保留上次进度 · 当前：${versionTitle}` : '已保留上次进度';
            } else {
                footerNote = versionTitle ? `当前：${versionTitle} · 食材种类齐备，用量仍需核对` : '食材种类齐备，用量仍需核对';
            }
        } else {
            primaryType = 'add';
            primaryLabel = `加入购物清单（${addCount}）`;
            footerNote = addCount === 0
                ? '请勾选还缺食材，或为需确认项选择“要买”'
                : '可排除不买的食材；同名食材会合并，并保留所属菜谱';
        }

        this.setData({
            haveItems: have,
            missingItems: missing,
            confirmItems: confirm,
            amountNote,
            addCount,
            canStart,
            primaryType,
            primaryLabel,
            footerNote,
            savedStep,
            stepVersions: this.versionCardsWithProgress()
        });
    },

    getSavedStep() {
        if (!this.recipe) return 0;
        const key = this.progressKeyFor(this.recipe.id, this.data.currentVersionId || '');
        return this.savedStepForKey(key, this.data.stepsCount);
    },

    saveProgress(index) {
        if (!this.recipe) return;
        const key = this.progressKeyFor(this.recipe.id, this.data.currentVersionId || '');
        this.progressMap = this.progressMap || readProgressMap();
        if (index > 0 && index < this.data.stepsCount) {
            this.progressMap[key] = index;
        } else {
            delete this.progressMap[key];
        }
        if (!writeProgressMap(this.progressMap)) {
            toast('进度未保存');
        }
    },

    toggleMissing(e) {
        const index = Number(e.currentTarget.dataset.index);
        this.missingSelected[index] = !(this.missingSelected[index] !== false);
        this.clearBannerState();
        this.refreshView();
    },

    markMissingHave(e) {
        const index = Number(e.currentTarget.dataset.index);
        this.manualHave[index] = true;
        this.clearBannerState();
        this.refreshView();
    },

    clearManualHave(e) {
        const index = Number(e.currentTarget.dataset.index);
        delete this.manualHave[index];
        this.clearBannerState();
        this.refreshView();
    },

    setConfirm(e) {
        const index = Number(e.currentTarget.dataset.index);
        const choice = e.currentTarget.dataset.choice;
        if (this.confirmChoices[index] === choice) delete this.confirmChoices[index];
        else this.confirmChoices[index] = choice;
        this.clearBannerState();
        this.refreshView();
    },

    clearBannerState() {
        if (this.data.banner) this.setData({ banner: null });
    },

    onPrimaryTap() {
        if (this.data.primaryType === 'start') this.startCooking();
        else if (this.data.primaryType === 'add') this.addToShopping();
    },

    goInventoryConfirm(e) {
        const index = Number(e.currentTarget.dataset.index);
        const items = recipeContent.ingredientItemsFor(this.recipe);
        const item = items[index];
        if (!item) return;
        const normalized = normalize(item.name);
        const existing = inventoryService.getItems().find(entry => normalize(entry.name) === normalized);
        const url = existing && existing.id
            ? `/pages/add-item/index?id=${encodeURIComponent(existing.id)}`
            : `/pages/add-item/index?name=${encodeURIComponent(item.name)}`;
        wx.navigateTo({
            url,
            fail: () => toast('无法打开库存编辑')
        });
    },

    addToShopping() {
        const selected = this.data.missingItems.filter(item => item.selected)
            .concat(this.data.confirmItems.filter(item => item.choice === 'buy'));
        if (!selected.length) {
            this.setData({ banner: { type: 'error', text: '请先勾选“还缺”食材，或为“需确认”食材选择“要买”。', actions: false } });
            return;
        }
        const recipeName = this.recipe.name || this.recipe.title;
        const result = shoppingListService.addItems(selected.map(item => ({
            name: item.name,
            amount: item.rawAmount,
            unit: item.rawUnit
        })), recipeName);
        if (!result.ok) {
            this.setData({ banner: { type: 'error', text: '加入购物清单失败，已保留你的选择和确认，请重试。', actions: false } });
            return;
        }
        const parts = [`新增 ${result.added} 项`];
        if (result.merged) parts.push(`合并 ${result.merged} 项`);
        this.refreshView();
        this.setData({ banner: { type: 'success', text: '已加入购物清单：' + parts.join('，'), actions: true } });
    },

    goShopping() {
        wx.navigateTo({ url: '/pages/shopping/shopping' });
    },

    clearBanner() {
        this.setData({ banner: null });
    },

    continueReading() {
        this.setData({ banner: null }, () => {
            if (typeof wx.createSelectorQuery !== 'function' || typeof wx.pageScrollTo !== 'function') return;
            const query = wx.createSelectorQuery().in(this);
            query.select('#steps-section').boundingClientRect();
            query.selectViewport().scrollOffset();
            query.exec(res => {
                const rect = res && res[0];
                const viewport = res && res[1];
                if (!rect) return;
                const scrollTop = Math.max(0, (viewport ? viewport.scrollTop : 0) + rect.top - 20);
                wx.pageScrollTo({ scrollTop, duration: 250 });
            });
        });
    },

    onToggleFavorite() {
        const previous = this.data.isFavorite;
        const saved = previous ? favoritesService.removeFavorite(this.recipe) : favoritesService.addFavorite(this.recipe);
        if (!saved) {
            toast(previous ? '取消收藏失败，请重试' : '收藏失败，请重试');
            return;
        }
        this.refreshMeta();
        toast(this.data.isFavorite ? '已收藏' : '已取消收藏');
    },

    startCooking() {
        if (!this.data.hasSteps) return;
        this.pendingPhotoPath = '';
        this.progressMap = readProgressMap();
        const saved = this.getSavedStep();
        const index = saved > 0 && saved < this.data.stepsCount ? saved : 0;
        this.setData({
            cookingActive: true,
            cookingFinished: false,
            cookingIndex: index,
            cookingTotal: this.data.stepsCount,
            cookingVersionTitle: this.currentVersionTitle(),
            cookingStageTitle: '',
            photoBanner: null
        });
        this.refreshCookingDisplay();
    },

    refreshCookingDisplay() {
        if (!this.recipe) return;
        const steps = this.currentVersionSteps(this.data.currentVersionId);
        const index = Math.max(0, Math.min(this.data.cookingIndex, steps.length - 1));
        const dots = steps.map((_, i) => ({
            id: i,
            done: i < index,
            current: i === index
        }));
        const current = steps[index];
        this.setData({
            cookingIndex: index,
            cookingStepNumber: index + 1,
            cookingStep: current ? current.text : '',
            cookingStageTitle: current && current.stageTitle ? current.stageTitle : '',
            cookingDots: dots
        });
    },

    nextCookingStep() {
        if (this.data.cookingFinished) return;
        const next = this.data.cookingIndex + 1;
        if (next < this.data.cookingTotal) {
            this.setData({ cookingIndex: next });
            this.saveProgress(next);
            this.refreshCookingDisplay();
        } else {
            this.saveProgress(0);
            this.setData({ cookingFinished: true });
        }
    },

    prevCookingStep() {
        if (this.data.cookingIndex <= 0) return;
        const prev = this.data.cookingIndex - 1;
        this.setData({ cookingIndex: prev });
        this.saveProgress(prev);
        this.refreshCookingDisplay();
    },

    exitCooking() {
        if (!this.data.cookingFinished) this.saveProgress(this.data.cookingIndex);
        this.pendingPhotoPath = '';
        this.setData({
            cookingActive: false,
            cookingFinished: false,
            cookingIndex: 0,
            cookingTotal: 0,
            cookingVersionTitle: '',
            cookingStageTitle: '',
            photoBanner: null
        });
        this.refreshView();
    },

    restartCooking() {
        this.saveProgress(0);
        this.pendingPhotoPath = '';
        this.setData({
            cookingActive: true,
            cookingFinished: false,
            cookingIndex: 0,
            cookingTotal: this.data.stepsCount,
            cookingVersionTitle: this.currentVersionTitle(),
            cookingStageTitle: '',
            photoBanner: null
        });
        this.refreshCookingDisplay();
    },

    closeModal() {
        this.setData({ modal: null });
    }
});
