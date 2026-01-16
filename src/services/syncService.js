import * as notion from './notionProvider.js';
import * as storage from '../store/storageManager.js';
import { db } from '../store/database.js';
import { analyzeChat } from './aiProvider.js';
import { cleanMessageText } from '../utils/textCleaner.js';

export async function handleSyncFlow(settings, chatData) {
    const { chatId, messages, title, platform } = chatData;

    // 0. Smart Cleaning: Clean all messages before processing
    const cleanedMessages = messages.map(msg => ({
        ...msg,
        text: cleanMessageText(msg.text)
    }));

    // 1. Yerli bazada çat məlumatını yenilə (və ya yarat)
    await db.upsertChat({ chatId, title, platform, lastUpdate: Date.now() });

    // 2. Yalnız yeni mesajları müəyyən et və bazaya əlavə et
    const syncInfo = await storage.getSyncInfo(chatId);
    const lastCount = syncInfo ? syncInfo.lastCount : 0;

    // AI Analysis (Token-saving settings check)
    const settingsWithAI = await storage.getSettings();
    let aiResult = syncInfo?.aiResult || null;

    if (settingsWithAI.aiAnalysis && settingsWithAI.aiKey && !aiResult && cleanedMessages.length >= 2) {
        try {
            aiResult = await analyzeChat({
                aiKey: settingsWithAI.aiKey,
                aiProvider: settingsWithAI.aiProvider
            }, { ...chatData, messages: cleanedMessages });
        } catch (e) {
            console.error("AI Analysis failed:", e);
        }
    }

    if (cleanedMessages.length > lastCount) {
        const newMessages = cleanedMessages.slice(lastCount);
        await db.addMessages(chatId, newMessages);

        // Storage-i yenilə
        await storage.setSyncInfo(chatId, {
            pageId: syncInfo?.pageId || null,
            lastCount: cleanedMessages.length,
            aiResult // AI nəticəsini saxlayaq ki, hər dəfə token getməsin
        });
    }

    // 3. Bazadan bütün "pending" (gözləyən) mesajları götür
    const pendingMsgs = await db.getPendingMessages(chatId);
    if (pendingMsgs.length === 0) return { updated: true, noChanges: true };

    // 4. Notion səhifəsini tap və ya yarat
    let pageId = syncInfo?.pageId;
    if (pageId) {
        const active = await notion.isPageActive(settings, pageId);
        if (!active) pageId = null;
    }

    try {
        if (!pageId) {
            // Relation Mapping: Search for related knowledge in Notion before creating the page
            let relations = [];
            if (aiResult?.category) {
                const searchResults = await notion.searchNotionPages(settings, aiResult.category);
                relations = searchResults
                    .filter(res => res.id !== pageId) // Don't link to itself
                    .slice(0, 3)
                    .map(res => ({
                        id: res.id,
                        title: res.properties?.Name?.title?.[0]?.plain_text || "Related Note"
                    }));
            }

            const finalData = {
                title: aiResult?.professionalTitle || title,
                messages: pendingMsgs,
                aiMetadata: { ...aiResult, relations } // Pass relations to provider
            };
            const result = await notion.createNotionPage(settings, finalData);
            pageId = result.id;
            await storage.setSyncInfo(chatId, {
                pageId,
                lastCount: messages.length,
                aiResult // Ensure it's persisted
            });
        } else {
            await notion.appendBlocksToPage(settings, pageId, pendingMsgs);
        }

        // 5. Uğurlu olduqda bazada statusu "synced" statusuna çevir
        await db.markAsSynced(pendingMsgs.map(m => m.id));
        return { success: true, updated: !!syncInfo, pageId };

    } catch (error) {
        console.error("Sync to Notion failed, but data is saved locally:", error);
        // Error olsa belə, mesajlar bazada "pending" qalır, bu normaldır.
        throw new Error("Localda saxlanıldı, lakin Notion-a göndərilə bilmədi (Offline rejim)");
    }
}

export async function performAutoSync() {
    const data = await storage.getSettings();
    if (!data.autoSync || !data.notionKey || !data.databaseId) return;

    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const activeTab = tabs[0];
    if (!activeTab) return;

    // We can't use await with chrome.tabs.sendMessage easily without a wrapper
    chrome.tabs.sendMessage(activeTab.id, { action: 'PARSE_CHAT' }, (res) => {
        if (res && res.success) {
            handleSyncFlow(data, res.data).catch(err => console.error("Auto-sync failed:", err));
        }
    });
}
