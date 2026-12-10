/* eslint-env node */
const { loadCards } = require('../api/_lib/support-cards');
const { fetchCampaign } = require('../api/_lib/znesnaze');

module.exports = async function () {
  const cards = [];
  for (const card of loadCards()) {
    if (card.type !== 'znesnaze') {
      cards.push(card);
      continue;
    }
    try {
      const campaign = await fetchCampaign(card.url);
      cards.push({
        ...card,
        linkLabel: campaign.title || card.linkLabel,
        campaign,
      });
    } catch (err) {
      console.warn('Znesnáze widget:', card.url, err && err.message ? err.message : err);
      cards.push({ ...card, campaign: null });
    }
  }
  return { cards };
};
