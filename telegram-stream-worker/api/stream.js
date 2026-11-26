// Vercel Serverless Function for Telegram Audio Stream Proxy

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'HEAD') {
    res.setHeader('Content-Type', 'audio/mpeg');
    return res.status(200).end();
  }

  const { msg_id } = req.query;
  const channel = process.env.CHANNEL_USERNAME || 'abdulham';

  if (!msg_id) {
    return res.status(200).json({
      service: 'Telegram Audio Stream Proxy (Vercel)',
      channel: `@${channel}`,
      usage: '/api/stream?msg_id=850',
    });
  }

  const directTelegramUrl = `https://t.me/${channel}/${msg_id}`;
  return res.redirect(302, directTelegramUrl);
}
