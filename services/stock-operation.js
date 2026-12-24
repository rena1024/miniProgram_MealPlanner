// services/stock-operation.js
// Recoverable, idempotent stock operations for purchase check-in.
// Cross-storage order: persist operation -> write inventory per line -> update shopping list.

const inventoryService = require('./inventory');
const shoppingListService = require('./shopping-list');
const inventoryDraft = require('./inventory-draft');

const OPERATIONS_KEY = 'stockOperations';

function clone(value) {
    return value === undefined || value === null ? value : JSON.parse(JSON.stringify(value));
}

function normalizeUnit(unit) {
    return inventoryDraft.normalizeUnit(unit || '');
}

function normalizeDate(value) {
    if (value instanceof Date) {
        return Number.isFinite(value.getTime()) ? inventoryDraft.formatLocalDate(value) : '';
    }
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return '';
        const date = new Date(value);
        return Number.isFinite(date.getTime()) ? inventoryDraft.formatLocalDate(date) : '';
    }
    const text = String(value || '').trim();
    const parsed = inventoryDraft.parseLocalDate(text);
    return parsed ? inventoryDraft.formatLocalDate(parsed) : '';
}

function createOperationId() {
    return 'op_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function contentHashOf(row) {
    return JSON.stringify([
        row.shoppingItemId,
        row.skipped ? 1 : 0,
        row.skipped ? row.skipReason : '',
        row.name,
        row.skipped ? '' : row.quantityMode,
        row.skipped ? null : row.quantity,
        row.skipped ? '' : row.unit,
        row.skipped ? '' : row.location,
        row.skipped ? '' : row.date
    ]);
}

function normalizeLine(line, index, operationId) {
    const input = line && typeof line === 'object' ? line : {};
    const errors = [];
    const shoppingItemId = String(input.shoppingItemId || input.id || '').trim();
    if (!shoppingItemId) errors.push('缺少清单项编号');
    const name = String(input.name || '').trim();
    const skipped = !!(input.skipped || input.skip);
    const recipes = Array.isArray(input.recipes) ? input.recipes.filter(Boolean).map(String) : [];
    const lineId = 'line_' + (shoppingItemId || index || 'x');
    const skipReason = skipped ? (String(input.skipReason || '非食材/无需入库').trim() || '非食材/无需入库') : '';
    let quantityMode = 'presence';
    let quantity = null;
    let unit = '';
    let location = '';
    let date = '';
    let defaulted = !skipped && input.defaulted === true;

    if (skipped) {
        if (!name) errors.push('名称不能为空');
    } else {
        const rawMode = input.quantityMode;
        if (rawMode === 'exact') {
            quantityMode = 'exact';
            quantity = Number(input.quantity);
            unit = normalizeUnit(input.unit || '');
            defaulted = false;
        } else if (rawMode === 'presence') {
            quantityMode = 'presence';
            quantity = null;
            unit = '';
        } else if (rawMode === 'unknown') {
            quantityMode = 'presence';
            quantity = null;
            unit = '';
            defaulted = true;
        } else if (rawMode === undefined || rawMode === null || rawMode === '') {
            const rawQuantity = input.quantity === undefined || input.quantity === null ? '' : String(input.quantity).trim();
            quantityMode = 'presence';
            quantity = null;
            unit = '';
            if (rawQuantity) {
                defaulted = false;
                errors.push('请选择数量记录方式');
            } else {
                defaulted = true;
            }
        } else {
            quantityMode = 'presence';
            quantity = null;
            unit = '';
            defaulted = false;
            errors.push('请选择数量记录方式');
        }
        location = String(input.location || '').trim();
        date = normalizeDate(input.date);
        const validationErrors = inventoryDraft.validateDraft({
            name,
            quantityMode,
            quantity: quantityMode === 'exact' ? quantity : '',
            unit: quantityMode === 'exact' ? unit : '',
            date,
            location
        });
        validationErrors.forEach(error => {
            if (!errors.includes(error)) errors.push(error);
        });
    }

    const row = {
        lineId,
        shoppingItemId,
        skipped,
        skipReason,
        name,
        quantityMode: skipped ? 'presence' : quantityMode,
        quantity: skipped ? null : quantity,
        unit: skipped ? '' : unit,
        location: skipped ? '' : location,
        date: skipped ? '' : date,
        recipes,
        defaulted: skipped ? false : defaulted,
        batchId: operationId ? `${operationId}_b${index + 1}` : ''
    };
    row.contentHash = contentHashOf(row);
    return { row, errors };
}

