const localRecipes = require('./local_recipes');

function findById(id) {
    if (!id) return null;
    return localRecipes.find(recipe => recipe.id === id) || null;
}

function findByExactName(name) {
    if (!name) return [];
    return localRecipes.filter(recipe => recipe.name === name || recipe.title === name);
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

module.exports = { resolveRecipe, uniqueIdByName, findById, findByExactName };
