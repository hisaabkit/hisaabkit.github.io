// 12 templates: look + behaviour. Texts come from texts.js (LANGS[lang].t[id]).
'use strict';
window.TEMPLATES = [
  { id: 'shaadi', emoji: '💍', theme: 'royal', music: 'shaadi_shehnai', symbol: 'om', hang: 'toran', sky: 'palace', couple: true },
  { id: 'sagai', emoji: '💞', theme: 'rose', music: 'shaadi_celebration', symbol: 'rings', hang: 'lanterns', sky: 'palace', couple: true },
  { id: 'nikah', emoji: '🌙', theme: 'emerald', music: 'nikah_starostin', symbol: 'crescent', hang: 'lanterns', sky: 'palace', couple: true },
  { id: 'anniversary', emoji: '❤️', theme: 'navy', music: 'shaadi_monda', symbol: 'hearts', hang: 'stars', sky: 'palace', couple: true, joinHeart: true },
  { id: 'birthday', emoji: '🎂', theme: 'party', music: 'bday_coffee', symbol: 'cake', hang: 'bunting', couple: false },
  { id: 'namkaran', emoji: '👶', theme: 'sky', music: 'bday_kiravale', symbol: 'moonStars', hang: 'stars', couple: false },
  { id: 'godhbharai', emoji: '🤰', theme: 'blush', music: 'bday_kiravale', symbol: 'baby', hang: 'stars', couple: false },
  { id: 'mundan', emoji: '🙏', theme: 'saffron', music: 'puja_diwali', symbol: 'om', hang: 'bells', couple: false },
  { id: 'grihapravesh', emoji: '🏠', theme: 'saffron', music: 'puja_aarti', symbol: 'kalash', hang: 'toran', couple: false },
  { id: 'udghatan', emoji: '🎀', theme: 'crimson', music: 'shaadi_upbeat', symbol: 'ribbon', hang: 'toran', couple: false },
  { id: 'puja', emoji: '🪔', theme: 'ivory', music: 'puja_aarti', symbol: 'diyas', hang: 'bells', couple: false },
  { id: 'jagran', emoji: '🔱', theme: 'crimson', music: 'puja_diwali', symbol: 'trishul', hang: 'bells', couple: false },
];
window.MUSIC = [
  { id: 'shaadi_shehnai', name: { hi: 'शहनाई (शादी)', en: 'Shehnai (wedding)' } },
  { id: 'shaadi_celebration', name: { hi: 'शादी का जश्न', en: 'Wedding celebration' } },
  { id: 'shaadi_monda', name: { hi: 'रोमांटिक शादी', en: 'Romantic wedding' } },
  { id: 'shaadi_upbeat', name: { hi: 'धमाकेदार (ढोल)', en: 'Upbeat (dhol)' } },
  { id: 'puja_aarti', name: { hi: 'आरती (भक्ति)', en: 'Aarti (devotional)' } },
  { id: 'puja_diwali', name: { hi: 'मंगल धुन (पूजा)', en: 'Festive (puja)' } },
  { id: 'bday_coffee', name: { hi: 'बर्थडे पार्टी', en: 'Birthday party' } },
  { id: 'bday_kiravale', name: { hi: 'प्यारी धुन (बच्चे)', en: 'Sweet tune (kids)' } },
  { id: 'nikah_starostin', name: { hi: 'सूफ़ी (निकाह)', en: 'Sufi (nikah)' } },
  { id: 'nikah_hitslab', name: { hi: 'अरबी धुन', en: 'Arabic tune' } },
];
window.SAMPLE = function (tplId, lang) {
  const L = window.LANGS[lang] || window.LANGS.hi, r = L.t[tplId] || window.LANGS.hi.t[tplId];
  return { top: r[0], title: r[1], invite: r[2], aPre: r[3], a: r[4], aSub: r[5], bPre: r[6], b: r[7], bSub: r[8], events: JSON.parse(JSON.stringify(r[9])), venue: r[10], address: r[11], close: r[12], from: r[13], join: L.gen.join, phone: '' };
};
