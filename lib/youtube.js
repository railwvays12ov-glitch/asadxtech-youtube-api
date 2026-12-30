// YouTube download link resolver.
// Free services ki chain hai, ek fail ho to dusri try hoti hai.

const MEDIA_KEYS = ['direct', 'download_url', 'downloadUrl', 'downloadURL', 'dl_url', 'dlink', 'download', 'dl', 'link', 'url', 'audio', 'video', 'mp3', 'mp4'];

function videoId(input) {
  const s = String(input || '').trim();
  const m = s.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/i);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(s) ? s : null;
}

function findUrl(obj, keys, depth = 0) {
  if (!obj || depth > 6) return '';
  if (typeof obj === 'string') return '';
  if (Array.isArray(obj)) {
    for (const item of obj) { const found = findUrl(item, keys, depth + 1); if (found) return found; }
    return '';
  }
  if (typeof obj === 'object') {
    for (const key of keys) {
      const v = obj[key];
      if (typeof v === 'string' && /^https?:\/\//i.test(v)) return v;
    }
    for (const v of Object.values(obj)) { const found = findUrl(v, keys, depth + 1); if (found) return found; }
  }
  return '';
}

function findStr(obj, keys, depth = 0) {
  if (!obj || depth > 6 || typeof obj !== 'object') return '';
  for (const key of keys) {
    if (typeof obj[key] === 'string' && obj[key].trim()) return obj[key].trim();
  }
  for (const v of Object.values(obj)) { const found = findStr(v, keys, depth + 1); if (found) return found; }
  return '';
}

function pick(data) {
  const media = findUrl(data, MEDIA_KEYS);
  if (!media || /\.(jpe?g|png|webp)(\?|$)/i.test(media) || /i\.ytimg\.com/i.test(media)) return null;
  return {
    downloadUrl: media,
    title: findStr(data, ['title']),
    thumbnail: findUrl(data, ['thumbnail', 'thumb', 'image']),
    quality: findStr(data, ['quality']),
    duration: findStr(data, ['duration', 'timestamp']),
  };
}

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  const text = await r.text();
  try { return JSON.parse(text); } catch (_) { return null; }
}

