const { download } = require('../lib/youtube');
const { checkKey, send } = require('../lib/http');

// GET /api/download?url=<youtube link>&format=mp4|mp3
module.exports = async (req, res) => {
  if (!checkKey(req, res)) return;
  send(res, await download(req.query.url || req.query.id || '', req.query.format || 'mp4'));
};
