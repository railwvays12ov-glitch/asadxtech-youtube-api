// YouTube download link resolver.
// Free services ki chain hai, ek fail ho to dusri try hoti hai.

const MEDIA_KEYS = ['download_url', 'downloadUrl', 'downloadURL', 'dl_url', 'dlink', 'download', 'dl', 'link', 'url', 'audio', 'video', 'mp3', 'mp4'];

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
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } });
  const text = await r.text();
  try { return JSON.parse(text); } catch (_) { return null; }
}

async function download(input, format = 'mp4') {
  const id = videoId(input);
  if (!id) return { ok: false, status: 400, error: { code: 'bad_url', message: 'Give a valid YouTube link' } };
  const mp3 = String(format).toLowerCase() === 'mp3';
  const watch = 'https://www.youtube.com/watch?v=' + id;
  const u = encodeURIComponent(watch);
  const services = [
    ['davidcyril', `https://apis.davidcyriltech.my.id/download/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['keith', `https://apis-keith.vercel.app/download/${mp3 ? 'dlmp3' : 'dlmp4'}?url=${u}`],
    ['vreden', `https://api.vreden.my.id/api/v1/download/youtube/${mp3 ? 'audio' : 'video'}?url=${u}&quality=${mp3 ? 128 : 360}`],
    ['yupra', `https://api.yupra.my.id/api/downloader/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['okatsu', `https://okatsu-rolezapiiz.vercel.app/downloader/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
    ['siputzx', `https://api.siputzx.my.id/api/d/${mp3 ? 'ytmp3' : 'ytmp4'}?url=${u}`],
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

module.exports = { download, videoId };
