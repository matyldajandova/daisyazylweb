/* eslint-env node */
const DEFAULT_DARUJME_URL = 'https://www.darujme.cz/bezpecna-zahrada-pro-kocicky';
const DEFAULT_DARUJME_LABEL = 'Bezpečná zahrada pro kočičky';

function readSupportConfig() {
  const file = require.resolve('../../cms/support.json');
  delete require.cache[file];
  return require('../../cms/support.json');
}

function parseHttpsUrl(value) {
  let url;
  try {
    url = new URL(String(value || '').trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  url.hash = '';
  url.search = '';
  return url;
}

function hostIs(url, name) {
  return url.hostname === name || url.hostname === `www.${name}`;
}

function hostAndPath(url) {
  const path = url.pathname.replace(/\/$/, '');
  return `${url.hostname}${path}`;
}

function normalizeZnesnazeUrl(value) {
  const url = parseHttpsUrl(value);
  if (!url || !hostIs(url, 'znesnaze21.cz')) return null;
  let path = url.pathname.replace(/\/+$/, '');
  if (path.endsWith('/darovat')) path = path.slice(0, -'/darovat'.length).replace(/\/+$/, '');
  const match = path.match(/^\/sbirka\/([a-z0-9-]+)$/i);
  if (!match) return null;
  return `https://www.znesnaze21.cz/sbirka/${match[1]}`;
}

function normalizeDarujmeUrl(value) {
  const url = parseHttpsUrl(value);
  if (!url || !hostIs(url, 'darujme.cz')) return null;
  const path = url.pathname.replace(/\/+$/, '');
  if (!/^\/[a-z0-9-]+$/i.test(path)) return null;
  return `https://www.darujme.cz${path}`;
}

function normalizeDarujmeToken(value) {
  const token = String(value || '').trim();
  if (!/^[a-z0-9]{8,64}$/i.test(token)) return null;
  return token;
}

function normalizeDonioCampaignUrl(value) {
  const url = parseHttpsUrl(value);
  if (!url || !hostIs(url, 'donio.cz')) return null;
  const path = url.pathname.replace(/\/+$/, '');
  if (!/^\/(?!widget2(?:\/|$))[a-z0-9-]+$/i.test(path)) return null;
  return `https://donio.cz${path}`;
}

function normalizeDonioWidgetUrl(value) {
  const url = parseHttpsUrl(value);
  if (!url || !hostIs(url, 'donio.cz')) return null;
  const match = url.pathname.match(/^\/widget2\/(\d+)$/);
  if (!match) return null;
  return `https://donio.cz/widget2/${match[1]}`;
}

function darujmeLinkLabel(url) {
  if (url === DEFAULT_DARUJME_URL) return DEFAULT_DARUJME_LABEL;
  return hostAndPath(new URL(url));
}

function normalizeCard(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.type === 'darujme') {
    const url = normalizeDarujmeUrl(entry.url);
    const token = normalizeDarujmeToken(entry.token);
    if (!url || !token) return null;
    return {
      type: 'darujme',
      heading: 'Darujme.cz',
      url,
      token,
      linkLabel: darujmeLinkLabel(url),
    };
  }
  if (entry.type === 'donio') {
    const url = normalizeDonioCampaignUrl(entry.url);
    const widgetUrl = normalizeDonioWidgetUrl(entry.widgetUrl);
    if (!url || !widgetUrl) return null;
    return {
      type: 'donio',
      heading: 'Donio',
      url,
      widgetUrl,
      linkLabel: hostAndPath(new URL(url)),
    };
  }
  if (entry.type === 'znesnaze') {
    const url = normalizeZnesnazeUrl(entry.url);
    if (!url) return null;
    return {
      type: 'znesnaze',
      heading: 'Znesnáze21',
      url,
      donateUrl: `${url}/darovat`,
      linkLabel: hostAndPath(new URL(url)),
    };
  }
  return null;
}

function loadCards() {
  let data;
  try {
    data = readSupportConfig();
  } catch (err) {
    console.warn('Podpora:', err && err.message ? err.message : err);
    return [];
  }
  const raw = data && Array.isArray(data.cards) ? data.cards : [];
  const valid = [];
  for (const entry of raw) {
    const card = normalizeCard(entry);
    if (!card) {
      console.warn('Podpora: karta vynechána', entry && entry.type ? entry.type : entry);
      continue;
    }
    valid.push(card);
  }
  if (valid.length > 2) {
    console.warn('Podpora: víc než dvě karty, další se ignorují.');
  }
  return valid.slice(0, 2);
}

function isAllowedZnesnazeUrl(value) {
  const url = normalizeZnesnazeUrl(value);
  if (!url) return false;
  return loadCards().some((card) => card.type === 'znesnaze' && card.url === url);
}

module.exports = {
  DEFAULT_DARUJME_URL,
  normalizeZnesnazeUrl,
  normalizeDarujmeUrl,
  normalizeDarujmeToken,
  normalizeDonioCampaignUrl,
  normalizeDonioWidgetUrl,
  loadCards,
  isAllowedZnesnazeUrl,
};
