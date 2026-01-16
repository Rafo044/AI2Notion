/**
 * License Verification Provider
 */
import CONFIG from '../config.js';

export async function verifyGumroadLicense(productID, licenseKey) {
    try {
        if (!CONFIG || !CONFIG.VALIDATE_LICENSE_URL) {
            throw new Error("Config not loaded correctly");
        }

        const response = await fetch(CONFIG.VALIDATE_LICENSE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                product_permalink: "ai2notionpro",
                license_key: licenseKey
            })
        });

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            return await response.json();
        } else {
            const text = await response.text();
            console.error("Non-JSON Response:", text);
            return { success: false, message: "Gumroad API returned non-JSON response." };
        }
    } catch (e) {
        return { success: false, message: "Error: " + e.message };
    }
}
