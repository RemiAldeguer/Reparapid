import {PUBLIC_SITE_ORIGIN} from './public-site-origin.mjs';
import {LOCAL_REPAIR_UPDATED_DATE, repairByMailPage, repairByMailSummary} from './repair-services-manifest.mjs';

// Published workshop facts, also displayed on the homepage. No account data or
// server settings belong in this module: it is part of the public browser build.
export const publishedWorkshopContact = Object.freeze({
  shopName: 'RépaRapid · Maxxi Games',
  address: '30 bis, avenue de Fontainebleau',
  postalCode: '94270',
  city: 'Le Kremlin-Bicêtre',
  phone: '01 58 46 82 51',
  phoneUrl: 'tel:+33158468251',
  email: 'contact@reparapid.fr',
  addressConfirmed: true,
});

// The two Google Business Profiles at this address. A different business,
// based in Maine-et-Loire, is also called « Réparapid' »: the RépaRapid entity
// names its own profile so search engines do not confuse the two.
export const REPARAPID_GOOGLE_MAPS_URL = 'https://maps.google.com/?cid=1748739119809606083';
export const MAXXI_GAMES_GOOGLE_MAPS_URL = 'https://g.page/MaxxiGamesKB';

export const homePageMetadata = Object.freeze({
  title: 'RépaRapid · Réparation de consoles au Kremlin-Bicêtre et par colis',
  description: 'RépaRapid, l’atelier de Maxxi Games au Kremlin-Bicêtre, répare vos consoles au magasin ou par colis partout en France. Prix affichés, garantie 1 an.',
  image: '/maxxi-games-devanture.jpg',
  lastmod: LOCAL_REPAIR_UPDATED_DATE,
});

export function publicWorkshopEntity() {
  return {
    '@type': 'LocalBusiness', '@id': PUBLIC_SITE_ORIGIN + '/#atelier',
    name: 'RépaRapid', alternateName: ['Réparapid', 'RépaRapid Le Kremlin-Bicêtre', publishedWorkshopContact.shopName],
    description: 'Atelier de réparation de consoles de jeux, smartphones et tablettes au Kremlin-Bicêtre (94), au sein du magasin Maxxi Games, avec réparation par envoi postal partout en France.',
    hasMap: REPARAPID_GOOGLE_MAPS_URL, legalName: 'VESTY GAMES 3',
    parentOrganization: {
      '@type': 'Store', '@id': PUBLIC_SITE_ORIGIN + '/maxxi-games/#magasin', name: 'Maxxi Games',
      url: PUBLIC_SITE_ORIGIN + '/maxxi-games/', hasMap: MAXXI_GAMES_GOOGLE_MAPS_URL,
    },
    url: PUBLIC_SITE_ORIGIN + '/', telephone: '+33158468251', email: publishedWorkshopContact.email,
    image: PUBLIC_SITE_ORIGIN + homePageMetadata.image,
    logo: PUBLIC_SITE_ORIGIN + '/reparapid-logo-original.webp',
    address: {
      '@type': 'PostalAddress', streetAddress: publishedWorkshopContact.address,
      postalCode: publishedWorkshopContact.postalCode,
      addressLocality: publishedWorkshopContact.city, addressCountry: 'FR',
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => 'https://schema.org/' + day),
      opens: '10:00', closes: '20:00',
    },
    sameAs: [
      REPARAPID_GOOGLE_MAPS_URL,
      'https://www.instagram.com/maxxigames_kremlinbicetre/',
      'https://www.tiktok.com/@maxxigameskremlinbicetre',
    ],
  };
}

export function publicWebsiteEntity() {
  return {
    '@type': 'WebSite', '@id': PUBLIC_SITE_ORIGIN + '/#site', url: PUBLIC_SITE_ORIGIN + '/', name: 'RépaRapid',
    alternateName: ['Réparapid', 'RépaRapid Le Kremlin-Bicêtre'],
    inLanguage: 'fr-FR', publisher: {'@id': PUBLIC_SITE_ORIGIN + '/#atelier'},
  };
}

export function publicConsoleRepairService(modelPage) {
  const origin = PUBLIC_SITE_ORIGIN;
  const postalUrl = origin + repairByMailPage.pathname;
  const url = modelPage ? origin + modelPage.pathname : postalUrl;
  return {
    '@type': 'Service', '@id': modelPage ? url + '#service' : origin + '/#reparation-consoles',
    name: modelPage?.title || repairByMailPage.title,
    description: modelPage?.description || repairByMailSummary,
    serviceType: modelPage ? 'Réparation de consoles de jeux' : 'Réparation de consoles de jeux par envoi postal',
    url, provider: {'@id': origin + '/#atelier'},
    areaServed: {'@type': 'Country', name: 'France'},
    availableChannel: {'@type': 'ServiceChannel', name: 'Envoi postal', serviceUrl: postalUrl},
  };
}

export function publicHomeStructuredData() {
  const origin = PUBLIC_SITE_ORIGIN;
  const workshopId = origin + '/#atelier';
  const service = publicConsoleRepairService();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      publicWorkshopEntity(),
      publicWebsiteEntity(),
      {
        '@type': 'WebPage', '@id': origin + '/#accueil', url: origin + '/',
        name: homePageMetadata.title, description: homePageMetadata.description,
        dateModified: homePageMetadata.lastmod, inLanguage: 'fr-FR', isPartOf: {'@id': origin + '/#site'},
        about: {'@id': workshopId}, mainEntity: {'@id': service['@id']},
      },
      service,
    ],
  };
}
