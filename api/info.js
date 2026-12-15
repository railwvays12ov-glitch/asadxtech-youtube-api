const { info } = require('../lib/youtube');
const { checkKey, send } = require('../lib/http');

// GET /api/info?url=<youtube link>
module.exports = async (req, res) => {
  if (!checkKey(req, res)) return;
  send(res, await info(req.query.url || req.query.id || ''), 600);
};
