// GET /api/health -> API zinda hai ya nahi (key nahi chahiye)
module.exports = async (req, res) => {
  res.status(200).json({
    ok: true,
    developer: 'Asad Rajar',
    service: 'youtube-downloader-api',
    endpoints: ['/api/download?url=&format=mp4', '/api/download?url=&format=mp3'],
    apiKeySet: !!String(process.env.API_KEY || '').trim(),
  });
};
