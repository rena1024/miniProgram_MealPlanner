const locationService = require('../../services/location');
const session = require('../../services/outing-session');
const storeFavorites = require('../../services/store-favorites');
const recentChoices = require('../../services/recent-choices');
const turntableSettings = require('../../services/turntable-settings');

const SOURCE_LABEL = { food: '美食类型', nearby: '附近门店', custom: '我的候选' };
const CUSTOM_SOURCE_META = {
    recentDishes: {
        emptyNotice: '还没有最近尝试的菜：先在首页点「就吃这个」，之后会记录在这里；记录的是选定，不代表实际做过或吃过。',
        noticePrefix: '已用「最近尝试的菜」替换我的候选，共 ',
        noticeSuffix: ' 项；来自首页点「就吃这个」的记录，不代表实际做过或吃过。'
    },
    recentStores: {
        emptyNotice: '还没有最近吃过的店：在首页「出去吃」或去哪吃结果里选定门店后，会记录在这里。',
        noticePrefix: '已用「最近吃过的店」替换我的候选，共 ',
        noticeSuffix: ' 项；来自选定门店记录，不代表实际到店。'
    },
    storeFavorites: {
        emptyNotice: '还没有收藏的店：在门店结果里点收藏后，会显示在这里。',
        noticePrefix: '已用「我收藏的店」替换我的候选，共 ',
        noticeSuffix: ' 项；来自门店收藏，不代表实际吃过。'
    }
};
const MAX_WHEEL = 10;
const SPIN_DURATION = 3;
const SPIN_MS = 3000;

function toast(title) {
    wx.showToast({ title, icon: 'none' });
}

function isStoreCandidate(candidate) {
    return !!(candidate && candidate.source === 'nearby' &&
        typeof candidate.latitude === 'number' && Number.isFinite(candidate.latitude) &&
        typeof candidate.longitude === 'number' && Number.isFinite(candidate.longitude));
}

function wheelLabel(name) {
    const text = String(name || '');
    return text.length > 7 ? text.slice(0, 6) + '…' : text;
}

function radiusLabel(radius) {
    return (Number(radius) / 1000) + 'km';
}

// 各快捷来源只用自己的本地证据生成候选名：去空、同名去重、保留来源的时间顺序。
function uniqueNames(list) {
    const seen = new Set();
    const result = [];
    (Array.isArray(list) ? list : []).forEach(item => {
        const name = String(item && (item.name || item.title) || '').trim();
        if (!name || seen.has(name)) return;
        seen.add(name);
        result.push(name);
    });
    return result;
}

function collectRecentDishNames() {
    return uniqueNames(recentChoices.getTriedDishes());
}

function collectRecentStoreNames() {
    return uniqueNames(recentChoices.getEatenStores());
}

function collectStoreFavoriteNames() {
    return uniqueNames(storeFavorites.getItems()
        .slice()
        .sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0)));
}

// 用多段折线近似圆弧，保证每个扇区是完整扇形而不是三角形。
function buildSectorClipPath(anglePerSector) {
    const radius = 50.5;
    const steps = Math.max(8, Math.ceil(anglePerSector / 4));
    const points = ['50% 50%'];
    for (let i = 0; i <= steps; i++) {
        const radians = (anglePerSector * i / steps) * Math.PI / 180;
        const x = 50 + radius * Math.sin(radians);
        const y = 50 - radius * Math.cos(radians);
        points.push(x.toFixed(3) + '% ' + y.toFixed(3) + '%');
    }
    return 'polygon(' + points.join(', ') + ')';
}

