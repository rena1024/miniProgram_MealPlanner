const { analyzeStock, matchIngredients, normalize } = require('./ingredient-match');
const localRecipes = require('./local_recipes');
const userRecipes = require('./user-recipes');
const recipeContent = require('./recipe-content');
const resolver = require('./recipe-resolver');
const api = require('./api');
const inventoryService = require('./inventory');
const preferencesService = require('./preferences');

// 首页筛选分组对齐当前菜谱结构化字段：cuisineGroup、category 与可组合的偏好规则。
const FILTER_OPTIONS = {
    cuisines: ['全部', '中餐', '西餐', '日韩', '东南亚', '其他'],
    categories: ['全部', '荤菜', '素菜', '水产', '主食', '汤与粥', '早餐', '甜品', '饮品', '调料', '半成品加工'],
    preferences: ['清库存', '快手', '速食', '家常', '减脂', '快乐餐', '辣', '面']
};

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
            const ingredientItems = recipeContent.ingredientItemsFor(meal);
            const tags = [meal.category, meal.cuisine]
                .filter((tag, index, list) => tag && list.indexOf(tag) === index);
            return {
                id: meal.id || Math.random().toString(36).substr(2, 9),
                name: meal.name,
                title: meal.title || meal.name,
                image: meal.image || '',
                // 匹配、搜索与清单展示使用食材名称；结构化用量保留在 ingredientItems 中。
                ingredients: ingredientItems.map(item => item.name),
                ingredientItems,
                steps: meal.steps.map((step, index) => {
                    if (typeof step === 'string') return { text: step, index: index + 1 };
                    return {
                        text: step && step.text ? String(step.text) : '',
                        index: step && Number.isInteger(step.index) ? step.index : index + 1
                    };
                }).filter(step => step.text),
                difficulty: meal.difficulty || 1,
                tags,
                time: meal.time,
                timeEstimated: !!meal.timeEstimated,
                timeSource: meal.timeSource || null,
                calories: meal.calories,
                servings: meal.servings,
                contentType: meal.contentType || 'normal',
                cuisineGroup: meal.cuisineGroup || '',
                cuisine: meal.cuisine || '',
                cuisineConfidence: meal.cuisineConfidence || '',
                tips: meal.tips || '',
                note: meal.note || '',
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

    matches(recipe, { tags = [], cuisine = 'all', category = 'all', query = '', ingredient } = {}) {
        const { title, ingredients, raw } = recipe;
        const categoryName = raw.category || recipe.category || '';
        const cuisineGroup = recipe.cuisineGroup || raw.cuisineGroup || '';
        const cuisineName = recipe.cuisine || raw.cuisine || '';
        const contentType = recipe.contentType || raw.contentType || 'normal';
        const text = [title, categoryName, ...(recipe.tags || [])].join(' ');
        const all = [text, ...ingredients].join(' ');
        if (category && category !== 'all' && categoryName !== category) return false;
        if (cuisine && cuisine !== 'all' && cuisineGroup !== cuisine && cuisineName !== cuisine) return false;
        const wantedIngredients = Array.isArray(ingredient) ? ingredient.filter(Boolean) : (ingredient ? [ingredient] : []);
        if (wantedIngredients.length && !wantedIngredients.some(name => ingredients.some(i => normalize(i) === normalize(name)))) return false;
        if (query && ![title, ...ingredients].some(i => normalize(i).includes(normalize(query)))) return false;
        if (!tags.length) return true;
        return tags.some(tag => {
            switch (tag) {
                case '清库存': return recipe.score > 0;
                case '快乐餐': return recipe.calories > 400 || /面|汉堡|炸鸡|披萨/.test(text);
                case '家常': return cuisineName === '家常菜';
                case '减脂': return typeof recipe.calories === 'number' && recipe.calories < 400;
                case '快手': return recipe.time > 0 && recipe.time <= 15;
                case '速食': return contentType === 'instant';
                case '辣': return /辣|泡椒|剁椒|花椒|川菜|湘菜/.test(all);
                case '素': {
                    if (categoryName === '荤菜' || categoryName === '水产') return false;
                    const meatText = all.replace(/鸡蛋|牛奶|奶牛|牛油果|鸡毛菜|鸡腿菇|鸡精|鱼香|蚝油/g, '');
                    return !/肉|鸡|鸭|鱼|虾|蟹|猪|牛|羊|排骨|火腿|香肠|培根|海鲜|花蛤|海参|鳝|蚝|贝|蛤|蚝|螺|肠/.test(meatText);
                }
                case '甜点': return categoryName === '甜品' || categoryName === '饮品' || /甜品|甜点|烘焙|饮品/.test(text);
                case '早餐': return categoryName === '早餐' || /早餐|粥|吐司|三明治|煎饼|燕麦|豆浆|包子|馒头|蛋饼/.test(text);
                case '面': return /面(?!粉|包|糊|团)/.test(title) || /面条|意面|挂面|拉面/.test(text);
                case '汤': return categoryName === '汤与粥' || (/[汤羹]/.test(title)
                    && !['饮品', '甜品', '调料', '半成品加工'].includes(categoryName)
                    && !/面|粉|米线|粉丝|拉面|汤圆|汤达人/.test(title));
                default: return text.includes(tag);
            }
        });
    }

    describe(recipe, stock, issues) {
        const { score, missingCount, firstMissing, urgent } = matchIngredients(recipe.ingredients, stock, issues);
        const coverage = recipe.ingredients.length ? 1 - missingCount / recipe.ingredients.length : 0;
        return { ...recipe, score, missingCount, firstMissing, urgent, coverage };
    }

    // 官方菜谱转换结果可缓存；用户自建菜谱每次读取最新本机存储，避免新增/删除后列表不更新。
    localWithUser() {
        if (!this.local) {
            this.local = localRecipes.map(r => this._transformMeal(r));
        }
        return this.local.concat(userRecipes.list().map(r => this._transformMeal(r)));
    }

    localCandidates(options = {}) {
        const { stock, issues } = analyzeStock(inventoryService.getItems());
        const list = this.localWithUser()
            .map(r => this.describe(r, stock, issues))
            .filter(r => this.matches(r, options));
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

    // 匹配一般偏好：菜系命中记入，口味沿用首页同组规则（家常/快手/辣/减脂/快乐餐）。
    prefMatch(recipe, preferences) {
        const prefs = preferences || preferencesService.readPreferences().preferences;
        const matched = [];
        const cuisines = Array.isArray(prefs.cuisines) ? prefs.cuisines : [];
        const styles = Array.isArray(prefs.styles) ? prefs.styles : [];
        const cuisineGroup = recipe.cuisineGroup || (recipe.raw && recipe.raw.cuisineGroup) || '';
        cuisines.forEach(cuisine => {
            if (cuisineGroup === cuisine) matched.push(cuisine);
        });
        styles.forEach(style => {
            if (this.matches(recipe, { tags: [style] })) matched.push(style);
        });
        return matched;
    }

    prefScore(recipe, preferences) {
        const prefs = preferences || preferencesService.readPreferences().preferences;
        const cuisines = Array.isArray(prefs.cuisines) ? prefs.cuisines : [];
        const styles = Array.isArray(prefs.styles) ? prefs.styles : [];
        const cuisineGroup = recipe.cuisineGroup || (recipe.raw && recipe.raw.cuisineGroup) || '';
        let score = 0;
        cuisines.forEach(cuisine => {
            if (cuisineGroup === cuisine) score += 2;
        });
        styles.forEach(style => {
            if (this.matches(recipe, { tags: [style] })) score += 1;
        });
        return score;
    }

    // 筛选后的候选视图：先排除明确不想吃的菜，再在有偏好时按匹配度优先排序（只改变顺序，不隐藏其他菜）。
    candidatesFor(options = {}, preferences, now = new Date()) {
        const prefs = preferences || preferencesService.readPreferences().preferences;
        const base = this.localCandidates(options);
        const availableInOrder = base.filter(recipe => !preferencesService.isExcluded(recipe, prefs, now));
        const prefActive = preferencesService.isPrefActive(prefs);
        const available = prefActive
            ? availableInOrder
                .map((recipe, index) => ({ recipe, index, score: this.prefScore(recipe, prefs) }))
                .sort((a, b) => b.score - a.score || a.index - b.index)
                .map(item => item.recipe)
            : availableInOrder;
        return {
            base,
            available,
            availableInOrder,
            excludedCount: base.length - availableInOrder.length,
            preferences: prefs,
            prefActive
        };
    }

    // 推荐无结果时说明原因：筛选本身无匹配，还是筛选结果被排除项全部挡住；不自动放宽排除项。
    emptyStateInfo(options = {}, preferences, now = new Date()) {
        const tags = Array.isArray(options.tags) ? options.tags : [];
        const prefs = preferences || preferencesService.readPreferences().preferences;
        const base = this.localCandidates({
            tags,
            cuisine: options.cuisine || 'all',
            category: options.category || 'all'
        });
        if (!base.length) return { kind: 'no-match', total: 0, excluded: [] };
        const excluded = [];
        base.forEach(recipe => {
            const kind = preferencesService.exclusionKind(recipe, prefs, now);
            if (!kind) return;
            excluded.push({
                id: recipe.id || '',
                title: recipe.title || recipe.name || '',
                kind,
                kindLabel: kind === 'today' ? '今天不想吃' : '不喜欢'
            });
        });
        if (excluded.length === base.length) {
            return {
                kind: 'conflict',
                total: base.length,
                todayCount: excluded.filter(item => item.kind === 'today').length,
                dislikeCount: excluded.filter(item => item.kind === 'dislike').length,
                excluded
            };
        }
        return { kind: 'no-match', total: base.length, excluded: [] };
    }

    async recommend(tags = [], cuisineType = 'all', previous = '', category = 'all', options = {}) {
        const prefs = options.preferences || preferencesService.readPreferences().preferences;
        const now = options.now || new Date();
        const candidateOptions = { tags, cuisine: cuisineType, category };
        const context = this.candidatesFor(candidateOptions, prefs, now);
        if (!context.availableInOrder.length) return null;
        // available 的排序用于列表展示；推荐池保持库存/临期排序后再取最高偏好分组，保留清库存优先逻辑。
        let pool = context.availableInOrder;
        if (context.prefActive) {
            const scored = pool
                .map(recipe => ({ recipe, score: this.prefScore(recipe, prefs) }))
                .filter(item => item.score > 0);
            if (scored.length) {
                const max = Math.max(...scored.map(item => item.score));
                pool = scored.filter(item => item.score === max).map(item => item.recipe);
            }
        }
        const list = await this.supplement(pool, candidateOptions);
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
        const selected = new Set((Array.isArray(selectedNames) ? selectedNames : [])
            .map(item => normalize(typeof item === 'string' ? item : (item && item.name)))
            .filter(Boolean));
        const allHits = [];
        const partialHits = [];
        this.localWithUser().forEach(recipe => {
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

const recipes = new RecipeService();
recipes.filterOptions = FILTER_OPTIONS;
module.exports = recipes;
