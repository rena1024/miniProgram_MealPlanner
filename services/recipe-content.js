// 首批 10 道样例的结构化详情数据。用量为演示样例，烹饪前仍需按实际份量核对。
const CONTENTS = {
    local_184: {
        art: '🍅',
        servings: '2 人份',
        contentType: 'normal',
        note: '番茄优先用掉；食材按种类匹配，用量请核对。',
        ingredientItems: [
            { name: '番茄', amount: '2', unit: '个' },
            { name: '鸡蛋', amount: '3', unit: '个' },
            { name: '葱', amount: '1', unit: '根' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' },
            { name: '糖', amount: '少许', unit: '', confirmReason: '用量未标明，可跳过' },
            { name: '油', amount: '10', unit: 'ml' }
        ]
    },
    local_346: {
        art: '🥣',
        servings: '2 人份',
        contentType: 'normal',
        note: '与番茄炒蛋共享鸡蛋，加入清单时会合并来源。',
        ingredientItems: [
            { name: '紫菜', amount: '5', unit: 'g' },
            { name: '鸡蛋', amount: '2', unit: '个' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' },
            { name: '葱', amount: '1', unit: '根' },
            { name: '水', amount: '500', unit: 'ml' }
        ]
    },
    local_266: {
        art: '🥒',
        servings: '2 人份',
        contentType: 'normal',
        note: '黄瓜、蒜、醋等按现有库存匹配。',
        ingredientItems: [
            { name: '黄瓜', amount: '1', unit: '根' },
            { name: '蒜', amount: '2', unit: '瓣' },
            { name: '醋', amount: '5', unit: 'ml' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' },
            { name: '糖', amount: '少许', unit: '', confirmReason: '用量未标明，可跳过' }
        ]
    },
    local_028: {
        art: '🥞',
        servings: '2 人份',
        contentType: 'normal',
        note: '早餐样例；现有步骤较少，按实际需要补充做法。',
        ingredientItems: [
            { name: '香蕉', amount: '1', unit: '根' },
            { name: '鸡蛋', amount: '1', unit: '个' },
            { name: '面粉', amount: '80', unit: 'g' }
        ]
    },
    local_165: {
        art: '🍝',
        servings: '1 人份',
        contentType: 'normal',
        note: '面食样例，调味用量可按口味调整。',
        ingredientItems: [
            { name: '面条', amount: '150', unit: 'g' },
            { name: '葱', amount: '3', unit: '根' },
            { name: '油', amount: '20', unit: 'ml' },
            { name: '酱油', amount: '2', unit: '勺', confirmReason: '用量可按口味确认' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' }
        ]
    },
    local_427: {
        art: '🍗',
        servings: '1 人份',
        contentType: 'normal',
        note: '主料和调料用量已作为样例整理，烹饪前请核对。',
        ingredientItems: [
            { name: '鸡胸肉', amount: '1', unit: '块' },
            { name: '蒜', amount: '2', unit: '瓣' },
            { name: '盐', amount: '2', unit: 'g' },
            { name: '油', amount: '5', unit: 'ml' }
        ]
    },
    local_097: {
        art: '🥦',
        servings: '2 人份',
        contentType: 'normal',
        note: '素菜样例；蒜和盐用量可按口味确认。',
        ingredientItems: [
            { name: '西兰花', amount: '200', unit: 'g' },
            { name: '蒜', amount: '2', unit: '瓣' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' },
            { name: '油', amount: '10', unit: 'ml' }
        ]
    },
    local_236: {
        art: '🧅',
        servings: '2 人份',
        contentType: 'normal',
        note: '长菜名样例；食材名按本地库保留，用量为示例。',
        ingredientItems: [
            { name: '洋葱', amount: '2', unit: '个' },
            { name: '牛油或黄油', amount: '20', unit: 'g' },
            { name: '高汤（鸡或牛）', amount: '500', unit: 'ml' },
            { name: '面包片', amount: '2', unit: '片' },
            { name: '帕尔马干酪', amount: '50', unit: 'g' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' },
            { name: '黑胡椒', amount: '少许', unit: '', confirmReason: '用量未标明，可按口味确认' }
        ]
    },
    local_059: {
        art: '🍜',
        servings: '1 人份',
        contentType: 'instant',
        note: '速食需要自备商品本身（面饼+调料包）和冲泡条件；不因家里有水源判定可用。',
        ingredientItems: [
            { name: '红烧牛肉面（商品本身：面饼+调料包）', amount: '1', unit: '包', confirmReason: '速食商品需自备，请确认家里有' },
            { name: '开水', amount: '500', unit: 'ml', confirmReason: '需自备开水，不能因有水源直接判定可用' }
        ],
        steps: []
    },
    local_279: {
        art: '🍲',
        servings: '2 人份',
        contentType: 'normal',
        note: '汤类样例；与番茄炒蛋、紫菜蛋花汤共享部分食材。',
        ingredientItems: [
            { name: '番茄', amount: '2', unit: '个' },
            { name: '鸡蛋', amount: '2', unit: '个' },
            { name: '葱', amount: '1', unit: '根' },
            { name: '盐', amount: '适量', unit: '', confirmReason: '用量未标明，按口味确认' }
        ]
    }
};

function getContent(id) {
    return CONTENTS[id] || null;
}

function ingredientItemsFor(recipe) {
    const content = getContent(recipe && recipe.id);
    if (content && Array.isArray(content.ingredientItems) && content.ingredientItems.length) {
        return content.ingredientItems;
    }
    return (recipe && Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map(name => ({
        name,
        amount: '',
        unit: '',
        amountUnknown: true
    }));
}

function formatAmount(item) {
    if (!item) return '';
    if (item.amount === undefined || item.amount === null || item.amount === '') return '用量待确认';
    return `${item.amount}${item.unit ? ' ' + item.unit : ''}`.trim();
}

function stepsFor(recipe) {
    const content = getContent(recipe && recipe.id);
    if (content && Array.isArray(content.steps)) return content.steps.map((text, index) => ({ text, index: index + 1 }));
    return (recipe && Array.isArray(recipe.steps) ? recipe.steps : []).slice();
}

function isInstant(recipe) {
    const content = getContent(recipe && recipe.id);
    if (content && content.contentType) return content.contentType === 'instant';
    return (recipe && recipe.raw && recipe.raw.category === '速食') || false;
}

module.exports = { getContent, ingredientItemsFor, formatAmount, stepsFor, isInstant, sampleIds: Object.keys(CONTENTS) };
