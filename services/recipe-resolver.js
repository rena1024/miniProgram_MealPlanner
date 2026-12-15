const localRecipes = require('./local_recipes');

function findById(id) {
    if (!id) return null;
    return localRecipes.find(recipe => recipe.id === id) || null;
}

function findLegacyById(id) {
    const legacy = /^local_(\d+)$/.exec(String(id || ''));
    if (!legacy) return null;
    const index = Number(legacy[1]);
    return localRecipes[index] || null;
}

function findByExactName(name) {
    if (!name) return [];
    return localRecipes.filter(recipe => recipe.name === name);
}

function resolveRecipe({ id, name } = {}) {
    const byId = findById(id);
    if (byId) return { status: 'found', recipe: byId, matchedBy: 'id' };

    const matches = findByExactName(name);
    if (matches.length === 1) return { status: 'found', recipe: matches[0], matchedBy: 'name' };
    if (matches.length > 1) return { status: 'ambiguous', matches };

    // 兼容旧版本按数组下标生成的 local_N 链接；数据重排后名称仍可优先唯一定位。
    const legacy = findLegacyById(id);
    if (legacy) return { status: 'found', recipe: legacy, matchedBy: 'legacyId' };
    return { status: 'notFound' };
}

function uniqueIdByName(name) {
    const result = resolveRecipe({ name });
    return result.status === 'found' ? result.recipe.id : '';
}

module.exports = { resolveRecipe, uniqueIdByName, findById, findByExactName };
