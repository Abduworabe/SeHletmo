/**
 * Telegram Channel Auto-Sync & Categorization Service
 * Channel: @abdulham (https://t.me/abdulham)
 * 
 * Automatically checks for newly posted lessons on the official channel,
 * extracts authentic titles, classifies into proper categories,
 * updates app catalog, and notifies the user with in-app push alert.
 */

import { STREAM_CONFIG } from '../config/streamConfig';

// Keyword rules for intelligent, authentic categorization
export const categorizeTelegramPost = (text = '', fileName = '') => {
  const combined = `${text} ${fileName}`.toLowerCase();

  // 1. Friday Khutbah
  if (
    combined.includes('የጁሙዓህ ኹጥባ') ||
    combined.includes('የጁሙዓ ኹጥባ') ||
    combined.includes('የጁማዓ ኹጥባ') ||
    combined.includes('የጁሙዐ ኹጥባ') ||
    combined.includes('خطبة الجمعة') ||
    ((combined.includes('ኹጥባ') || combined.includes('خطبة')) &&
      !combined.includes('ሙሐደራ') &&
      !combined.includes('ሙሓደራ'))
  ) {
    return 'cat_khutbah';
  }

  // 2. Fatwa / Q&A
  if (
    combined.includes('አል-ፈታዋ') ||
    combined.includes('ፈታዋ') ||
    combined.includes('የፈትዋ ቁጥር') ||
    combined.includes('ፈትዋ ቁጥር') ||
    combined.includes('ጥያቄና መልስ') ||
    combined.includes('fattawas')
  ) {
    return 'cat_fiqh';
  }

  // 3. Silte language
  if (
    combined.includes('ስልጥኛ') ||
    combined.includes('ስልጢኛ') ||
    combined.includes('ሲልጥኛ') ||
    combined.includes('ሐጂስ ሸዠ') ||
    combined.includes('ቦሎቾ') ||
    combined.includes('ሆሽትለኜ') ||
    combined.includes('ቲጪማት')
  ) {
    return 'cat_silte';
  }

  // 4. Explicit Muhadara (Lectures/Seminars) - Must come before topic keywords!
  if (
    combined.includes('#አዲስ_ሙሐደራ') ||
    combined.includes('አዲስ ሙሐደራ') ||
    combined.includes('አዲስ ሙሓደራ') ||
    combined.includes('#አዲስ_ሙሓደራ') ||
    combined.includes('ሙሐደራ') ||
    combined.includes('ሙሓደራ') ||
    combined.includes('የዳዕዋ ፕሮግራም') ||
    combined.includes('محاضرة')
  ) {
    return 'cat_muhadara';
  }

  // 5. Genuine Quran Tafsir (ONLY when explicitly Surah Tafsir and NOT a general lecture)
  if (
    combined.includes('ቁርኣን ተፍሲር') ||
    combined.includes('ቁርዓን ተፍሲር') ||
    combined.includes('ተፍሲረል ቁርኣን') ||
    combined.includes('የሱረቱል') ||
    combined.includes('ተፍሲር') ||
    combined.includes('تفسير')
  ) {
    return 'cat_tafsir';
  }

  // 6. Genuine Classical Series
  if (combined.includes('ሓዲል አርዋሕ') || combined.includes('حادي الأرواح')) {
    return 'cat_tazkiyah';
  }
  if (
    combined.includes('ቀውሉል ሙፊድ') ||
    combined.includes('ከሽፉ ሹቡሃት') ||
    combined.includes('ኡሱሉስ ሠላሠህ') ||
    combined.includes('ሐቁል አውከድ')
  ) {
    return 'cat_aqeedah';
  }
  if (combined.includes('ሲያነቱ ሰለፊይ') || combined.includes('በራሂን')) {
    return 'cat_manhaj';
  }
  if (combined.includes('አርበዒን')) {
    return 'cat_hadith';
  }

  // 7. Manhaj topics (refutations, warnings against deviation)
  if (
    combined.includes('ተመዩዕ') ||
    combined.includes('ሙመይዓ') ||
    combined.includes('ረድ') ||
    combined.includes('ኢብኑ ሙነወር') ||
    combined.includes('ማስጠንቀቂያ')
  ) {
    return 'cat_manhaj';
  }

  // 8. Occasions (Ramadan, Eid, Fasting)
  if (
    combined.includes('ረመዷን') ||
    combined.includes('የረመዷን') ||
    combined.includes('ፆም') ||
    combined.includes('ዘካ') ||
    combined.includes('ዒድ')
  ) {
    return 'cat_occasions';
  }

  // 9. Tazkiyah / Heart Softeners
  if (
    combined.includes('ተዝኪያ') ||
    combined.includes('ልብ አራሽ') ||
    combined.includes('ቀብር') ||
    combined.includes('ጀነት') ||
    combined.includes('እሳት') ||
    combined.includes('ሞት') ||
    combined.includes('ተቅዋ') ||
    combined.includes('ዚክር')
  ) {
    return 'cat_tazkiyah';
  }

  // 10. Tawheed / Aqeedah
  if (combined.includes('ተውሒድ') || combined.includes('ዐቂዳ') || combined.includes('ሽርክ')) {
    return 'cat_aqeedah';
  }

  return 'cat_muhadara';
};

