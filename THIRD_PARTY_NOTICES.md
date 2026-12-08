# Third-party notices

## React, React DOM and Scheduler

The application depends on React and React DOM 19.1.1 and their Scheduler runtime. They are installed from npm, not copied into this source repository. The offline build bundles their production code into the generated HTML. Upstream license comments are retained.

Copyright (c) Meta Platforms, Inc. and affiliates.

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Development tools

TypeScript, Vite, the React Vite plugin, esbuild and TypeScript definitions are development dependencies. Refer to their installed npm packages for the respective licenses. They are not shipped as application runtime libraries.

## Assets

The application includes locally rendered SVG illustrations for consoles, phones and accessories.

The device category selector adapts IconPark's Switch Nintendo and Iphone glyphs and Lucide's Gamepad 2. Réparapid adds the console and smartphone displays and adjusts the colours and stroke weights for the selector. The stylesheet distributes both licences. [IconPark source](https://github.com/bytedance/IconPark/tree/8dc132da4c85671ba6a5962c87aa2bdafbf158e9/source/Hardware) · [Lucide source](https://github.com/lucide-icons/lucide/blob/0.468.0/icons/gamepad-2.svg) · [Bundled licences](src/intake-device-category-icons.license.css)

The controller illustrations adapt silhouettes from Kieran McClung’s Controllercons 2.1 (© 2020, SIL Open Font License 1.1). Réparapid supplies its own colours, controls and model variations. [Controllercons](https://controllercons.github.io/)

The RépaRapid logo and favicon come from the public [RépaRapid website](https://reparapid.fr/). The Maxxi Games logo is the unmodified PNG from the [Maxxi Games inSiti listing](https://www.insiti.com/search/enseignes/maxxi-games-jeux-video), available at [its public asset URL](https://s3.eu-west-3.amazonaws.com/insiti.com/logos/5064/big_square/168541.png). These brand assets are included to present the requested RépaRapid / Maxxi Games service; the application's MIT licence does not grant rights to these logos or trademarks.

Oxanium is self-hosted in `public/fonts/oxanium.ttf`, from the [Google Fonts repository](https://github.com/google/fonts/tree/main/ofl/oxanium). Its SIL Open Font License is retained in `public/fonts/oxanium-OFL.txt`.

Tutorial prose is original French editorial content with links to the relevant manufacturer documentation and iFixit procedures. Upstream photographs and article bodies are not bundled. Manufacturer and product names identify the devices discussed; no manufacturer affiliation or endorsement is implied.

## Vidéo « comment ça marche » de l’accueil

`public/reparapid-comment-ca-marche.mp4` (avec son affiche `.webp` et ses sous-titres `.vtt`) est une animation originale réalisée pour RépaRapid. Elle intègre :

- la musique « Inspiring Ambient Motivation » de Soundrider/Dope, sous licence Creative Commons Attribution 3.0 (https://www.jamendo.com/track/1670558, https://creativecommons.org/licenses/by/3.0/). Le morceau est raccourci, enchaîné en fondu et mixé sous la voix. Le crédit figure sous la vidéo et sur son dernier plan ;
- une voix de synthèse générée localement avec Supertonic 3 (Supertone), modèle sous licence OpenRAIL-M ;
- la police Oxanium (SIL Open Font License 1.1, voir `public/fonts/oxanium-OFL.txt`) et Inter (SIL Open Font License 1.1).
