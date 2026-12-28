// Kho lưu trữ IndexedDB theo từng tài khoản Google (userId).
// Lưu được tệp phụ đề dung lượng lớn mà không bị giới hạn 5MB như localStorage,
// đồng thời hỗ trợ Xuất/Nhập bản sao lưu .json đầy đủ.

const DB_NAME = 'CineVaultDB';
const DB_VERSION = 1;
const STORE_MOVIES = 'movies';
const STORE_SETTINGS = 'settings';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_MOVIES)) {
        const movieStore = db.createObjectStore(STORE_MOVIES, { keyPath: 'id' });
        movieStore.createIndex('byUser', 'userId', { unique: false });
        movieStore.createIndex('byUserUrl', ['userId', 'url'], { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'userId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function generateId(prefix = 'mv') {
  if (crypto?.randomUUID) return `${prefix}_${crypto.randomUUID()}`;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const StorageService = {
  generateId,

  async getMoviesByUser(userId) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MOVIES, 'readonly');
      const idx = tx.objectStore(STORE_MOVIES).index('byUser');
      const req = idx.getAll(IDBKeyRange.only(userId));
      req.onsuccess = () => {
        const list = req.result || [];
        list.sort((a, b) => (b.lastWatchedAt || b.addedAt || 0) - (a.lastWatchedAt || a.addedAt || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  },

  async findMovieByUrl(userId, url) {
    const movies = await this.getMoviesByUser(userId);
    return movies.find((m) => m.url === url) || null;
  },

  async saveMovie(userId, movieData) {
    const db = await openDB();
    const now = Date.now();
    const record = {
      id: movieData.id || generateId('mv'),
      userId,
      title: (movieData.title || 'Phim chưa đặt tên').trim(),
      url: (movieData.url || '').trim(),
      poster: (movieData.poster || '').trim(),
      category: movieData.category || 'Phim lẻ',
      format: movieData.format || 'MP4',
      favorite: Boolean(movieData.favorite),
      subtitles: Array.isArray(movieData.subtitles) ? movieData.subtitles : [],
      subDelay: typeof movieData.subDelay === 'number' ? movieData.subDelay : 0,
      progress: typeof movieData.progress === 'number' ? movieData.progress : 0,
      duration: typeof movieData.duration === 'number' ? movieData.duration : 0,
      addedAt: movieData.addedAt || now,
      lastWatchedAt: movieData.lastWatchedAt || now,
      updatedAt: now,
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MOVIES, 'readwrite');
      tx.objectStore(STORE_MOVIES).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  },

  async updateMovieProgress(userId, movieId, progress, duration) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MOVIES, 'readwrite');
      const store = tx.objectStore(STORE_MOVIES);
      const req = store.get(movieId);
      req.onsuccess = () => {
        const item = req.result;
        if (!item || item.userId !== userId) {
          resolve(null);
          return;
        }
        item.progress = Math.max(0, Math.floor(progress));
        if (duration && Number.isFinite(duration)) {
          item.duration = Math.floor(duration);
        }
        item.lastWatchedAt = Date.now();
        store.put(item);
        resolve(item);
      };
      req.onerror = () => reject(req.error);
    });
  },

  async deleteMovie(movieId) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MOVIES, 'readwrite');
      tx.objectStore(STORE_MOVIES).delete(movieId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async getSettings(userId) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const req = tx.objectStore(STORE_SETTINGS).get(userId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async saveSettings(userId, settings) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({ userId, ...settings, updatedAt: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async exportUserBackup(userId, userProfile) {
    const movies = await this.getMoviesByUser(userId);
    const settings = await this.getSettings(userId);
    return {
      app: 'CineVault',
      version: 1,
      exportedAt: new Date().toISOString(),
      account: {
        email: userProfile?.email || 'guest',
        name: userProfile?.name || 'Guest',
      },
      settings: settings || {},
      movies,
    };
  },

  async importUserBackup(userId, payload) {
    if (!payload || !Array.isArray(payload.movies)) {
      throw new Error('Tệp sao lưu không hợp lệ hoặc thiếu danh sách phim.');
    }
    let importedCount = 0;
    for (const m of payload.movies) {
      if (!m?.url) continue;
      const existing = await this.findMovieByUrl(userId, m.url);
      await this.saveMovie(userId, {
        ...m,
        id: existing ? existing.id : generateId('mv'),
        userId,
      });
      importedCount++;
    }
    if (payload.settings && typeof payload.settings === 'object') {
      await this.saveSettings(userId, payload.settings);
    }
    return importedCount;
  },
};
