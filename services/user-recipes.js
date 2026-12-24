// services/user-recipes.js
// 用户自建菜谱（「我的专属菜单」）：只保存在本机，不上传、不同步，不改 generated 的 services/local_recipes.js。
// 记录结构与官方本地菜谱对齐，供详情、购物清单、收藏、候选与按食材找菜复用。
const localRecipes = require('./local_recipes');

const STORAGE_KEY = 'userRecipes';
const USER_ID_PREFIX = 'user/';
const NAME_MAX = 30;
const NOTE_MAX = 120;
const STEP_MAX = 200;
const TIME_MIN = 1;
const TIME_MAX = 240;

const CATEGORIES = ['荤菜', '素菜', '水产', '主食', '汤与粥', '早餐', '甜品', '饮品', '调料', '半成品加工'];
const CATEGORY_ART = {
    素菜: '🥬',
    荤菜: '🍖',
    水产: '🦐',
    早餐: '🥚',
    主食: '🍚',
    汤与粥: '🥣',
    饮品: '🥤',
    甜品: '🍰',
    半成品加工: '🍜',
    调料: '🧂'
};
const CUISINES_BY_GROUP = {
    中餐: ['家常菜', '川菜', '粤菜', '湘菜', '鲁菜', '苏浙菜', '东北菜', '西北菜', '其他中餐'],
    西餐: ['意式', '法式', '美式', '其他西式'],
    日韩: ['日式', '韩式'],
    东南亚: ['东南亚'],
    其他: ['印度', '其他']
};
const CUISINE_GROUP = {};
const CUISINE_OPTIONS = Object.keys(CUISINES_BY_GROUP).reduce((list, group) => {
    CUISINES_BY_GROUP[group].forEach(cuisine => {
        CUISINE_GROUP[cuisine] = group;
        list.push({ group, value: cuisine, label: group + ' · ' + cuisine });
    });
    return list;
}, []);

function textOf(value) {
    return typeof value === 'string' ? value.trim() : (value === undefined || value === null ? '' : String(value).trim());
}

function isUserRecipeId(id) {
    return typeof id === 'string' && id.startsWith(USER_ID_PREFIX);
}

function storageErrorOf(err, fallback) {
    return (err && (err.message || err.errMsg)) || fallback;
}

function emptyIngredient() {
    return { name: '', amount: '', unit: '', unknown: false };
}

function emptyForm() {
    return {
        name: '',
        category: '',
        cuisine: '',
        time: '',
        estimated: false,
        servings: '',
        difficulty: '',
        calories: '',
        note: '',
        ingredients: [emptyIngredient()],
        steps: [{ text: '' }]
    };
}

function formFromRecipe(recipe) {
    const source = recipe && typeof recipe === 'object' ? recipe : {};
    const ingredients = Array.isArray(source.ingredients) ? source.ingredients : [];
    const steps = Array.isArray(source.steps) ? source.steps : [];
    return {
        name: textOf(source.name || source.title),
        category: textOf(source.category),
        cuisine: textOf(source.cuisine),
        time: source.time ? String(source.time) : '',
        estimated: !!source.timeEstimated,
        servings: source.servings ? String(source.servings) : '',
        difficulty: source.difficulty ? String(source.difficulty) : '',
        calories: source.calories ? String(source.calories) : '',
        note: textOf(source.note),
        ingredients: ingredients.length ? ingredients.map(item => ({
            name: textOf(item.name),
            amount: item.amountUnknown ? '' : textOf(item.amount),
            unit: item.amountUnknown ? '' : textOf(item.unit),
            unknown: !!item.amountUnknown
        })) : [emptyIngredient()],
        steps: steps.length ? steps.map(step => ({
            text: textOf(typeof step === 'string' ? step : step && step.text)
        })) : [{ text: '' }]
    };
}

function normalizeStoredIngredient(item) {
    if (!item || typeof item !== 'object') return null;
    const name = textOf(item.name);
    if (!name) return null;
    const amountUnknown = !!item.amountUnknown;
    const amount = amountUnknown ? '' : textOf(item.amount);
    const unit = amountUnknown ? '' : textOf(item.unit);
    const result = {
        name,
        amount,
        unit,
        rawText: textOf(item.rawText) || [name, amount, unit].filter(Boolean).join(' '),
        amountUnknown
    };
    if (amountUnknown) result.confirmReason = textOf(item.confirmReason) || '用量未标明，按口味确认';
    else if (textOf(item.confirmReason)) result.confirmReason = textOf(item.confirmReason);
    return result;
}

