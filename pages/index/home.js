const { analyzeStock } = require('../../services/ingredient-match');
const inventory = require('../../services/inventory');
const recipeContent = require('../../services/recipe-content');

function greeting(hour) {
    if (hour < 5 || hour >= 21) return '夜宵吃点什么？';
    if (hour < 10) return '早饭吃点什么？';
    if (hour < 14) return '午饭吃点什么？';
    if (hour < 17) return '下午吃点什么？';
    return '晚饭吃点什么？';
}

function artwork(title, category = '') {
    const text = title + category;
    let kind = 'dish';
    if (/甜|布丁|蛋糕|面包|烘焙|饮品|饼干|奶茶/.test(text)) kind = 'sweet';
    else if (/面|米线|米粉|螺蛳粉/.test(title)) kind = 'noodles';
    else if (/汤|羹|粥|火锅|麻辣烫/.test(title)) kind = 'soup';
    else if (/饭|盖浇/.test(text)) kind = 'rice';
    return '/assets/home/' + kind + '.png';
}

function stockInfo(now = new Date()) {
    const analysis = analyzeStock(inventory.getItems(), now);
    const stock = analysis.stock;
    const urgent = Array.from(stock.values()).filter(i => i.daysLeft <= 3)
        .sort((a, b) => a.daysLeft - b.daysLeft);
    return {
        stock, urgent, expired: analysis.expired.length,
        unknownDate: analysis.unknownDate.length,
        unknownQuantity: analysis.unknownQuantity.length,
        issues: analysis.issues
    };
}

function expiry(item) {
    return item.name + (['今天到期', '明天到期'][item.daysLeft] || item.daysLeft + ' 天后到期');
}

function summary(recipe, hasStock) {
    if (!hasStock) return '未记录可用库存';
    if (!recipe.ingredients.length) return '食材信息待确认';
    if (!recipe.missingCount) return '食材种类齐全';
    if (recipe.missingCount === 1) return '缺 ' + recipe.firstMissing;
    return '缺 ' + recipe.missingCount + ' 样食材';
}

function card(recipe, hasStock) {
    const urgentHint = recipe.urgent.length
        ? '可用上' + recipe.urgent.map(item => item.name + '（' + expiry(item).slice(item.name.length) + '）').join('、')
        : '';
    const reason = !hasStock ? (recipe.time <= 15 ? '快手菜 · 15 分钟内搞定' : '点击菜名查看食材和做法')
        : [summary(recipe, true), urgentHint].filter(Boolean).join(' · ');
    return {
        id: recipe.id || '', title: recipe.title, reason, art: artwork(recipe.title, recipe.raw.category),
        image: /^https:\/\//.test(recipe.image) ? recipe.image : '',
        meta: recipeContent.formatTime(recipe)
    };
}

module.exports = { greeting, artwork, stockInfo, expiry, summary, card };
