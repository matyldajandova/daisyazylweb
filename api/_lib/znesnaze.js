/* eslint-env node */
const { normalizeZnesnazeUrl } = require('./support-cards');

function clean(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#0*39;/g, "'")
    .replace(/&quot;/gi, '"')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseZnesnazeHtml(html, campaignUrl) {
  if (!html || typeof html !== 'string') return null;
  const url = normalizeZnesnazeUrl(campaignUrl);
  if (!url) return null;

  const decoded = html.replace(/&nbsp;/gi, ' ').replace(/&#160;/gi, ' ');
  const raisedMatch = decoded.match(/Vybráno\s+([\d\s]+)\s*Kč/i);
  const goalMatch = decoded.match(/\bz\s+([\d\s]+)\s*Kč/i);
  const scoreMatch = decoded.match(/data-score="(\d+(?:\.\d+)?)"/);
  const daysMatch = decoded.match(/class="funding-info__days"[^>]*>([\s\S]*?)<\/div>/i);
  const donorsMatch = decoded.match(/class="funding-info__donors"[^>]*>([\s\S]*?)<\/div>/i);
  const titleMatch = decoded.match(/<title>([^<]*)<\/title>/i);

  const raised = raisedMatch ? clean(raisedMatch[1]) : '';
  const goal = goalMatch ? clean(goalMatch[1]) : '';
  const percent = scoreMatch ? Math.round(Number(scoreMatch[1])) : null;
  if (!raised && percent == null) return null;

  return {
    title: titleMatch ? clean(titleMatch[1]) : '',
    raisedLabel: raised ? `Vybráno ${raised} Kč` : '',
    goalLabel: goal ? `z ${goal} Kč` : '',
    percent: Number.isFinite(percent) ? percent : null,
    daysLabel: daysMatch ? clean(daysMatch[1]) : '',
    donorsLabel: donorsMatch ? clean(donorsMatch[1]) : '',
    url,
    donateUrl: `${url}/darovat`,
  };
}

async function fetchCampaign(campaignUrl) {
  const url = normalizeZnesnazeUrl(campaignUrl);
  if (!url) throw new Error('Znesnáze URL invalid');
  const response = await fetch(url, {
    headers: {
      Accept: 'text/html',
      'User-Agent': 'DaisyAzylWeb/1.0 (+https://daisyazyl.cz)',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Znesnáze ${response.status}`);
  }
  const parsed = parseZnesnazeHtml(await response.text(), url);
  if (!parsed) throw new Error('Znesnáze parse failed');
  return parsed;
}

module.exports = {
  parseZnesnazeHtml,
  fetchCampaign,
};
