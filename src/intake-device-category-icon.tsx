import type {IntakeDeviceTab} from './intake-device-category';

/*!
 * IconPark, Copyright 2019-present Bytedance Inc. Apache-2.0.
 * https://github.com/bytedance/IconPark/blob/8dc132da4c85671ba6a5962c87aa2bdafbf158e9/LICENSE
 * Lucide Gamepad 2, copyright Lucide Contributors; ISC licence.
 * Adapted for Réparapid: palette, optical weight and displays.
 */
const ink = 'var(--device-icon-ink, currentColor)';
const face = 'var(--device-icon-face, currentColor)';
const detail = 'var(--device-icon-detail, white)';

// IconPark Hardware: Switch Nintendo. The two original rails frame a display.
function HandheldConsole() {
  return <>
    <rect x="7.5" y="12.5" width="33" height="22" rx="2" fill={ink}/>
    <rect x="11.5" y="15.5" width="25" height="16" rx=".8" fill="var(--device-icon-screen, white)"/>
    <path d="m18.5 26.5 7-7m-1 6 3.5-3.5" stroke="var(--device-icon-glint, currentColor)" strokeWidth="1.7"/>
    <g transform="translate(24.8 9.4) scale(-.55 .57)" fill={face} stroke={ink} strokeWidth="3.5">
      <path d="M42 14C42 9.58172 38.4183 6 34 6H28C26.8954 6 26 6.89543 26 8V42C26 43.1046 26.8954 44 28 44H34C38.4183 44 42 40.4183 42 36V14Z"/>
      <rect x="31.5" y="14" width="5" height="5" rx="2.5" fill={detail} stroke="none"/>
      <path d="M34 28V34m-3-3h6" stroke={detail}/>
    </g>
    <g transform="translate(49.2 10.55) scale(-.55 .57)" fill={face} stroke={ink} strokeWidth="3.5">
      <path d="M6 12C6 7.58172 9.58172 4 14 4H19C20.1046 4 21 4.89543 21 6V40C21 41.1046 20.1046 42 19 42H14C9.58172 42 6 38.4183 6 34V12Z"/>
      <rect x="11" y="30" width="5" height="5" rx="2.5" fill={detail} stroke="none"/>
      <path d="M15 17h-3" stroke={detail}/>
    </g>
  </>;
}

// IconPark Hardware: Iphone. A separate display remains legible at 34 px.
function Smartphone() {
  return <>
    <rect x="11" y="4" width="26" height="40" rx="5" fill={ink} stroke={ink} strokeWidth="3"/>
    <rect x="13" y="7" width="22" height="33" rx="2.75" fill="var(--device-icon-screen, white)"/>
    <path d="M21 7h6" stroke={ink} strokeWidth="3"/>
    <path d="m18.5 26.5 8-8m-1 6 3.5-3.5" stroke="var(--device-icon-glint, currentColor)" strokeWidth="2"/>
    <path d="M21 42h6" stroke={face} strokeWidth="1.7"/>
  </>;
}

// Tablet in landscape: wider than the phone so the two categories read apart at 34 px.
function Tablet() {
  return <>
    <rect x="4" y="10" width="40" height="28" rx="4" fill={ink} stroke={ink} strokeWidth="3"/>
    <rect x="8" y="13" width="32" height="22" rx="1.75" fill="var(--device-icon-screen, white)"/>
    <path d="m17.5 28.5 8-8m-1 6 3.5-3.5" stroke="var(--device-icon-glint, currentColor)" strokeWidth="2"/>
    <circle cx="6" cy="24" r=".9" fill={face}/>
  </>;
}

// Lucide: Gamepad 2. A continuous shell preserves the silhouette at small sizes.
function GameController() {
  return <g transform="scale(2)">
    <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"
      fill={face} stroke={ink} strokeWidth="1.75"/>
    <path d="M6 11h4m-2-2v4" stroke={detail} strokeWidth="1.75"/>
    <circle cx="15" cy="12" r="1.1" fill={detail}/>
    <circle cx="18" cy="10" r="1.1" fill={detail}/>
  </g>;
}

// One tab for both: the phone stands in front of the tablet, with a gap in the tab's own colour.
function PhoneAndTablet() {
  return <>
    <g transform="translate(-1 2.5) scale(.8)"><Tablet/></g>
    <rect x="26.6" y="17.6" width="19" height="28" rx="4.4" fill="var(--device-icon-gap, white)"/>
    <g transform="translate(22.4 18.2) scale(.6)"><Smartphone/></g>
  </>;
}

const categoryGlyphs = {console: HandheldConsole, accessory: GameController, mobile: PhoneAndTablet};

export function DeviceCategoryIcon({type}: {type: IntakeDeviceTab}) {
  const Glyph = categoryGlyphs[type];
  return <svg className="intake-device-glyph" width="36" height="36" viewBox="0 0 48 48"
    fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <Glyph/>
  </svg>;
}
