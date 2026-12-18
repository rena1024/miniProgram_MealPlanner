// services/shopping-list.js
// Shopping list service to manage missing ingredients and purchase states

const VALID_STATUSES = ['pending', 'purchased', 'processed', 'skipped'];

function normalizeUnit(unit) {
    const map = { '克': 'g', '千克': 'kg', '公斤': 'kg', '毫升': 'ml', '升': 'l' };
    const raw = String(unit || '').trim();
    return map[raw] || raw;
}

function unitsCompatible(left, right) {
    const a = normalizeUnit(left);
    const b = normalizeUnit(right);
    if (!a || !b) return true;
    return a === b;
}

function normalizeItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const item = { ...raw };
    const wasLegacyChecked = !VALID_STATUSES.includes(item.status) && item.checked === true;
    if (!VALID_STATUSES.includes(item.status)) {
        item.status = item.checked ? 'purchased' : 'pending';
    }
    item.recipes = Array.isArray(item.recipes) ? item.recipes.slice() : [];
    item.checked = item.status !== 'pending';
    item.wasLegacyChecked = wasLegacyChecked;
    return item;
}

function cleanItem(item) {
    const copy = { ...item };
    delete copy.wasLegacyChecked;
    return copy;
}

class ShoppingListService {
    constructor() {
        this.storageKey = 'shoppingList';
        this.items = [];
        this.loadFromStorage();
    }

