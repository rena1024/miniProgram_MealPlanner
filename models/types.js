/**
 * @typedef {Object} InventoryItem
 * @property {string} id - Unique ID
 * @property {string} name - Ingredient name
 * @property {string} [barcode] - Barcode (optional)
 * @property {number} quantity - Quantity
 * @property {string} unit - Unit (e.g., 'g', 'kg', '个')
 * @property {'fridge_cold'|'fridge_freeze'|'room'} location - Storage location
 * @property {number} expireDate - Timestamp of expiration
 * @property {number} addDate - Timestamp of addition
 * @property {string} [category] - Category (e.g., 'vegetable', 'meat')
 */

/**
 * @typedef {Object} Recipe
 * @property {string} id - Unique ID
 * @property {string} title - Recipe title
 * @property {string[]} ingredients - List of ingredient names
 * @property {Object[]} steps - Cooking steps
 * @property {string} steps.text - Step description
 * @property {string} [steps.image] - Step image
 * @property {number} difficulty - Difficulty 1-5
 * @property {string[]} tags - Tags (e.g., '素', '快手')
 * @property {boolean} isFavorite - Is favorite
 * @property {boolean} isCooked - Is cooked before
 */

module.exports = {
    // Constants if needed
};
