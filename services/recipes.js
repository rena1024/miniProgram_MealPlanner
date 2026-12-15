const { analyzeStock, matchIngredients, normalize } = require('./ingredient-match');
const localRecipes = require('./local_recipes');
const recipeContent = require('./recipe-content');
const resolver = require('./recipe-resolver');
const api = require('./api');
const inventoryService = require('./inventory');

class RecipeService {
    constructor() {
        this.local = null;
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
                name: meal.name,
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

        // Handle legacy external API format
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
            name: meal.title || '',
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
        // 在线菜谱接口已停用，搜索仅由本地候选接口处理。
        return [];
    }

    /**
     * Get recipe by name
     * @param {string} name - Recipe name
     */
    resolveRecipe({ id, name } = {}) {
        const result = resolver.resolveRecipe({ id, name });
        if (result.status === 'found') {
            return { status: 'found', recipe: this._transformMeal(result.recipe), matchedBy: result.matchedBy };
        }
        if (result.status === 'ambiguous') {
            return {
                status: 'ambiguous',
                matches: result.matches.map(recipe => this._transformMeal(recipe))
            };
        }
        return { status: 'notFound' };
    }

    async getRecipeByName(name) {
        try {
            if (!name) return null;
            const result = this.resolveRecipe({ name });
            return result.status === 'found' ? result.recipe : null;
        } catch (error) {
            return null;
        }
    }

    async getRecipeById(id) {
        if (!id) return null;
        const result = this.resolveRecipe({ id });
        return result.status === 'found' ? result.recipe : null;
    }

    matches(recipe, { tags = [], cuisine = 'all', query = '', ingredient }) {
        const { title, ingredients, raw } = recipe;
        const category = raw.category || '';
        const text = [title, category, ...recipe.tags].join(' ');
        const all = [text, ...ingredients].join(' ');
        const type = ['美式', '法式', '意式', '葡式'].includes(raw.cuisineType) ? '西餐' : raw.cuisineType;
        if (cuisine !== 'all' && (type ? type !== cuisine : !text.includes(cuisine))) return false;
        if (ingredient && !ingredients.some(i => normalize(i) === normalize(ingredient))) return false;
        if (query && ![title, ...ingredients].some(i => normalize(i).includes(normalize(query)))) return false;
        return tags.every(tag => {
            switch (tag) {
                case '清库存': return recipe.score > 0;
                case '快乐餐': return recipe.calories > 400 || /面|汉堡|炸鸡|披萨/.test(text);
                case '家常': return /家常|川菜|湘菜/.test(text);
                case '减脂': return recipe.calories < 400 || raw.healthy || text.includes(tag);
                case '快手': return recipe.time > 0 && recipe.time <= 15;
                case '速食': return text.includes('速食');
                case '辣': return /辣|泡椒|剁椒|花椒|川菜|湘菜/.test(all);
                case '素': return !/肉|鸡|鸭|鱼|虾|蟹|猪|牛|羊|排骨|火腿|香肠|培根|海鲜|花蛤|海参|鳝|蚝油/.test(all.replace(/鸡蛋|牛奶|奶牛|牛油果|鸡毛菜|鸡腿菇|鱼香/g, ''));
                case '甜点': return /甜品|甜点|烘焙|饮品/.test(text);
                case '早餐': return /早餐|粥|吐司|三明治|煎饼|燕麦|豆浆|包子|馒头|蛋饼/.test(text);
                case '面': return /面(?!粉|包|糊|团)/.test(title) || /面条|意面|挂面|拉面/.test(text);
                case '汤': return (/汤|羹/.test(title)) && !/面|粉|米线|粉丝|拉面|汤圆|汤达人/.test(title);
                default: return text.includes(tag);
            }
        });
    }

    describe(recipe, stock, issues) {
        const { score, missingCount, firstMissing, urgent } = matchIngredients(recipe.ingredients, stock, issues);
        const coverage = recipe.ingredients.length ? 1 - missingCount / recipe.ingredients.length : 0;
        return { ...recipe, score, missingCount, firstMissing, urgent, coverage };
    }

    localCandidates(options = {}) {
        const { stock, issues } = analyzeStock(inventoryService.getItems());
        if (!this.local) {
            this.local = localRecipes.map(r => this._transformMeal(r));
        }
        const list = this.local.map(r => this.describe(r, stock, issues)).filter(r => this.matches(r, options));
        if (stock.size) {
            list.sort((a, b) => (options.tags && options.tags.includes('清库存') ? b.score - a.score : 0)
                || b.coverage - a.coverage || b.score - a.score || a.missingCount - b.missingCount);
        }
        return list;
    }

    async supplement(local) {
        // Lucky Cola 在线补充已停用，推荐只使用本地候选。
        return local;
    }

    pick(list, previous, prioritize = false) {
        const other = list.filter(r => r.title !== previous);
        const pool = other.length ? other : list;
        const count = prioritize && pool.length ? pool.filter(r => r.score === pool[0].score).length : pool.length;
        return pool[Math.floor(Math.random() * count)] || null;
    }

    async recommend(tags = [], cuisineType = 'all', previous = '') {
        const options = { tags, cuisine: cuisineType };
        const list = await this.supplement(this.localCandidates(options), options);
        return this.pick(list, previous, tags.includes('清库存'));
    }

    recommendByInventory() {
        return this.localCandidates();
    }

    /**
     * Find local recipes from selected inventory ingredient names.
     * Returns allHits (no missing ingredients) and partialHits with used/missing lists.
     */
    findByIngredients(selectedNames = []) {
        if (!this.local) {
            this.local = localRecipes.map(recipe => this._transformMeal(recipe));
        }
        const selected = new Set((Array.isArray(selectedNames) ? selectedNames : [])
            .map(item => normalize(typeof item === 'string' ? item : (item && item.name)))
            .filter(Boolean));
        const allHits = [];
        const partialHits = [];
        this.local.forEach(recipe => {
            const items = recipeContent.ingredientItemsFor(recipe);
            const names = items.map(item => item.name);
            if (!names.length || !selected.size) return;
            const used = names.filter(name => selected.has(normalize(name)));
            if (!used.length) return;
            const missing = names.filter(name => !selected.has(normalize(name)));
            const entry = { ...recipe, used, missing };
            if (!missing.length) allHits.push(entry);
            else partialHits.push(entry);
        });
        allHits.sort((a, b) => a.title.localeCompare(b.title, 'zh-Hans-CN'));
        partialHits.sort((a, b) => b.used.length - a.used.length ||
            a.missing.length - b.missing.length ||
            a.title.localeCompare(b.title, 'zh-Hans-CN'));
        return { allHits, partialHits };
    }
}

module.exports = new RecipeService();