// allmediasaver goes first: it returns a real media file link (audio = MP3).
// The old chain broke 2026-12-30: adeel resolves a link but its file proxy
// answers 502, davidcyril is suspended, keith 500, vreden/yupra DNS gone,
// okatsu/siputzx down.
async function amsDownload(id, mp3, watch) {
  try {
    const r = await fetch('https://allmediasaver.ftgmhacks.workers.dev/?url=' + encodeURIComponent(watch), {
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36', Accept: 'application/json' },
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || d.ok === false) return null;
    const formats = (d.formats || []).filter((f) => f && typeof f.url === 'string' && /^https?:\/\//i.test(f.url));
    const audioOnly = (f) => f.hasVideo === false || /^audio\//i.test(f.mimeType || f.mimetype || '');
    let link = '';
    let quality = '';
    if (mp3) {
      link = d.bestAudioUrl || ((d.audio || []).map((a) => a && a.url).find(Boolean)) || (formats.find(audioOnly) || {}).url || '';
    } else {
      const vids = formats.filter((f) => !audioOnly(f) && f.hasAudio !== false);
      vids.sort((a, b) => Math.abs((a.height || 360) - 360) - Math.abs((b.height || 360) - 360));
      if (vids[0]) { link = vids[0].url; quality = vids[0].height ? vids[0].height + 'p' : ''; }
    }
    if (!/^https?:\/\//i.test(link || '')) return null;
    return {
      ok: true,
      videoId: id,
      format: mp3 ? 'mp3' : 'mp4',
      title: d.title || '',
      thumbnail: (typeof d.thumbnail === 'string' && /^https?:\/\//i.test(d.thumbnail)) ? d.thumbnail : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      quality,
      duration: '',
      downloadUrl: link,
      source: 'allmediasaver',
    };
  } catch (_) { return null; }
}

async function download(input, format = 'mp4') {
  const id = videoId(input);
  if (!id) return { ok: false, status: 400, error: { code: 'bad_url', message: 'Give a valid YouTube link' } };
  const mp3 = String(format).toLowerCase() === 'mp3';
  const watch = 'https://www.youtube.com/watch?v=' + id;
  const ams = await amsDownload(id, mp3, watch);
  if (ams) return ams;
  const u = encodeURIComponent(watch);
  const services = [
    ['adeel', mp3
      ? `https://ytdl.adeelbaloch.dev/api/audio?url=${u}`
      : `https://ytdl.adeelbaloch.dev/api/video?url=${u}&quality=360`],
    ['davidcyril', `https://apis.davidcyriltech.my.id/download/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['keith', `https://apis-keith.vercel.app/download/${mp3 ? 'dlmp3' : 'dlmp4'}?url=${u}`],
    ['vreden', `https://api.vreden.my.id/api/v1/download/youtube/${mp3 ? 'audio' : 'video'}?url=${u}&quality=${mp3 ? 128 : 360}`],
    ['yupra', `https://api.yupra.my.id/api/downloader/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['okatsu', `https://okatsu-rolezapiiz.vercel.app/downloader/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['siputzx', `https://api.siputzx.my.id/api/d/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['adeel-retry', mp3
      ? `https://ytdl.adeelbaloch.dev/api/audio?url=${u}`
      : `https://ytdl.adeelbaloch.dev/api/video?url=${u}&quality=360`],
  ];
  for (const [name, endpoint] of services) {
    try {
      const result = pick(await getJson(endpoint));
      if (result) {
        return {
          ok: true,
          videoId: id,
          format: mp3 ? 'mp3' : 'mp4',
          title: result.title || '',
          thumbnail: result.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          quality: result.quality || (mp3 ? '128kbps' : '360p'),
          duration: result.duration || '',
          downloadUrl: result.downloadUrl,
          source: name,
        };
      }
    } catch (_) {}
  }
  return { ok: false, status: 502, error: { code: 'download_failed', message: 'Could not get a download link right now, try again later' } };
}


async function info(input) {
  const id = videoId(input);
  if (!id) return { ok: false, status: 400, error: { code: 'bad_url', message: 'Give a valid YouTube link' } };
  const watch = 'https://www.youtube.com/watch?v=' + id;
  const data = await getJson('https://www.youtube.com/oembed?url=' + encodeURIComponent(watch) + '&format=json').catch(() => null);
  if (!data || !data.title) return { ok: false, status: 404, error: { code: 'not_found', message: 'Video not found or private' } };
  return {
    ok: true,
    videoId: id,
    url: watch,
    title: data.title,
    channel: data.author_name || '',
    channelUrl: data.author_url || '',
    thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

async function searchDirect(q) {
  const r = await fetch('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), {
    headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en-US' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const html = await r.text();
  const marker = 'var ytInitialData = ';
  const i = html.indexOf(marker);
  if (i < 0) return [];
  const start = i + marker.length;
  const end = html.indexOf(';</script>', start);
  const data = JSON.parse(html.slice(start, end));
  const out = [];
  const seen = new Set();
  (function walk(o) {
    if (!o || typeof o !== 'object' || out.length >= 10) return;
    const v = o.videoRenderer;
    if (v && v.videoId && !seen.has(v.videoId)) {
      seen.add(v.videoId);
      out.push({
        videoId: v.videoId,
        url: 'https://www.youtube.com/watch?v=' + v.videoId,
        title: (v.title && v.title.runs ? v.title.runs.map((x) => x.text).join('') : (v.title && v.title.simpleText) || ''),
        channel: (v.ownerText && v.ownerText.runs && v.ownerText.runs[0] && v.ownerText.runs[0].text) || '',
        thumbnail: (v.thumbnail && v.thumbnail.thumbnails && v.thumbnail.thumbnails.length ? v.thumbnail.thumbnails[v.thumbnail.thumbnails.length - 1].url : ''),
        duration: (v.lengthText && v.lengthText.simpleText) || '',
      });
    }
    for (const x of Object.values(o)) walk(x);
  })(data);
  return out;
}

async function search(query) {
  const q = String(query || '').trim();
  if (!q) return { ok: false, status: 400, error: { code: 'bad_query', message: 'Give a search query' } };
  // Direct YouTube results page first (~1s); siputzx search is down (503).
  try {
    const results = await searchDirect(q);
    if (results.length) return { ok: true, query: q, count: results.length, results, source: 'youtube-direct' };
  } catch (_) {}
  const data = await getJson('https://api.siputzx.my.id/api/s/youtube?query=' + encodeURIComponent(q)).catch(() => null);
  const items = data && Array.isArray(data.data) ? data.data : [];
  const results = items
    .filter((i) => i && i.type === 'video' && i.videoId)
    .slice(0, 10)
    .map((i) => ({
      videoId: i.videoId,
      url: i.url || ('https://www.youtube.com/watch?v=' + i.videoId),
      title: i.title || '',
      channel: (i.author && i.author.name) || '',
      thumbnail: i.thumbnail || i.image || '',
      duration: i.duration || i.timestamp || '',
    }));
  if (!results.length) return { ok: false, status: 502, error: { code: 'search_failed', message: 'Search failed right now, try again later' } };
  return { ok: true, query: q, count: results.length, results, source: 'siputzx' };
}

module.exports = { download, info, search, videoId };

