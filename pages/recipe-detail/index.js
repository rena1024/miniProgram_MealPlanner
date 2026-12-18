// pages/recipe-detail/index.js
const { analyzeStock, normalize } = require('../../services/ingredient-match');
const recipeService = require('../../services/recipes');
const recipeContent = require('../../services/recipe-content');
const inventoryService = require('../../services/inventory');
const shoppingListService = require('../../services/shopping-list');
const favoritesService = require('../../services/favorites');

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
    if (item.confirmReason) return { kind: 'confirm', reason: item.confirmReason };
    const key = normalize(item.name);
    const stockItem = stock.get(key);
    if (stockItem) {
        let reason = '';
        if (stockItem.presence) reason = '数量未记录（本次可用）';
        else if (stockItem.daysLeft === 0) reason = '今天到期';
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
        cookingDots: []
    },

    async onLoad(options) {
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
            wx.showModal({
                title: '🐱',
                content: result.status === 'ambiguous' ? '存在多道同名菜谱，无法唯一匹配，请返回重新选择。' : '喵呜～这道菜本喵还不会做呢～',
                showCancel: false,
                confirmText: '好的',
                success: () => wx.navigateBack()
            });
            return;
        }
        this.recipe = result.recipe;
        const content = recipeContent.getContent(this.recipe.id) || {};
        if (wx.setNavigationBarTitle) wx.setNavigationBarTitle({ title: this.recipe.title });
        const steps = recipeContent.stepsFor(this.recipe).map((step, index) => ({
            id: index,
            index: index + 1,
            text: step.text
        }));
        this.setData({
            loading: false,
            recipeText: {
                title: this.recipe.title,
                time: this.recipe.time ? this.recipe.time + ' 分钟' : '',
                servings: content.servings || '份量待确认',
                note: content.note || '',
                tags: this.recipe.tags || [],
                art: content.art || '🍲'
            },
            stepsCount: steps.length,
            hasSteps: steps.length > 0,
            steps,
            isInstant: recipeContent.isInstant(this.recipe)
        });
        this.refreshMeta();
        this.refreshView();
    },

    onShow() {
        if (!this.recipe || this.data.loading) return;
        this.progressMap = readProgressMap();
        this.refreshMeta();
        this.refreshView();
    },

    onUnload() {
        if (this.data.cookingActive && !this.data.cookingFinished && this.recipe && this.data.cookingIndex > 0) {
            this.saveProgress(this.data.cookingIndex);
        }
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
                amountText: amountKnown ? recipeContent.formatAmount(item) : '',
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
        const savedStep = this.getSavedStep(this.recipe.id);
        let primaryType = '';
        let primaryLabel = '';
        let footerNote = '';
        if (!hasSteps) {
            footerNote = '步骤资料不足，暂不能开始做';
        } else if (canStart) {
            primaryType = 'start';
            primaryLabel = savedStep > 0 ? `继续第 ${savedStep + 1} 步` : '开始做';
            footerNote = savedStep > 0 ? '已保留上次进度' : '食材种类齐备，用量仍需核对';
        } else {
            primaryType = 'add';
            primaryLabel = `加入购物清单（${addCount}）`;
            footerNote = addCount === 0
                ? '请勾选还缺食材，或为需确认项选择“要买”'
                : '可排除不购买项；同名食材会合并并保留来源';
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
            savedStep
        });
    },

    getSavedStep(recipeId) {
        const value = this.progressMap ? this.progressMap[recipeId] : 0;
        const index = Number(value);
        return Number.isInteger(index) && index > 0 && index < this.data.stepsCount ? index : 0;
    },

    saveProgress(index) {
        if (!this.recipe) return;
        this.progressMap = this.progressMap || readProgressMap();
        if (index > 0 && index < this.data.stepsCount) {
            this.progressMap[this.recipe.id] = index;
        } else {
            delete this.progressMap[this.recipe.id];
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
        this.progressMap = readProgressMap();
        const saved = this.getSavedStep(this.recipe.id);
        const index = saved > 0 && saved < this.data.stepsCount ? saved : 0;
        this.setData({
            cookingActive: true,
            cookingFinished: false,
            cookingIndex: index,
            cookingTotal: this.data.stepsCount
        });
        this.refreshCookingDisplay();
    },

    refreshCookingDisplay() {
        if (!this.recipe) return;
        const steps = recipeContent.stepsFor(this.recipe);
        const index = Math.max(0, Math.min(this.data.cookingIndex, steps.length - 1));
        const dots = steps.map((_, i) => ({
            id: i,
            done: i < index,
            current: i === index
        }));
        this.setData({
            cookingIndex: index,
            cookingStepNumber: index + 1,
            cookingStep: steps[index] ? steps[index].text : '',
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
        this.setData({
            cookingActive: false,
            cookingFinished: false,
            cookingIndex: 0,
            cookingTotal: 0
        });
        this.refreshView();
    },

    restartCooking() {
        this.saveProgress(0);
        this.setData({
            cookingActive: true,
            cookingFinished: false,
            cookingIndex: 0,
            cookingTotal: this.data.stepsCount
        });
        this.refreshCookingDisplay();
    },

    closeModal() {
        this.setData({ modal: null });
    }
});
