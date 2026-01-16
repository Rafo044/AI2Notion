/**
 * Options Main Entry Point
 */
import { DashboardController } from './controllers/dashboardController.js';
import { HistoryController } from './controllers/historyController.js';
import { SettingsController } from './controllers/settingsController.js';

class OptionsApp {
    constructor() {
        this.controllers = {
            dashboard: new DashboardController(),
            history: new HistoryController(),
            settings: new SettingsController()
        };

        this.currentTab = 'dashboard';
    }

    async init() {
        this.setupNavigation();
        await this.controllers.dashboard.init();
        await this.controllers.history.init();
        await this.controllers.settings.init();
    }

    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');

        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const tab = item.dataset.tab;
                this.switchTab(tab);
            });
        });
    }

    switchTab(tabName) {
        // Update nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });

        this.currentTab = tabName;

        // Refresh data for the active tab
        if (tabName === 'dashboard') {
            this.controllers.dashboard.loadDashboardData();
        } else if (tabName === 'history') {
            this.controllers.history.loadChats();
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new OptionsApp();
    app.init();
});
