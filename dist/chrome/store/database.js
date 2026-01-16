/**
 * AITab Sync - Native IndexedDB Wrapper
 * Maksimum bəsitlik və performans üçün sıfır asılılıq (zero-dependency).
 */

const DB_NAME = 'AITabSyncDB';
const DB_VERSION = 2; // Increased version for schema update

export class Database {
    constructor() {
        this.db = null;
    }

    async open() {
        if (this.db) return this.db;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Chats Store: Söhbətlərin ana məlumatları
                if (!db.objectStoreNames.contains('chats')) {
                    const chatStore = db.createObjectStore('chats', { keyPath: 'chatId' });
                    chatStore.createIndex('platform', 'platform', { unique: false });
                    chatStore.createIndex('status', 'status', { unique: false });
                    chatStore.createIndex('lastSync', 'lastSync', { unique: false });
                }

                // Messages Store: Söhbətin daxili mesajları
                if (!db.objectStoreNames.contains('messages')) {
                    const msgStore = db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
                    msgStore.createIndex('chatId', 'chatId', { unique: false });
                    msgStore.createIndex('syncStatus', 'syncStatus', { unique: false });
                    msgStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Metadata/Settings Store: Sistem ayarları və keşlər üçün
                if (!db.objectStoreNames.contains('metadata')) {
                    db.createObjectStore('metadata', { keyPath: 'key' });
                }
            };

            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onerror = () => reject(request.error);
        });
    }

    async execute(storeName, mode, callback) {
        const db = await this.open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            const store = transaction.objectStore(storeName);
            const request = callback(store);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Chat əməliyyatları
    async upsertChat(chatData) {
        return this.execute('chats', 'readwrite', store => store.put(chatData));
    }

    async getChat(chatId) {
        return this.execute('chats', 'readonly', store => store.get(chatId));
    }

    async getAllChats() {
        return this.execute('chats', 'readonly', store => store.getAll());
    }

    // Mesaj əməliyyatları
    async addMessages(chatId, messages) {
        const db = await this.open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction('messages', 'readwrite');
            const store = transaction.objectStore('messages');

            messages.forEach(msg => {
                store.add({
                    chatId,
                    role: msg.role,
                    text: msg.text,
                    syncStatus: 'pending',
                    timestamp: Date.now()
                });
            });

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }

    async getPendingMessages(chatId) {
        const db = await this.open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction('messages', 'readonly');
            const store = transaction.objectStore('messages');
            const index = store.index('chatId');
            const request = index.getAll(chatId);

            request.onsuccess = () => {
                const pending = request.result.filter(m => m.syncStatus === 'pending');
                resolve(pending);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async markAsSynced(messageIds) {
        const db = await this.open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction('messages', 'readwrite');
            const store = transaction.objectStore('messages');

            messageIds.forEach(id => {
                store.get(id).onsuccess = (e) => {
                    const data = e.target.result;
                    if (data) {
                        data.syncStatus = 'synced';
                        store.put(data);
                    }
                };
            });

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }
}

export const db = new Database();