function normalizeStoredSteps(steps) {
    if (!Array.isArray(steps)) return [];
    return steps
        .map(step => textOf(typeof step === 'string' ? step : step && step.text))
        .filter(Boolean)
        .map((text, index) => ({ text, index: index + 1 }));
}

// 读取时清洗：只接受 user/ 命名空间且字段完整的记录，避免损坏数据影响详情和推荐。
function normalizeStoredRecipe(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = textOf(raw.id);
    const name = textOf(raw.name || raw.title);
    if (!isUserRecipeId(id) || !name) return null;
    if (!CATEGORIES.includes(textOf(raw.category))) return null;
    const ingredients = Array.isArray(raw.ingredients) ? raw.ingredients.map(normalizeStoredIngredient).filter(Boolean) : [];
    const steps = normalizeStoredSteps(raw.steps);
    if (!ingredients.length || !steps.length) return null;
    const cuisine = CUISINE_GROUP[textOf(raw.cuisine)] ? textOf(raw.cuisine) : '';
    const time = Number.isInteger(raw.time) && raw.time >= TIME_MIN && raw.time <= TIME_MAX ? raw.time : 0;
    const timeEstimated = time > 0 && !!raw.timeEstimated;
    const difficulty = Number.isInteger(raw.difficulty) && raw.difficulty >= 1 && raw.difficulty <= 5 ? raw.difficulty : 1;
    const calories = typeof raw.calories === 'number' && Number.isFinite(raw.calories) && raw.calories > 0 ? raw.calories : null;
    const servings = Number.isInteger(raw.servings) && raw.servings >= 1 ? raw.servings : 0;
    return {
        id,
        name,
        title: name,
        category: textOf(raw.category),
        cuisineGroup: cuisine ? CUISINE_GROUP[cuisine] : '',
        cuisine,
        cuisineConfidence: cuisine ? 'high' : 'low',
        difficulty,
        time,
        timeEstimated,
        timeSource: time > 0 ? (timeEstimated ? 'estimated' : 'explicit') : null,
        calories,
        servings,
        contentType: 'normal',
        image: '',
        ingredients,
        steps,
        tips: '',
        note: textOf(raw.note),
        source: { path: '', commit: '', origin: 'user' }
    };
}

function readStored() {
    let raw = null;
    let error = '';
    try {
        if (typeof wx === 'undefined' || !wx || typeof wx.getStorageSync !== 'function') {
            throw new Error('storage unavailable');
        }
        raw = wx.getStorageSync(STORAGE_KEY);
    } catch (err) {
        error = storageErrorOf(err, '专属菜单读取失败');
        console.warn('专属菜单读取失败', error);
    }
    if (!Array.isArray(raw)) return { recipes: [], error };
    const recipes = raw.map(normalizeStoredRecipe).filter(Boolean);
    return { recipes, error };
}

function list() {
    return readStored().recipes;
}

function getById(id) {
    if (!isUserRecipeId(id)) return null;
    return list().find(recipe => recipe.id === id) || null;
}

function getCount() {
    return list().length;
}

function persist(recipes) {
    try {
        if (typeof wx === 'undefined' || !wx || typeof wx.setStorageSync !== 'function') {
            throw new Error('storage unavailable');
        }
        wx.setStorageSync(STORAGE_KEY, recipes);
        return { ok: true };
    } catch (err) {
        const error = storageErrorOf(err, '专属菜单保存失败');
        console.warn('专属菜单保存失败', error);
        return { ok: false, error };
    }
}