// Title extraction from Telegram post text
export const extractTelegramTitle = (text = '', fileName = '') => {
  // Check for fatwa number and question
  const fatwaMatch = text.match(/(?:የፈትዋ\s*ቁጥር|ቁጥር)\s*([0-9\u1369-\u1378\u0030-\u0039]+[\d⃣\s]*).*?[\r\n]+(?:[^\r\n]*?[\r\n]+)?([^\r\n⁉️?]+[⁉️?])/);
  if (fatwaMatch) {
    const num = fatwaMatch[1].replace(/⃣/g, '').trim();
    const q = fatwaMatch[2].replace(/[🟢🔊▬#-]/g, '').trim();
    if (q.length > 4) {
      return `ፈትዋ #${num} ፦ ${q.slice(0, 60)}`;
    }
  }

  // Check ርዕስ፦ pattern
  const titlePatterns = [
    /ር[ዕእ]ስ\s*[:፦-]\s*❝?([^❞\r\n]+)❝?/,
    /ር[ዕእ]ስ\s*[:፦-]\s*👇+\s*#?❝?([^❞\r\n]+)❝?/,
    /ር[ዕእ]ስ\s*👇+\s*#?❝?([^❞\r\n]+)❝?/,
    /ር[ዕእ]ስ\s*[:፦-]\s*«?([^»\r\n]+)«?/,
  ];
  for (const pat of titlePatterns) {
    const m = text.match(pat);
    if (m && m[1]) {
      const clean = m[1].replace(/["'«»#👇።]/g, '').trim();
      if (clean.length > 3 && clean.length < 85) {
        return clean;
      }
    }
  }

  // Check Friday Khutbah
  if (text.includes('ኹጥባ') || text.includes('የጁሙዓህ ኹጥባ')) {
    const topicM = text.match(/ስለ\s*❝?#?([^❞\r\n]+)❝?/);
    if (topicM && topicM[1]) {
      return `የጁሙዓህ ኹጥባ ፦ ስለ ${topicM[1].replace(/["'#]/g, '').trim()}`;
    }
    return 'የጁሙዓህ ኹጥባ (የቀጥታ ስርጭት)';
  }

  // First meaningful line
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const ignorePrefixes = ['👆', '📌', '🎙', '🔶', '🎧', 'መጠን', 'ደቂቃ', 'አዲስ', 'ተለቀቀ', 'እነሆ', 'ጥያቄዎቹ', 'ይደመጡ', 'ሊንኩን'];
  for (const line of lines) {
    const cleaned = line
      .replace(/^[🎙️🎤🎧🔊👉#✅🟢📍★彡\s\d⃣\(\)\[\]❨❩።፦=-]+/, '')
      .replace(/[|!⁉️★彡።፦=-]+$/, '')
      .replace(/#/g, '')
      .replace(/[።\.\-_=]{2,}/g, '')
      .trim();

    const isIgnored = ignorePrefixes.some((p) => cleaned.startsWith(p));
    if (cleaned.length >= 6 && cleaned.length <= 85 && !isIgnored) {
      return cleaned;
    }
  }

  if (fileName) {
    const fnClean = fileName.replace(/\.(mp3|m4a|ogg|opus)$/i, '').replace(/_/g, ' ').replace(/^\d+[\s._-]*/, '').trim();
    if (fnClean.length > 4) return fnClean.slice(0, 80);
  }

  return 'የሸይኽ ዐብዱልሐሚድ አል-ለተሚይ ደርስ';
};

/**
 * Checks Telegram channel for new audio posts
 * @param {number} latestKnownMsgId The highest msg_id currently in the app
 * @returns {Promise<{ newLessons: Array, count: number, latestId: number }>}
 */
export const checkTelegramChannelUpdates = async (latestKnownMsgId = 0) => {
  const syncUrl = `${STREAM_CONFIG.LOCAL_PROXY_URL.replace('/stream', '')}/api/sync?last_id=${latestKnownMsgId}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(syncUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const rawLessons = data.new_lessons || [];

      const formattedLessons = rawLessons.map((item) => {
        const catId = categorizeTelegramPost(item.text, item.file_name);
        const title = extractTelegramTitle(item.text, item.file_name);

        return {
          id: item.id || `les_${item.telegram_msg_id}`,
          seriesId: null,
          categoryId: catId,
          part: null,
          title_am: title,
          title_ar: title,
          title_en: title,
          speaker: 'የሸይኽ ዐብዱልሐሚድ አል–ለተሚይ',
          audio_url: `${STREAM_CONFIG.LOCAL_PROXY_URL}?msg_id=${item.telegram_msg_id}`,
          telegram_url: `https://t.me/abdulham/${item.telegram_msg_id}`,
          telegram_msg_id: item.telegram_msg_id,
          file_name: item.file_name,
          book_title: null,
          book_ref: null,
          book_pdf_url: null,
          duration_sec: item.duration_sec || 1800,
          size_mb: 18.0,
          published_at: item.date || new Date().toISOString().split('T')[0],
          telegram_text: item.text || title,
          is_new: true,
        };
      });

      return {
        success: true,
        count: formattedLessons.length,
        latestId: data.latest_id || latestKnownMsgId,
        newLessons: formattedLessons,
      };
    }
  } catch (err) {
    // Sync proxy temporarily unreachable or offline
    console.log('Telegram sync check note:', err.message);
  }

  return {
    success: false,
    count: 0,
    latestId: latestKnownMsgId,
    newLessons: [],
  };
};
