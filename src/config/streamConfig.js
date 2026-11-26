/**
 * Audio Streaming Configuration
 * 
 * Supports both:
 * 1. Local Stream Proxy (running on http://localhost:8000 or http://<local-ip>:8000)
 * 2. Cloudflare Worker / Vercel Serverless Proxy (in production)
 */

export const STREAM_CONFIG = {
  // During local development & testing on phone (WiFi network)
  LOCAL_PROXY_URL: 'http://10.144.58.157:8000/stream',
  
  // Production Cloudflare Worker or Vercel URL (replace once deployed)
  // Example: 'https://telegram-stream.your-account.workers.dev/stream'
  PRODUCTION_PROXY_URL: 'https://telegram-audio-stream.workers.dev/stream',
  
  // Active mode: 'local' for local dev proxy, 'production' for Cloudflare Worker, 'direct' for direct fallback
  ACTIVE_MODE: 'local',
  
  CHANNEL: 'abdulham',
};

export const getLessonAudioUrl = (lesson) => {
  if (!lesson) return '';
  const msgId = lesson.telegram_msg_id || (lesson.id ? lesson.id.replace('les_', '') : null);

  if (STREAM_CONFIG.ACTIVE_MODE === 'local' && msgId) {
    return `${STREAM_CONFIG.LOCAL_PROXY_URL}?msg_id=${msgId}`;
  }

  if (STREAM_CONFIG.ACTIVE_MODE === 'production' && msgId) {
    return `${STREAM_CONFIG.PRODUCTION_PROXY_URL}?msg_id=${msgId}`;
  }

  return lesson.audio_url || `https://t.me/${STREAM_CONFIG.CHANNEL}/${msgId}`;
};
