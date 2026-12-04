import {renderToStaticMarkup} from 'react-dom/server';
import {PublicHome} from './public-home';
import {PUBLIC_SITE_ORIGIN} from './public-site-origin.mjs';
import {homePageMetadata, publicHomeStructuredData} from './site-identity.mjs';

const start = '<!--reparapid-public-home:start-->';
const end = '<!--reparapid-public-home:end-->';
const generatedRoot = /<div id="root"><!--reparapid-public-home:start-->[\s\S]*?<!--reparapid-public-home:end--><\/div>/g;
const emptyRoot = /<div\s+id=["']root["']\s*>\s*<\/div>/g;

export function renderPublicHomeDocument({indexHtml}: {indexHtml: string}) {
  if (!/<head(?:\s[^>]*)?>[\s\S]*<\/head>/i.test(indexHtml)) throw new Error('Accueil sans en-tête HTML.');
  // Only an empty Vite root or our own earlier public render may be replaced.
  // Never guess the boundary of arbitrary application/session markup.
  const roots = [...indexHtml.matchAll(generatedRoot), ...indexHtml.matchAll(emptyRoot)];
  if (roots.length !== 1) throw new Error('Le conteneur public de l’accueil doit être vide ou déjà pré-rendu.');
  const markup = renderToStaticMarkup(<PublicHome interactive={false}/>);
  let html = indexHtml.replace(roots[0][0], () => `<div id="root">${start}${markup}${end}</div>`)
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<script\b[^>]*\bid=["']rp-home-identity["'][^>]*>[\s\S]*?<\/script>/gi, '');
  const metadata = renderToStaticMarkup(<>
    <title>{homePageMetadata.title}</title>
    <meta name="description" content={homePageMetadata.description}/>
    <link rel="canonical" href={PUBLIC_SITE_ORIGIN + '/'}/>
    <meta property="og:type" content="website"/>
    <meta property="og:title" content={homePageMetadata.title}/>
    <meta property="og:description" content={homePageMetadata.description}/>
    <meta property="og:url" content={PUBLIC_SITE_ORIGIN + '/'}/>
    <meta property="og:image" content={PUBLIC_SITE_ORIGIN + homePageMetadata.image}/>
    <meta property="og:locale" content="fr_FR"/>
    <script id="rp-home-identity" type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(publicHomeStructuredData()).replaceAll('<', '\\u003c')}}/>
  </>);
  html = html.replace(/(<head(?:\s[^>]*)?>)([\s\S]*?)(<\/head>)/i, (_match, open, content, close) => {
    const clean = content.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
      .replace(/<meta\b[^>]*>/gi, (tag: string) => /\b(?:name=["']description["']|property=["']og:(?:type|title|description|url|image|locale)["'])/i.test(tag) ? '' : tag)
      .replace(/<link\b[^>]*>/gi, (tag: string) => /\brel=["']canonical["']/i.test(tag) ? '' : tag);
    return open + clean + metadata + close;
  });
  return html;
}
