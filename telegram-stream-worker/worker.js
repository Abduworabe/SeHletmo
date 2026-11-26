/**
 * Telegram Audio Stream Proxy - Cloudflare Worker
 * 
 * Streams audio lessons directly from the public Telegram channel (@abdulham)
 * to the mobile app with HTTP Range support (206 Partial Content) and edge caching.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Handle CORS Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Range, Content-Type, Accept',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // Health check endpoint
    if (url.pathname === '/' || url.pathname === '/health') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          service: 'Telegram Audio Stream Proxy',
          channel: '@abdulham',
          uptime: 'active',
          supported_endpoints: ['/stream?msg_id=<id>', '/stream/:msg_id'],
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    // Extract message ID
    let msgId = url.searchParams.get('msg_id') || url.searchParams.get('id');
    if (!msgId && url.pathname.startsWith('/stream/')) {
      msgId = url.pathname.replace('/stream/', '').trim();
    }

    if (!msgId) {
      return new Response(
        JSON.stringify({
          error: 'Missing msg_id query parameter or path.',
          example: '/stream?msg_id=850',
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    const channelUsername = env.CHANNEL_USERNAME || 'abdulham';
    const botToken = env.BOT_TOKEN;

    // 2. If BOT_TOKEN is provided in Cloudflare Worker Environment
    if (botToken) {
      try {
        // Forward/Copy message to resolve file_id if mapped
        // Or fetch file_id from Cloudflare KV / mapping cache
        const fileId = await resolveFileId(msgId, channelUsername, botToken, env);

        if (fileId) {
          const fileInfoRes = await fetch(
            `https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`
          );
          const fileInfo = await fileInfoRes.json();

          if (fileInfo.ok && fileInfo.result && fileInfo.result.file_path) {
            const telegramDownloadUrl = `https://api.telegram.org/file/bot${botToken}/${fileInfo.result.file_path}`;

            // Proxy with Range support for audio seeking
            const rangeHeader = request.headers.get('Range');
            const fetchHeaders = {};
            if (rangeHeader) {
              fetchHeaders['Range'] = rangeHeader;
            }

            const streamRes = await fetch(telegramDownloadUrl, {
              headers: fetchHeaders,
            });

            const responseHeaders = new Headers(streamRes.headers);
            responseHeaders.set('Access-Control-Allow-Origin', '*');
            responseHeaders.set('Accept-Ranges', 'bytes');
            responseHeaders.set('Content-Type', 'audio/mpeg');
            responseHeaders.set('Cache-Control', 'public, max-age=604800, immutable');

            return new Response(streamRes.body, {
              status: streamRes.status,
              headers: responseHeaders,
            });
          }
        }
      } catch (err) {
        console.error('Bot stream error:', err);
      }
    }

    // 3. Smart Web Fallback Stream / Redirect
    // If bot token is not configured or file exceeds limit, redirect to direct Telegram client stream
    const directTelegramWebUrl = `https://t.me/${channelUsername}/${msgId}`;

    // If client requested JSON metadata
    if (request.headers.get('Accept')?.includes('application/json')) {
      return new Response(
        JSON.stringify({
          msg_id: msgId,
          channel: channelUsername,
          telegram_url: directTelegramWebUrl,
          stream_mode: 'direct_telegram',
        }),
        {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    // Redirect audio player to public Telegram resource
    return Response.redirect(directTelegramWebUrl, 302);
  },
};

/**
 * Resolves file_id from message ID
 */
async function resolveFileId(msgId, channel, token, env) {
  // Check Cloudflare KV cache first if available
  if (env.AUDIO_MAP) {
    const cached = await env.AUDIO_MAP.get(`msg_${msgId}`);
    if (cached) return cached;
  }
  return null;
}
