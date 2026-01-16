/**
 * Dashboard Controller - Handles dashboard statistics and visualizations
 */
import { db } from '../../store/database.js';

export class DashboardController {
    constructor() {
        this.elements = {
            totalChats: document.getElementById('total-chats'),
            streakCount: document.getElementById('streak-count'),
            totalTags: document.getElementById('total-tags'),
            totalCategories: document.getElementById('total-categories'),
            categoryBreakdown: document.getElementById('category-breakdown'),
            tagCloud: document.getElementById('tag-cloud'),
            recentInsights: document.getElementById('recent-insights')
        };
    }

    async init() {
        await this.loadDashboardData();
    }

    async loadDashboardData() {
        try {
            const chats = await db.getAllChats();

            // Calculate statistics
            const stats = this.calculateStats(chats);

            // Update UI
            this.updateStats(stats);
            this.renderCategoryBreakdown(stats.categories);
            this.renderTagCloud(stats.tags);
            this.renderRecentInsights(chats);
        } catch (error) {
            console.error('Dashboard load error:', error);
        }
    }

    calculateStats(chats) {
        const stats = {
            total: chats.length,
            streak: this.calculateStreak(chats),
            categories: {},
            tags: {}
        };

        chats.forEach(chat => {
            const meta = chat.aiResult;
            if (!meta) return;

            // Aggregate categories
            if (meta.category) {
                stats.categories[meta.category] = (stats.categories[meta.category] || 0) + 1;
            }

            // Aggregate tags
            if (meta.tags) {
                meta.tags.forEach(tag => {
                    stats.tags[tag] = (stats.tags[tag] || 0) + 1;
                });
            }
        });

        return stats;
    }

    calculateStreak(chats) {
        if (chats.length === 0) return 0;

        const dates = chats
            .map(c => new Date(c.lastUpdate || 0).toDateString())
            .filter((v, i, a) => a.indexOf(v) === i)
            .sort((a, b) => new Date(b) - new Date(a));

        let streak = 0;
        const today = new Date().toDateString();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (dates[0] !== today && dates[0] !== yesterday.toDateString()) return 0;

        for (let i = 0; i < dates.length; i++) {
            const current = new Date(dates[i]);
            const expected = new Date();
            expected.setDate(expected.getDate() - i);

            if (current.toDateString() === expected.toDateString()) {
                streak++;
            } else {
                break;
            }
        }

        return streak;
    }

    updateStats(stats) {
        this.elements.totalChats.textContent = stats.total;
        this.elements.streakCount.textContent = stats.streak;
        this.elements.totalTags.textContent = Object.keys(stats.tags).length;
        this.elements.totalCategories.textContent = Object.keys(stats.categories).length;
    }

    renderCategoryBreakdown(categories) {
        const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);

        this.elements.categoryBreakdown.innerHTML = sorted.length === 0
            ? '<p class="empty-state">No categories yet</p>'
            : sorted.map(([name, count]) => `
                <div class="category-item">
                    <span class="category-name">${name}</span>
                    <span class="category-count">${count}</span>
                </div>
            `).join('');
    }

    renderTagCloud(tags) {
        const sorted = Object.entries(tags)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 15);

        this.elements.tagCloud.innerHTML = sorted.length === 0
            ? '<p class="empty-state">No tags yet</p>'
            : sorted.map(([tag]) => `<span class="tag-pill">${tag}</span>`).join('');
    }

    renderRecentInsights(chats) {
        const insights = chats
            .filter(c => c.aiResult && c.aiResult.keyLearnings)
            .flatMap(c => c.aiResult.keyLearnings)
            .slice(0, 10);

        this.elements.recentInsights.innerHTML = insights.length === 0
            ? '<p class="empty-state">No insights yet. Start syncing!</p>'
            : insights.map(text => `<div class="insight-item">${text}</div>`).join('');
    }
}
