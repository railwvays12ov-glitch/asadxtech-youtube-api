// GET /api/health -> API zinda hai ya nahi (key nahi chahiye)
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).json({
    ok: true,
    developer: 'Asad Rajar',
    service: 'youtube-downloader-api',
    endpoints: ['/api/info?url=', '/api/mp4?url=', '/api/mp3?url=', '/api/search?query=', '/api/download?url=&format=mp4|mp3'],
    apiKeySet: !!String(process.env.API_KEY || '').trim(),
  });
};
