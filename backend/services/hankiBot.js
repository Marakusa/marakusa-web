const REQUEST_TIMEOUT_MS = 5000;
const RETRY_DELAYS_MS = [1000, 3000];

let disabledLogged = false;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const isRetryableStatus = (status) => status === 429 || status >= 500;

const sendWebhook = async (url, secret, discordId) => {
    for (let attempt = 0; ; attempt++) {
        let reason;
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${secret}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ discordId }),
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });
            // Body is not needed; drop it so the connection can be reused
            response.body?.cancel().catch(() => {});

            if (response.ok) return;
            if (!isRetryableStatus(response.status)) {
                const hint = response.status === 401
                    ? 'check that LICENSE_WEBHOOK_SECRET matches the bot'
                    : response.status === 400
                        ? 'the bot rejected the request body'
                        : 'unexpected response';
                console.error(`Hanki Bot license sync webhook configuration error for Discord ID ${discordId}: HTTP ${response.status} (${hint})`);
                return;
            }
            reason = `HTTP ${response.status}`;
        } catch (error) {
            reason = error.name === 'TimeoutError' ? 'timed out' : (error.cause?.code || error.message);
        }

        if (attempt >= RETRY_DELAYS_MS.length) {
            console.error(`Hanki Bot license sync webhook failed for Discord ID ${discordId} after ${attempt + 1} attempts: ${reason}`);
            return;
        }
        const delay = RETRY_DELAYS_MS[attempt];
        console.warn(`Hanki Bot license sync webhook attempt ${attempt + 1} failed for Discord ID ${discordId}: ${reason}. Retrying in ${delay / 1000} s`);
        await sleep(delay);
    }
};

const notifyLicenseChange = async (discordId) => {
    try {
        const baseUrl = process.env.HANKI_BOT_URL;
        const secret = process.env.LICENSE_WEBHOOK_SECRET;
        if (!baseUrl || !secret) {
            if (!disabledLogged) {
                disabledLogged = true;
                console.log('Hanki Bot license sync webhook is off (HANKI_BOT_URL or LICENSE_WEBHOOK_SECRET not set)');
            }
            return;
        }
        if (!discordId) {
            console.error('Hanki Bot license sync webhook skipped: no Discord ID');
            return;
        }

        const url = `${baseUrl.replace(/\/+$/, '')}/api/webhooks/license-sync`;
        await sendWebhook(url, secret, String(discordId));
    } catch (error) {
        console.error(`Hanki Bot license sync webhook error for Discord ID ${discordId}: ${error.message}`);
    }
};

module.exports = { notifyLicenseChange };
