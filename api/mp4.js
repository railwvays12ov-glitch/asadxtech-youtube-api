const { download } = require('../lib/youtube');
const { checkKey, send } = require('../lib/http');

// GET /api/mp4?url=<youtube link>
module.exports = async (req, res) => {
  if (!checkKey(req, res)) return;
  send(res, await download(req.query.url || req.query.id || '', 'mp4'));
};
