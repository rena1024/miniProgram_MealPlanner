// 直接读取 services/local_recipes.js 记录上的结构化字段，不再维护按旧 ID 索引的样例表。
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

function normalizeIngredientList(list) {
    if (!Array.isArray(list)) return [];
    return list.map(item => {
        if (typeof item === 'string') {
            return {
                name: item,
                amount: '',
                unit: '',
                rawText: item,
                amountUnknown: true,
                confirmReason: '用量未标明，请按需确认'
            };
        }
        if (!item || typeof item !== 'object') return null;
        const name = item.name ? String(item.name) : '';
        if (!name) return null;
        const amount = item.amount === undefined || item.amount === null ? '' : String(item.amount);
        const unit = item.unit ? String(item.unit) : '';
        const amountUnknown = typeof item.amountUnknown === 'boolean' ? item.amountUnknown : !amount;
        const result = {
            name,
            amount: amountUnknown ? '' : amount,
            unit: amountUnknown ? '' : unit,
            rawText: item.rawText ? String(item.rawText) : [name, amount, unit].filter(Boolean).join(' '),
            amountUnknown
        };
        if (item.confirmReason) result.confirmReason = String(item.confirmReason);
        return result;
    }).filter(Boolean);
}

function ingredientItemsFor(recipe) {
    if (!recipe || typeof recipe !== 'object') return [];
    // 转换后的菜谱对象（_transformMeal）把结构化用量放在 ingredientItems / raw.ingredients，
    // ingredients 仅保留食材名称用于匹配与搜索。
    const source = Array.isArray(recipe.ingredientItems)
        ? recipe.ingredientItems
        : (recipe.raw && Array.isArray(recipe.raw.ingredients) ? recipe.raw.ingredients : recipe.ingredients);
    return normalizeIngredientList(source);
}

function formatAmount(item) {
    if (!item) return '';
    if (item.amountUnknown || item.amount === undefined || item.amount === null || item.amount === '') return '用量待确认';
    return `${item.amount}${item.unit ? ' ' + item.unit : ''}`.trim();
}

// 少数源文档在「操作」区用 ### 并列写了可选搭配（例如牛奶燕麦连同早餐搭配的「煎蛋烹饪方法」）。
// 导入阶段只把分组名作为【分组】前缀平铺进步骤文本；这里按菜谱显式登记需要拆出的可选搭配分组，
// 避免把搭配做法当成主步骤、步数或「分步看做法」的一部分。新增登记前先核对源文档分组标题。
const OPTIONAL_STEP_GROUPS = {
    'breakfast/牛奶燕麦': ['煎蛋烹饪方法']
};

const STEP_GROUP_PREFIX = /^【([^】]+)】\s*/;

function splitStepGroups(recipe) {
    const steps = recipe && Array.isArray(recipe.steps) ? recipe.steps : [];
    const id = recipe && recipe.id ? String(recipe.id) : '';
    const optionalTitles = new Set(id && Array.isArray(OPTIONAL_STEP_GROUPS[id]) ? OPTIONAL_STEP_GROUPS[id] : []);
    const main = [];
    const optionalGroups = [];
    const groupByTitle = {};
    steps.forEach(step => {
        const text = typeof step === 'string' ? step : (step && step.text ? String(step.text) : '');
        if (!text) return;
        const match = STEP_GROUP_PREFIX.exec(text);
        const title = match ? match[1].trim() : '';
        if (title && optionalTitles.has(title)) {
            let group = groupByTitle[title];
            if (!group) {
                group = { title, steps: [] };
                groupByTitle[title] = group;
                optionalGroups.push(group);
            }
            const cleaned = text.slice(match[0].length).trim();
            if (cleaned) group.steps.push({ text: cleaned, index: group.steps.length + 1 });
            return;
        }
        main.push(text);
    });
    return {
        main: main.map((text, index) => ({ text, index: index + 1 })),
        optionalGroups: optionalGroups
            .filter(group => group.steps.length > 0)
            .map((group, index) => ({ id: index, title: group.title, steps: group.steps }))
    };
}

function stepsFor(recipe) {
    return splitStepGroups(recipe).main;
}

function optionalGroupsFor(recipe) {
    return splitStepGroups(recipe).optionalGroups;
}