/**
 * Validate and normalize review lines without writing anything.
 * `inventoryItems` is accepted for future conflict preview; this function is read-only.
 */
function previewStockChange(lines, inventoryItems = [], operationId = '') {
    const list = Array.isArray(lines) ? lines : [];
    const rows = [];
    const errors = [];
    let validCount = 0;
    let skippedCount = 0;
    let defaultedCount = 0;
    list.forEach((line, index) => {
        const normalized = normalizeLine(line, index, operationId);
        rows.push(normalized.row);
        if (normalized.errors.length) {
            errors.push({ index, errors: normalized.errors });
            return;
        }
        if (normalized.row.skipped) {
            skippedCount++;
        } else {
            validCount++;
            if (normalized.row.defaulted) defaultedCount++;
        }
    });
    return {
        ok: errors.length === 0,
        operationId: operationId || '',
        rows,
        errors,
        validCount,
        skippedCount,
        defaultedCount
    };
}

function readOperationsRaw() {
    try {
        const data = wx.getStorageSync(OPERATIONS_KEY);
        if (data === undefined || data === null || data === '') {
            return { ok: true, operations: [] };
        }
        if (!Array.isArray(data)) {
            console.warn('库存操作数据格式异常，已忽略');
            return { ok: false, operations: [] };
        }
        return { ok: true, operations: data.filter(op => op && typeof op === 'object') };
    } catch (err) {
        console.warn('库存操作读取失败', err && (err.message || err.errMsg));
        return { ok: false, operations: [] };
    }
}

function writeOperations(operations) {
    try {
        wx.setStorageSync(OPERATIONS_KEY, operations);
        return true;
    } catch (err) {
        console.warn('库存操作保存失败', err && (err.message || err.errMsg));
        return false;
    }
}

function countRows(rows) {
    const list = Array.isArray(rows) ? rows : [];
    return {
        applied: list.filter(row => row.status === 'applied').length,
        skipped: list.filter(row => row.status === 'skipped').length,
        failed: list.filter(row => row.status === 'failed').length,
        pending: list.filter(row => row.status === 'pending' || row.status === 'pending_skip').length
    };
}

function buildInventoryPayload(row, operationId) {
    const item = inventoryDraft.toInventoryItem({
        name: row.name,
        quantityMode: row.quantityMode,
        quantity: row.quantity,
        unit: row.unit,
        location: row.location,
        date: row.date
    });
    if (!item) return null;
    return {
        ...item,
        id: row.batchId,
        batchId: row.batchId,
        sourceOperationId: operationId,
        sourceShoppingItemId: row.shoppingItemId
    };
}

