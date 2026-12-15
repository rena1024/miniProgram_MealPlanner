// services/api.js – 在线菜谱接口已停用，保留本地随机入口。
const localRecipes = require('./local_recipes');

const api = {
    /**
     * 在线菜谱补充已停用；保留 Promise 接口便于调用方统一处理。
     */
    fetchFoodMenu: () => {
        return Promise.reject(new Error('在线菜谱服务已停用'));
    },

    /**
     * 返回本地随机菜谱。
     */
    fetchRandomRecipe: () => {
        if (localRecipes && localRecipes.length > 0) {
            const idx = Math.floor(Math.random() * localRecipes.length);
            const item = { ...localRecipes[idx] };
            return Promise.resolve(item);
        }
        return Promise.resolve(null);
    }
};

module.exports = api;