Page({
    data: {
        top: 28,
        barHeight: 34,
        pawStyle: 'orange',
        pawSrc: '/assets/home/paws/paw-orange.png',
        pawWidth: 123,
        pawHeight: 152,
        pawIsAll: false,
        pawRow: [],
        pawRowHeight: 136,
        source: 'nearby',
        sourceTabs: [],
        contextTitle: '',
        contextText: '',
        contextAction: '',
        contextActionLabel: '',
        layout: 'idle',
        nearbyEmpty: false,
        emptyTitle: '',
        emptyHint: '',
        customExcludedCount: 0,
        loadingLabel: '',
        errorMessage: '',
        errorDetail: '',
        single: null,
        twoList: [],
        totalCount: 0,
        groupCount: 0,
        countLine: '',
        view: 'wheel',
        wheelRestaurants: [],
        textRotation: 0,
        rotation: 0,
        duration: 0,
        isSpinning: false,
        spinLabel: '开始抽取',
        spinCount: 0,
        refreshThreshold: 3,
        canRefresh: false,
        needsRefresh: false,
        refreshHint: '',
        listRows: [],
        showResult: false,
        result: null,
        radiusLabel: '2km',
        locationDenied: false,
        reusedFromHome: false,
        reusedText: '',
        notice: '',
        showEditSheet: false,
        editDraft: [],
        editError: '',
        draftAvailable: 0
    },

    onLoad() {
        this.ensureUi();
        const capsule = wx.getMenuButtonBoundingClientRect();
        if (capsule && capsule.height) this.setData({ top: capsule.top, barHeight: capsule.height });
    },

    ensureUi() {
        if (this.ui) return;
        this.ui = {
            view: 'wheel',
            groupStart: 0,
            spinCount: 0,
            rotation: 0,
            duration: 0,
            isSpinning: false,
            spinTimer: null,
            spinToken: 0,
            lockSnapshot: null,
            showResult: false,
            resultCandidate: null,
            resultSource: '',
            resultFromRefresh: false,
            resultChosen: false,
            showEditSheet: false,
            editDraft: [],
            editExcluded: [],
            editError: '',
            searching: false,
            searchingLabel: '',
            lookup: null,
            lookupToken: null,
            lookupPlace: null,
            locationDenied: false,
            reusedFromHome: false,
            notice: '',
            settings: turntableSettings.normalizeSettings({}),
            stateKey: ''
        };
    },

    onShow() {
        this.ensureUi();
        storeFavorites.loadFromStorage();
        const previousSettings = this.ui.settings;
        const previousRadius = previousSettings ? previousSettings.radius : null;
        const previousKey = this.ui.stateKey || '';
        const { settings, error } = turntableSettings.readSettings();
        if (error) {
            console.warn('设置读取失败', error);
            toast('设置读取失败，已使用默认值');
        }
        this.ui.settings = settings;
        session.setRadius(settings.radius);
        session.setCustomItems(settings.customListItems);
        if (!session.getSource()) {
            session.setSource(settings.customListMode ? 'custom' : 'nearby');
        }
        session.ensureFoodCandidates(locationService.foodTypes());
        const newKey = this.computeStateKey();
        if (previousKey && previousKey !== newKey) {
            this.resetTransient();
        }
        if (session.consumeReusedFromHome()) {
            this.ui.reusedFromHome = true;
        }
        const nearby = session.getNearby();
        const radiusChanged = previousRadius != null && previousRadius !== settings.radius;
        if (radiusChanged && session.getSource() === 'nearby' &&
            nearby.status === 'ready' && nearby.location && !this.ui.searching && !this.ui.isSpinning) {
            this.startNearbyLookup(nearby.location);
            return;
        }
        this.renderView();
    },

    onHide() {
        if (!this.ui) return;
        this.cancelSpin(false);
        this.cancelPendingLookup(false);
        this.renderView();
    },

    onUnload() {
        if (!this.ui) return;
        this.cancelSpinTimerOnly();
        if (this.ui.lookupToken) session.cancelRequest(this.ui.lookupToken);
        this.ui.lookup = null;
        this.ui.lookupToken = null;
        this.ui.searching = false;
        this.ui.isSpinning = false;
    },

    computeStateKey() {
        const source = session.getSource();
        const nearby = session.getNearby();
        const food = session.getFoodCandidates();
        const custom = session.getCustomItems();
        return JSON.stringify({
            source,
            food: food.map(item => item.id + ':' + item.name),
            nearby: {
                status: nearby.status,
                location: nearby.location ? [nearby.location.label, nearby.location.latitude, nearby.location.longitude] : null,
                candidates: nearby.candidates.map(item => [item.id, item.name, item.distance || ''])
            },
            custom: custom.map(item => [item.id, item.name]),
            excluded: session.getCustomExcluded()
        });
    },

    cancelSpinTimerOnly() {
        if (!this.ui) return;
        if (this.ui.spinTimer) clearTimeout(this.ui.spinTimer);
        this.ui.spinTimer = null;
        this.ui.spinToken += 1;
        this.ui.lockSnapshot = null;
    },

    resetTransient() {
        if (!this.ui) return;
        this.cancelSpinTimerOnly();
        this.cancelPendingLookup(false);
        this.ui.view = 'wheel';
        this.ui.groupStart = 0;
        this.ui.spinCount = 0;
        this.ui.rotation = 0;
        this.ui.duration = 0;
        this.ui.isSpinning = false;
        this.ui.showResult = false;
        this.ui.resultCandidate = null;
        this.ui.resultSource = '';
        this.ui.resultFromRefresh = false;
        this.ui.resultChosen = false;
        this.ui.showEditSheet = false;
        this.ui.editDraft = [];
        this.ui.editExcluded = [];
        this.ui.editError = '';
        this.ui.locationDenied = false;
        this.ui.reusedFromHome = false;
        this.ui.notice = '';
    },

    cancelSpin(render) {
        if (!this.ui) return;
        this.cancelSpinTimerOnly();
        if (this.ui.isSpinning) {
            this.ui.isSpinning = false;
            this.ui.duration = 0;
        }
        if (render) this.renderView();
    },

    cancelPendingLookup(render) {
        if (!this.ui) return;
        if (this.ui.lookupToken) session.cancelRequest(this.ui.lookupToken);
        this.ui.lookup = null;
        this.ui.lookupToken = null;
        this.ui.lookupPlace = null;
        if (this.ui.searching) {
            this.ui.searching = false;
            this.ui.searchingLabel = '';
        }
        if (render) this.renderView();
    },

    getActiveList() {
        const source = session.getSource();
        if (source === 'nearby' && (this.ui.searching || session.getNearby().status !== 'ready')) return [];
        return session.getActiveCandidates(source);
    },

    getGroup(list) {
        if (!Array.isArray(list) || !list.length) return [];
        if (list.length <= MAX_WHEEL) return list.slice();
        const start = ((this.ui.groupStart || 0) % list.length + list.length) % list.length;
        const group = [];
        for (let i = 0; i < MAX_WHEEL; i++) group.push(list[(start + i) % list.length]);
        return group;
    },

    decorateCandidate(candidate) {
        const source = candidate.source || '';
        const name = candidate.name || candidate.title || '';
        const real = isStoreCandidate(candidate);
        const favorite = real && storeFavorites.isFavorite(candidate);
        const distance = real && candidate.distance ? candidate.distance : '';
        const address = real && candidate.address ? candidate.address : '';
        return {
            id: candidate.id || '',
            source,
            name,
            type: candidate.type || '',
            sourceLabel: SOURCE_LABEL[source] || '',
            isStore: real,
            canFavorite: real,
            favorite,
            favoriteLabel: favorite ? '已收藏门店' : '收藏门店',
            hasDistance: !!distance,
            distance,
            distanceText: distance ? '约 ' + distance : '',
            distanceHint: distance ? '可用距离：约 ' + distance : '未返回可用距离',
            hasAddress: !!address,
            address,
            addressText: address || '地址未提供',
            latitude: real ? candidate.latitude : null,
            longitude: real ? candidate.longitude : null,
            wheelLabel: wheelLabel(name)
        };
    },

    renderView() {
        this.ensureUi();
        const source = session.getSource() || 'food';
        const nearby = session.getNearby();
        const settings = this.ui.settings || turntableSettings.normalizeSettings({});
        const excluded = session.getCustomExcluded();
        const customTotal = session.getCustomItems().length;
        const customActive = session.getActiveCandidates('custom');
        const foodCandidates = session.getFoodCandidates();

        let nearbyCount = '—';
        if (this.ui.searching) nearbyCount = '…';
        else if (nearby.status === 'ready') nearbyCount = nearby.candidates.length;
        else if (nearby.status === 'error') nearbyCount = 0;

        const sourceTabs = ['food', 'nearby', 'custom'].map(key => ({
            key,
            label: SOURCE_LABEL[key],
            count: key === 'food' ? foodCandidates.length : key === 'nearby' ? nearbyCount : customActive.length
        }));

        let contextTitle = '';
        let contextText = '';
        let contextAction = '';
        let contextActionLabel = '';
        if (source === 'food') {
            contextTitle = '随机美食类型';
            contextText = '不按位置查询，也不代表附近商家；不显示地址或距离。';
            contextAction = 'location';
            contextActionLabel = '选位置找门店';
        } else if (source === 'nearby') {
            if (this.ui.searching) {
                contextTitle = '正在查询「' + this.ui.searchingLabel + '」';
                contextText = '半径 ' + radiusLabel(settings.radius) + ' · 查询期间可切换来源，结果会按最后选择更新。';
            } else if (nearby.status === 'error') {
                contextTitle = nearby.location ? nearby.location.label : '附近门店';
                contextText = nearby.location
                    ? '半径 ' + radiusLabel(settings.radius) + ' · 查询失败，当前没有可用门店'
                    : '尚未选择位置';
                contextAction = 'location';
                contextActionLabel = '换位置';
            } else if (nearby.status === 'ready' && nearby.location) {
                contextTitle = nearby.location.label + ' · ' + radiusLabel(settings.radius) + ' 内';
                contextText = '门店会显示地址和可用的距离信息；没有距离时不显示。';
                contextAction = 'location';
                contextActionLabel = '换位置';
            } else {
                contextTitle = '尚未选择位置';
                contextText = '选择位置后查找附近门店；也可以先用美食类型决定。';
                contextAction = 'location';
                contextActionLabel = '选择位置';
            }
        } else {
            contextTitle = '我的候选';
            contextText = '共 ' + customTotal + ' 项 · 可用 ' + customActive.length + ' 项' +
                (excluded.length ? ' · 已暂时排除 ' + excluded.length + ' 项' : '') + '；不显示门店距离。';
            contextAction = 'edit';
            contextActionLabel = '编辑候选';
        }

        let layout = 'multi';
        let nearbyEmpty = false;
        let emptyTitle = '';
        let emptyHint = '';
        let single = null;
        let twoList = [];
        let listRows = [];
        let wheelRestaurants = [];
        let textRotation = 0;
        let totalCount = 0;
        let groupCount = 0;
        let countLine = '';
        let canRefresh = false;
        let needsRefresh = false;
        let refreshHint = '';

        const nearbyBlocked = source === 'nearby' && (this.ui.searching || nearby.status === 'error' ||
            (nearby.status === 'idle' && !nearby.location));
        if (source === 'nearby' && this.ui.searching) {
            layout = 'loading';
        } else if (source === 'nearby' && nearby.status === 'error') {
            layout = 'error';
        } else if (source === 'nearby' && nearby.status === 'idle' && !nearby.location) {
            layout = 'idle';
        } else {
            const active = source === 'nearby' ? (nearby.status === 'ready' ? nearby.candidates : [])
                : source === 'custom' ? customActive : foodCandidates;
            totalCount = active.length;
            if (!active.length) {
                layout = 'empty';
                if (source === 'nearby') {
                    nearbyEmpty = true;
                    emptyTitle = '附近没有找到门店';
                    emptyHint = (nearby.message || '周围未找到餐厅，请换个位置') + '。可以换个位置或重试。';
                } else if (source === 'custom') {
                    emptyTitle = customTotal === 0 ? '我的候选还是空的' : '候选都已被暂时排除';
                    emptyHint = customTotal === 0
                        ? '点「添加候选」手动填写，或用上方「最近尝试的菜 / 最近吃过的店 / 我收藏的店」替换我的候选。'
                        : '共 ' + customTotal + ' 项，已暂时排除 ' + excluded.length + ' 项；恢复后即可抽取，不会删除候选。';
                } else {
                    emptyTitle = '暂时没有可抽取的美食类型';
                    emptyHint = '请稍后重试，或切换到我的候选。';
                }
            } else if (active.length === 1) {
                layout = 'single';
                single = this.decorateCandidate(active[0]);
            } else if (active.length === 2) {
                layout = 'two';
                twoList = active.map(candidate => this.decorateCandidate(candidate));
            } else {
                layout = 'multi';
                listRows = active.map(candidate => this.decorateCandidate(candidate));
                const group = this.getGroup(active);
                groupCount = group.length;
                const anglePerSector = 360 / group.length;
                const clipPath = buildSectorClipPath(anglePerSector);
                wheelRestaurants = group.map((candidate, index) => ({
                    ...this.decorateCandidate(candidate),
                    angle: index * anglePerSector,
                    clipPath
                }));
                textRotation = anglePerSector / 2;
                countLine = active.length > MAX_WHEEL
                    ? '共 ' + active.length + ' 个候选 · 本轮转盘显示 ' + group.length + ' 个'
                    : '共 ' + active.length + ' 个候选';
                canRefresh = active.length > MAX_WHEEL;
                const threshold = Number(settings.refreshThreshold) || 3;
                needsRefresh = canRefresh && this.ui.spinCount >= threshold;
                if (canRefresh) {
                    refreshHint = needsRefresh
                        ? '已抽 ' + this.ui.spinCount + '/' + threshold + ' 次 · 下次点击将换组并直接抽取'
                        : '本组已抽 ' + this.ui.spinCount + '/' + threshold + ' 次 · 达到后下次点击换组并抽取';
                } else {
                    refreshHint = '共 ' + active.length + ' 个候选，已全部展示在本轮转盘中';
                }
            }
        }

        let result = null;
        if (this.ui.showResult && this.ui.resultCandidate) {
            const decorated = this.decorateCandidate(this.ui.resultCandidate);
            const resultSource = this.ui.resultSource || decorated.source || source;
            const resultActive = session.getActiveCandidates(resultSource);
            result = {
                ...decorated,
                source: resultSource,
                sourceLabel: SOURCE_LABEL[resultSource] || decorated.sourceLabel,
                fromRefresh: this.ui.resultFromRefresh,
                chosen: this.ui.resultChosen,
                canRetry: resultActive.length > 2
            };
        }

        const editDraft = this.ui.editDraft.map(item => {
            const excludedItem = this.ui.editExcluded.includes(item.id);
            return {
                ...item,
                excluded: excludedItem,
                metaText: excludedItem ? '暂时排除' : '可抽取'
            };
        });

        let spinLabel = '开始抽取';
        if (this.ui.isSpinning) spinLabel = '抽取中…';
        else if (needsRefresh) spinLabel = '换组并抽取';

        let reusedText = '';
        if (this.ui.reusedFromHome) {
            const locationText = source === 'nearby' && nearby.location && !this.ui.searching
                ? ' · ' + nearby.location.label : '';
            reusedText = '已沿用首页的「' + SOURCE_LABEL[source] + locationText + '」，' +
                (nearbyBlocked && !this.ui.searching ? '候选保持原状态' : totalCount + ' 个候选') + '未重新查询。';
        }

        const paw = turntableSettings.getPawStyle(settings.pawStyle);
        const pawIsAll = paw.key === 'all';
        const pawRowHeight = 136;
        const pawRow = pawIsAll
            ? turntableSettings.getPawRowStyles().map(item => ({
                ...item,
                width: Math.round(item.width * pawRowHeight / item.height)
            }))
            : [];
        this.ui.stateKey = this.computeStateKey();
        this.setData({
            pawStyle: paw.key,
            pawSrc: paw.src || '/assets/home/paws/paw-orange.png',
            pawWidth: paw.width,
            pawHeight: paw.height,
            pawIsAll,
            pawRow,
            pawRowHeight,
            source,
            sourceTabs,
            contextTitle,
            contextText,
            contextAction,
            contextActionLabel,
            layout,
            nearbyEmpty,
            emptyTitle,
            emptyHint,
            customExcludedCount: excluded.length,
            loadingLabel: this.ui.searching ? this.ui.searchingLabel : '',
            errorMessage: nearby.error || '',
            errorDetail: (nearby.error || '') + (contextTitle && contextTitle !== '附近门店' ? ' · ' + contextTitle : ''),
            single,
            twoList,
            totalCount,
            groupCount,
            countLine,
            view: this.ui.view,
            wheelRestaurants,
            textRotation,
            rotation: this.ui.rotation,
            duration: this.ui.duration,
            isSpinning: this.ui.isSpinning,
            spinLabel,
            spinCount: this.ui.spinCount,
            refreshThreshold: Number(settings.refreshThreshold) || 3,
            canRefresh,
            needsRefresh,
            refreshHint,
            listRows,
            showResult: this.ui.showResult,
            result,
            radiusLabel: radiusLabel(settings.radius),
            locationDenied: this.ui.locationDenied,
            reusedFromHome: this.ui.reusedFromHome,
            reusedText,
            notice: this.ui.notice,
            showEditSheet: this.ui.showEditSheet,
            editDraft,
            editError: this.ui.editError,
            draftAvailable: editDraft.filter(item => !item.excluded).length
        });
    },

    goToSettings() {
        if (this.ui && this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        wx.navigateTo({ url: '/pages/settings/index' });
    },

    changeSource(key) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        if (!SOURCE_LABEL[key] || key === session.getSource()) return;
        this.cancelPendingLookup(false);
        session.setSource(key);
        if (key === 'food') session.ensureFoodCandidates(locationService.foodTypes());
        this.resetTransient();
        this.renderView();
    },

    switchSource(e) {
        const key = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.source;
        this.changeSource(key);
    },

    useFoodSource() {
        this.ensureUi();
        if (session.getSource() === 'food') {
            this.ui.locationDenied = false;
            this.renderView();
            return;
        }
        this.changeSource('food');
    },

    // 用单一来源替换“我的候选”：各按钮独立取值，点击后直接展示该来源的候选列表。
    replaceCustomFromSource(e) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        const key = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.source;
        const meta = CUSTOM_SOURCE_META[key];
        if (!meta) return;
        let names = [];
        if (key === 'recentDishes') {
            names = collectRecentDishNames();
        } else if (key === 'recentStores') {
            names = collectRecentStoreNames();
        } else {
            storeFavorites.loadFromStorage();
            names = collectStoreFavoriteNames();
        }
        if (!names.length) {
            this.ui.notice = meta.emptyNotice;
            this.renderView();
            return;
        }
        const nextItems = names.map((name, index) => ({ id: 'custom_' + index, name }));
        const base = this.ui.settings || turntableSettings.normalizeSettings({});
        const nextSettings = {
            ...base,
            customListItems: nextItems,
            customItems: names,
            customListText: names.join('\n')
        };
        const saved = turntableSettings.saveSettings(nextSettings);
        if (!saved.ok) {
            console.warn('快捷生成候选保存失败', saved.error);
            this.ui.notice = '生成候选失败，原有我的候选未改动；请重试。';
            this.renderView();
            return;
        }
        this.ui.settings = saved.settings;
        session.setCustomItems(saved.settings.customListItems);
        session.setCustomExcluded([]);
        if (session.getSource() !== 'custom') session.setSource('custom');
        this.resetTransient();
        this.ui.notice = meta.noticePrefix + names.length + meta.noticeSuffix;
        toast('已替换为 ' + names.length + ' 项候选');
        this.renderView();
    },

    dismissDenied() {
        this.ensureUi();
        this.ui.locationDenied = false;
        this.renderView();
    },

    dismissNotice() {
        this.ensureUi();
        this.ui.notice = '';
        this.renderView();
    },

    dismissReusedBanner() {
        this.ensureUi();
        this.ui.reusedFromHome = false;
        this.renderView();
    },

    chooseLocation() {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        const nearby = session.getNearby();
        const location = nearby.location;
        wx.chooseLocation({
            latitude: location && location.latitude ? location.latitude : undefined,
            longitude: location && location.longitude ? location.longitude : undefined,
            success: res => {
                this.startNearbyLookup({
                    label: res.name || res.address || '已选位置',
                    latitude: res.latitude,
                    longitude: res.longitude
                });
            },
            fail: err => {
                if (/cancel/.test((err && err.errMsg) || '')) return;
                this.ui.locationDenied = true;
                wx.showToast({ title: '无法选择位置，请检查定位权限', icon: 'none' });
                this.renderView();
            }
        });
    },

    startNearbyLookup(place) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return Promise.resolve(false);
        }
        this.cancelPendingLookup(false);
        const token = session.beginRequest('nearby', place);
        const lookup = {};
        this.ui.lookup = lookup;
        this.ui.lookupToken = token;
        this.ui.lookupPlace = place;
        this.ui.searching = true;
        this.ui.searchingLabel = place.label;
        this.ui.locationDenied = false;
        this.ui.reusedFromHome = false;
        this.ui.notice = '';
        this.ui.showResult = false;
        this.ui.resultCandidate = null;
        this.ui.resultSource = '';
        this.ui.resultFromRefresh = false;
        this.ui.resultChosen = false;
        this.ui.groupStart = 0;
        this.ui.spinCount = 0;
        this.ui.view = 'wheel';
        session.setSource('nearby');
        this.renderView();

        const radius = session.getRadius() || 2000;
        let pending;
        try {
            pending = locationService.searchNearbyRestaurants(place.latitude, place.longitude, radius);
        } catch (err) {
            pending = Promise.reject(err);
        }
        return Promise.resolve(pending).then(result => {
            if (this.ui.lookup !== lookup || !session.isCurrentRequest(token)) return false;
            this.ui.lookup = null;
            this.ui.lookupToken = null;
            this.ui.lookupPlace = null;
            this.ui.searching = false;
            this.ui.searchingLabel = '';
            const normalized = result && typeof result === 'object' ? result : {};
            const list = Array.isArray(normalized.list) ? normalized.list : [];
            if (normalized.reason === 'error' || !Array.isArray(normalized.list)) {
                session.applyNearbyFailure(token, place, normalized.message || '网络异常，请重试');
            } else {
                session.applyNearbySuccess(token, place, list);
            }
            this.resetTransient();
            this.renderView();
            return true;
        }).catch(err => {
            if (this.ui.lookup !== lookup || !session.isCurrentRequest(token)) return false;
            this.ui.lookup = null;
            this.ui.lookupToken = null;
            this.ui.lookupPlace = null;
            this.ui.searching = false;
            this.ui.searchingLabel = '';
            console.warn('附近门店查询异常', err && (err.errMsg || err.message));
            session.applyNearbyFailure(token, place, '网络异常，请重试');
            this.resetTransient();
            this.renderView();
            return true;
        });
    },

    retryNearby() {
        this.ensureUi();
        if (this.ui.isSpinning) return;
        const location = session.getNearby().location;
        if (!location) {
            this.chooseLocation();
            return;
        }
        return this.startNearbyLookup(location);
    },

    setView(e) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        const view = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.view;
        if (view !== 'wheel' && view !== 'list') return;
        this.ui.view = view;
        this.renderView();
    },

    startSpin() {
        this.ensureUi();
        if (this.ui.isSpinning) return;
        const source = session.getSource();
        if (!source) return;
        if (source === 'nearby' && (this.ui.searching || session.getNearby().status !== 'ready')) return;
        const list = this.getActiveList();
        if (list.length <= 2) return;

        const settings = this.ui.settings || turntableSettings.normalizeSettings({});
        const threshold = Number(settings.refreshThreshold) || 3;
        const beforeGroup = this.getGroup(list).map(item => item.id);
        let refreshed = false;
        if (list.length > MAX_WHEEL && this.ui.spinCount >= threshold) {
            this.ui.groupStart = (this.ui.groupStart + MAX_WHEEL) % list.length;
            this.ui.spinCount = 0;
            refreshed = true;
            this.ui.notice = '已达到刷新次数，已换组并直接开始抽取';
        } else {
            this.ui.notice = '';
        }
        const group = this.getGroup(list);
        const lockedGroup = group.slice();
        const afterGroup = lockedGroup.map(item => item.id);
        const randomIndex = Math.floor(Math.random() * lockedGroup.length);
        const selected = lockedGroup[randomIndex];
        const count = lockedGroup.length;
        const anglePerSector = 360 / count;
        const sectorCenterAngle = randomIndex * anglePerSector + anglePerSector / 2;
        const targetVisualAngle = (360 - sectorCenterAngle) % 360;
        const currentRotation = this.ui.rotation || 0;
        const currentVisualAngle = ((currentRotation % 360) + 360) % 360;
        let diff = targetVisualAngle - currentVisualAngle;
        if (diff < 0) diff += 360;
        const finalRotation = currentRotation + 360 * 5 + diff;

        this.cancelSpinTimerOnly();
        const token = this.ui.spinToken;
        this.ui.isSpinning = true;
        this.ui.spinCount = refreshed ? 1 : this.ui.spinCount + 1;
        this.ui.rotation = finalRotation;
        this.ui.duration = SPIN_DURATION;
        this.ui.lockSnapshot = {
            token,
            source,
            groupIds: afterGroup,
            selectedId: selected.id,
            selected,
            refreshed,
            groupChanged: refreshed && afterGroup.some(id => !beforeGroup.includes(id))
        };
        this.ui.showResult = false;
        this.ui.resultCandidate = null;
        this.ui.resultSource = '';
        this.ui.resultFromRefresh = false;
        this.ui.resultChosen = false;
        this.renderView();

        this.ui.spinTimer = setTimeout(() => this.finishSpin(token), SPIN_MS);
    },

    finishSpin(token) {
        this.ensureUi();
        const lock = this.ui.lockSnapshot;
        if (!lock || lock.token !== token) return;
        this.ui.spinTimer = null;
        this.ui.isSpinning = false;
        this.ui.duration = 0;
        const source = session.getSource();
        if (source !== lock.source) {
            this.ui.lockSnapshot = null;
            this.renderView();
            return;
        }
        const active = this.getActiveList();
        const selected = active.find(item => item.id === lock.selectedId && lock.groupIds.includes(item.id));
        this.ui.lockSnapshot = null;
        if (!selected) {
            this.renderView();
            return;
        }
        this.ui.resultCandidate = selected;
        this.ui.resultSource = lock.source;
        this.ui.resultFromRefresh = !!lock.refreshed;
        this.ui.resultChosen = false;
        this.ui.showResult = true;
        this.renderView();
    },

    chooseCandidate(e) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        const id = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id;
        const candidate = this.getActiveList().find(item => item.id === id);
        if (!candidate) return;
        this.ui.resultCandidate = candidate;
        this.ui.resultSource = session.getSource();
        this.ui.resultFromRefresh = false;
        this.ui.resultChosen = false;
        this.ui.showResult = true;
        this.ui.notice = '';
        this.renderView();
    },

    closeResult() {
        this.ensureUi();
        this.ui.showResult = false;
        this.ui.resultCandidate = null;
        this.ui.resultSource = '';
        this.ui.resultFromRefresh = false;
        this.ui.resultChosen = false;
        this.ui.notice = '';
        this.renderView();
    },

    stopProp() { },

    chooseResult() {
        this.ensureUi();
        if (!this.ui.resultCandidate) return;
        const candidate = this.ui.resultCandidate;
        const title = candidate.name || candidate.title || '';
        try {
            wx.setStorageSync('mealChoice', { key: 'out:' + title, at: Date.now() });
        } catch (err) {
            console.warn('选择保存失败', err && (err.message || err.errMsg));
            toast('选择未保存，请重试');
            return;
        }
        this.ui.resultChosen = true;
        let historySaved = true;
        if (isStoreCandidate(candidate)) {
            historySaved = recentChoices.recordEatenStore(candidate);
            if (!historySaved) console.warn('最近吃过的店保存失败');
        }
        toast(historySaved ? '选好了，开饭啦！' : '已选定，但最近吃过的店未保存');
        this.renderView();
    },

    navigateResult() {
        this.ensureUi();
        const candidate = this.ui.resultCandidate;
        if (!isStoreCandidate(candidate)) return;
        wx.openLocation({
            latitude: candidate.latitude,
            longitude: candidate.longitude,
            name: candidate.name || candidate.title || '',
            address: candidate.address || '',
            success: () => this.closeResult(),
            fail: () => toast('地图打开失败')
        });
    },

    retryFromResult() {
        this.ensureUi();
        if (this.ui.isSpinning || !this.ui.showResult) return;
        this.ui.showResult = false;
        this.ui.resultCandidate = null;
        this.ui.resultSource = '';
        this.ui.resultFromRefresh = false;
        this.ui.resultChosen = false;
        this.ui.view = 'wheel';
        if (this.getActiveList().length > 2) {
            this.startSpin();
        } else {
            this.renderView();
        }
    },

    toggleStoreFavorite(e) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        const dataset = (e && e.currentTarget && e.currentTarget.dataset) || {};
        const id = dataset.id;
        const source = dataset.source || 'nearby';
        const candidates = this.getActiveList()
            .concat(this.ui.resultCandidate ? [this.ui.resultCandidate] : []);
        const candidate = candidates.find(item => item.id === id && (item.source || 'nearby') === source);
        if (!candidate || !isStoreCandidate(candidate)) return;
        const wasFavorite = storeFavorites.isFavorite(candidate);
        const saved = wasFavorite ? storeFavorites.removeFavorite(candidate) : storeFavorites.addFavorite(candidate);
        if (!saved) {
            toast(wasFavorite ? '取消收藏失败，请重试' : '收藏门店失败，请重试');
            return;
        }
        toast(wasFavorite ? '已取消收藏门店' : '已收藏门店');
        this.renderView();
    },

    openEditSheet(addBlank) {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        this.ui.editDraft = session.getCustomItems().map(item => ({ ...item }));
        this.ui.editExcluded = session.getCustomExcluded();
        this.ui.editError = '';
        if (addBlank) {
            this.ui.editDraft = this.ui.editDraft.concat([{
                id: turntableSettings.nextCustomId(this.ui.editDraft),
                name: ''
            }]);
        }
        this.ui.showEditSheet = true;
        this.renderView();
    },

    openEditSheetWithBlank() {
        this.openEditSheet(true);
    },

    cancelEditSheet() {
        this.ensureUi();
        this.ui.showEditSheet = false;
        this.ui.editDraft = [];
        this.ui.editExcluded = [];
        this.ui.editError = '';
        this.renderView();
    },

    onEditInput(e) {
        this.ensureUi();
        const id = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id;
        const value = e && e.detail ? e.detail.value : '';
        const item = this.ui.editDraft.find(entry => entry.id === id);
        if (item) item.name = value;
    },

    toggleEditExclude(e) {
        this.ensureUi();
        if (this.ui.isSpinning) return;
        const id = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id;
        if (!this.ui.editDraft.some(item => item.id === id)) return;
        if (this.ui.editExcluded.includes(id)) {
            this.ui.editExcluded = this.ui.editExcluded.filter(item => item !== id);
        } else {
            this.ui.editExcluded = this.ui.editExcluded.concat([id]);
        }
        this.ui.editError = '';
        this.renderView();
    },

    addEditCandidate() {
        this.ensureUi();
        if (this.ui.isSpinning) return;
        this.ui.editDraft = this.ui.editDraft.concat([{
            id: turntableSettings.nextCustomId(this.ui.editDraft),
            name: ''
        }]);
        this.ui.editError = '';
        this.renderView();
    },

    removeEditCandidate(e) {
        this.ensureUi();
        if (this.ui.isSpinning) return;
        const id = e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.id;
        if (!this.ui.editDraft.some(item => item.id === id)) return;
        this.ui.editDraft = this.ui.editDraft.filter(item => item.id !== id);
        this.ui.editExcluded = this.ui.editExcluded.filter(item => item !== id);
        this.ui.editError = '';
        this.renderView();
    },

    saveEditSheet() {
        this.ensureUi();
        if (this.ui.isSpinning) return;
        const draft = this.ui.editDraft || [];
        // 留空的行视为放弃新增，保存时忽略；允许保存空列表以彻底清空候选。
        const cleaned = draft
            .map(item => ({ id: item.id, name: String(item.name || '').trim() }))
            .filter(item => item.name);
        const base = this.ui.settings || turntableSettings.normalizeSettings({});
        const names = cleaned.map(item => item.name);
        const nextSettings = {
            ...base,
            customListItems: cleaned,
            customItems: names,
            customListText: names.join('\n')
        };
        const saved = turntableSettings.saveSettings(nextSettings);
        if (!saved.ok) {
            console.warn('我的候选保存失败', saved.error);
            this.ui.editError = '保存失败，修改和输入已保留；请重试或取消。';
            this.renderView();
            return;
        }
        this.ui.settings = saved.settings;
        session.setCustomItems(saved.settings.customListItems);
        const validIds = saved.settings.customListItems.map(item => item.id);
        session.setCustomExcluded((this.ui.editExcluded || []).filter(id => validIds.includes(id)));
        this.ui.showEditSheet = false;
        this.ui.editDraft = [];
        this.ui.editExcluded = [];
        this.ui.editError = '';
        if (session.getSource() === 'custom') {
            this.resetTransient();
        }
        toast('我的候选已保存');
        this.renderView();
    },

    restoreAllExcluded() {
        this.ensureUi();
        if (this.ui.isSpinning) {
            toast('抽取中，请稍候');
            return;
        }
        session.setCustomExcluded([]);
        this.resetTransient();
        this.renderView();
    }
});