function validateInput(input, { editingId = '' } = {}) {
    const form = input && typeof input === 'object' ? input : {};
    const errors = [];
    const add = (key, message) => errors.push({ key, message });

    const name = textOf(form.name);
    if (!name) add('name', '请填写菜名');
    else if (name.length > NAME_MAX) add('name', '菜名最多 ' + NAME_MAX + ' 个字');
    else {
        const officialClash = localRecipes.some(recipe => textOf(recipe.name) === name || textOf(recipe.title) === name);
        const userClash = list().some(recipe => recipe.id !== editingId && recipe.name === name);
        if (officialClash || userClash) add('name', '已有同名菜谱，换个名字区分一下');
    }

    const category = textOf(form.category);
    if (!category) add('category', '请选择一个分类');
    else if (!CATEGORIES.includes(category)) add('category', '分类不在支持范围内');

    const cuisine = textOf(form.cuisine);
    if (cuisine && !CUISINE_GROUP[cuisine]) add('cuisine', '菜系不在支持范围内');

    const timeText = textOf(form.time);
    const estimated = !!form.estimated;
    if (!timeText) {
        if (estimated) add('time', '勾选了预估时间，请填写分钟数');
    } else if (!/^\d+$/.test(timeText)) {
        add('time', '耗时应为 ' + TIME_MIN + '～' + TIME_MAX + ' 的整数分钟');
    } else {
        const time = Number(timeText);
        if (time < TIME_MIN || time > TIME_MAX) add('time', '耗时应为 ' + TIME_MIN + '～' + TIME_MAX + ' 的整数分钟');
        else if (estimated && (time < 5 || time % 5 !== 0)) add('time', '预估时间应按 5 分钟取整（5～240）');
    }

    const servingsText = textOf(form.servings);
    if (servingsText && (!/^\d+$/.test(servingsText) || Number(servingsText) < 1)) {
        add('servings', '份数应为正整数');
    }

    const caloriesText = textOf(form.calories);
    if (caloriesText && (!/^\d+$/.test(caloriesText) || Number(caloriesText) < 1)) {
        add('calories', '热量应为正整数（大卡）');
    }

    const difficultyText = textOf(form.difficulty);
    if (difficultyText && (!/^\d+$/.test(difficultyText) || Number(difficultyText) < 1 || Number(difficultyText) > 5)) {
        add('difficulty', '难度应为 1～5 星');
    }

    if (textOf(form.note).length > NOTE_MAX) add('note', '简介最多 ' + NOTE_MAX + ' 个字');

    const ingredients = Array.isArray(form.ingredients) ? form.ingredients : [];
    let filledIngredients = 0;
    ingredients.forEach((item, index) => {
        const source = item && typeof item === 'object' ? item : {};
        const itemName = textOf(source.name);
        const unknown = !!source.unknown;
        const amount = textOf(source.amount);
        const unit = textOf(source.unit);
        const touched = itemName || unknown || (!unknown && (amount || unit));
        if (!touched) return;
        filledIngredients += 1;
        if (!itemName) add('ing-' + index, '请填写食材名称');
        else if (itemName.length > NAME_MAX) add('ing-' + index, '食材名称最多 ' + NAME_MAX + ' 个字');
        else if (!unknown) {
            if (!amount) add('ing-' + index, '请填写用量，或点「适量」');
            else if (!/^\d/.test(amount)) add('ing-' + index, '用量请以数字开头，如 2、0.5');
        }
    });
    if (!filledIngredients) add('ingredients', '至少填写 1 项食材');

    const steps = Array.isArray(form.steps) ? form.steps : [];
    let filledSteps = 0;
    steps.forEach((step, index) => {
        const text = textOf(typeof step === 'string' ? step : step && step.text);
        if (!text) return;
        filledSteps += 1;
        if (text.length > STEP_MAX) add('step-' + index, '单步最多 ' + STEP_MAX + ' 个字');
    });
    if (!filledSteps) add('steps', '至少填写 1 个步骤');

    return errors;
}

function nextId(existingIds) {
    const base = USER_ID_PREFIX + Date.now().toString(36);
    let candidate = base;
    let suffix = 1;
    while (existingIds.has(candidate)) {
        suffix += 1;
        candidate = base + '-' + suffix;
    }
    return candidate;
}

