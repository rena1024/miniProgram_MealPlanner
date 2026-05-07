const api = require('./api');
const inventoryService = require('./inventory');

class RecipeService {
    constructor() {
        // Cache for category lists to avoid repeated calls
        this.categoryCache = {};
    }

    /**
     * Transform API meal object to App recipe object
     */
    _transformMeal(meal) {
        if (!meal) return null;

        // Handle Local Recipe Format
        if (meal.name && Array.isArray(meal.ingredients) && Array.isArray(meal.steps)) {
            // Map difficulty number to string if needed, or keep as number
            // Local format: difficulty is 1, 2, 3
            return {
                id: meal.id || Math.random().toString(36).substr(2, 9),
                title: meal.name,
                image: meal.image || '', // Local recipes might not have images yet
                ingredients: meal.ingredients, // Already an array of strings
                steps: meal.steps.map((step, index) => ({ text: step, index: index + 1 })),
                difficulty: meal.difficulty || 1,
                tags: [meal.category, meal.healthy ? '健康' : ''].filter(Boolean),
                time: meal.time,
                calories: meal.calories,
                raw: meal
            };
        }

        // Handle Lucky Cola API Format
        // Ingredients: object {name: amount}
        const ingredients = [];
        if (meal.ingredients && typeof meal.ingredients === 'object') {
            for (const [name, amount] of Object.entries(meal.ingredients)) {
                ingredients.push(`${name} ${amount}`.trim());
            }
        }
        // Steps: array of {index, image, content}
        const steps = [];
        if (Array.isArray(meal.steps)) {
            for (const step of meal.steps) {
                if (step && step.content) {
                    steps.push({ text: step.content });
                }
            }
        }
        // Tags: combine existing tags array with other metadata
        let tags = [];
        if (Array.isArray(meal.tags)) {
            tags = tags.concat(meal.tags);
        }
        // Add craft, level, flavor as tags for better filtering
        if (meal.craft) tags.push(meal.craft);
        if (meal.level) tags.push(meal.level);
        if (meal.flavor) tags.push(meal.flavor);
        // Difficulty estimation based on level string
        let difficulty = 1;
        const level = (meal.level || '').toLowerCase();
        if (level.includes('普通') || level.includes('easy')) difficulty = 1;
        else if (level.includes('中等') || level.includes('medium')) difficulty = 2;
        else if (level.includes('困难') || level.includes('hard')) difficulty = 3;
        // Return unified recipe object
        return {
            id: meal.id || meal._id || '',
            title: meal.title || '',
            image: meal.image || '',
            ingredients: ingredients,
            steps: steps,
            difficulty: difficulty,
            tags: tags,
            // Preserve original fields for possible future use
            raw: meal
        };
    }

    /**
     * Get a random recipe
     */
    async getRandomRecipe() {
        try {
            const meal = await api.fetchRandomRecipe();
            return this._transformMeal(meal);
        } catch (error) {
            return null;
        }
    }

    /**
     * Search recipes
     * @param {string} query 
     */
    async search(query) {
        try {
            const meals = await api.fetchFoodMenu(query);
            return meals.map(this._transformMeal);
        } catch (error) {
            return [];
        }
    }

    /**
     * Get recipe by name
     * @param {string} name - Recipe name
     */
    async getRecipeByName(name) {
        try {
            if (!name) return null;

            const localRecipes = require('./local_recipes');

            // 1. Search in local recipes first
            const localRecipe = localRecipes.find(recipe => recipe.name === name);

            if (localRecipe) {
                return this._transformMeal(localRecipe);
            }

            // 2. If not in local, search API
            const apiResults = await api.fetchFoodMenu(name);
            if (apiResults && apiResults.length > 0) {
                return this._transformMeal(apiResults[0]);
            }

            return null;
        } catch (error) {
            return null;
        }
    }

    /**
     * @deprecated Use getRecipeByName instead
     * Get recipe by ID (kept for backward compatibility)
     */
    async getRecipeById(id) {
        // For backward compatibility, try to extract name from local ID
        if (id && id.toString().startsWith('local_')) {
            const idx = parseInt(id.split('_')[1]);
            const localRecipes = require('./local_recipes');
            if (localRecipes[idx]) {
                return this.getRecipeByName(localRecipes[idx].name);
            }
        }

        // Otherwise, treat as name
        return this.getRecipeByName(id);
    }

