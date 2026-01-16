/**
 * AI Intelligence Provider
 * Handles summarization, tagging, and categorization with token-saving logic.
 */

export async function analyzeChat(aiSettings, chatData) {
    const { aiKey, aiProvider } = aiSettings;

    // Token-saving strategy: Only send the first 3 and last 3 messages
    const messages = chatData.messages;
    const subset = messages.length <= 6
        ? messages
        : [...messages.slice(0, 3), { role: 'System', text: '... [intermediate messages omitted to save tokens] ...' }, ...messages.slice(-3)];

    const prompt = `
    Analyze this AI chat and provide a structured JSON response.
    Return ONLY valid raw JSON.
    
    Response Format:
    {
      "professionalTitle": "A concise title",
      "category": "One word",
      "tags": ["tag1", "tag2"],
      "summary": "2-sentence max summary",
      "keyLearnings": ["Point 1", "Point 2"]
    }

    Chat Title: ${chatData.title}
    Content:
    ${subset.map(m => `${m.role}: ${m.text}`).join('\n')}
    `;

    try {
        // If no user key, use our internal proxy (Standard for Free/PRO)
        if (!aiKey) {
            return await callProxyAI(prompt);
        }

        if (aiProvider === 'openai') {
            return await callOpenAI(aiKey, prompt);
        } else if (aiProvider === 'gemini') {
            return await callGemini(aiKey, prompt);
        } else if (aiProvider === 'claude') {
            return await callClaude(aiKey, prompt);
        }
    } catch (error) {
        console.error("AI Analysis failed:", error);
        return null; // Graceful degradation
    }
}

/**
 * Calls our central proxy (Using gpt-4o-mini internally)
 */
async function callProxyAI(prompt) {
    const response = await fetch(`${CONFIG.PROXY_BASE_URL}/ai/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
    });
    if (!response.ok) throw new Error("Proxy AI failed");
    return await response.json();
}

async function callOpenAI(apiKey, prompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt + "\nReturn ONLY valid JSON." }],
            response_format: { type: 'json_object' }
        })
    });
    const data = await response.json();
    return JSON.parse(data.choices[0].message.content);
}

async function callGemini(apiKey, prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt + "\nReturn ONLY valid JSON." }] }],
            generationConfig: { responseMimeType: "application/json" }
        })
    });
    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text;
    return JSON.parse(text);
}

async function callClaude(apiKey, prompt) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
            'dangerouslyAllowBrowser': 'true' // Note: In a real extension, this should be proxied
        },
        body: JSON.stringify({
            model: 'claude-3-haiku-20240307',
            max_tokens: 1024,
            messages: [{ role: 'user', content: prompt + "\nReturn ONLY valid raw JSON." }]
        })
    });
    const data = await response.json();
    return JSON.parse(data.content[0].text);
}
