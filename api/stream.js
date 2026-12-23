const { download } = require('../lib/youtube');
const { checkKey, cors } = require('../lib/http');

// GET /api/stream?url=<youtube link>&format=mp3|mp4
// Resolves a download link, then fetches the file server-side and returns
// the media itself. Some file hosts block datacenter IPs of bots/servers
// (403 checkpoint) while allowing this API, so bots should use this route.
module.exports = async (req, res) => {
  if (!checkKey(req, res)) return;
  cors(res);
  const format = String(req.query.format || 'mp3').toLowerCase() === 'mp4' ? 'mp4' : 'mp3';
  const input = req.query.url || req.query.id || '';
  let lastStatus = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await download(input, format);
    if (!result.ok) {
      res.status(result.status || 502).json({ developer: 'Asad Rajar', ...result });
      return;
    }
    try {
      // Some providers wrap the real media URL base64-encoded in /stream/<b64>
      // and their proxy answers 502; fetch the inner URL directly then.
      let target = result.downloadUrl;
      const m = target.match(/\/stream\/([A-Za-z0-9+/=_-]+)$/);
      if (m) {
        try {
          const inner = Buffer.from(decodeURIComponent(m[1]), 'base64').toString('utf8');
          if (/^https?:\/\//i.test(inner)) target = inner;
        } catch (_) {}
      }
      const file = await fetch(target, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' },
        signal: AbortSignal.timeout(55000),
        redirect: 'follow',
      });
      lastStatus = file.status;
      if (!file.ok) continue;
      const buf = Buffer.from(await file.arrayBuffer());
      if (buf.length < 2000) continue;
      const type = file.headers.get('content-type') || '';
      res.setHeader('Content-Type', /^(audio|video)\//i.test(type) ? type : (format === 'mp3' ? 'audio/mpeg' : 'video/mp4'));
      res.setHeader('Content-Length', buf.length);
      if (result.title) res.setHeader('X-Title', encodeURIComponent(result.title).slice(0, 300));
      res.status(200).send(buf);
      return;
    } catch (_) { /* retry with a fresh link */ }
  }
  res.status(502).json({ ok: false, developer: 'Asad Rajar', error: { code: 'stream_failed', message: 'Could not fetch the file right now, try again later', upstreamStatus: lastStatus } });
};
