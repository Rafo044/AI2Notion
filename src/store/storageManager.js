/**
 * Storage Manager Service
 */

export async function getSyncInfo(chatId) {
    const key = `sync_${chatId}`;
    const data = await chrome.storage.local.get(key);
    return data[key];
}

export async function setSyncInfo(chatId, info) {
    const key = `sync_${chatId}`;
    await chrome.storage.local.set({ [key]: info });
}

export async function removeSyncInfo(chatId) {
    const key = `sync_${chatId}`;
    await chrome.storage.local.remove(key);
}

export async function getSettings() {
    return await chrome.storage.local.get(['notionKey', 'databaseId', 'autoSync']);
}
