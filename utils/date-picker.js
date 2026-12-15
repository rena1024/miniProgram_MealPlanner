// utils/date-picker.js
// Inline picker-view state shared by add-item and draft review pages.

const inventoryDraft = require('../services/inventory-draft');

function pad2(value) {
    return String(value).padStart(2, '0');
}

function buildDatePickerState(dateText, extraYears = 5) {
    const parsed = inventoryDraft.parseLocalDate(dateText);
    const base = parsed || new Date();
    const year = base.getFullYear();
    const month = base.getMonth() + 1;
    const day = base.getDate();
    const currentYear = new Date().getFullYear();
    const yearSet = new Set();
    for (let y = currentYear; y <= currentYear + extraYears; y++) yearSet.add(y);
    yearSet.add(year);
    const years = Array.from(yearSet).sort((a, b) => a - b);
    const daysInMonth = new Date(year, month, 0).getDate();
    return {
        dateYearOptions: years.map(value => `${value}年`),
        dateMonthOptions: Array.from({ length: 12 }, (_, index) => `${index + 1}月`),
        dateDayOptions: Array.from({ length: daysInMonth }, (_, index) => `${index + 1}日`),
        datePickerValue: [
            Math.max(0, years.indexOf(year)),
            month - 1,
            Math.max(0, Math.min(day - 1, daysInMonth - 1))
        ]
    };
}

function dateFromPickerValue(state, values) {
    const source = state && typeof state === 'object' ? state : {};
    const pickerValue = Array.isArray(values) ? values : (Array.isArray(source.datePickerValue) ? source.datePickerValue : [0, 0, 0]);
    const yearText = String((source.dateYearOptions || [])[pickerValue[0]] || '');
    const year = parseInt(yearText, 10) || new Date().getFullYear();
    const month = Math.max(1, Math.min(12, Number(pickerValue[1]) + 1));
    const maxDay = new Date(year, month, 0).getDate();
    const day = Math.max(1, Math.min(maxDay, Number(pickerValue[2]) + 1));
    const date = `${year}-${pad2(month)}-${pad2(day)}`;
    return { date, ...buildDatePickerState(date) };
}

module.exports = { buildDatePickerState, dateFromPickerValue };
