/**
 * History Controller - Manages chat history display and filtering
 */
import { db } from '../../store/database.js';

export class HistoryController {
    constructor() {
        this.elements = {
            chatList: document.getElementById('chat-list'),
            searchInput: document.getElementById('search-chats'),
            filterCategory: document.getElementById('filter-category')
        };
        this.chats = [];
        this.filteredChats = [];
    }

    async init() {
        await this.loadChats();
        this.setupEventListeners();
    }

    async loadChats() {
        try {
            this.chats = await db.getAllChats();
            this.filteredChats = [...this.chats];
            this.populateCategoryFilter();
            this.renderChats();
        } catch (error) {
            console.error('History load error:', error);
        }
    }

    setupEventListeners() {
        this.elements.searchInput.addEventListener('input', (e) => {
            this.filterChats(e.target.value, this.elements.filterCategory.value);
        });

        this.elements.filterCategory.addEventListener('change', (e) => {
            this.filterChats(this.elements.searchInput.value, e.target.value);
        });
    }

    populateCategoryFilter() {
        const categories = new Set();
        this.chats.forEach(chat => {
            if (chat.aiResult && chat.aiResult.category) {
                categories.add(chat.aiResult.category);
            }
        });

        const options = Array.from(categories).map(cat =>
            `<option value="${cat}">${cat}</option>`
        ).join('');

        this.elements.filterCategory.innerHTML = '<option value="">All Categories</option>' + options;
    }

    filterChats(searchTerm, category) {
        this.filteredChats = this.chats.filter(chat => {
            const matchesSearch = !searchTerm ||
                chat.title.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCategory = !category ||
                (chat.aiResult && chat.aiResult.category === category);

            return matchesSearch && matchesCategory;
        });

        this.renderChats();
    }

    renderChats() {
        if (this.filteredChats.length === 0) {
            this.elements.chatList.innerHTML = `
                <div class="empty-state">
                    <p>No chats found</p>
                </div>
            `;
            return;
        }

        this.elements.chatList.innerHTML = this.filteredChats
            .sort((a, b) => new Date(b.lastUpdate) - new Date(a.lastUpdate))
            .map(chat => this.createChatCard(chat))
            .join('');

        // Add click listeners
        this.elements.chatList.querySelectorAll('.chat-card').forEach((card, index) => {
            card.addEventListener('click', () => this.openChatInNotion(this.filteredChats[index]));
        });
    }

    createChatCard(chat) {
        const date = new Date(chat.lastUpdate).toLocaleDateString();
        const tags = chat.aiResult && chat.aiResult.tags
            ? chat.aiResult.tags.slice(0, 3).map(tag => `<span class="chat-tag">${tag}</span>`).join('')
            : '';

        return `
            <div class="chat-card" data-chat-id="${chat.chatId}">
                <div class="chat-title">${chat.title}</div>
                <div class="chat-meta">
                    <span class="chat-platform">${chat.platform || 'Unknown'}</span>
                    <span class="chat-date">${date}</span>
                </div>
                ${tags ? `<div class="chat-tags">${tags}</div>` : ''}
            </div>
        `;
    }

    async openChatInNotion(chat) {
        if (chat.notionPageId) {
            const url = `https://notion.so/${chat.notionPageId.replace(/-/g, '')}`;
            window.open(url, '_blank');
        }
    }
}
