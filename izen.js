const CREATOR = 'Saurus';
const SALURAN = 'https://whatsapp.com/channel/0029VbDhTC6KLaHjHKXl552C';
const BASE_URL = 'https://izen.lol';
const SITEKEY = '0x4AAAAAADNEi_2N24gpQqY0';
const SOLVER_API = 'https://api.dinonic.web.id/cloudflare/turnstile';
const DEFAULT_APIKEY = 'dinonic-s-bpng4isp';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function getTurnstileToken(targetUrl = BASE_URL, sitekey = SITEKEY, apikey = DEFAULT_APIKEY) {
    const params = new URLSearchParams({ apikey, url: targetUrl, sitekey });
    const res = await fetch(`${SOLVER_API}?${params.toString()}`, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) throw new Error(`Turnstile solver HTTP ${res.status}`);
    const data = await res.json().catch(() => ({}));
    const token = data.token || data.result?.token || data.data?.token || (typeof data.result === 'string' ? data.result : '');
    if (!token) throw new Error(data.message || data.error || 'Token Turnstile tidak ditemukan');
    return String(token);
}

async function bypass(shortlink, customToken = '') {
    if (!shortlink || !/^https?:\/\//i.test(shortlink)) throw new Error('URL shortlink tidak valid');
    const captchaToken = customToken || await getTurnstileToken();
    const res = await fetch(`${BASE_URL}/api/bypass`, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'Origin': BASE_URL,
            'Referer': `${BASE_URL}/`,
            'User-Agent': USER_AGENT
        },
        body: JSON.stringify({ url: shortlink, captchaToken })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.status === 'error') throw new Error(json.result || json.message || `HTTP ${res.status}`);
    return { original: shortlink, result: json.result || json.url || json.data || json, raw: json };
}

module.exports = { getTurnstileToken, bypass };