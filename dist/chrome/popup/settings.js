document.addEventListener('DOMContentLoaded', async () => {
    const keyInput = document.getElementById('notion-key');
    const dbInput = document.getElementById('database-id');
    const saveBtn = document.getElementById('save-settings');

    // Load existing settings
    chrome.storage.local.get(['notionKey', 'databaseId'], (result) => {
        if (result.notionKey) keyInput.value = result.notionKey;
        if (result.databaseId) dbInput.value = result.databaseId;
    });

    saveBtn.addEventListener('click', () => {
        const notionKey = keyInput.value.trim();
        const databaseId = dbInput.value.trim();

        chrome.storage.local.set({ notionKey, databaseId }, () => {
            alert('Settings saved!');
        });
    });
});
