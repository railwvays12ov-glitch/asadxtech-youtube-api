const { search } = require('../lib/youtube');
const { checkKey, send } = require('../lib/http');

// GET /api/search?query=<words>
module.exports = async (req, res) => {
  if (!checkKey(req, res)) return;
  send(res, await search(req.query.query || req.query.q || ''), 300);
};
