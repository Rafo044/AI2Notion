/**
 * AITab Sync - Global Configuration
 */
const CONFIG = {
    // Monetization
    FREE_SYNC_LIMIT: 10,
    PRO_PRICE: "$3",
    GUMROAD_URL: "https://alixanli.gumroad.com/l/ai2notionpro",
    GUMROAD_PRODUCT_ID: "ai2notionpro",
    GUMROAD_PUBLIC_KEY: "QvFAyvGZ0SP6i-rHtI4jBg==",

    // Feature Flags
    PRO_REQUIRED_FOR_AUTOSYNC: true,

    // Security & OAuth
    VALIDATE_LICENSE_URL: "https://api.gumroad.com/v1/licenses/verify",
    NOTION_OAUTH_URL: "https://api.notion.com/v1/oauth/authorize",
    NOTION_CLIENT_ID: "YOUR_NOTION_CLIENT_ID", // To be filled from Notion Dev Console
    PROXY_BASE_URL: "https://your-proxy.workers.dev" // For AI proxying
};

export default CONFIG;