    /**
     * Load shopping list from storage and normalize legacy checked items.
     */
    loadFromStorage() {
        try {
            const data = wx.getStorageSync(this.storageKey);
            if (data === undefined || data === null || data === '') {
                this.items = [];
                return true;
            }
            if (!Array.isArray(data)) {
                console.warn('购物清单数据格式异常，已忽略');
                return false;
            }
            this.items = data.map(normalizeItem).filter(Boolean);
            return true;
        } catch (e) {
            console.warn('购物清单读取失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    persist(items) {
        try {
            const next = (Array.isArray(items) ? items : [])
                .filter(item => item && typeof item === 'object')
                .map(item => cleanItem(normalizeItem(item)));
            wx.setStorageSync(this.storageKey, next);
            this.items = next;
            return true;
        } catch (e) {
            console.warn('购物清单保存失败', e && (e.message || e.errMsg));
            return false;
        }
    }

    /**
     * Save shopping list to storage
     */
    saveToStorage() {
        return this.persist(this.items);
    }

    /**
     * Replace the whole shopping list atomically for operation recovery.
     * Never changes inventory.
     */
    saveAll(items) {
        if (!Array.isArray(items)) return false;
        return this.persist(items);
    }

    /**
     * Get all items in shopping list
     * Reloads from storage to ensure fresh data
     */
    getItems() {
        this.loadFromStorage();
        return Array.isArray(this.items) ? this.items : [];
    }

    /**
     * Add one item to shopping list.
     * Kept boolean for compatibility with existing callers.
     */
    addItem(name, recipeName = '') {
        const result = this.addItems([{ name }], recipeName);
        return result.ok;
    }

    /**
     * Add multiple items at once.
     * items can be strings or { name, amount, unit } objects.
     * Only pending rows with compatible units merge; purchased/processed/skipped
     * history stays untouched and a new pending round is created when needed.
     * Returns { ok, added, merged, failed } and writes once.
     */
    addItems(items, recipeName = '') {
        const list = (Array.isArray(items) ? items : []).map(item =>
            typeof item === 'string' ? { name: item } : item
        ).filter(item => item && item.name);
        if (!list.length) return { ok: true, added: 0, merged: 0, failed: 0 };

        this.loadFromStorage();
        const next = this.getItems().slice();
        let added = 0;
        let merged = 0;
        const now = Date.now();
        const validRecipeName = recipeName && recipeName.trim() ? recipeName.trim() : '';

        list.forEach(entry => {
            const name = String(entry.name || '').trim();
            if (!name) return;
            const entryUnit = normalizeUnit(entry.unit || '');
            const amount = entry.amount === undefined || entry.amount === null ? '' : String(entry.amount).trim();
            const existingIndex = next.findIndex(item =>
                item.status === 'pending' &&
                String(item.name || '').trim() === name &&
                unitsCompatible(item.unit, entryUnit)
            );
            if (existingIndex >= 0) {
                const item = next[existingIndex];
                const recipes = Array.isArray(item.recipes) ? item.recipes.slice() : [];
                if (validRecipeName && !recipes.includes(validRecipeName)) {
                    recipes.push(validRecipeName);
                }
                next[existingIndex] = {
                    ...item,
                    recipes,
                    amount: item.amount || amount || '',
                    unit: normalizeUnit(item.unit) || entryUnit,
                    updatedAt: now
                };
                merged++;
            } else {
                next.push({
                    id: now.toString(36) + Math.random().toString(36).substr(2, 9),
                    name,
                    amount,
                    unit: entryUnit,
                    recipes: validRecipeName ? [validRecipeName] : [],
                    status: 'pending',
                    checked: false,
                    addedAt: now,
                    updatedAt: now
                });
                added++;
            }
        });

        const ok = this.persist(next);
        return {
            ok,
            added: ok ? added : 0,
            merged: ok ? merged : 0,
            failed: ok ? 0 : added + merged
        };
    }

    /**
     * Remove item from shopping list
     */
    removeItem(id) {
        this.loadFromStorage();
        const next = this.items.filter(item => item.id !== id);
        if (next.length === this.items.length) return true;
        return this.persist(next);
    }

    /**
     * Toggle pending <-> purchased. Processed/skipped rows cannot be unchecked
     * because that would imply rolling back inventory without a stock operation.
     */
    toggleChecked(id) {
        this.loadFromStorage();
        const index = this.items.findIndex(item => item.id === id);
        if (index === -1) return false;
        const item = this.items[index];
        if (item.status !== 'pending' && item.status !== 'purchased') return false;
        const nextStatus = item.status === 'pending' ? 'purchased' : 'pending';
        const next = this.items.map((entry, i) => i === index
            ? { ...entry, status: nextStatus, checked: nextStatus !== 'pending', updatedAt: Date.now() }
            : entry);
        return this.persist(next);
    }

    /**
     * Mark all pending rows purchased (checked=true) or revert all purchased
     * rows to pending (checked=false). Processed/skipped rows are untouched.
     * Single read + single persist so a write failure changes nothing.
     * Returns { ok, changed }.
     */
    setCheckedForAll(checked) {
        this.loadFromStorage();
        const target = checked ? 'pending' : 'purchased';
        const nextStatus = checked ? 'purchased' : 'pending';
        let changed = 0;
        const next = this.items.map(item => {
            if (item.status !== target) return item;
            changed += 1;
            return { ...item, status: nextStatus, checked: nextStatus !== 'pending', updatedAt: Date.now() };
        });
        if (!changed) return { ok: true, changed: 0 };
        const ok = this.persist(next);
        return { ok, changed: ok ? changed : 0 };
    }

    /**
     * Remove all purchased rows in one read/write. Pending, processed and
     * skipped rows are untouched; inventory is never changed.
     * Returns { ok, removed } and leaves data unchanged on write failure.
     */
    removePurchased() {
        this.loadFromStorage();
        const removed = this.items.filter(item => item.status === 'purchased').length;
        if (!removed) return { ok: true, removed: 0 };
        const next = this.items.filter(item => item.status !== 'purchased');
        const ok = this.persist(next);
        return { ok, removed: ok ? removed : 0 };
    }

    /**
     * Remove processed/skipped records only. Inventory is never touched.
     */
    clearCompleted() {
        this.loadFromStorage();
        const next = this.items.filter(item => item.status !== 'processed' && item.status !== 'skipped');
        return this.persist(next);
    }

    /**
     * Legacy behavior: remove all rows that were checked (purchased/processed/skipped).
     * Inventory is never touched.
     */
    clearChecked() {
        this.loadFromStorage();
        const next = this.items.filter(item => item.status === 'pending');
        return this.persist(next);
    }

    /**
     * Clear all items
     */
    clearAll() {
        return this.persist([]);
    }

    getCount() {
        this.loadFromStorage();
        return Array.isArray(this.items) ? this.items.length : 0;
    }

    countByStatus(status) {
        this.loadFromStorage();
        return Array.isArray(this.items) ? this.items.filter(item => item.status === status).length : 0;
    }

    getPendingCount() { return this.countByStatus('pending'); }
    getPurchasedCount() { return this.countByStatus('purchased'); }
    getProcessedCount() { return this.countByStatus('processed'); }
    getSkippedCount() { return this.countByStatus('skipped'); }
    getCompletedCount() { return this.getProcessedCount() + this.getSkippedCount(); }

    /**
     * Count of un-purchased (pending) items.
     */
    getUncheckedCount() {
        return this.getPendingCount();
    }
}

module.exports = new ShoppingListService();
