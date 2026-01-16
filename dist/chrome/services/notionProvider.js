/**
 * Notion API Provider Service
 */
import { formatMessagesToBlocks } from '../utils/notionFormatter.js';

const NOTION_VERSION = '2022-06-28';

export async function isPageActive(settings, pageId) {
    try {
        const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
            headers: {
                'Authorization': `Bearer ${settings.notionKey}`,
                'Notion-Version': NOTION_VERSION
            }
        });
        if (!response.ok) return false;
        const data = await response.json();
        return !data.archived;
    } catch (e) {
        return false;
    }
}

export async function createNotionPage(settings, chatData) {
    const url = 'https://api.notion.com/v1/pages';
    const { title, messages, aiMetadata } = chatData;

    let blocks = [];

    // Add Knowledge Capsule if AI analysis exists
    if (aiMetadata) {
        blocks.push({
            object: 'block',
            type: 'callout',
            callout: {
                rich_text: [{ text: { content: `💡 Summary: ${aiMetadata.summary}` } }],
                icon: { emoji: '🧠' },
                color: 'blue_background'
            }
        });

        if (aiMetadata.keyLearnings?.length) {
            blocks.push({
                object: 'block',
                type: 'heading_2',
                heading_2: { rich_text: [{ text: { content: '🎓 Key Learnings' } }] }
            });
            aiMetadata.keyLearnings.forEach(item => {
                blocks.push({
                    object: 'block',
                    type: 'bulleted_list_item',
                    bulleted_list_item: { rich_text: [{ text: { content: item } }] }
                });
            });
        }

        // Add Relation Links (Internal Knowledge Graph)
        if (aiMetadata.relations?.length) {
            blocks.push({
                object: 'block',
                type: 'heading_2',
                heading_2: { rich_text: [{ text: { content: '🔗 Related Knowledge' } }] }
            });

            aiMetadata.relations.forEach(rel => {
                blocks.push({
                    object: 'block',
                    type: 'paragraph',
                    paragraph: {
                        rich_text: [
                            { text: { content: 'See also: ' } },
                            {
                                type: 'mention',
                                mention: { type: 'page', page: { id: rel.id } }
                            }
                        ]
                    }
                });
            });
        }
    }

    // Add standard chat blocks
    blocks = [...blocks, ...formatMessagesToBlocks(messages)];

    // Smart Property Mapping
    const properties = {
        "Name": { title: [{ text: { content: title } }] }
    };

    // If AI analysis exists, try to fill common properties
    if (aiMetadata) {
        if (aiMetadata.category) {
            properties["Category"] = { select: { name: aiMetadata.category } };
        }
        if (aiMetadata.tags && aiMetadata.tags.length > 0) {
            properties["Tags"] = { multi_select: aiMetadata.tags.map(t => ({ name: t })) };
        }
    }

    const body = {
        parent: { [settings.databaseId.length > 30 ? 'database_id' : 'page_id']: settings.databaseId },
        properties,
        children: blocks.slice(0, 100)
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${settings.notionKey}`,
            'Content-Type': 'application/json',
            'Notion-Version': NOTION_VERSION
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Failed to create Notion page');
    }
    return await response.json();
}

/**
 * Search for pages in the current database/workspace
 */
export async function searchNotionPages(settings, query) {
    try {
        const response = await fetch('https://api.notion.com/v1/search', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${settings.notionKey}`,
                'Content-Type': 'application/json',
                'Notion-Version': NOTION_VERSION
            },
            body: JSON.stringify({
                query: query,
                filter: { value: 'page', property: 'object' },
                page_size: 5
            })
        });
        if (!response.ok) return [];
        const data = await response.json();
        return data.results;
    } catch (e) {
        return [];
    }
}

export async function appendBlocksToPage(settings, pageId, messages) {
    // ... rest of the file
    const url = `https://api.notion.com/v1/blocks/${pageId}/children`;
    const blocks = formatMessagesToBlocks(messages);

    const response = await fetch(url, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${settings.notionKey}`,
            'Content-Type': 'application/json',
            'Notion-Version': NOTION_VERSION
        },
        body: JSON.stringify({ children: blocks.slice(0, 100) })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Failed to append blocks');
    }
}

export async function testNotionConnection(settings) {
    const response = await fetch(`https://api.notion.com/v1/databases/${settings.databaseId}`, {
        headers: {
            'Authorization': `Bearer ${settings.notionKey}`,
            'Notion-Version': NOTION_VERSION
        }
    });

    if (!response.ok) {
        const pageRes = await fetch(`https://api.notion.com/v1/pages/${settings.databaseId}`, {
            headers: {
                'Authorization': `Bearer ${settings.notionKey}`,
                'Notion-Version': NOTION_VERSION
            }
        });
        if (!pageRes.ok) throw new Error("Connection failed. Check Notion permissions.");
    }
    return true;
}
