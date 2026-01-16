/**
 * Analytics Service - Aggregates knowledge insights from local database
 */
import { db } from '../store/database.js';

export async function getKnowledgeInsights() {
    const chats = await db.getAllChats();

    const insights = {
        totalChats: chats.length,
        categories: {},
        topTags: {},
        recentLearnings: [],
        streak: calculateStreak(chats)
    };

    chats.forEach(chat => {
        const meta = chat.aiResult;
        if (!meta) return;

        // Categories aggregation
        if (meta.category) {
            insights.categories[meta.category] = (insights.categories[meta.category] || 0) + 1;
        }

        // Tags aggregation
        if (meta.tags) {
            meta.tags.forEach(tag => {
                insights.topTags[tag] = (insights.topTags[tag] || 0) + 1;
            });
        }

        // Collect recent learnings
        if (meta.keyLearnings) {
            insights.recentLearnings.push(...meta.keyLearnings.slice(0, 2));
        }
    });

    // Sort tags and keep top 5
    insights.topTags = Object.entries(insights.topTags)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    // Keep only last 10 learnings
    insights.recentLearnings = insights.recentLearnings.reverse().slice(0, 10);

    return insights;
}

function calculateStreak(chats) {
    if (chats.length === 0) return 0;

    const dates = chats
        .map(c => new Date(c.lastUpdate || 0).toDateString())
        .filter((v, i, a) => a.indexOf(v) === i) // Unique dates
        .sort((a, b) => new Date(b) - new Date(a));

    let streak = 0;
    let today = new Date().toDateString();
    let yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday = yesterday.toDateString();

    // If no sync today or yesterday, streak is broken
    if (dates[0] !== today && dates[0] !== yesterday) return 0;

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
