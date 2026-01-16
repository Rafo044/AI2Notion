/**
 * Auth Service - Handles Notion OAuth 2.0 Flow
 */
import CONFIG from '../config.js';

export async function initiateNotionOAuth() {
    const redirectUri = chrome.identity.getRedirectURL();
    const authUrl = `${CONFIG.NOTION_OAUTH_URL}?owner=user&client_id=${CONFIG.NOTION_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`;

    return new Promise((resolve, reject) => {
        chrome.identity.launchWebAuthFlow({
            url: authUrl,
            interactive: true
        }, async (responseUrl) => {
            if (chrome.runtime.lastError || !responseUrl) {
                return reject(chrome.runtime.lastError?.message || 'Authorization failed');
            }

            const url = new URL(responseUrl);
            const code = url.searchParams.get('code');

            if (!code) return reject('No authorization code received');

            try {
                // Exchange code for token via our Backend Proxy
                const tokenData = await exchangeCodeForToken(code, redirectUri);
                resolve(tokenData);
            } catch (error) {
                reject(error);
            }
        });
    });
}

async function exchangeCodeForToken(code, redirectUri) {
    const response = await fetch(`${CONFIG.PROXY_BASE_URL}/notion/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, redirectUri })
    });

    if (!response.ok) {
        throw new Error('Failed to exchange token via proxy');
    }

    return await response.json();
}
