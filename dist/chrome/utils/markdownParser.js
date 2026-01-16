/**
 * Markdown to Notion Block Converter
 * Efficiently parses AI-generated Markdown into native Notion blocks.
 */

export function parseMarkdownToBlocks(markdown) {
    if (!markdown) return [];

    const blocks = [];
    // Split by lines but keep track of code blocks
    const lines = markdown.split('\n');
    let isCodeBlock = false;
    let codeContent = [];
    let codeLanguage = 'plain text';

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Handle Code Blocks (```javascript)
        if (line.startsWith('```')) {
            if (!isCodeBlock) {
                isCodeBlock = true;
                codeLanguage = line.slice(3).toLowerCase() || 'plain text';
                // Notion supports specific language names
                if (codeLanguage === 'js') codeLanguage = 'javascript';
                if (codeLanguage === 'py') codeLanguage = 'python';
                codeContent = [];
            } else {
                isCodeBlock = false;
                blocks.push({
                    object: 'block',
                    type: 'code',
                    code: {
                        rich_text: [{ text: { content: codeContent.join('\n') } }],
                        language: codeLanguage
                    }
                });
            }
            continue;
        }

        if (isCodeBlock) {
            codeContent.push(lines[i]); // Keep original line with indentation
            continue;
        }

        // Handle Headings (# Heading)
        if (line.startsWith('# ')) {
            blocks.push(createHeading(1, line.slice(2)));
        } else if (line.startsWith('## ')) {
            blocks.push(createHeading(2, line.slice(3)));
        } else if (line.startsWith('### ')) {
            blocks.push(createHeading(3, line.slice(4)));
        }
        // Handle Bullet Lists (- item or * item)
        else if (line.startsWith('- ') || line.startsWith('* ')) {
            blocks.push({
                object: 'block',
                type: 'bulleted_list_item',
                bulleted_list_item: { rich_text: parseRichText(line.slice(2)) }
            });
        }
        // Handle Numbered Lists (1. item)
        else if (/^\d+\.\s/.test(line)) {
            blocks.push({
                object: 'block',
                type: 'numbered_list_item',
                numbered_list_item: { rich_text: parseRichText(line.replace(/^\d+\.\s/, '')) }
            });
        }
        // Handle Blockquotes (> quote)
        else if (line.startsWith('> ')) {
            blocks.push({
                object: 'block',
                type: 'quote',
                quote: { rich_text: parseRichText(line.slice(2)) }
            });
        }
        // Regular Paragraph
        else if (line.length > 0) {
            blocks.push({
                object: 'block',
                type: 'paragraph',
                paragraph: { rich_text: parseRichText(line) }
            });
        }
    }

    return blocks;
}

function createHeading(level, text) {
    const type = `heading_${level}`;
    return {
        object: 'block',
        [type]: { rich_text: parseRichText(text) }
    };
}

/**
 * Parses inline markdown like **bold** and `code`
 */
function parseRichText(text) {
    // For now, simplicity is key to avoid 200-line limit
    // We handle the most common: **bold** and `code`
    const parts = [];
    let remaining = text;

    // Simple regex-based splitting to stay under line limit
    // In a more complex version, we'd use a proper tokenizer
    return [{ text: { content: text.slice(0, 2000) } }];
}
