const recipes = require('../../services/recipes');
const recipeContent = require('../../services/recipe-content');
const favorites = require('../../services/favorites');
const location = require('../../services/location');
const outing = require('../../services/outing-session');
const turntableSettings = require('../../services/turntable-settings');
const storeFavorites = require('../../services/store-favorites');
const shoppingListService = require('../../services/shopping-list');
const { greeting, artwork, stockInfo, summary, card } = require('./home');
const FILTER_OPTIONS = recipes.filterOptions;

function toast(title) {
    wx.showToast({ title, icon: 'none' });
}

function readStorage(key, fallback) {
    try {
        const value = wx.getStorageSync(key);
        return value === undefined || value === null || value === '' ? fallback : value;
    } catch (err) {
        console.warn('本地数据读取失败', err && (err.message || err.errMsg));
        return fallback;
    }
}

Page({
    data: {
        top: 28, barHeight: 34, greeting: '', out: false, busy: false, quick: false,
        result: null, error: '', favorite: false, chosen: '', history: [],
        tags: [], cuisine: 'all', category: 'all', filterText: '', quickTags: ['随便吃', '15 分钟内', '清库存'],
        cuisines: FILTER_OPTIONS.cuisines,
        categories: FILTER_OPTIONS.categories,
        filters: FILTER_OPTIONS.preferences,
        sheet: '', listMode: '', draftTags: [], draftCuisine: 'all', draftCategory: 'all', urgentPicked: [],
        keyword: '', rows: [], more: false,
        stockSize: 0, urgentLabel: '', urgentItems: [], useCount: 0, expired: 0, urgentCount: 0,
        unknownDate: 0, unknownQuantity: 0,
        shoppingPending: 0, shoppingPurchased: 0,
        place: '', locating: false, locationError: '', outSource: 'food'
    },

    onLoad() {
        this.requestId = 0;
        this.previous = ['', ''];
        this.outToken = null;
        this.outKey = '';
        const { settings } = turntableSettings.readSettings();
        outing.setRadius(settings.radius);
        outing.setCustomItems(settings.customListItems);
        outing.ensureFoodCandidates(location.foodTypes());
        this.places = outing.getActiveCandidates('food');
        this.setData({ outSource: outing.getSource() || 'food' });
        const capsule = wx.getMenuButtonBoundingClientRect();
        if (capsule && capsule.height) this.setData({ top: capsule.top, barHeight: capsule.height });
        this.sound = wx.createInnerAudioContext();
        this.sound.src = '/assets/home/pop.wav';
        this.sound.onError(err => console.warn('揭晓音效不可用', err.errMsg));
        this.motion = ({ x, y, z }) => {
            if (!this.visible || this.data.sheet || this.data.busy || this.data.locating) return;
            const now = Date.now();
            if (Math.hypot(x, y, z) > 1.65 && now - this.lastTrigger > 1500) this.reveal();
        };
    },

    onShow() {
        this.visible = true;
        this.lastTrigger = Date.now();
        const { settings } = turntableSettings.readSettings();
        outing.setRadius(settings.radius);
        outing.setCustomItems(settings.customListItems);
        outing.ensureFoodCandidates(location.foodTypes());
        storeFavorites.loadFromStorage();
        const selected = readStorage('mealChoice', null);
        const historyData = readStorage('recipeHistory', []);
        const history = Array.isArray(historyData) ? historyData.filter(r => r && typeof r === 'object') : [];
        const last = history[0];
        if (!this.previous[0] && last) this.previous[0] = last.title;
        this.setData({
            greeting: greeting(new Date().getHours()),
            chosen: selected && typeof selected === 'object' && selected.at && new Date(selected.at).toDateString() === new Date().toDateString() ? selected.key : '',
            history: history.map(r => ({ id: r.id || '', title: r.title, art: artwork(r.title) }))
        });
        this.refreshStock();
        this.refreshShopping();
        if (this.data.sheet === 'list' || this.data.sheet === 'search') {
            if (!this.data.stockSize) this.setData({ match: 0 });
            this.loadList();
        }
        if (this.data.out) this.syncOutFromSession();
        wx.onAccelerometerChange(this.motion);
        wx.startAccelerometer({ interval: 'game', fail: err => console.warn('请使用点击揭晓', err.errMsg) });
    },

    onHide() {
        this.visible = false;
        this.cancelReveal();
        this.cancelOutLookup();
        wx.offAccelerometerChange(this.motion);
        wx.stopAccelerometer();
        this.sound.stop();
    },

    onUnload() {
        if (this.visible) this.onHide();
        this.lookup = null;
        this.cancelOutLookup();
        this.sound.destroy();
    },

    cancelOutLookup() {
        this.lookup = null;
        if (this.outToken) {
            outing.cancelRequest(this.outToken);
            this.outToken = null;
        }
        if (this.data.locating) this.setData({ locating: false });
    },

    buildOutKey() {
        const source = outing.getSource() || 'food';
        const nearby = outing.getNearby();
        return JSON.stringify({
            source,
            location: nearby.location ? [nearby.location.label, nearby.location.latitude, nearby.location.longitude] : null,
            status: nearby.status,
            candidates: nearby.candidates.map(item => [item.id, item.name, item.distance || ''])
        });
    },

    syncOutFromSession() {
        const source = outing.getSource() || 'food';
        const key = this.buildOutKey();
        if (this.outKey && this.outKey !== key) {
            this.cancelReveal();
            this.current = null;
            this.setData({ result: null, error: '', sheet: '', quick: false });
        }
        this.outKey = key;
        const nearby = outing.getNearby();
        if (source === 'custom') {
            this.places = [];
            this.setData({ outSource: 'custom', place: '', locationError: '', locating: false });
            return;
        }
        if (source === 'nearby') {
            if (nearby.status === 'ready' && nearby.candidates.length) {
                this.places = nearby.candidates;
                this.setData({
                    outSource: 'nearby',
                    place: nearby.location ? nearby.location.label : '已选位置',
                    locationError: '',
                    locating: false
                });
                return;
            }
            const message = nearby.status === 'error'
                ? (nearby.error || '附近门店查询失败')
                : (nearby.message || '周围未找到餐厅，请换个位置');
            this.places = outing.getActiveCandidates('food');
            this.setData({ outSource: 'food', place: '', locationError: message, locating: false });
            return;
        }
        this.places = outing.getActiveCandidates('food');
        if (!this.places.length) {
            outing.ensureFoodCandidates(location.foodTypes());
            this.places = outing.getActiveCandidates('food');
        }
        this.setData({ outSource: 'food', place: '', locationError: '', locating: false });
    },

    refreshShopping() {
        try {
            this.setData({
                shoppingPending: shoppingListService.getPendingCount(),
                shoppingPurchased: shoppingListService.getPurchasedCount()
            });
        } catch (err) {
            console.warn('购物清单待办读取失败', err && (err.message || err.errMsg));
        }
    },

    shopping() {
        wx.navigateTo({
            url: '/pages/shopping/shopping',
            fail: () => toast('无法打开购物清单')
        });
    },

    refreshStock() {
        const { stock, urgent, expired, unknownDate, unknownQuantity, issues } = stockInfo();
        this.stock = stock;
        this.stockIssues = issues;
        const urgentItems = urgent.map(item => ({ name: item.name }));
        const useCount = urgent.length ? recipes.localCandidates({ tags: ['清库存'] }).length : 0;
        this.setData({
            stockSize: stock.size, urgentCount: urgent.length, expired, unknownDate, unknownQuantity, useCount,
            urgentItems,
            urgentLabel: urgentItems.map(item => item.name).join('、'),
            urgentIcon: urgentItems.some(item => /番茄|西红柿/.test(item.name)) ? '🍅' : '🥬'
        });
        if (!this.data.out && this.data.result && this.current) {
            this.current = recipes.describe(this.current, stock, issues);
            this.setData({ result: card(this.current, stock.size), favorite: favorites.isFavorite(this.current.title) });
        }
    },

    cancelReveal() {
        this.requestId++;
        clearTimeout(this.timer);
        if (this.data.busy) this.setData({ busy: false, result: null });
    },

    reset(extra = {}) {
        this.cancelReveal();
        this.current = null;
        this.setData({ result: null, sheet: '', error: '', quick: false, ...extra });
    },

    switchMode(e) {
        const out = e.currentTarget.dataset.mode === 'out';
        if (out !== this.data.out) {
            this.lookup = null;
            if (this.outToken) {
                outing.cancelRequest(this.outToken);
                this.outToken = null;
            }
            if (out) {
                if (!outing.getSource()) outing.setSource('food');
                outing.ensureFoodCandidates(location.foodTypes());
                this.outKey = '';
                this.reset({ out, locating: false });
                this.syncOutFromSession();
            } else {
                this.reset({ out, locating: false });
            }
        }
    },

    cover() {
        this.reset();
    },

    options() {
        return { tags: this.data.tags, cuisine: this.data.cuisine, category: this.data.category };
    },

    async reveal() {
        const { busy, out, sheet, result, locating, tags, cuisine, category, outSource } = this.data;
        if (busy || sheet || locating || !this.visible) return;
        if (out && outSource === 'custom') {
            toast('「我的候选」请去附近转盘抽取或直接选择');
            return;
        }
        if (out && (!this.places || !this.places.length)) {
            toast('当前没有可抽取的候选项');
            return;
        }
        this.lastTrigger = Date.now();
        const request = ++this.requestId;
        const quick = !!result;
        // 连续换菜时保留结果卡高度，避免页面高度骤变导致滚动位置跳动。
        this.setData({ busy: true, result: quick ? result : null, error: '', quick });
        wx.vibrateShort({ type: 'light' });
        this.sound.stop();
        this.sound.play();
        const previous = this.previous[Number(out)];
        try {
            const candidate = out ? recipes.pick(this.places, previous) : await recipes.recommend(tags, cuisine, previous, category);
            if (request !== this.requestId) return;
            const delay = Math.max(0, (quick ? 300 : 780) - (Date.now() - this.lastTrigger));
            this.timer = setTimeout(() => {
                if (request !== this.requestId) return;
                if (!candidate) {
                    this.setData({ busy: false, error: tags.includes('清库存') ? '没有匹配临期食材的菜谱' : '没有符合条件的菜谱' });
                    return;
                }
                this.showResult(candidate);
            }, delay);
        } catch (err) {
            if (request !== this.requestId) return;
            console.warn('推荐请求失败', err.errMsg || err.message);
            this.setData({ busy: false, error: '暂时连不上菜谱服务，请重试' });
        }
    },

    showResult(candidate) {
        const { out, stockSize } = this.data;
        const title = candidate.title || candidate.name || '';
        this.current = candidate;
        this.previous[Number(out)] = title;
        const result = out ? {
            id: candidate.id || '',
            title,
            art: artwork(title),
            meta: candidate.source === 'nearby' ? (candidate.distance || '') : '',
            reason: candidate.source === 'nearby'
                ? (candidate.address || candidate.type || '附近门店')
                : '随机美食类型，不代表附近商家，不显示距离',
            canNavigate: candidate.source === 'nearby' && candidate.latitude != null && candidate.longitude != null
        } : card(candidate, stockSize);
        this.setData({
            result,
            busy: false,
            favorite: out ? (candidate.source === 'nearby' && storeFavorites.isFavorite(candidate)) : favorites.isFavorite(title)
        });
        if (out) return;
        const limit = (readStorage('turntableSettings', {}) || {}).historyLimit || 5;
        try {
            const previousData = readStorage('recipeHistory', []);
            const previous = Array.isArray(previousData)
                ? previousData.filter(r => r && typeof r === 'object')
                : [];
            const history = [{ id: candidate.id, title, tags: candidate.tags, art: result.art },
                ...previous.filter(r => r.title !== title)].slice(0, limit);
            this.setData({ history: history.map(r => ({ id: r.id || '', title: r.title, art: r.art || artwork(r.title) })) });
            wx.setStorageSync('recipeHistory', history);
        } catch (err) {
            console.warn('推荐历史保存失败', err.message);
            toast('推荐历史未保存');
        }
    },

    choose() {
        if (!this.data.result || this.data.busy) return;
        const { out } = this.data;
        const title = this.data.result.title;
        const key = (out ? 'out:' : 'home:') + title;
        try {
            wx.setStorageSync('mealChoice', { key, at: Date.now() });
            this.setData({ chosen: key });
            toast('选好了，开饭啦！');
        } catch (err) {
            console.warn('选择保存失败', err.message);
            toast('选择未保存，请重试');
            return;
        }
        if (!out) {
            const id = this.current && this.current.id ? this.current.id : (this.data.result && this.data.result.id) || '';
            const query = [id ? 'id=' + encodeURIComponent(id) : '', 'name=' + encodeURIComponent(title)].filter(Boolean).join('&');
            wx.navigateTo({
                url: '/pages/recipe-detail/index?' + query,
                fail: () => toast('无法打开菜谱详情')
            });
        }
    },

    toggleFavorite() {
        if (this.data.busy || !this.current) return;
        if (this.data.out) {
            const candidate = this.current;
            if (candidate.source !== 'nearby' || candidate.latitude == null || candidate.longitude == null) return;
            const wasStoreFavorite = storeFavorites.isFavorite(candidate);
            const savedStore = wasStoreFavorite
                ? storeFavorites.removeFavorite(candidate)
                : storeFavorites.addFavorite(candidate);
            if (!savedStore) {
                toast(wasStoreFavorite ? '取消收藏失败，请重试' : '收藏失败，请重试');
                return;
            }
            this.setData({ favorite: storeFavorites.isFavorite(candidate) });
            toast(this.data.favorite ? '已收藏门店' : '已取消收藏门店');
            return;
        }
        const wasFavorite = this.data.favorite;
        const saved = wasFavorite ? favorites.removeFavorite(this.current.title) : favorites.addFavorite(this.current);
        if (!saved) {
            toast(wasFavorite ? '取消收藏失败，请重试' : '收藏失败，请重试');
            return;
        }
        this.setData({ favorite: favorites.isFavorite(this.current.title) });
        toast(this.data.favorite ? '已收藏' : '已取消收藏');
    },

    imageError() {
        if (this.data.result) this.setData({ 'result.image': '' });
    },

    detail(e) {
        const { id, name } = e.currentTarget.dataset;
        if (!name && !id) return;
        const query = [id ? 'id=' + encodeURIComponent(id) : '', name ? 'name=' + encodeURIComponent(name) : '']
            .filter(Boolean).join('&');
        wx.navigateTo({ url: '/pages/recipe-detail/index?' + query });
    },

    quickFilter(e) {
        const tag = ['', '快手', '清库存'][e.currentTarget.dataset.index];
        const active = this.data.tags.length === 1 && this.data.tags[0] === tag
            && this.data.cuisine === 'all' && this.data.category === 'all';
        this.applyFilters(tag && !active ? [tag] : [], 'all');
    },

    applyFilters(tags, cuisine, category = 'all') {
        const filterText = [
            cuisine === 'all' ? '' : cuisine,
            category === 'all' ? '' : category,
            ...tags
        ].filter(Boolean).join(' · ');
        this.reset({ tags, cuisine, category, filterText });
    },

    openFilters() {
        this.cancelReveal();
        this.setData({
            sheet: 'filters', draftTags: this.data.tags.slice(),
            draftCuisine: this.data.cuisine, draftCategory: this.data.category
        });
    },

    toggleTag(e) {
        const tag = e.currentTarget.dataset.tag;
        const tags = this.data.draftTags;
        this.setData({ draftTags: tags.includes(tag) ? tags.filter(t => t !== tag) : tags.concat(tag) });
    },

    setCuisine(e) {
        const value = e.currentTarget.dataset.value;
        this.setData({ draftCuisine: value === '全部' ? 'all' : value });
    },

    setCategory(e) {
        const value = e.currentTarget.dataset.value;
        this.setData({ draftCategory: value === '全部' ? 'all' : value });
    },

    clearFilters() {
        this.setData({ draftTags: [], draftCuisine: 'all', draftCategory: 'all' });
    },

    confirmFilters() {
        this.applyFilters(this.data.draftTags, this.data.draftCuisine, this.data.draftCategory);
    },

    closeSheet() {
        this.lastTrigger = Date.now();
        this.setData({ sheet: '', listMode: '', urgentPicked: [], rows: [], more: false });
        this.list = [];
    },

    openList(e) {
        this.cancelReveal();
        const type = e.currentTarget.dataset.type;
        this.listMode = type;
        this.setData({
            sheet: type === 'search' ? 'search' : 'list',
            listMode: type, keyword: '', match: 0, urgentPicked: []
        });
        this.loadList();
    },

    loadList() {
        const mode = this.listMode;
        const picked = this.data.urgentPicked;
        const options = mode === 'search' ? { query: this.data.keyword.trim() }
            : mode === 'urgent' ? { tags: ['清库存'], ingredient: picked.length ? picked : undefined }
            : mode === 'stock' ? {} : this.options();
        this.list = recipes.localCandidates(options);
        const singleIngredient = typeof options.ingredient === 'string' ? options.ingredient : '';
        const listTitle = mode === 'urgent' ? '用临期食材做什么'
            : singleIngredient ? '用' + singleIngredient + '做什么' : '看看能做什么';
        this.setData({ listTitle });
        this.updateRows(16);
    },

    toggleUrgent(e) {
        const name = e.currentTarget.dataset.name;
        if (!name) return;
        const picked = this.data.urgentPicked;
        this.setData({ urgentPicked: picked.includes(name) ? picked.filter(item => item !== name) : picked.concat(name) });
        this.loadList();
    },

    pickAllUrgent() {
        this.setData({ urgentPicked: [] });
        this.loadList();
    },

    searchInput(e) {
        this.setData({ keyword: e.detail.value });
        this.loadList();
    },

    matchFilter(e) {
        this.setData({ match: Number(e.currentTarget.dataset.index) });
        this.updateRows(16);
    },

    moreRows() {
        if (this.data.more && this.list) this.updateRows(this.data.rows.length + 16);
    },

    updateRows(limit) {
        const { stockSize, match } = this.data;
        const filtered = this.list.filter(r => !match || (r.ingredients.length && r.missingCount === match - 1));
        const rows = filtered.slice(0, limit).map(r => ({
            id: r.id || '', title: r.title, art: artwork(r.title, r.raw.category),
            label: [recipeContent.formatTime(r), stockSize ? summary(r, stockSize) : ''].filter(Boolean).join(' · ')
        }));
        this.setData({ rows, more: filtered.length > limit, total: filtered.length });
    },

    urgentTap(e) {
        if (this.data.useCount) this.openList(e);
        else this.inventory(e);
    },

    inventory(e) {
        getApp().globalData.inventoryFilter = e.currentTarget.dataset.filter || null;
        wx.switchTab({ url: '/pages/inventory/inventory' });
    },

    nearby() {
        this.cancelOutLookup();
        if (!outing.getSource()) outing.setSource('food');
        if (outing.getSource() === 'food') {
            if (this.places && this.places.length && this.places[0] && this.places[0].source === 'food') {
                outing.setFoodCandidates(this.places);
            } else {
                outing.ensureFoodCandidates(location.foodTypes());
            }
        }
        if (this.data.out) outing.setReusedFromHome(true);
        wx.switchTab({ url: '/pages/nearby/index' });
    },

    choosePlace() {
        this.cancelReveal();
        wx.chooseLocation({
            success: place => this.searchPlace(place),
            fail: err => {
                if (!/cancel/.test(err.errMsg || '')) toast('无法选择位置，请检查定位权限');
            }
        });
    },

    async searchPlace(place) {
        const lookup = this.lookup = {};
        this.cancelOutLookup();
        this.lookup = lookup;
        this.places = outing.getActiveCandidates('food');
        this.reset({ locating: true, locationError: '', place: '' });
        const { settings } = turntableSettings.readSettings();
        outing.setRadius(settings.radius);
        outing.ensureFoodCandidates(location.foodTypes());
        const radius = outing.getRadius() || 2000;
        const token = this.outToken = outing.beginRequest('home', place);
        const result = await location.searchNearbyRestaurants(place.latitude, place.longitude, radius);
        if (lookup !== this.lookup) return;
        this.outToken = null;
        if (!outing.isCurrentRequest(token)) {
            this.setData({ locating: false });
            return;
        }
        const locationInfo = {
            label: place.name || place.address || '已选位置',
            latitude: place.latitude,
            longitude: place.longitude
        };
        const normalized = result && typeof result === 'object' ? result : {};
        const list = Array.isArray(normalized.list) ? normalized.list : [];
        if (normalized.reason === 'error' || !Array.isArray(normalized.list)) {
            const message = normalized.message || '网络异常，请重试';
            outing.applyNearbyFailure(token, locationInfo, message);
            this.places = outing.getActiveCandidates('food');
            this.outKey = '';
            this.reset({ locating: false, locationError: message, place: '' });
            this.setData({ outSource: 'food' });
            return;
        }
        outing.applyNearbySuccess(token, locationInfo, list);
        if (list.length) {
            outing.setSource('nearby');
            this.outKey = '';
            this.syncOutFromSession();
            return;
        }
        const message = normalized.message || '周围未找到餐厅，请换个位置';
        this.places = outing.getActiveCandidates('food');
        this.outKey = '';
        this.reset({ locating: false, locationError: message, place: '' });
        this.setData({ outSource: 'food' });
    },

    clearPlace() {
        this.cancelOutLookup();
        outing.clearNearby();
        outing.setSource('food');
        outing.ensureFoodCandidates(location.foodTypes());
        this.outKey = '';
        this.places = outing.getActiveCandidates('food');
        this.reset({ locating: false, locationError: '', place: '' });
        this.syncOutFromSession();
    },

    navigate() {
        const { latitude, longitude, name, address } = this.current;
        wx.openLocation({ latitude, longitude, name, address, fail: () => toast('地图打开失败') });
    },

    stop() {}
});
