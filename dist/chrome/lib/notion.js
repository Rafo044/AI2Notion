/**
 * Notion API Library
 */

export async function syncToNotion(apiKey, databaseId, chatData) {
    const url = 'https://api.notion.com/v1/pages';

    const blocks = chatData.messages.flatMap(msg => [
        {
            object: 'block',
            type: 'heading_3',
            heading_3: { rich_text: [{ text: { content: msg.role === 'user' ? 'User' : 'Assistant' } }] }
        },
        {
            object: 'block',
            type: 'paragraph',
            paragraph: {
                rich_text: msg.text.match(/.{1,2000}/g).map(chunk => ({
                    text: { content: chunk }
                }))
            }
        }
    ]);

    const body = {
        parent: { database_id: databaseId },
        properties: {
            Title: {
                title: [
                    { text: { content: chatData.title || 'Untitled AI Chat' } }
                ]
            },
            Platform: {
                select: { name: chatData.platform }
            },
            Date: {
                date: { start: new Date().toISOString() }
            }
        },
        children: blocks.slice(0, 100) // Notion has a limit on blocks per request
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Notion-Version': '2022-06-28'
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to sync to Notion');
    }

    return await response.json();
}
