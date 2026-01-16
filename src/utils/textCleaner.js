/**
 * Text Cleaner Utility - Optimizes content for AI analysis and Notion storage.
 * Focuses on reducing token usage and improving readability.
 */

export function cleanMessageText(text) {
    if (!text) return "";

    let cleaned = text;

    // 1. Remove UI leftovers commonly found in AI interfaces
    const uiPatterns = [
        /Copy code/g,
        /Regenerate response/g,
        /Transcription/g,
        /\[\d+:\d+ [APM]+\]/g, // Timestamps like [10:30 AM]
        /^\s*[\d\.]+\s*$/gm    // Lone numbers on lines (often indices)
    ];

    uiPatterns.forEach(pattern => {
        cleaned = cleaned.replace(pattern, "");
    });

    // 2. Normalize whitespace (multiple spaces -> single space)
    cleaned = cleaned.replace(/[ \t]+/g, " ");

    // 3. Normalize line breaks (more than 2 -> 2)
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

    // 4. Remove repeated sentences or phrases (simple deduplication)
    // This often happens when scraping dynamic AI outputs
    const lines = cleaned.split('\n');
    const uniqueLines = [];
    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed === "" || trimmed !== lines[index - 1]?.trim()) {
            uniqueLines.push(line);
        }
    });

    return uniqueLines.join('\n').trim();
}

/**
 * Specifically trims text for AI analysis while preserving semantic meaning.
 */
export function prepareForAI(text, limit = 1000) {
    let cleaned = cleanMessageText(text);

    // If it's too long, prioritize start and end (Head-Tail Trimming)
    if (cleaned.length > limit) {
        const half = Math.floor(limit / 2);
        return cleaned.substring(0, half) + "\n... [omitted for brevity] ...\n" + cleaned.substring(cleaned.length - half);
    }

    return cleaned;
}
