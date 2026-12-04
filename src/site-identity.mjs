import {PUBLIC_SITE_ORIGIN} from './public-site-origin.mjs';

// Published workshop facts, also displayed on the homepage. No account data or
// server settings belong in this module: it is part of the public browser build.
export const publishedWorkshopContact = Object.freeze({
  shopName: 'RépaRapid · Maxxi Games',
  address: '30 bis, avenue de Fontainebleau',
  postalCode: '94270',
  city: 'Le Kremlin-Bicêtre',
  phone: '01 58 46 82 51',
  email: 'contact@reparapid.fr',
  addressConfirmed: true,
});

export const homePageMetadata = Object.freeze({
  title: 'Réparapid · Maxxi Games | Réparation consoles au Kremlin-Bicêtre',
  description: 'RépaRapid, réparation de consoles par Maxxi Games au Kremlin-Bicêtre. Décrivez la panne, créez votre compte et suivez votre réparation.',
  image: '/maxxi-games-devanture.jpg',
});

export function publicWorkshopEntity() {
  return {
    '@type': 'LocalBusiness', '@id': PUBLIC_SITE_ORIGIN + '/#atelier',
    name: publishedWorkshopContact.shopName, alternateName: ['Réparapid', 'RépaRapid', 'Maxxi Games Kremlin-Bicêtre'], hasMap: 'https://g.page/MaxxiGamesKB', legalName: 'VESTY GAMES 3',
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
      'https://www.instagram.com/maxxigames_kremlinbicetre/',
      'https://www.tiktok.com/@maxxigameskremlinbicetre',
    ],
  };
}

export function publicWebsiteEntity() {
  return {
    '@type': 'WebSite', '@id': PUBLIC_SITE_ORIGIN + '/#site', url: PUBLIC_SITE_ORIGIN + '/', name: 'RépaRapid',
    inLanguage: 'fr-FR', publisher: {'@id': PUBLIC_SITE_ORIGIN + '/#atelier'},
  };
}

export function publicHomeStructuredData() {
  const origin = PUBLIC_SITE_ORIGIN;
  const workshopId = origin + '/#atelier';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      publicWorkshopEntity(),
      publicWebsiteEntity(),
      {
        '@type': 'WebPage', '@id': origin + '/#accueil', url: origin + '/',
        name: homePageMetadata.title, description: homePageMetadata.description,
        inLanguage: 'fr-FR', isPartOf: {'@id': origin + '/#site'}, about: {'@id': workshopId},
      },
      {
        '@type': 'Service', '@id': origin + '/#reparation-consoles',
        name: 'Réparation de consoles de jeux', serviceType: 'Réparation de consoles de jeux',
        url: origin + '/consoles/', provider: {'@id': workshopId},
      },
    ],
  };
}
