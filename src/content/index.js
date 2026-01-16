/**
 * AITab Sync - Robust Content Parser
 */

console.log('[AI2Notion] Content script loaded on:', window.location.href);

const parsers = {
    chatgpt: {
        matches: ['chatgpt.com', 'chat.openai.com'],
        getChatId: () => {
            const match = window.location.pathname.match(/\/c\/([a-f0-9-]+)/);
            return match ? match[1] : `local-${Date.now()}`;
        },
        getTitle: () => {
            const titleEl = document.querySelector('h1, [data-testid^="conversation-turn"] .font-semibold, title');
            return titleEl ? titleEl.innerText || titleEl.textContent : "ChatGPT Conversation";
        },
        parse: () => {
            const msgs = Array.from(document.querySelectorAll('[data-testid^="conversation-turn"]'));
            return msgs.map(el => {
                const isUser = el.querySelector('[data-testid="user-message"]') || el.innerText.toLowerCase().includes('you');
                const body = el.querySelector('.markdown, .content-type-text, .prose');
                return body ? { role: isUser ? 'User' : 'Assistant', text: body.innerText.trim() } : null;
            }).filter(m => m !== null);
        }
    },
    gemini: {
        matches: ['gemini.google.com'],
        getChatId: () => {
            const match = window.location.pathname.match(/\/(app|chat)\/([a-f0-9]+)/);
            return match ? match[2] : `gemini-${Date.now()}`;
        },
        getTitle: () => {
            const selectors = [
                '.conversation-title',
                'h1',
                '.chat-title',
                '[role="heading"]',
                '.history-item.active'
            ];

            for (const selector of selectors) {
                const el = document.querySelector(selector);
                if (el && el.innerText && el.innerText.trim()) {
                    return el.innerText.trim();
                }
            }
            return document.title.replace(' - Gemini', '') || 'Gemini Conversation';
        },
        parse: () => {
            const messages = [];

            // Try multiple selectors
            const containers = document.querySelectorAll(
                'message-content, .message-content, [data-message-author-role], .conversation-turn, model-response, user-query'
            );

            console.log('[AI2Notion] Gemini: Found', containers.length, 'message containers');

            containers.forEach(container => {
                const role = container.getAttribute('data-message-author-role') ||
                    (container.classList.contains('user-query') || container.tagName === 'USER-QUERY' ? 'user' : 'model');

                const textEl = container.querySelector('.message-text, .markdown-content, .text-content') || container;
                const text = textEl.innerText || textEl.textContent;

                if (text && text.trim()) {
                    messages.push({
                        role: role === 'user' ? 'User' : 'Assistant',
                        text: text.trim()
                    });
                }
            });

            console.log('[AI2Notion] Gemini: Parsed', messages.length, 'messages');
            return messages.length > 0 ? messages : null;
        }
    },
    claude: {
        matches: ['claude.ai'],
        getChatId: () => {
            const match = window.location.pathname.match(/\/chat\/([a-f0-9-]+)/);
            return match ? match[1] : `claude-${Date.now()}`;
        },
        getTitle: () => document.title.replace('Claude - ', ''),
        parse: () => {
            const items = Array.from(document.querySelectorAll('.font-claude-message, [data-testid="user-message"], .grid-cols-1'));
            return items.map(el => {
                const isUser = el.getAttribute('data-testid') === 'user-message' || el.classList.contains('bg-accent');
                const textEl = el.querySelector('.prose, .whitespace-pre-wrap') || el;
                return {
                    role: isUser ? 'User' : 'Assistant',
                    text: textEl.innerText.trim()
                };
            }).filter(m => m.text.length > 0);
        }
    },
    perplexity: {
        matches: ['perplexity.ai'],
        getChatId: () => {
            const match = window.location.pathname.match(/\/search\/([a-f0-9-]+)/);
            return match ? match[1] : `pplx-${Date.now()}`;
        },
        getTitle: () => document.querySelector('h1')?.innerText || document.title,
        parse: () => {
            const items = Array.from(document.querySelectorAll('.infinite-main-content .divide-y > div, .relative.group'));
            return items.map(el => {
                const isUser = el.querySelector('h1, .font-display');
                const textEl = el.querySelector('.prose, .overflow-x-auto');
                return textEl ? {
                    role: isUser ? 'User' : 'Assistant',
                    text: textEl.innerText.trim()
                } : null;
            }).filter(m => m !== null);
        }
    }
};

function getParser() {
    return Object.values(parsers).find(p => p.matches.some(m => window.location.hostname.includes(m)));
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    const parser = getParser();

    if (request.action === 'PING') {
        if (!parser) {
            sendResponse({ status: 'not_ready', platform: 'UNKNOWN' });
            return true;
        }
        const platformName = parser.matches[0].split('.')[0].toUpperCase();
        sendResponse({ status: 'ready', platform: platformName });
        return true;
    }

    if (request.action === 'PARSE_CHAT') {
        if (!parser) {
            sendResponse({ success: false, error: 'No parser for this site' });
            return true;
        }

        try {
            const messages = parser.parse();

            if (!messages || messages.length === 0) {
                sendResponse({ success: false, error: 'No messages found. Chat may not be loaded yet.' });
                return true;
            }

            const data = {
                messages: messages,
                title: parser.getTitle(),
                chatId: parser.getChatId(),
                platform: parser.matches[0].split('.')[0]
            };

            sendResponse({ success: true, data });
        } catch (error) {
            console.error('Parse error:', error);
            sendResponse({ success: false, error: error.message });
        }
        return true;
    }

    return true;
});
