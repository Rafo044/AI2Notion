import { parseMarkdownToBlocks } from './markdownParser.js';

export function formatMessagesToBlocks(messages) {
    let allBlocks = [];

    messages.forEach(msg => {
        // Add Role as a divider style heading
        allBlocks.push({
            object: 'block',
            type: 'heading_3',
            heading_3: {
                rich_text: [{ text: { content: msg.role.toUpperCase() } }],
                color: msg.role === 'User' ? 'gray_background' : 'blue_background'
            }
        });

        // Parse content using the new Markdown-to-Notion engine
        const contentBlocks = parseMarkdownToBlocks(msg.text);
        allBlocks = [...allBlocks, ...contentBlocks];
    });

    return allBlocks;
}
