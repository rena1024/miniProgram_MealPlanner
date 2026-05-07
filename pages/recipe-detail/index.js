// pages/recipe-detail/index.js
const recipeService = require('../../services/recipes');
const inventoryService = require('../../services/inventory');
const shoppingListService = require('../../services/shopping-list');
const favoritesService = require('../../services/favorites');
const cookedService = require('../../services/cooked');

Page({
    data: {
        recipe: null,
        ingredientsStatus: [],
        missingCount: 0,
        isFavorite: false,
        isCooked: false,
        loading: true
    },

    async onLoad(options) {
        const name = options.name;

        if (!name) {
            wx.showToast({
                title: '菜谱名称缺失',
                icon: 'none'
            });
            return;
        }

        try {
            const recipe = await recipeService.getRecipeByName(decodeURIComponent(name));

            if (recipe) {
                // Check if favorited or cooked
                const isFavorite = favoritesService.isFavorite(recipe.name || recipe.title);
                const isCooked = cookedService.isCooked(recipe.name || recipe.title);

                this.setData({
                    recipe,
                    loading: false,
                    isFavorite,
                    isCooked
                });
                this.checkIngredients(recipe);
            } else {
                wx.showModal({
                    title: '🐱',
                    content: '喵呜～这道菜本喵还不会做呢～',
                    showCancel: false,
                    confirmText: '好的',
                    success: () => {
                        wx.navigateBack();
                    }
                });
                this.setData({ loading: false });
            }
        } catch (error) {
            wx.showModal({
                title: '🐱',
                content: '喵呜～这道菜本喵还不会做呢～',
                showCancel: false,
                confirmText: '好的',
                success: () => {
                    wx.navigateBack();
                }
            });
            this.setData({ loading: false });
        }
    },

    checkIngredients(recipe) {
        if (!recipe.ingredients || recipe.ingredients.length === 0) {
            this.setData({
                ingredientsStatus: [],
                missingCount: 0
            });
            return;
        }

        const inventory = inventoryService.getItems();
        const inventoryNames = inventory.map(i => i.name.toLowerCase());

        let missing = 0;
        const status = recipe.ingredients.map(ing => {
            const ingName = ing.toLowerCase();
            const has = inventoryNames.some(inv =>
                inv.includes(ingName) || ingName.includes(inv)
            );
            if (!has) missing++;
            return { name: ing, has };
        });

        this.setData({
            ingredientsStatus: status,
            missingCount: missing
        });
    },

    onAddShoppingList() {
        const missing = this.data.ingredientsStatus.filter(i => !i.has);
        if (missing.length === 0) {
            wx.showToast({
                title: '没有缺失的食材',
                icon: 'none'
            });
            return;
        }

        // Add missing ingredients to shopping list
        const missingNames = missing.map(item => item.name);
        // Get recipe name from recipe object - check all possible fields
        const recipe = this.data.recipe;
        const recipeName = recipe.title || recipe.name || '未知菜谱';


        shoppingListService.addItems(missingNames, recipeName);

        wx.showToast({
            title: `已加入 ${missing.length} 样食材到购物清单`,
            icon: 'success'
        });
    },

    onToggleFavorite() {
        const newState = !this.data.isFavorite;
        this.setData({ isFavorite: newState });

        if (newState) {
            favoritesService.addFavorite(this.data.recipe);
        } else {
            favoritesService.removeFavorite(this.data.recipe.name || this.data.recipe.title);
        }

        wx.showToast({
            title: newState ? '已收藏' : '已取消收藏',
            icon: 'none'
        });
    },

    onToggleCooked() {
        const newState = !this.data.isCooked;
        this.setData({ isCooked: newState });

        if (newState) {
            cookedService.addCooked(this.data.recipe);
            wx.showToast({
                title: '已标记为做过',
                icon: 'success'
            });
        } else {
            cookedService.removeCooked(this.data.recipe.name || this.data.recipe.title);
            wx.showToast({
                title: '已取消标记',
                icon: 'none'
            });
        }
    }
})
