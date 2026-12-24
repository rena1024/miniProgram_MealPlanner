const localRecipes = require('./local_recipes');
const userRecipes = require('./user-recipes');

// 官方菜谱在前，用户自建菜谱（仅本机）在后；两者 ID 命名空间隔离，用户菜谱失败读取时不影响官方菜谱。
function allRecipes() {
    return localRecipes.concat(userRecipes.list());
}

function findById(id) {
    if (!id) return null;
    const official = localRecipes.find(recipe => recipe.id === id);
    if (official) return official;
    return userRecipes.getById(id);
}

function findByExactName(name) {
    if (!name) return [];
    return allRecipes().filter(recipe => recipe.name === name || recipe.title === name);
}

function resolveRecipe({ id, name } = {}) {
    const byId = findById(id);
    if (byId) return { status: 'found', recipe: byId, matchedBy: 'id' };

    const matches = findByExactName(name);
    if (matches.length === 1) return { status: 'found', recipe: matches[0], matchedBy: 'name' };
    if (matches.length > 1) return { status: 'ambiguous', matches };
    return { status: 'notFound' };
}

function uniqueIdByName(name) {
    const result = resolveRecipe({ name });
    return result.status === 'found' ? result.recipe.id : '';
}

module.exports = { resolveRecipe, uniqueIdByName, findById, findByExactName, allRecipes };
