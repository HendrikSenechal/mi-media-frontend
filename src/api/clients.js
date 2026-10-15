// Client logos, one folder per category under src/assets/clients/. The logos
// are white on transparent, so pages on a light background darken them with
// CSS (see corporate-intro.jsx).
//
// Link order of preference: official website, otherwise Instagram, otherwise
// Facebook.
const logos = import.meta.glob('../assets/clients/*/*.png', { eager: true, query: '?url', import: 'default' });

const logo = (file) => {
  const url = logos[`../assets/clients/${file}`];
  if (!url && import.meta.env.DEV) console.warn(`Missing client logo: ${file}`);
  return url;
};

const client = (name, file, href) => ({ name, img: logo(file), href });

export const corporateLogos = [
  client('Anders.', 'corporate/anders.png', 'https://www.anders.be/'),
  client('Bidfood', 'corporate/bidfood.png', 'https://www.bidfood.be/'),
  client('Brussels Airlines', 'corporate/brussels-airlines.png', 'https://www.brusselsairlines.com/'),
  client('Cronos Groep', 'corporate/cronos-group.png', 'https://cronos-groep.be/'),
  client('Daikin', 'corporate/daikin.png', 'https://www.daikin.be/'),
  client('delaware', 'corporate/delaware.png', 'https://www.delaware.pro/'),
  client('DPG Media', 'corporate/dpg-media.png', 'https://www.dpgmediagroup.com/nl-BE'),
  client('JCI Vlaanderen', 'corporate/jci.png', 'https://jci.vlaanderen/'),
  client('Lotto (Nationale Loterij)', 'corporate/lotto.png', 'https://www.nationale-loterij.be/'),
  client('PwC', 'corporate/pwc.png', 'https://www.pwc.be/'),
  client('Stad Gent', 'corporate/stad-gent.png', 'https://stad.gent/'),
  client('Ghent University', 'corporate/ugent.png', 'https://www.ugent.be/'),
  client('Vlaamse overheid', 'corporate/vlaamse-overheid.png', 'https://www.vlaanderen.be/'),
];

export const eventLogos = [
  client('Peterman', 'event/peterman.png', 'https://www.peterman.be/'),
  client('Team-Work', 'event/teamwork.png', 'https://www.team-work.be/'),
  client('Zebrastraat', 'event/zebrastraat.png', 'https://www.zebrastraat.be/'),
];

export const nightlifeLogos = [
  client('Charlatan', 'nightlife/charlatan.png', 'https://www.charlatan.be/'),
  client('Club Certified', 'nightlife/club-certified.png', 'https://clubcertified.be/'),
  client('Cuba Gent', 'nightlife/cuba-gent.png', 'https://www.instagram.com/cuba_gent/'),
  client('Curiosity Festival', 'nightlife/curiosity-festival.png', 'https://curiosityfestival.be/'),
  client('De Coulissen', 'nightlife/de-coulissen.png', 'https://decoulissen.be/'),
  client('IKON Antwerp', 'nightlife/ikon-antwerpen.png', 'https://www.ikonantwerp.com/'),
  client('Kokorico', 'nightlife/kokorico.png', 'https://kokorico.be/'),
  client('Overpoort Gent', 'nightlife/overpoort.png', 'https://www.overpoort-gent.be/'),
  client('Place2Party', 'nightlife/place2party.png', 'https://place2party.be/'),
  client('Pukkelpop', 'nightlife/pukkelpop.png', 'https://www.pukkelpop.be/'),
  client('TAGMAG', 'nightlife/tagmag.png', 'https://tagmag.news/'),
  client('\'t Kofschip', 'nightlife/tkofschip.png', 'https://www.instagram.com/tkofschip_gent/'),
  client('Tomorrowland', 'nightlife/tomorrowland.png', 'https://www.tomorrowland.com/'),
];

// Round-robin over the lists (a1, b1, c1, a2, b2, c2, ...) so the
// categories are mixed instead of shown as blocks.
const interleave = (...lists) =>
  Array.from({ length: Math.max(...lists.map((l) => l.length)) }, (_, i) => lists.map((l) => l[i])).flat().filter(Boolean);

/** Every client, categories mixed: footer strip. */
export const allClients = interleave(corporateLogos, nightlifeLogos, eventLogos);

/** Logo wall on the event & corporate page: corporate and event clients, mixed. */
export const corporateClients = interleave(corporateLogos, eventLogos);
