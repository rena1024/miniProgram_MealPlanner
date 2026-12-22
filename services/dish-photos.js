// services/dish-photos.js
// 我的成品照：每道菜只保留一张本机照片。
// 索引存放在本地存储 dishPhotos（recipeId -> { path, savedAt }），照片文件用 FileSystemManager.saveFile 持久化。
const STORAGE_KEY = 'dishPhotos';

function normalizeRecord(record) {
    if (!record || typeof record !== 'object') return null;
    const path = typeof record.path === 'string' ? record.path.trim() : '';
    if (!path) return null;
    const savedAt = Number(record.savedAt);
    return {
        path,
        savedAt: Number.isFinite(savedAt) && savedAt > 0 ? savedAt : 0
    };
}

class DishPhotosService {
    constructor() {
        this.storageKey = STORAGE_KEY;
        this.photos = {};
        if (typeof wx !== 'undefined' && wx && typeof wx.getStorageSync === 'function') {
            this.loadFromStorage();
        }
    }

    loadFromStorage() {
        try {
            const data = wx.getStorageSync(this.storageKey);
            if (data === undefined || data === null || data === '') {
                this.photos = {};
                return true;
            }
            if (typeof data !== 'object' || Array.isArray(data)) {
                console.warn('成品照索引格式异常，已忽略');
                this.photos = {};
                return false;
            }
            const next = {};
            Object.keys(data).forEach(recipeId => {
                const record = normalizeRecord(data[recipeId]);
                if (recipeId && record) next[recipeId] = record;
            });
            this.photos = next;
            return true;
        } catch (err) {
            console.warn('成品照索引读取失败', err && (err.message || err.errMsg));
            this.photos = {};
            return false;
        }
    }

    persist(photos) {
        try {
            wx.setStorageSync(this.storageKey, photos);
            this.photos = photos;
            return true;
        } catch (err) {
            console.warn('成品照索引保存失败', err && (err.message || err.errMsg));
            return false;
        }
    }

    getPhoto(recipeId) {
        if (!recipeId) return null;
        const record = this.photos[String(recipeId)];
        return record ? { ...record } : null;
    }

    removeFile(path) {
        if (!path) return;
        try {
            const fm = typeof wx.getFileSystemManager === 'function' ? wx.getFileSystemManager() : null;
            if (fm && typeof fm.unlink === 'function') {
                fm.unlink({
                    filePath: path,
                    fail: err => console.warn('成品照旧文件清理失败', err && (err.errMsg || err.message))
                });
                return;
            }
            if (typeof wx.removeSavedFile === 'function') {
                wx.removeSavedFile({
                    filePath: path,
                    fail: err => console.warn('成品照旧文件清理失败', err && (err.errMsg || err.message))
                });
            }
        } catch (err) {
            console.warn('成品照旧文件清理失败', err && (err.message || err.errMsg));
        }
    }

    saveTempFile(tempFilePath) {
        return new Promise(resolve => {
            try {
                const fm = typeof wx.getFileSystemManager === 'function' ? wx.getFileSystemManager() : null;
                const onSuccess = res => {
                    const savedFilePath = res && (res.savedFilePath || res.path);
                    resolve(savedFilePath ? { ok: true, savedFilePath } : { ok: false });
                };
                const onFail = err => {
                    console.warn('成品照文件保存失败', err && (err.errMsg || err.message));
                    resolve({ ok: false });
                };
                if (fm && typeof fm.saveFile === 'function') {
                    fm.saveFile({ tempFilePath, success: onSuccess, fail: onFail });
                    return;
                }
                if (typeof wx.saveFile === 'function') {
                    wx.saveFile({ tempFilePath, success: onSuccess, fail: onFail });
                    return;
                }
                resolve({ ok: false });
            } catch (err) {
                console.warn('成品照文件保存失败', err && (err.message || err.errMsg));
                resolve({ ok: false });
            }
        });
    }

    accessFile(path) {
        return new Promise(resolve => {
            try {
                const fm = typeof wx.getFileSystemManager === 'function' ? wx.getFileSystemManager() : null;
                if (fm && typeof fm.access === 'function') {
                    fm.access({ path, success: () => resolve(true), fail: () => resolve(false) });
                    return;
                }
                if (fm && typeof fm.getFileInfo === 'function') {
                    fm.getFileInfo({ filePath: path, success: () => resolve(true), fail: () => resolve(false) });
                    return;
                }
                // 无法检查文件时信任索引，避免误删仍然有效的记录。
                resolve(true);
            } catch (err) {
                resolve(true);
            }
        });
    }

