// pages/find-recipes/index.js
const recipeService = require('../../services/recipes');
const recipeContent = require('../../services/recipe-content');

function consumeSelectedNames() {
    try {
        const app = getApp();
        const raw = app && app.globalData ? app.globalData.findRecipesNames : null;
        if (app && app.globalData) app.globalData.findRecipesNames = null;
        if (!Array.isArray(raw)) return [];
        return raw.filter(name => typeof name === 'string' && name.trim());
    } catch (err) {
        console.warn('找菜已选食材读取失败', err && (err.message || err.errMsg));
        return [];
    }
}

function decorate(entry) {
    return {
        id: entry.id,
        title: entry.title,
        time: entry.time,
        timeText: recipeContent.formatTime(entry),
        usedText: entry.used.join('、'),
        missingText: entry.missing.join('、'),
        usedCount: entry.used.length,
        missingCount: entry.missing.length
    };
}

Page({
    data: {
        resultTab: 'all',
        allHits: [],
        partialHits: [],
        resultSelectedNames: [],
        resultCounts: { all: 0, partial: 0 }
    },

    onLoad() {
        const names = consumeSelectedNames();
        if (!names.length) return;
        const result = recipeService.findByIngredients(names);
        const allHits = result.allHits.map(decorate);
        const partialHits = result.partialHits.map(decorate);
        this.setData({
            resultTab: allHits.length ? 'all' : 'partial',
            allHits,
            partialHits,
            resultSelectedNames: names,
            resultCounts: { all: allHits.length, partial: partialHits.length }
        });
    },

    switchResultTab(e) {
        this.setData({ resultTab: e.currentTarget.dataset.tab });
    },

    openResultRecipe(e) {
        const { id, name } = e.currentTarget.dataset;
        const query = [id ? 'id=' + encodeURIComponent(id) : '', name ? 'name=' + encodeURIComponent(name) : '']
            .filter(Boolean).join('&');
        wx.navigateTo({ url: '/pages/recipe-detail/index?' + query });
    }
});
