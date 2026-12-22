/**
 * Telegram Audio Stream & Channel Membership Verification Worker (Cloudflare)
 *
 * Handles:
 * 1. /stream?msg_id=<id>          -> Audio proxy from @abdulham with HTTP Range support
 * 2. /webhook                     -> Telegram Bot webhook for @UmmahTechEthiopiaBot
 * 3. /verify-status?code=<code>   -> Checks whether a device code was verified via the bot
 * 4. /verify-member?user_id=<id>  -> Direct getChatMember check against @abdulham
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range, Content-Type, Accept, X-Telegram-Bot-Api-Secret-Token',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

function normalizeChannel(raw) {
  const clean = String(raw || 'abdulham').trim().replace(/^@/, '');
  return clean || 'abdulham';
}

function isActiveMember(member) {
  if (!member || !member.status) return false;
  if (member.status === 'member' || member.status === 'administrator' || member.status === 'creator') {
    return true;
  }
  if (member.status === 'restricted' && member.is_member === true) {
    return true;
  }
  return false;
}

async function tgCall(botToken, method, payload = {}) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function checkMembership(botToken, channelUsername, userId) {
  const chatId = `@${channelUsername}`;
  const url = `https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${encodeURIComponent(chatId)}&user_id=${encodeURIComponent(userId)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.ok) {
    return { ok: false, member: false, status: 'error', description: data.description || 'getChatMember failed' };
  }
  const member = data.result;
  return {
    ok: true,
    member: isActiveMember(member),
    status: member?.status || 'unknown',
  };
}

function sanitizeCode(raw) {
  const code = String(raw || '').trim();
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(code)) return '';
  return code;
}

const SCHOLAR_NAME_AM = 'የተከበሩ ሸይኽ ዐብዱልሐሚድ ኢብኑ ያሲን አል–ለተሚይ (ሐፊዘሁሏህ)';
const SCHOLAR_NAME_AR = 'فضيلة الشيخ عبد الحميد بن ياسين اللتمي حفظه الله';
const SCHOLAR_NAME_EN = 'Shaykh Abdulhamid ibn Yasin Al-Latamiyy (may Allah preserve him)';

async function handleVerifyCheckAndReply({
  botToken,
  channelUsername,
  env,
  user,
  code,
  chatId,
  callbackQueryId = null,
  messageId = null,
}) {
  const check = await checkMembership(botToken, channelUsername, user.id);

  if (!check.ok) {
    const errText =
      `⚠️ ማረጋገጥ አልተቻለም።\n\n` +
      `ይህንን መተግበሪያ ለማረጋገጥ @${env.BOT_USERNAME || 'UmmahTechEthiopiaBot'} በ @${channelUsername} ውስጥ Admin መሆኑን ያረጋግጡ።`;
    if (callbackQueryId) {
      await tgCall(botToken, 'answerCallbackQuery', {
        callback_query_id: callbackQueryId,
        text: 'Verification unavailable right now.',
        show_alert: true,
      });
    }
    await tgCall(botToken, 'sendMessage', { chat_id: chatId, text: errText });
    return;
  }

  if (check.member) {
    const record = {
      verified: true,
      member: true,
      status: check.status,
      userId: user.id,
      username: user.username || null,
      firstName: user.first_name || null,
      channel: `@${channelUsername}`,
      verifiedAt: new Date().toISOString(),
    };

    if (env.VERIFY_KV && code) {
      await env.VERIFY_KV.put(`code_${code}`, JSON.stringify(record));
    }
    if (env.VERIFY_KV) {
      await env.VERIFY_KV.put(`user_${user.id}`, JSON.stringify(record));
    }

    if (callbackQueryId) {
      await tgCall(botToken, 'answerCallbackQuery', {
        callback_query_id: callbackQueryId,
        text: '✅ Verified! Return to the app.',
        show_alert: false,
      });
    }

    const successText =
      `السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ\n\n` +
      `✅ አባልነትዎ በተሳካ ሁኔታ ተረጋግጧል!\n` +
      `የ${SCHOLAR_NAME_AM} የትምህርቶች መተግበሪያ አሁን ክፍት ነው።\n` +
      `ወደ መተግበሪያው ይመለሱ — በራስ-ሰር ይከፈታል።\n\n` +
      `━━━━━━━━━━━━━━━━\n` +
      `✅ تم التحقق من انضمامك بنجاح!\n` +
      `تطبيق دروس ${SCHOLAR_NAME_AR} مفتوح لك الآن.\n` +
      `عُد إلى التطبيق وسيُفتح تلقائياً.\n\n` +
      `━━━━━━━━━━━━━━━━\n` +
      `✅ Verified! Access to the lessons app of ${SCHOLAR_NAME_EN} is now unlocked.\n` +
      `Return to the app — it will open automatically.\n\n` +
      `بَارَكَ اللَّهُ فِي عِلْمِكُمْ وَعَمَلِكُمْ`;

    if (messageId) {
      const edited = await tgCall(botToken, 'editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text: successText,
      });
      if (edited?.ok) return;
    }

    await tgCall(botToken, 'sendMessage', {
      chat_id: chatId,
      text: successText,
    });
    return;
  }

  if (callbackQueryId) {
    await tgCall(botToken, 'answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      text: `Please tap "1. Join @${channelUsername}" first.`,
      show_alert: true,
    });
  }

  const buttons = [
    [{ text: `📢 1. Join @${channelUsername}`, url: `https://t.me/${channelUsername}` }],
  ];
  if (code) {
    buttons.push([{ text: '✅ 2. Confirm & Unlock App', callback_data: `recheck:${code}` }]);
  }

  const promptText =
    `بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\n` +
    `السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ\n\n` +
    `📚 ${SCHOLAR_NAME_AM}\n` +
    `ትምህርቶች፣ ኪታቦችና ፈታዋዎች መተግበሪያ\n\n` +
    `መተግበሪያውን ለመክፈት እባክዎ ከታች ባሉት 2 ቀላል እርምጃዎች ያረጋግጡ፦\n` +
    `1️⃣ «Join @${channelUsername}» ይጫኑ\n` +
    `2️⃣ ተመልሰው «Confirm & Unlock App» ይጫኑ\n\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `دروس ${SCHOLAR_NAME_AR}\n` +
    `لفتح التطبيق: انضم أولاً إلى @${channelUsername} ثم اضغط زر التأكيد بالأسفل.\n\n` +
    `«وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ»`;

  if (messageId && callbackQueryId) {
    // Message already shows the join buttons; avoid spamming duplicate messages
    return;
  }

  await tgCall(botToken, 'sendMessage', {
    chat_id: chatId,
    text: promptText,
    reply_markup: { inline_keyboard: buttons },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const channelUsername = normalizeChannel(env.CHANNEL_USERNAME);
    const verifyChannelUsername = normalizeChannel(env.VERIFY_CHANNEL_USERNAME || 'UmmahTechEthiopia');
    const botUsername = String(env.BOT_USERNAME || 'UmmahTechEthiopiaBot').replace(/^@/, '');
    const botToken = env.BOT_TOKEN;

    // 1. CORS Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    // 2. Health check endpoint
    if (url.pathname === '/' || url.pathname === '/health') {
      return jsonResponse({
        status: 'ok',
        service: 'SeHletmo Telegram Stream & Verification Worker',
        streamChannel: `@${channelUsername}`,
        verifyChannel: `@${verifyChannelUsername}`,
        bot: `@${botUsername}`,
        botConfigured: Boolean(botToken),
        kvConfigured: Boolean(env.VERIFY_KV),
        endpoints: [
          '/webhook (POST - Telegram Bot webhook)',
          '/verify-status?code=<code> (GET)',
          '/verify-member?user_id=<id> (GET)',
          '/stream?msg_id=<id> (GET)',
        ],
      });
    }

    // 3. Telegram Bot Webhook endpoint (@UmmahTechEthiopiaBot)
    if (url.pathname === '/webhook' && request.method === 'POST') {
      if (!botToken) {
        return jsonResponse({ ok: false, error: 'BOT_TOKEN secret not configured' }, 500);
      }

      if (env.WEBHOOK_SECRET) {
        const incomingSecret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
        if (incomingSecret !== env.WEBHOOK_SECRET) {
          return jsonResponse({ ok: false, error: 'Unauthorized webhook secret' }, 401);
        }
      }

      try {
        const update = await request.json();

        // /start <code>
        if (update.message && update.message.from && update.message.text) {
          const text = String(update.message.text).trim();
          const chatId = update.message.chat.id;
          const user = update.message.from;

          if (text.startsWith('/start')) {
            const parts = text.split(/\s+/);
            const code = sanitizeCode(parts[1] || '');
            await handleVerifyCheckAndReply({
              botToken,
              channelUsername: verifyChannelUsername,
              env,
              user,
              code,
              chatId,
            });
          } else {
            await tgCall(botToken, 'sendMessage', {
              chat_id: chatId,
              text:
                `السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ\n\n` +
                `📚 ${SCHOLAR_NAME_AM}\n` +
                `دروس ${SCHOLAR_NAME_AR}\n\n` +
                `ለማረጋገጥ መተግበሪያውን ይክፈቱና «Verify in Telegram» ቁልፍን ይጫኑ።`,
              reply_markup: {
                inline_keyboard: [
                  [{ text: `📢 Join @${verifyChannelUsername}`, url: `https://t.me/${verifyChannelUsername}` }],
                ],
              },
            });
          }
        }

        // Inline button: recheck:<code>
        if (update.callback_query && update.callback_query.from) {
          const cq = update.callback_query;
          const data = String(cq.data || '');
          if (data.startsWith('recheck:')) {
            const code = sanitizeCode(data.slice('recheck:'.length));
            await handleVerifyCheckAndReply({
              botToken,
              channelUsername: verifyChannelUsername,
              env,
              user: cq.from,
              code,
              chatId: cq.message?.chat?.id || cq.from.id,
              callbackQueryId: cq.id,
              messageId: cq.message?.message_id || null,
            });
          }
        }

        return jsonResponse({ ok: true });
      } catch (err) {
        console.error('Webhook error:', err);
        return jsonResponse({ ok: false, error: String(err) }, 200);
      }
    }

    // 4. App Polling & Background Enforcement Endpoint: GET /verify-status?code=<code>[&user_id=<id>]
    if (url.pathname === '/verify-status') {
      const code = sanitizeCode(url.searchParams.get('code'));
      const queryUserId = String(url.searchParams.get('user_id') || '').trim();
      const validQueryUserId = /^\d+$/.test(queryUserId) ? queryUserId : '';

      if (!code && !validQueryUserId) {
        return jsonResponse({ ok: false, verified: false, error: 'Invalid or missing code/user_id' }, 400);
      }

      // Direct live Telegram re-check when app sends verified user_id in background
      if (botToken && validQueryUserId) {
        const live = await checkMembership(botToken, verifyChannelUsername, validQueryUserId);
        if (live.ok) {
          return jsonResponse({
            ok: true,
            verified: live.member,
            member: live.member,
            status: live.status,
            userId: Number(validQueryUserId),
            channel: `@${verifyChannelUsername}`,
            recheckSource: 'live_telegram',
          });
        }
        return jsonResponse(
          {
            ok: false,
            verified: false,
            member: false,
            status: live.status,
            channel: `@${verifyChannelUsername}`,
            description: live.description,
            recheckSource: 'telegram_error',
          },
          502
        );
      }

      if (!env.VERIFY_KV) {
        return jsonResponse({ ok: false, verified: false, error: 'VERIFY_KV binding not configured' }, 500);
      }

      const raw = code ? await env.VERIFY_KV.get(`code_${code}`) : null;
      if (!raw) {
        return jsonResponse({
          ok: true,
          verified: false,
          member: false,
          channel: `@${verifyChannelUsername}`,
          recheckSource: 'kv_missing',
        });
      }
      const parsed = JSON.parse(raw);

      // Re-verify live against Telegram if we have BOT_TOKEN and userId so unsubscribers are caught
      if (botToken && parsed.userId) {
        const live = await checkMembership(botToken, verifyChannelUsername, parsed.userId);
        if (live.ok) {
          return jsonResponse({
            ok: true,
            verified: live.member,
            member: live.member,
            status: live.status,
            userId: parsed.userId,
            username: parsed.username || null,
            channel: `@${verifyChannelUsername}`,
            verifiedAt: parsed.verifiedAt || null,
            recheckSource: 'live_telegram',
          });
        }
        return jsonResponse(
          {
            ok: false,
            verified: false,
            member: false,
            status: live.status,
            channel: `@${verifyChannelUsername}`,
            description: live.description,
            recheckSource: 'telegram_error',
          },
          502
        );
      }

      return jsonResponse({ ok: true, ...parsed, recheckSource: 'kv_cached' });
    }

    // 5. Direct Member Check Endpoint: GET /verify-member?user_id=<id>
    if (url.pathname === '/verify-member') {
      const userId = String(url.searchParams.get('user_id') || '').trim();
      if (!/^\d+$/.test(userId)) {
        return jsonResponse({ ok: false, verified: false, error: 'Invalid numeric user_id' }, 400);
      }
      if (!botToken) {
        return jsonResponse({ ok: false, verified: false, error: 'BOT_TOKEN secret not configured' }, 500);
      }
      const live = await checkMembership(botToken, verifyChannelUsername, userId);
      return jsonResponse({
        ok: live.ok,
        verified: live.member,
        member: live.member,
        status: live.status,
        channel: `@${verifyChannelUsername}`,
        description: live.description,
      });
    }

    // 6. Existing Audio Stream Proxy Endpoint
    let msgId = url.searchParams.get('msg_id') || url.searchParams.get('id');
    if (!msgId && url.pathname.startsWith('/stream/')) {
      msgId = url.pathname.replace('/stream/', '').trim();
    }

    if (!msgId) {
      return jsonResponse(
        {
          error: 'Missing msg_id query parameter or path.',
          example: '/stream?msg_id=850',
        },
        400
      );
    }

    if (botToken) {
      try {
        const fileId = await resolveFileId(msgId, env);
        if (fileId) {
          const fileInfoRes = await fetch(
            `https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`
          );
          const fileInfo = await fileInfoRes.json();

          if (fileInfo.ok && fileInfo.result?.file_path) {
            const telegramDownloadUrl = `https://api.telegram.org/file/bot${botToken}/${fileInfo.result.file_path}`;
            const rangeHeader = request.headers.get('Range');
            const streamRes = await fetch(telegramDownloadUrl, {
              headers: rangeHeader ? { Range: rangeHeader } : {},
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

    const directTelegramWebUrl = `https://t.me/${channelUsername}/${msgId}`;
    if (request.headers.get('Accept')?.includes('application/json')) {
      return jsonResponse({
        msg_id: msgId,
        channel: channelUsername,
        telegram_url: directTelegramWebUrl,
        stream_mode: 'direct_telegram',
      });
    }
    return Response.redirect(directTelegramWebUrl, 302);
  },
};

async function resolveFileId(msgId, env) {
  if (env.AUDIO_MAP) {
    const cached = await env.AUDIO_MAP.get(`msg_${msgId}`);
    if (cached) return cached;
  }
  return null;
}