function buildRecord(form, id) {
    const name = textOf(form.name);
    const category = textOf(form.category);
    const cuisine = CUISINE_GROUP[textOf(form.cuisine)] ? textOf(form.cuisine) : '';
    const timeText = textOf(form.time);
    const time = timeText ? Number(timeText) : 0;
    const timeEstimated = time > 0 && !!form.estimated;
    const ingredients = (Array.isArray(form.ingredients) ? form.ingredients : [])
        .map(item => {
            const itemName = textOf(item && item.name);
            if (!itemName) return null;
            if (item.unknown) {
                return {
                    name: itemName,
                    amount: '',
                    unit: '',
                    rawText: itemName + ' 适量',
                    amountUnknown: true,
                    confirmReason: '用量未标明，按口味确认'
                };
            }
            const amount = textOf(item.amount);
            const unit = textOf(item.unit);
            return {
                name: itemName,
                amount,
                unit,
                rawText: [itemName, amount + (unit ? ' ' + unit : '')].filter(Boolean).join(' '),
                amountUnknown: false
            };
        })
        .filter(Boolean);
    const steps = (Array.isArray(form.steps) ? form.steps : [])
        .map(step => textOf(typeof step === 'string' ? step : step && step.text))
        .filter(Boolean)
        .map((text, index) => ({ text, index: index + 1 }));
    const servingsText = textOf(form.servings);
    const caloriesText = textOf(form.calories);
    const difficultyText = textOf(form.difficulty);
    return {
        id,
        name,
        title: name,
        category,
        cuisineGroup: cuisine ? CUISINE_GROUP[cuisine] : '',
        cuisine,
        cuisineConfidence: cuisine ? 'high' : 'low',
        difficulty: difficultyText ? Number(difficultyText) : 1,
        time,
        timeEstimated,
        timeSource: time > 0 ? (timeEstimated ? 'estimated' : 'explicit') : null,
        calories: caloriesText ? Number(caloriesText) : null,
        servings: servingsText ? Number(servingsText) : 0,
        contentType: 'normal',
        image: '',
        ingredients,
        steps,
        tips: '',
        note: textOf(form.note),
        source: { path: '', commit: '', origin: 'user' }
    };
}

// 保存新菜谱或修改已有菜谱；校验失败返回逐项 errors，存储失败返回 storageError 且不动原数据。
function saveRecipe(input, { id = '' } = {}) {
    const editingId = textOf(id);
    const errors = validateInput(input, { editingId });
    if (errors.length) {
        return {
            ok: false,
            errors,
            summary: '还有 ' + errors.length + ' 处需要补充，修改后再保存。'
        };
    }
    const stored = readStored();
    // 读取失败时不能按空列表覆盖写入，避免误清空已有专属菜单。
    if (stored.error) {
        return {
            ok: false,
            storageError: true,
            error: '保存失败：本机存储暂时不可用。已填写的内容都还在，可以重试。'
        };
    }
    const recipes = stored.recipes.slice();
    const existingIndex = editingId ? recipes.findIndex(recipe => recipe.id === editingId) : -1;
    if (editingId && existingIndex < 0) {
        return { ok: false, error: '菜谱不存在或已删除，无法保存修改。' };
    }
    const recordId = editingId || nextId(new Set(recipes.map(recipe => recipe.id).concat(localRecipes.map(recipe => recipe.id))));
    const record = buildRecord(input, recordId);
    if (existingIndex >= 0) recipes.splice(existingIndex, 1, record);
    else recipes.unshift(record);
    const saved = persist(recipes);
    if (!saved.ok) {
        return {
            ok: false,
            storageError: true,
            error: '保存失败：本机存储暂时不可用。已填写的内容都还在，可以重试。'
        };
    }
    return { ok: true, recipe: record, created: existingIndex < 0 };
}

function removeRecipe(id) {
    const recipeId = textOf(id);
    if (!isUserRecipeId(recipeId)) return { ok: false, error: '菜谱不存在或已删除。' };
    const stored = readStored();
    if (stored.error) {
        return { ok: false, storageError: true, error: '删除失败：本机存储暂时不可用，请重试。' };
    }
    const recipes = stored.recipes.slice();
    const index = recipes.findIndex(recipe => recipe.id === recipeId);
    if (index < 0) return { ok: false, error: '菜谱不存在或已删除。' };
    recipes.splice(index, 1);
    const saved = persist(recipes);
    if (!saved.ok) {
        return { ok: false, storageError: true, error: '删除失败：本机存储暂时不可用，请重试。' };
    }
    return { ok: true };
}

module.exports = {
    STORAGE_KEY,
    CATEGORIES,
    CATEGORY_ART,
    CUISINES_BY_GROUP,
    CUISINE_GROUP,
    CUISINE_OPTIONS,
    NAME_MAX,
    NOTE_MAX,
    STEP_MAX,
    isUserRecipeId,
    emptyForm,
    formFromRecipe,
    normalizeStoredRecipe,
    readStored,
    list,
    getById,
    getCount,
    validateInput,
    saveRecipe,
    removeRecipe
};
