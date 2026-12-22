# Cloudflare Worker Setup — `@UmmahTechEthiopia` Verification via `@UmmahTechEthiopiaBot`

This worker verifies **real Telegram membership** in your developer channel **`@UmmahTechEthiopia`** using **`@UmmahTechEthiopiaBot`** and Cloudflare KV. Your bot token stays 100% secret on Cloudflare (never bundled inside the APK), while `/stream` continues pointing to `@abdulham` for audio.

## 1. Make the Bot an Admin of `@UmmahTechEthiopia`
In Telegram, add **`@UmmahTechEthiopiaBot`** as an **Administrator** of **`@UmmahTechEthiopia`** (it only needs minimal permission so `getChatMember` can check membership).

## 2. Create the KV Namespace & Deploy
```bash
cd C:\Users\STUDENT\Desktop\let\telegram-stream-worker
npx wrangler login
npx wrangler kv namespace create VERIFY_KV
```
Copy the returned `id`, uncomment `[[kv_namespaces]]` (`binding = "VERIFY_KV"`) in `wrangler.toml`, paste the ID, then set secrets and deploy:
```bash
npx wrangler secret put BOT_TOKEN
npx wrangler secret put WEBHOOK_SECRET
npx wrangler deploy
```
Copy your deployed Worker URL (for example `https://telegram-audio-stream.<your-subdomain>.workers.dev`).

## 3. Register the Telegram Webhook
Run once (replace `<BOT_TOKEN>`, `<WORKER_URL>`, and `<WEBHOOK_SECRET>`):
```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<WORKER_URL>/webhook&secret_token=<WEBHOOK_SECRET>"
```
Check health:
```bash
curl "<WORKER_URL>/health"
```
Confirm it returns `"verifyChannel": "@UmmahTechEthiopia"`, `"bot": "@UmmahTechEthiopiaBot"`, `"botConfigured": true`, `"kvConfigured": true`.

## 4. Enable Strict Verification in the App (No APK Rebuild Needed!)
Edit [media_config.json](file:///C:/Users/STUDENT/Desktop/let/media_config.json) on `main`:
```json
{
  "verifyChannelUsername": "UmmahTechEthiopia",
  "verifyBotUsername": "UmmahTechEthiopiaBot",
  "verifyWorkerUrl": "https://telegram-audio-stream.<your-subdomain>.workers.dev"
}
```
Push to GitHub `main`. Every installed SeHletmo app fetches `media_config.json` live and immediately enforces true server-side membership verification in `@UmmahTechEthiopia` through `@UmmahTechEthiopiaBot`.