    /**
     * Recommend recipes based on tags and cuisine type
     * @param {string[]} tags - Array of selected tags
     * @param {string} cuisineType - 'all', '中餐', '西餐'
     */
    async recommend(tags = [], cuisineType = 'all') {
        try {
            const localRecipes = require('./local_recipes');

            // 1. Filter Local Recipes
            let candidates = localRecipes.map((item, index) => ({ ...item, id: `local_${index}` }));

            // Filter by Cuisine
            if (cuisineType !== 'all') {
                candidates = candidates.filter(item => item.cuisineType === cuisineType);
            }

            // Filter by Tags
            if (tags && tags.length > 0) {
                candidates = candidates.filter(item => {
                    return tags.every(tag => {
                        if (tag === '清库存') {
                            // Special handling - this tag doesn't filter, just enables priority
                            return true;
                        }
                        if (tag === '快乐餐') {
                            return item.calories > 400 || (item.category && ['面', '汉堡', '炸鸡', '披萨'].some(c => item.category.includes(c)));
                        }
                        if (tag === '家常') {
                            return item.category && ['家常', '川菜', '湘菜'].some(c => item.category.includes(c));
                        }
                        if (tag === '减脂') {
                            return item.calories < 400 || item.healthy === true;
                        }
                        if (tag === '快手') {
                            return item.time <= 15;
                        }
                        if (tag === '速食') {
                            // Instant food: very quick (<=10 min) or specific categories
                            return item.category == ['速食'];
                        }
                        if (tag === '辣') {
                            // Fuzzy matching for spicy - check name and ingredients
                            const spicyKeywords = ['辣', '麻辣', '香辣', '酸辣', '泡椒', '剁椒', '辣椒', '花椒', '川', '湘'];
                            return spicyKeywords.some(keyword =>
                                (item.name && item.name.includes(keyword)) ||
                                (item.ingredients && item.ingredients.some(ing => ing.includes(keyword)))
                            );
                        }
                        if (tag === '素') {
                            // Vegetarian: exclude recipes with meat keywords
                            const meatKeywords = ['肉', '鸡', '鸭', '鱼', '虾', '蟹', '猪', '牛', '羊', '排骨', '火腿', '香肠', '培根', '海鲜', '花蛤', '海参', '鳝'];
                            const hasMeat = meatKeywords.some(keyword =>
                                (item.name && item.name.includes(keyword)) ||
                                (item.ingredients && item.ingredients.some(ing => ing.includes(keyword)))
                            );
                            return !hasMeat; // Return true if NO meat found
                        }
                        if (tag === '甜点' || tag === '甜品') {
                            // Desserts: match dessert and baking categories
                            return item.category && ['甜品', '烘焙', '饮品'].some(c => item.category.includes(c));
                        }
                        // Generic tag matching for other tags
                        return (item.name && item.name.includes(tag)) ||
                            (item.category && item.category.includes(tag)) ||
                            (item.ingredients && item.ingredients.some(ing => ing.includes(tag)));
                    });
                });
            }

            // 2. Prioritize recipes using urgent inventory items (ONLY if 清库存 tag is selected)
            const hasEliminateInventoryTag = tags && tags.includes('清库存');
            if (hasEliminateInventoryTag) {
                const urgentItems = inventoryService.getExpiringItems(3); // Get items expiring in 3 days
                if (urgentItems.length > 0 && candidates.length > 0) {
                    // Score each candidate based on how many urgent ingredients it uses
                    const scoredCandidates = candidates.map(recipe => {
                        let score = 0;
                        if (recipe.ingredients) {
                            urgentItems.forEach(urgentItem => {
                                const itemName = urgentItem.name.toLowerCase();
                                const hasIngredient = recipe.ingredients.some(ing =>
                                    ing.toLowerCase().includes(itemName) || itemName.includes(ing.toLowerCase())
                                );
                                if (hasIngredient) {
                                    // Higher score for items expiring sooner
                                    score += (4 - urgentItem.daysLeft) || 1;
                                }
                            });
                        }
                        return { recipe, score };
                    });

                    // Sort by score (descending)
                    scoredCandidates.sort((a, b) => b.score - a.score);

                    // If we have recipes with urgent ingredients, prioritize them
                    const withUrgentIngredients = scoredCandidates.filter(c => c.score > 0);
                    if (withUrgentIngredients.length > 0) {
                        // Pick randomly from top 3 recipes with urgent ingredients
                        const topCandidates = withUrgentIngredients.slice(0, Math.min(3, withUrgentIngredients.length));
                        const selected = topCandidates[Math.floor(Math.random() * topCandidates.length)];
                        return this._transformMeal(selected.recipe);
                    }
                }
            }

            // 3. Check if we need to supplement with API results
            const needsApiSupplement = candidates.length < 5 && (tags.length > 0 || cuisineType !== 'all');

            if (needsApiSupplement) {

                // Use cuisineType or first tag as the primary search query
                const primaryQuery = cuisineType !== 'all' ? cuisineType : (tags.length > 0 ? tags[0] : '');

                const meals = await api.fetchFoodMenu(primaryQuery);

                if (meals && meals.length > 0) {
                    // Filter API results to match ALL selected tags
                    let filteredMeals = meals;

                    if (tags.length > 0) {
                        filteredMeals = meals.filter(meal => {
                            return tags.every(tag => {
                                // Transform meal to get tags
                                const transformed = this._transformMeal(meal);
                                if (!transformed) return false;

                                // Check if tag matches in title, tags, or other fields
                                const matchesTitle = transformed.title && transformed.title.includes(tag);
                                const matchesTags = transformed.tags && transformed.tags.some(t => t.includes(tag));
                                const matchesIngredients = transformed.ingredients &&
                                    transformed.ingredients.some(ing => ing.includes(tag));

                                const matches = matchesTitle || matchesTags || matchesIngredients;
                                if (!matches) {
                                }
                                return matches;
                            });
                        });
                    }

                    if (filteredMeals.length > 0) {
                        // Combine local and API results
                        const combinedCandidates = [...candidates, ...filteredMeals];
                        const randomItem = combinedCandidates[Math.floor(Math.random() * combinedCandidates.length)];
                        return this._transformMeal(randomItem);
                    } else {
                    }
                }
            }

            // 4. Return Local Match if available (>= 5 candidates or API supplement failed)
            if (candidates.length > 0) {
                const randomItem = candidates[Math.floor(Math.random() * candidates.length)];
                return this._transformMeal(randomItem);
            }

            return null;
        } catch (error) {
            return null;
        }
    }

    /**
     * Recommend recipes based on inventory (Mock implementation for now as API search is limited)
     * In a real app, we would need an API that supports searching by multiple ingredients
     */
    recommendByInventory() {
        // For now, return a few random ones from cache or mock
        // Since we switched to API, this complex logic is hard to replicate without a proper backend
        // We will return empty or fetch a random one for demo
        return [];
    }
}

module.exports = new RecipeService();
