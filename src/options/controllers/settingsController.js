/**
 * Settings Controller - Manages advanced settings and license activation
 */
import CONFIG from '../../config.js';

export class SettingsController {
    constructor() {
        this.elements = {
            aiProvider: document.getElementById('ai-provider-select'),
            aiKey: document.getElementById('ai-key-input'),
            aiAnalysis: document.getElementById('ai-analysis-toggle'),
            notionKey: document.getElementById('notion-key-input'),
            databaseId: document.getElementById('database-id-input'),
            autoSync: document.getElementById('auto-sync-toggle'),
            licenseKey: document.getElementById('license-key-input'),
            activateLicense: document.getElementById('activate-license-btn'),
            buyLicense: document.getElementById('buy-license-link'),
            saveSettings: document.getElementById('save-settings-btn'),
            resetSettings: document.getElementById('reset-settings-btn'),
            licenseActive: document.getElementById('license-active'),
            licenseInputSection: document.getElementById('license-input-section'),
            proBadge: document.getElementById('pro-badge-sidebar')
        };
    }

    async init() {
        await this.loadSettings();
        this.setupEventListeners();
    }

    async loadSettings() {
        const data = await chrome.storage.local.get([
            'aiProvider', 'aiKey', 'aiAnalysis',
            'notionKey', 'databaseId', 'autoSync',
            'isPro', 'licenseKey'
        ]);

        // Populate fields
        if (data.aiProvider) this.elements.aiProvider.value = data.aiProvider;
        if (data.aiKey) this.elements.aiKey.value = data.aiKey;
        if (data.aiAnalysis) this.elements.aiAnalysis.checked = data.aiAnalysis;
        if (data.notionKey) this.elements.notionKey.value = data.notionKey;
        if (data.databaseId) this.elements.databaseId.value = data.databaseId;
        if (data.autoSync) this.elements.autoSync.checked = data.autoSync;

        // Handle PRO status
        if (data.isPro) {
            this.elements.licenseActive.classList.remove('hidden');
            this.elements.licenseInputSection.classList.add('hidden');
            this.elements.proBadge.classList.remove('hidden');
            this.elements.autoSync.disabled = false;
        } else {
            this.elements.autoSync.disabled = true;
        }

        this.elements.buyLicense.href = CONFIG.GUMROAD_URL;
    }

    setupEventListeners() {
        this.elements.saveSettings.addEventListener('click', () => this.saveSettings());
        this.elements.resetSettings.addEventListener('click', () => this.resetSettings());
        this.elements.activateLicense.addEventListener('click', () => this.activateLicense());
    }

    async saveSettings() {
        const settings = {
            aiProvider: this.elements.aiProvider.value,
            aiKey: this.elements.aiKey.value.trim(),
            aiAnalysis: this.elements.aiAnalysis.checked,
            notionKey: this.elements.notionKey.value.trim(),
            databaseId: this.elements.databaseId.value.trim(),
            autoSync: this.elements.autoSync.checked
        };

        if (!settings.notionKey || !settings.databaseId) {
            this.showToast('Please fill in Notion credentials', 'error');
            return;
        }

        await chrome.storage.local.set(settings);
        this.showToast('Settings saved successfully', 'success');
    }

    async resetSettings() {
        if (!confirm('Reset all settings to defaults?')) return;

        await chrome.storage.local.set({
            aiProvider: 'openai',
            aiKey: '',
            aiAnalysis: true,
            autoSync: false
        });

        await this.loadSettings();
        this.showToast('Settings reset to defaults', 'success');
    }

    async activateLicense() {
        const key = this.elements.licenseKey.value.trim();
        if (key.length < 5) {
            this.showToast('Invalid license key', 'error');
            return;
        }

        this.showToast('Verifying license...', 'info');

        chrome.runtime.sendMessage({
            action: 'VERIFY_LICENSE',
            productID: CONFIG.GUMROAD_PRODUCT_ID,
            licenseKey: key
        }, (result) => {
            if (result && result.success) {
                chrome.storage.local.set({ isPro: true, licenseKey: key });
                this.showToast('PRO activated! Reloading...', 'success');
                setTimeout(() => location.reload(), 1000);
            } else {
                this.showToast(result.error || 'Verification failed', 'error');
            }
        });
    }

    showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast show ${type}`;
        setTimeout(() => toast.classList.remove('show'), 3000);
    }
}