function applyStockChange(operationId, changes) {
    const id = String(operationId || '').trim();
    if (!id || !Array.isArray(changes) || !changes.length) {
        return { ok: false, status: 'invalid', errors: ['缺少入库内容，请重试'] };
    }
    const preview = previewStockChange(changes, [], id);
    if (!preview.ok) {
        return { ok: false, status: 'invalid', operationId: id, errors: preview.errors };
    }

    const raw = readOperationsRaw();
    if (!raw.ok) {
        return {
            ok: false,
            status: 'storage_error',
            operationId: id,
            message: '暂时无法读取入库记录，请重试；原有数据保持不变。'
        };
    }
    const operations = raw.operations;
    let op = operations.find(entry => entry.operationId === id);
    let targetLineIds;

    if (op) {
        if (op.status === 'superseded') {
            return { ok: false, status: 'superseded', operationId: id, message: '入库内容已更新，请重新核对后再确认。' };
        }
        if (!Array.isArray(op.rows)) op.rows = [];
        for (const change of preview.rows) {
            const existing = op.rows.find(row => row.lineId === change.lineId);
            if (!existing || existing.contentHash !== change.contentHash) {
                return {
                    ok: false,
                    status: 'changed',
                    operationId: id,
                    message: '内容已变化，请重新核对后再确认。'
                };
            }
        }
        if (op.status === 'completed') {
            const completedCounts = countRows(op.rows);
            return {
                ok: true,
                status: 'completed',
                repeated: true,
                operationId: id,
                rows: clone(op.rows),
                applied: completedCounts.applied,
                skipped: completedCounts.skipped,
                failed: 0,
                pending: 0,
                defaultedCount: op.rows.filter(row => row.status === 'applied' && row.defaulted).length
            };
        }
        targetLineIds = new Set(preview.rows.map(row => row.lineId));
    } else {
        op = {
            operationId: id,
            createdAt: Date.now(),
            status: 'pending',
            awaitingSync: false,
            syncError: '',
            rows: preview.rows.map(row => ({
                lineId: row.lineId,
                shoppingItemId: row.shoppingItemId,
                batchId: row.batchId,
                name: row.name,
                skipped: row.skipped,
                skipReason: row.skipReason,
                quantityMode: row.quantityMode,
                quantity: row.quantity,
                unit: row.unit,
                location: row.location,
                date: row.date,
                recipes: row.recipes,
                defaulted: row.defaulted,
                status: row.skipped ? 'pending_skip' : 'pending',
                shoppingSynced: false,
                inventoryId: null,
                error: '',
                contentHash: row.contentHash
            }))
        };
        targetLineIds = new Set(op.rows.map(row => row.lineId));
        operations.unshift(op);
        if (!writeOperations(operations)) {
            return {
                ok: false,
                status: 'storage_error',
                operationId: id,
                message: '保存入库进度失败，请重试。'
            };
        }
    }

    for (const row of op.rows) {
        if (!targetLineIds.has(row.lineId)) continue;
        if (row.status === 'applied' || row.status === 'skipped') continue;
        if (row.skipped) {
            row.status = 'skipped';
            row.shoppingSynced = false;
            row.error = '';
            continue;
        }
        if (!inventoryService.loadItems()) {
            row.status = 'failed';
            row.error = '库存数据读取失败，请重试';
            continue;
        }
        const existingInventory = inventoryService.getItems().find(item =>
            item && item.batchId === row.batchId && item.sourceOperationId === id
        );
        if (existingInventory) {
            row.status = 'applied';
            row.inventoryId = existingInventory.id;
            row.error = '';
            continue;
        }
        const payload = buildInventoryPayload(row, id);
        if (!payload) {
            row.status = 'failed';
            row.error = '食材信息无法转换，请检查日期和数量';
            continue;
        }
        const validationErrors = inventoryService.validateItem(payload);
        if (validationErrors.length) {
            row.status = 'failed';
            row.error = validationErrors.join('；');
            continue;
        }
        const saveResult = inventoryService.saveItems([payload]);
        if (saveResult && Array.isArray(saveResult.saved) && saveResult.saved.length === 1) {
            row.status = 'applied';
            row.inventoryId = saveResult.saved[0].id;
            row.error = '';
        } else {
            const failure = saveResult && Array.isArray(saveResult.failed) ? saveResult.failed[0] : null;
            const errors = failure && Array.isArray(failure.errors) ? failure.errors : ['保存失败，请重试'];
            row.status = 'failed';
            row.error = errors.join('；') || '保存失败，请重试';
        }
    }

    if (!writeOperations(operations)) {
        const counts = countRows(op.rows);
        return {
            ok: false,
            status: 'storage_error',
            operationId: id,
            rows: clone(op.rows),
            applied: counts.applied,
            skipped: counts.skipped,
            failed: counts.failed,
            pending: counts.pending,
            message: '入库进度保存失败；已加入库存的食材不会重复增加。'
        };
    }

    const syncable = op.rows.filter(row =>
        (row.status === 'applied' || row.status === 'skipped') && !row.shoppingSynced
    );
    if (syncable.length) {
        if (!shoppingListService.loadFromStorage()) {
            op.status = 'awaiting_sync';
            op.awaitingSync = true;
            op.syncError = '购物清单读取失败，请重试';
            writeOperations(operations);
            const counts = countRows(op.rows);
            return {
                ok: false,
                status: 'awaiting_sync',
                operationId: id,
                rows: clone(op.rows),
                applied: counts.applied,
                skipped: counts.skipped,
                failed: counts.failed,
                pending: counts.pending,
                errors: ['食材已加入库存，但购物清单读取失败，请重试']
            };
        }
        const list = shoppingListService.getItems().slice();
        const now = Date.now();
        syncable.forEach(row => {
            const index = list.findIndex(item => item.id === row.shoppingItemId);
            if (index < 0) return;
            const current = list[index];
            if (row.status === 'applied') {
                list[index] = {
                    ...current,
                    status: 'processed',
                    checked: true,
                    operationId: id,
                    batchId: row.batchId,
                    processedAt: now,
                    processedQuantityMode: row.quantityMode,
                    processedQuantity: row.quantityMode === 'presence' ? null : row.quantity,
                    processedUnit: row.unit,
                    processedLocation: row.location,
                    processedExpireDate: row.date,
                    updatedAt: now
                };
            } else {
                list[index] = {
                    ...current,
                    status: 'skipped',
                    checked: true,
                    operationId: id,
                    batchId: row.batchId,
                    processedAt: now,
                    skipReason: row.skipReason || '无需入库',
                    updatedAt: now
                };
            }
        });
        if (!shoppingListService.saveAll(list)) {
            op.status = 'awaiting_sync';
            op.awaitingSync = true;
            op.syncError = '购物清单更新失败，请重试';
            writeOperations(operations);
            const counts = countRows(op.rows);
            return {
                ok: false,
                status: 'awaiting_sync',
                operationId: id,
                rows: clone(op.rows),
                applied: counts.applied,
                skipped: counts.skipped,
                failed: counts.failed,
                pending: counts.pending,
                errors: ['食材已加入库存，但购物清单更新失败，请重试']
            };
        }
        syncable.forEach(row => { row.shoppingSynced = true; });
        op.awaitingSync = false;
        op.syncError = '';
    }

    const counts = countRows(op.rows);
    if (counts.failed > 0) {
        op.status = 'partial_failed';
        op.awaitingSync = false;
        writeOperations(operations);
        return {
            ok: false,
            status: 'partial_failed',
            operationId: id,
            rows: clone(op.rows),
            applied: counts.applied,
            skipped: counts.skipped,
            failed: counts.failed,
            pending: counts.pending,
            errors: op.rows.filter(row => row.status === 'failed').map(row => `${row.name}：${row.error || '保存失败，请重试'}`)
        };
    }
    if (counts.pending > 0) {
        op.status = 'pending';
        writeOperations(operations);
        return {
            ok: false,
            status: 'pending',
            operationId: id,
            rows: clone(op.rows),
            applied: counts.applied,
            skipped: counts.skipped,
            failed: 0,
            pending: counts.pending,
            errors: ['仍有待处理项目，请继续完成']
        };
    }

    op.status = 'completed';
    op.completedAt = Date.now();
    op.awaitingSync = false;
    op.syncError = '';
    if (!writeOperations(operations)) {
        return {
            ok: false,
            status: 'storage_error',
            operationId: id,
            rows: clone(op.rows),
            applied: counts.applied,
            skipped: counts.skipped,
            failed: 0,
            pending: 0,
            message: '入库记录保存失败，请重试。'
        };
    }
    return {
        ok: true,
        status: 'completed',
        operationId: id,
        rows: clone(op.rows),
        applied: counts.applied,
        skipped: counts.skipped,
        failed: 0,
        pending: 0,
        defaultedCount: op.rows.filter(row => row.status === 'applied' && row.defaulted).length
    };
}

function getOperations() {
    return clone(readOperationsRaw().operations);
}

function getOperation(operationId) {
    const op = readOperationsRaw().operations.find(entry => entry.operationId === operationId);
    return op ? clone(op) : null;
}

function getRecoverableOperation() {
    const raw = readOperationsRaw();
    if (!raw.ok) return null;
    const op = raw.operations.find(entry =>
        ['pending', 'awaiting_sync', 'partial_failed'].includes(entry.status)
    );
    return op ? clone(op) : null;
}

function supersedeOperation(operationId) {
    const raw = readOperationsRaw();
    if (!raw.ok) return false;
    const op = raw.operations.find(entry => entry.operationId === operationId);
    if (!op) return false;
    if (op.status === 'awaiting_sync') return false;
    if (op.status === 'completed') return false;
    if (op.status === 'superseded') return true;
    op.status = 'superseded';
    op.awaitingSync = false;
    return writeOperations(raw.operations);
}

module.exports = {
    OPERATIONS_KEY,
    createOperationId,
    previewStockChange,
    applyStockChange,
    getOperations,
    getOperation,
    getRecoverableOperation,
    supersedeOperation
};