// 少数菜谱在源文档「操作」区用多个 ### 分组并列写出完整的多种做法（方法一/方法二、简易/复杂版本等）。
// 导入阶段仍把它们平铺成带【分组】前缀的步骤；这里按菜谱显式登记版本及阶段映射，让展示层分开展示。
// 登记前先核对源文档分组标题；若兜底发现步骤未全部归入版本，stepVersionsFor 返回空数组回退平铺展示，避免丢步骤。
const STEP_VERSIONS = {
    'breakfast/牛奶燕麦': [
        {
            id: 'oat-regular',
            title: '燕麦烹饪常规方法',
            hint: '水煮燕麦后拌入牛奶',
            stages: [{ title: '', groups: ['燕麦烹饪常规方法'] }]
        },
        {
            id: 'oat-quick',
            title: '燕麦烹饪快速方法',
            hint: '快煮燕麦 + 微波炉',
            stages: [{ title: '', groups: ['燕麦烹饪快速方法'] }]
        }
    ],
    'meat_dish/宫保鸡丁/宫保鸡丁': [
        {
            id: 'simple',
            title: '简易版本',
            hint: '步骤较少，适合新手',
            stages: [{ title: '', groups: ['简易版本'] }]
        },
        {
            id: 'complex',
            title: '稍加复杂但是更加令人垂涎欲滴的版本',
            hint: '加入莴笋、二荆条与生花生',
            stages: [{ title: '', groups: ['稍加复杂但是更加令人垂涎欲滴的版本'] }]
        }
    ],
    'meat_dish/回锅肉/回锅肉': [
        {
            id: 'classic',
            title: '常规版本',
            hint: '先煮后炒，包含 4 个阶段',
            stages: [
                { title: '五花肉一段处理', groups: ['五花肉一段处理'] },
                { title: '配菜处理', groups: ['配菜处理'] },
                { title: '五花肉二段处理', groups: ['五花肉二段处理'] },
                { title: '开始炒肉', groups: ['开始炒肉'] }
            ]
        },
        {
            id: 'easy',
            title: '简易版本',
            hint: '不煮肉，直接切片煸炒',
            stages: [{ title: '', groups: ['简易版本'] }]
        }
    ],
    'meat_dish/青椒酿/青椒酿': [
        {
            id: 'pork',
            title: '猪肉版本',
            hint: '经典猪肉馅，包含 5 个阶段',
            stages: [
                { title: '准备馅料', groups: ['准备馅料'] },
                { title: '处理青椒', groups: ['处理青椒'] },
                { title: '酿入肉馅', groups: ['酿入肉馅'] },
                { title: '调酱汁', groups: ['调酱汁'] },
                { title: '煎制焖煮', groups: ['煎制焖煮'] }
            ]
        },
        {
            id: 'shrimp',
            title: '虾滑版本',
            hint: '馅料换成虾滑，后续步骤同猪肉版',
            stages: [{ title: '', groups: ['虾滑 fork 版本'] }]
        }
    ],
    'breakfast/太阳蛋': [
        {
            id: 'controllable',
            title: '可控火候微波炉',
            hint: '中火 3 分钟',
            stages: [{ title: '', groups: ['可控火候微波炉'] }]
        },
        {
            id: 'uncontrollable',
            title: '不可控火候微波炉',
            hint: '1 分钟起逐步加热观察',
            stages: [{ title: '', groups: ['不可控火候微波炉'] }]
        }
    ],
    'semi-finished/半成品意面': [
        {
            id: 'pan',
            title: '方法一 - 平底锅',
            hint: '炒制 1 分钟 + 翻炒 1 分钟',
            stages: [{ title: '', groups: ['方法一 - 平底锅'] }]
        },
        {
            id: 'microwave',
            title: '方法二 - 微波炉',
            hint: '700W 加热 2 分钟',
            stages: [{ title: '', groups: ['方法二 - 微波炉'] }]
        }
    ]
};

function stepVersionsFor(recipe) {
    const id = recipe && recipe.id ? String(recipe.id) : '';
    const definitions = id && Array.isArray(STEP_VERSIONS[id]) ? STEP_VERSIONS[id] : [];
    if (definitions.length < 2) return [];
    const steps = recipe && Array.isArray(recipe.steps) ? recipe.steps : [];
    const optionalTitles = new Set(id && Array.isArray(OPTIONAL_STEP_GROUPS[id]) ? OPTIONAL_STEP_GROUPS[id] : []);
    const groupSteps = new Map();
    let mainCount = 0;
    steps.forEach(step => {
        const raw = typeof step === 'string' ? step : (step && step.text ? String(step.text) : '');
        if (!raw) return;
        const match = STEP_GROUP_PREFIX.exec(raw);
        const title = match ? match[1].trim() : '';
        const body = match ? raw.slice(match[0].length).trim() : raw.trim();
        if (!body) return;
        if (title && optionalTitles.has(title)) return;
        mainCount += 1;
        if (!title) return;
        if (!groupSteps.has(title)) groupSteps.set(title, []);
        groupSteps.get(title).push(body.split(`【${title}】`).join('').trim());
    });
    const versions = definitions.map(definition => {
        const stages = [];
        (definition.stages || []).forEach(stageDefinition => {
            const stageSteps = [];
            (stageDefinition.groups || []).forEach(groupTitle => {
                (groupSteps.get(groupTitle) || []).forEach(text => {
                    if (text) stageSteps.push(text);
                });
            });
            if (stageSteps.length > 0) {
                stages.push({ title: stageDefinition.title || '', steps: stageSteps });
            }
        });
        const flatSteps = [];
        stages.forEach(stage => {
            stage.steps.forEach(text => flatSteps.push({ text, stageTitle: stage.title || '' }));
        });
        return {
            id: definition.id,
            title: definition.title,
            hint: definition.hint || '',
            stages,
            steps: flatSteps
        };
    }).filter(version => version.steps.length > 0);
    const consumed = versions.reduce((total, version) => total + version.steps.length, 0);
    if (versions.length < 2 || consumed !== mainCount) return [];
    return versions;
}

function isInstant(recipe) {
    if (!recipe) return false;
    if (recipe.contentType) return recipe.contentType === 'instant';
    if (recipe.raw && recipe.raw.contentType) return recipe.raw.contentType === 'instant';
    return false;
}

function formatTime(recipe) {
    if (!recipe) return '';
    const time = Number(recipe.time);
    if (!Number.isFinite(time) || time <= 0) return '';
    const estimated = recipe.timeEstimated === true || (recipe.raw && recipe.raw.timeEstimated === true);
    return estimated ? `约 ${time} 分钟（预估）` : `${time} 分钟`;
}

function servingsText(recipe) {
    const servings = Number(recipe && recipe.servings);
    return Number.isFinite(servings) && servings > 0 ? `${servings} 人份` : '份量待确认';
}

function artFor(recipe) {
    const category = recipe && (recipe.category || (recipe.raw && recipe.raw.category));
    return CATEGORY_ART[category] || '🍲';
}

module.exports = {
    ingredientItemsFor,
    formatAmount,
    stepsFor,
    optionalGroupsFor,
    stepVersionsFor,
    isInstant,
    formatTime,
    servingsText,
    artFor
};
