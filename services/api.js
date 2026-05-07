// services/api.js – integration with Lucky Cola API using wx.request
const localRecipes = require('./local_recipes');
const LUCKY_COLA_URL = 'https://luckycola.com.cn/food/getFoodMenu';
const APP_KEY = '6924650eb1a17b660a354803'; // provided by user
const UID = 'O4LUOr1763992846827Mi5PfEs2Yl'; // provided by user

/**
 * Helper to perform a POST request to the Lucky Cola API.
 * The API expects a JSON body with { appKey, foodTitle, uid }.
 * @param {string} foodTitle – the title or keyword to search for.
 * @returns {Promise<Object[]>} – resolves with the array of recipes.
 */
function postToLuckyCola(foodTitle) {
    const requestBody = JSON.stringify({
        appKey: APP_KEY,
        foodTitle: foodTitle,
        uid: UID
    });
    return new Promise((resolve, reject) => {
        wx.request({
            url: LUCKY_COLA_URL,
            method: 'POST',
            data: requestBody,
            header: { 'Content-Type': 'application/json' },
            success: (res) => {
                // Expected response: { code, msg, data: { foodMenu: [...] } }
                if (res && res.data && res.data.data && Array.isArray(res.data.data.foodMenu)) {
                    resolve(res.data.data.foodMenu);
                } else {
                    resolve([]);
                }
            },
            fail: (err) => {
                reject(err);
            }
        });
    });
}

const api = {
    /**
     * Fetch recipes matching a title or keyword.
     * @param {string} query – search keyword (food title).
     */
    fetchFoodMenu: (query) => {
        return postToLuckyCola(query);
    },

    /**
     * Get a random recipe.
     * The Lucky Cola API does not provide a dedicated random endpoint,
     * so we perform a generic search (empty title) and pick a random item.
     */
    fetchRandomRecipe: () => {
        // Return a random local recipe immediately
        // The API lookup for details will happen in getRecipeById
        if (localRecipes && localRecipes.length > 0) {
            const idx = Math.floor(Math.random() * localRecipes.length);
            // Attach a stable ID so we can look it up later
            const item = { ...localRecipes[idx], id: `local_${idx}` };
            return Promise.resolve(item);
        }
    }
};

module.exports = api;
