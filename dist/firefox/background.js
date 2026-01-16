/**
 * AITab Sync - Background Orchestrator
 */
import { handleSyncFlow, performAutoSync } from './services/syncService.js';
import { testNotionConnection } from './services/notionProvider.js';
import { verifyGumroadLicense } from './services/licenseProvider.js';
import { initiateNotionOAuth } from './services/authService.js';

// Message Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
        case 'SYNC_TO_NOTION':
            handleSyncFlow(request.settings, request.chatData)
                .then(result => sendResponse({ success: true, ...result }))
                .catch(error => {
                    console.error("Sync Error:", error);
                    sendResponse({ success: false, error: error.message || "Sync Failed" });
                });
            return true;

        case 'TEST_CONNECTION':
            testNotionConnection(request.settings)
                .then(() => sendResponse({ success: true }))
                .catch(error => sendResponse({ success: false, error: error.message }));
            return true;

        case 'VERIFY_LICENSE':
            verifyGumroadLicense(request.productID, request.licenseKey)
                .then(result => sendResponse(result))
                .catch(error => sendResponse({ success: false, error: error.message }));
            return true;

        case 'START_OAUTH':
            initiateNotionOAuth()
                .then(tokenData => {
                    // Save access token and workspace info
                    chrome.storage.local.set({
                        notionKey: tokenData.access_token,
                        notionWorkspace: tokenData.workspace_name,
                        databaseId: tokenData.duplicated_template_id || '', // If they duplicated a template
                    });
                    sendResponse({ success: true, data: tokenData });
                })
                .catch(error => sendResponse({ success: false, error: error.message || "OAuth Failed" }));
            return true;

        default:
            return false;
    }
});

// Alarm for Auto-sync
chrome.alarms.create('AUTOSYNC_CHECK', { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'AUTOSYNC_CHECK') {
        performAutoSync();
    }
});
