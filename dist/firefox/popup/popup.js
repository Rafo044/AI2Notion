/**
 * AITab Sync - Professional Implementation with Monetization
 */
import CONFIG from '../config.js';

document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const mainView = document.getElementById('main-view');
    const settingsView = document.getElementById('settings-view');
    const badge = document.getElementById('system-badge');
    const proBadge = document.getElementById('pro-badge');
    const siteNameEl = document.getElementById('site-name');

    // Limits
    const limitProgress = document.getElementById('limit-progress');
    const limitText = document.getElementById('limit-text');
    const syncLimitContainer = document.getElementById('sync-limit-container');

    // Buttons
    const openSettingsBtn = document.getElementById('open-settings');
    const syncBtn = document.getElementById('sync-notion');
    const upgradeBtn = document.getElementById('upgrade-pro');
    const exportMdBtn = document.getElementById('export-md');
    const oauthBtn = document.getElementById('notion-oauth-btn');
    const oauthStatus = document.getElementById('oauth-status');
    const toast = document.getElementById('toast');

    function showToast(message, type = 'info') {
        toast.innerText = message;
        toast.classList.remove('success', 'error', 'info');
        toast.classList.add('show', type);
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    async function updateMonetizationUI() {
        const data = await chrome.storage.local.get(['isPro', 'syncCount']);
        const isPro = data.isPro || false;

        // Find all sync_ keys to get real count
        const allStorage = await chrome.storage.local.get(null);
        const syncKeys = Object.keys(allStorage).filter(k => k.startsWith('sync_'));
        const count = syncKeys.length;

    }


    async function checkStatus(retries = 3) {
        try {
            // Updated query to be more specific to supported AI sites
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab || !tab.url || !isSupportedSite(tab.url)) {
                updateStatus('Offline', 'None detected');
                return;
            }

            chrome.tabs.sendMessage(tab.id, { action: 'PING' }, (response) => {
                if (chrome.runtime.lastError) {
                    // Inject script if missing (robustness)
                    if (retries > 0) {
                        setTimeout(() => checkStatus(retries - 1), 1000);
                    } else {
                        updateStatus('Offline', 'Refresh page if stuck');
                    }
                    return;
                }

                if (response && response.status === 'ready') {
                    updateStatus('Online', response.platform);
                } else {
                    updateStatus('Offline', 'Detecting AI...');
                }
            });
        } catch (e) {
            updateStatus('Offline', 'Internal Error');
        }
    }

    function isSupportedSite(url) {
        const supported = ['chatgpt.com', 'openai.com', 'gemini.google.com', 'claude.ai', 'perplexity.ai'];
        return supported.some(site => url.includes(site));
    }

    function updateStatus(state, name) {
        if (state === 'Online') {
            badge.innerText = 'System Ready';
            badge.classList.add('online');
            siteNameEl.innerText = name.toUpperCase();
            siteNameEl.style.color = '#ffffff';
            siteNameEl.style.fontWeight = '700';
        } else {
            badge.innerText = 'Offline';
            badge.classList.remove('online');
            siteNameEl.innerText = name;
            siteNameEl.style.color = 'var(--text-muted)';
            siteNameEl.style.fontWeight = '400';
        }
    }

    // Sync Logic with Limit Check
    syncBtn.addEventListener('click', async () => {
        const data = await chrome.storage.local.get(['isPro', 'notionKey', 'databaseId']);

        if (!data.notionKey) {
            showToast('Please configure Notion in Settings', 'error');
            setTimeout(() => openSettingsBtn.click(), 1000);
            return;
        }

        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return showToast('No active tab found', 'error');

        chrome.tabs.sendMessage(tab.id, { action: 'PARSE_CHAT' }, (res) => {
            if (chrome.runtime.lastError) return showToast('Please refresh the AI page', 'error');

            if (res && res.success) {
                showToast('Synchronizing...', 'info');
                chrome.runtime.sendMessage({ action: 'SYNC_TO_NOTION', settings: data, chatData: res.data }, (syncRes) => {
                    if (syncRes && syncRes.success) {
                        showToast(syncRes.updated ? 'Updated' : 'Synced', 'success');
                        updateMonetizationUI();
                    } else showToast(syncRes.error || 'Sync Failed', 'error');
                });
            } else showToast('Could not parse chat. Is it loaded?', 'error');
        });
    });

    // Export As Markdown
    exportMdBtn.addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return showToast('No active tab', 'error');

        chrome.tabs.sendMessage(tab.id, { action: 'PARSE_CHAT' }, (res) => {
            if (chrome.runtime.lastError || !res || !res.success) {
                return showToast('Refresh page or wait for chat', 'error');
            }

            const data = res.data;
            let mdContent = `# ${data.title}\n\n`;
            data.messages.forEach(m => {
                mdContent += `### ${m.role}\n${m.text}\n\n---\n\n`;
            });

            const blob = new Blob([mdContent], { type: 'text/markdown' });
            const url = URL.createObjectURL(blob);
            const filename = `${data.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;

            chrome.downloads.download({
                url: url,
                filename: filename,
                saveAs: true
            }, () => showToast('Markdown Exported!', 'success'));
        });
    });

    // OAuth/Manual Setup Button
    oauthBtn.addEventListener('click', () => {
        // For now, show manual setup instructions
        const instructions = `
To connect Notion manually:

1. Go to https://www.notion.so/my-integrations
2. Create a new integration
3. Copy the "Internal Integration Token"
4. Click Settings below and paste it in "Notion API Key"
5. Share your Notion database with the integration
6. Copy the database URL and paste in "Database ID"
        `.trim();

        if (confirm(instructions + '\n\nOpen Settings now?')) {
            chrome.runtime.openOptionsPage();
        }
    });

    // Settings button - Open options page
    openSettingsBtn.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
    });

    checkStatus();
    // Auto-refresh status while popup is open - Faster polling for better UX
    setInterval(checkStatus, 2000);
});
