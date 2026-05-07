// pages/recipes/recipes.js
const recipeService = require('../../services/recipes');

Page({
    data: {
        recipes: [],
        activeFilter: 'all',
        searchQuery: ''
    },

    onShow() {
        this.loadRecipes();
    },

    loadRecipes() {
        let results = [];

        // 1. Search
        results = recipeService.search(this.data.searchQuery);

        // 2. Filter
        if (this.data.activeFilter !== 'all') {
            results = results.filter(r => r.tags.includes(this.data.activeFilter));
        }

        // 3. Match Inventory (Calculate missing count)
        // Note: recipeService.recommendByInventory() already does this matching logic, 
        // but here we might want to preserve the search/filter order.
        // For simplicity, let's re-use the logic or just map it.
        // Let's use recommendByInventory to get the missing counts, then filter/search.

        const allWithMatch = recipeService.recommendByInventory();

        // Re-apply search and filter on the matched list
        let finalResults = allWithMatch;

        if (this.data.searchQuery) {
            finalResults = finalResults.filter(r =>
                r.title.includes(this.data.searchQuery) ||
                r.ingredients.some(ing => ing.includes(this.data.searchQuery))
            );
        }

        if (this.data.activeFilter !== 'all') {
            finalResults = finalResults.filter(r => r.tags.includes(this.data.activeFilter));
        }

        this.setData({ recipes: finalResults });
    },

    onSearchInput(e) {
        this.setData({ searchQuery: e.detail.value }, () => {
            this.loadRecipes();
        });
    },

    onFilterTap(e) {
        this.setData({ activeFilter: e.currentTarget.dataset.filter }, () => {
            this.loadRecipes();
        });
    },

    goToDetail(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/recipe-detail/index?id=${id}`
        });
    }
})