    async savePhoto(recipeId, tempFilePath) {
        const id = recipeId ? String(recipeId) : '';
        const temp = typeof tempFilePath === 'string' ? tempFilePath.trim() : '';
        if (!id || !temp) return { ok: false, error: '缺少菜谱或照片信息，请重试' };
        const saved = await this.saveTempFile(temp);
        if (!saved.ok) return { ok: false, error: '照片保存失败，请重试' };
        const previous = this.getPhoto(id);
        const record = { path: saved.savedFilePath, savedAt: Date.now() };
        const next = { ...this.photos, [id]: record };
        if (!this.persist(next)) {
            // 索引未写入时清理新文件，旧成品照和索引保持不变。
            this.removeFile(saved.savedFilePath);
            return { ok: false, error: '保存失败，当前展示保持不变，请重试' };
        }
        if (previous && previous.path && previous.path !== record.path) {
            this.removeFile(previous.path);
        }
        return { ok: true, photo: { ...record } };
    }

    async deletePhoto(recipeId) {
        const id = recipeId ? String(recipeId) : '';
        if (!id) return { ok: false, error: '缺少菜谱信息' };
        const previous = this.getPhoto(id);
        if (!previous) return { ok: true };
        const next = { ...this.photos };
        delete next[id];
        if (!this.persist(next)) return { ok: false, error: '删除失败，当前成品照保持不变，请重试' };
        this.removeFile(previous.path);
        return { ok: true };
    }

    async checkPhoto(recipeId) {
        const id = recipeId ? String(recipeId) : '';
        if (!id) return { status: 'none' };
        const record = this.getPhoto(id);
        if (!record) return { status: 'none' };
        const exists = await this.accessFile(record.path);
        if (exists) return { status: 'ok', photo: record };
        // 检查期间可能已保存新照片，只清理仍然指向丢失文件的旧索引。
        const current = this.getPhoto(id);
        if (!current || current.path !== record.path) {
            return current ? { status: 'ok', photo: current } : { status: 'none' };
        }
        const next = { ...this.photos };
        delete next[id];
        const cleaned = this.persist(next);
        return { status: 'missing', cleaned };
    }

    pickPhoto() {
        return new Promise(resolve => {
            const handleSuccess = paths => {
                const tempFilePath = Array.isArray(paths) ? paths[0] : '';
                if (tempFilePath) resolve({ ok: true, tempFilePath });
                else resolve({ ok: false, canceled: false, reason: 'failed' });
            };
            const handleFail = err => {
                const message = String((err && (err.errMsg || err.message)) || '');
                if (/cancel/i.test(message)) {
                    resolve({ ok: false, canceled: true });
                    return;
                }
                const permission = /auth|deny|permission|authorize/i.test(message);
                resolve({ ok: false, canceled: false, reason: permission ? 'permission' : 'failed', message });
            };
            try {
                if (typeof wx.chooseMedia === 'function') {
                    wx.chooseMedia({
                        count: 1,
                        mediaType: ['image'],
                        sourceType: ['album', 'camera'],
                        sizeType: ['compressed'],
                        success: res => {
                            const files = res && Array.isArray(res.tempFiles) ? res.tempFiles : [];
                            handleSuccess(files.map(file => file && file.tempFilePath));
                        },
                        fail: handleFail
                    });
                    return;
                }
                if (typeof wx.chooseImage === 'function') {
                    wx.chooseImage({
                        count: 1,
                        sizeType: ['compressed'],
                        sourceType: ['album', 'camera'],
                        success: res => handleSuccess(res && res.tempFilePaths),
                        fail: handleFail
                    });
                    return;
                }
                resolve({ ok: false, canceled: false, reason: 'unsupported' });
            } catch (err) {
                handleFail(err);
            }
        });
    }
}

const service = new DishPhotosService();
service.storageKey = STORAGE_KEY;
module.exports = service;
module.exports.STORAGE_KEY = STORAGE_KEY;
