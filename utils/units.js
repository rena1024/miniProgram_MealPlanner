// utils/units.js
// Keep stored/calculation units compatible while showing English units in uppercase.

const DISPLAY_MAP = {
    g: 'G',
    kg: 'KG',
    ml: 'ML',
    l: 'L'
};

function displayUnit(unit) {
    const raw = String(unit || '').trim();
    return DISPLAY_MAP[raw] || raw;
}

function unitLabelOptions(units) {
    return (Array.isArray(units) ? units : []).map(unit => displayUnit(unit));
}

function unitValueOptions(units) {
    const list = Array.isArray(units) ? units : [];
    return list.map(unit => ({ value: unit, label: displayUnit(unit) }));
}

function optionsWithCurrent(baseUnits, currentUnit) {
    const list = Array.isArray(baseUnits) ? baseUnits.slice() : [];
    if (currentUnit && !list.includes(currentUnit)) list.unshift(currentUnit);
    return unitValueOptions(list);
}

module.exports = { displayUnit, unitLabelOptions, unitValueOptions, optionsWithCurrent };
