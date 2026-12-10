/* eslint-env node */
const { fetchCampaign } = require('./_lib/znesnaze');
const { isAllowedZnesnazeUrl, normalizeZnesnazeUrl } = require('./_lib/support-cards');

function requestedCampaign(requestUrl) {
  try {
    return new URL(requestUrl || '', 'http://localhost').searchParams.get('url');
  } catch {
    return null;
  }
}

async function respond(requestUrl, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const campaignUrl = normalizeZnesnazeUrl(requestedCampaign(requestUrl));
  if (!campaignUrl || !isAllowedZnesnazeUrl(campaignUrl)) {
    res.statusCode = 400;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'invalid' }));
    return;
  }
  try {
    const data = await fetchCampaign(campaignUrl);
    res.statusCode = 200;
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.end(JSON.stringify(data));
  } catch {
    res.statusCode = 502;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'unavailable' }));
  }
}

async function handler(req, res) {
  await respond(req.url || '', res);
}

handler.respond = respond;
module.exports = handler;
