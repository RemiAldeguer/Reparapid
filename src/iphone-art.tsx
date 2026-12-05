import {useId} from 'react';

// Housing, camera placement and representative finishes from Apple's model identification guide.
// https://support.apple.com/fr-fr/108044
type Finish = readonly [highlight: string, body: string, edge: string];
const finishes = {
  orange: ['#ffcc83', '#f69543', '#ad5526'], deepBlue: ['#8190ad', '#475a80', '#2c3b57'],
  sage: ['#e4e9cf', '#bac7a4', '#849574'], ultramarine: ['#b2bafb', '#858fe9', '#515da9'],
  teal: ['#c5ede8', '#85c5c1', '#538e90'], desert: ['#f2e1cd', '#ceb49c', '#9c826a'],
  whiteTitanium: ['#f6f2ec', '#e4dfd5', '#a69e92'], white: ['#fffcf9', '#eeeae5', '#b6b0a8'],
  pink: ['#ffe7ee', '#edbecb', '#c48f9d'], green: ['#e2efe2', '#b7cfbd', '#8ba58f'],
  titaniumBlue: ['#a7afc2', '#748198', '#404d64'], natural: ['#e6e2d9', '#bab6ab', '#89847c'],
  sky: ['#e4eef7', '#abc6d9', '#7b9bb1'], yellow: ['#fff4c2', '#efda85', '#bcab62'],
  plum: ['#bcaec9', '#7a6986', '#4e435a'], gold: ['#fff2d6', '#e3cfad', '#ac906c'],
  red: ['#ff8697', '#ce485d', '#972b40'], starlight: ['#fff8e9', '#e8dfcd', '#bfb6a4'],
  sierra: ['#d7e5f0', '#a6bdcf', '#748da5'], alpine: ['#a6bdac', '#728d78', '#4a6453'],
  mint: ['#e5f1da', '#bce1c4', '#85ad94'], marine: ['#7a9db7', '#456d8c', '#2c4c6a'],
  pacific: ['#91a7af', '#537686', '#365363'], champagne: ['#f1e0c3', '#d2bc9e', '#9f8b70'],
  lilac: ['#ece8fa', '#c5bfde', '#9890b2'], silver: ['#f4f4f4', '#dadfe2', '#a1aaad'],
  graphite: ['#889096', '#51565d', '#30343a'], coral: ['#ffc29d', '#f0826c', '#bc6052'],
  midnightGreen: ['#a1afa4', '#718277', '#516357'],
} satisfies Record<string, Finish>;

type Camera = 'single' | 'horizontal' | 'legacyPair' | 'upright' | 'diagonal' | 'pill' | 'triple' | 'plateau';
type Screen = 'home' | 'wideNotch' | 'notch' | 'island';
type Profile = readonly [camera: Camera, screen: Screen, finish: keyof typeof finishes];
const phones: Record<string, Profile> = {
  '17': ['pill', 'island', 'sage'], '17 pro': ['plateau', 'island', 'orange'],
  '17 pro max': ['plateau', 'island', 'deepBlue'],
  '16': ['pill', 'island', 'ultramarine'], '16 plus': ['pill', 'island', 'teal'],
  '16 pro': ['triple', 'island', 'desert'], '16 pro max': ['triple', 'island', 'whiteTitanium'],
  '16e': ['single', 'notch', 'white'],
  '15': ['diagonal', 'island', 'pink'], '15 plus': ['diagonal', 'island', 'green'],
  '15 pro': ['triple', 'island', 'titaniumBlue'], '15 pro max': ['triple', 'island', 'natural'],
  '14': ['diagonal', 'notch', 'sky'], '14 plus': ['diagonal', 'notch', 'yellow'],
  '14 pro': ['triple', 'island', 'plum'], '14 pro max': ['triple', 'island', 'gold'],
  '13': ['diagonal', 'notch', 'red'], '13 mini': ['diagonal', 'notch', 'starlight'],
  '13 pro': ['triple', 'notch', 'sierra'], '13 pro max': ['triple', 'notch', 'alpine'],
  '12': ['upright', 'wideNotch', 'mint'], '12 mini': ['upright', 'wideNotch', 'marine'],
  '12 pro': ['triple', 'wideNotch', 'pacific'], '12 pro max': ['triple', 'wideNotch', 'champagne'],
  '11': ['upright', 'wideNotch', 'lilac'], '11 pro': ['triple', 'wideNotch', 'midnightGreen'],
  '11 pro max': ['triple', 'wideNotch', 'silver'], 'xr': ['single', 'wideNotch', 'coral'],
  'x': ['legacyPair', 'wideNotch', 'silver'], 'xs': ['legacyPair', 'wideNotch', 'gold'],
  'xs max': ['legacyPair', 'wideNotch', 'graphite'], '8': ['single', 'home', 'gold'],
  '7': ['single', 'home', 'graphite'], '7 plus': ['horizontal', 'home', 'red'],
  '8 plus': ['horizontal', 'home', 'silver'], 'se 2020': ['single', 'home', 'white'],
  'se 2022': ['single', 'home', 'red'],
};

function iphoneKey(model: string) {
  // A guide can name several devices or exclusions. Illustrate the first named device.
  const key = /\biphone\s+(1[1-7]e?|[78]|xs|xr|x|se)\b(?:\s+(pro max|pro|plus|mini|max)\b)?/i.exec(model);
  if (!key) return '17 pro';
  if (key[1].toLowerCase() === 'se') return /2020|deuxième|2e/i.test(model) ? 'se 2020' : 'se 2022';
  return [key[1], key[2]].filter(Boolean).join(' ').toLowerCase();
}

function Lens({x, y, radius, rim}: {x: number; y: number; radius: number; rim: string}) {
  return <g transform={`translate(${x} ${y}) scale(${radius / 9})`}>
    <circle cy="1" r="9.5" fill="#141820" opacity=".38"/>
    <circle r="9.35" fill={rim} stroke="#363941" strokeWidth=".7"/>
    <circle r="7.75" fill="#111622" stroke="#424751" strokeWidth=".7"/>
    <circle r="4.25" fill="#242f46"/>
    <circle r="2.6" fill="#111927"/>
    <ellipse cx="-2.1" cy="-2.3" rx="1.25" ry=".82" fill="#7188ac" opacity=".92"/>
    <path d="M3.3 5.2q1.9-.9 2.6-2.8" fill="none" stroke="#566179" strokeWidth=".75" strokeLinecap="round"/>
  </g>;
}

function Flash({x, y}: {x: number; y: number}) {
  return <circle cx={x} cy={y} r="2.8" fill="#fff0d9" stroke="#8f8b84" strokeWidth=".6"/>;
}

function Cameras({kind, id, lidar, legacy}: {kind: Camera; id: string; lidar: boolean; legacy: boolean}) {
  const rim = `url(#${id}-rim)`, glass = `url(#${id}-case)`;
  const lens = (x: number, y: number, radius = 8.3) => <Lens x={x} y={y} radius={radius} rim={rim}/>;
  if (kind === 'single') return <>
    {lens(14.5, 15, legacy ? 5.5 : 8.5)}
    <Flash x={legacy ? 27 : 32} y={15}/>
  </>;
  if (kind === 'legacyPair') return <>
    <rect x="7.5" y="7" width="13.5" height="32" rx="6.75" fill="#20232c" stroke={rim} strokeWidth="1.2"/>
    {lens(14.2, 14.1, 5)}{lens(14.2, 31.7, 5)}<Flash x={14.2} y={23}/>
  </>;
  if (kind === 'horizontal') return <>
    <rect x="7.5" y="7.5" width="27" height="13" rx="6.5" fill="#22252d" stroke={rim} strokeWidth="1.2"/>
    {lens(14.1, 14, 4.9)}{lens(27.5, 14, 4.9)}<Flash x={43} y={14}/>
  </>;
  if (kind === 'pill') return <>
    <rect x="5.6" y="5.7" width="23.1" height="44.7" rx="11.5" fill={glass} stroke={rim} strokeWidth="1.4"/>
    {lens(17.2, 17.3, 9.35)}{lens(17.2, 39.05, 9.35)}<Flash x={36.2} y={28.2}/>
  </>;
  const triple = kind === 'triple' || kind === 'plateau';
  const diagonal = kind === 'diagonal', plateau = kind === 'plateau';
  const width = plateau ? 83 : triple ? 45 : diagonal ? 38 : 32;
  const height = triple ? 47.5 : diagonal ? 38 : 33;
  const radius = triple ? 9.7 : diagonal ? 7.9 : 6.4;
  return <>
    <rect x="5" y="5.8" width={width} height={height} rx={plateau ? 10 : 9} fill="#34363d" opacity=".22"/>
    <rect x="5" y="4.8" width={width} height={height} rx={plateau ? 10 : 9} fill={glass} stroke={rim} strokeWidth="1.25"/>
    {lens(triple ? 17.25 : 15, triple ? 17.4 : 14.5, radius)}
    {lens(diagonal ? 33 : triple ? 17.25 : 15, triple ? 40.2 : diagonal ? 32.6 : 29.8, radius)}
    {triple && lens(37.8, 29, radius)}
    <Flash x={plateau ? 78.1 : triple ? 38.2 : diagonal ? 33 : 28.5} y={plateau ? 14.5 : triple ? 12.1 : 14.5}/>
    {lidar && <circle cx={plateau ? 78.1 : 38.2} cy={plateau ? 42.8 : 45} r="3.3" fill="#33353d" stroke="#666775" strokeWidth=".55"/>}
  </>;
}

function Front({id, screen, finish}: {id: string; screen: Screen; finish: Finish}) {
  const home = screen === 'home', wide = screen === 'wideNotch';
  const bezel = home ? 15.5 : 3.8;
  return <g transform="translate(74 25) rotate(-8 44 87)">
    <rect width="87" height="174" rx="15" fill={`url(#${id}-rim)`} stroke={finish[2]} strokeWidth="1.1"/>
    <rect x="1.4" y="1.4" width="84" height="171.2" rx="14" fill="#14171d"/>
    <clipPath id={`${id}-display`}><rect x="3.8" y={bezel} width="79" height={174-2*bezel} rx={home ? 1.8 : 11.6}/></clipPath>
    <g clipPath={`url(#${id}-display)`}>
      <rect x="3.7" y={bezel} width="80" height="171" fill={`url(#${id}-wall)`}/>
      <path d="M-16 95C16 39 15 1 97 6c-56 13-27 56-94 95Z" fill={`url(#${id}-case)`}/>
      <path d="M-8 87C14 52 21 5 82 6" fill="none" stroke={finish[0]} strokeOpacity=".78" strokeWidth="1.85"/>
      <path d="M-18 126C38 87 15 59 96 37 40 66 64 107 3 143Z" fill={finish[2]} opacity=".71"/>
      <path d="M-13 169c34-6 44-27 60-55 14-23 27-29 54-37-23 23-25 46-38 70-12 21-33 33-74 39Z" fill={finish[1]}/>
    </g>
    {home ? <>
      <rect x="35" y="7.8" width="15" height="1.6" rx=".8" fill="#626675"/>
      <circle cx="43.6" cy="166" r="5.5" fill="#191b21" stroke="#757575" strokeWidth=".9"/>
    </> : screen === 'island' ? <rect x="32" y="7.5" width="23" height="6.25" rx="3.1" fill="#101217"/> :
      <path d={wide ? 'M22 3.4h43v3q-.5 4-5.3 4H27.2q-4.9 0-5.2-4z' : 'M29 3.4h29v2.9q-.15 4.1-4.3 4.1H33.6Q29 10.4 29 6.3z'} fill="#15171c"/>}
  </g>;
}

export function IPhoneDrawing({model}: {model: string}) {
  const id = `iphone-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const key = iphoneKey(model);
  const [camera, screen, color] = phones[key] || phones[key.split(' ')[0]] || phones['17 pro'];
  const finish = finishes[color];
  const legacy = screen === 'home', large = /max|plus/.test(key);
  const scale = large ? 1.055 : key.includes('mini') ? .88 : legacy ? .91 : 1;
  return <g transform={`translate(160 110) scale(${scale}) translate(-160 -110)`}>
    <defs>
      <linearGradient id={`${id}-case`} x1="0%" y1="0%" x2="95%" y2="100%"><stop stopColor={finish[0]}/><stop offset=".45" stopColor={finish[1]}/><stop offset="1" stopColor={finish[2]}/></linearGradient>
      <linearGradient id={`${id}-rim`} x1="0%" x2="100%" y1="0%" y2="55%"><stop stopColor={finish[2]}/><stop offset=".23" stopColor={finish[0]}/><stop offset=".52" stopColor={finish[1]}/><stop offset=".81" stopColor={finish[0]}/><stop offset="1" stopColor={finish[2]}/></linearGradient>
      <linearGradient id={`${id}-wall`} x2="40%" y2="100%"><stop stopColor={finish[2]}/><stop offset=".39" stopColor={finish[1]}/><stop offset="1" stopColor="#18232e"/></linearGradient>
    </defs>
    <Front id={id} screen={screen} finish={finish}/>
    <g transform="translate(145 15) rotate(7 46 92)">
      <rect x="92" y="39" width="2.3" height="7.4" rx=".9" fill={finish[2]}/>
      <rect x="92" y="52" width="2.3" height="11" rx=".9" fill={finish[2]}/>
      <rect x="92" y="66" width="2.3" height="11" rx=".9" fill={finish[2]}/>
      <rect x="-1.7" y="51" width="2.4" height="18" rx=".9" fill={finish[2]}/>
      <rect width="93" height="187" rx="16.5" fill={`url(#${id}-rim)`} stroke={finish[2]} strokeWidth="1.25"/>
      <rect x="2.3" y="1.9" width="88.4" height="182.9" rx="14.8" fill={`url(#${id}-case)`} stroke={finish[0]} strokeOpacity=".8" strokeWidth=".7"/>
      <path d="M1.1 24.7h1.7m87.4.2h1.9M1 161.1h1.7m87.4-.2h1.9" stroke={finish[0]} strokeWidth="1.8"/>
      {/^(?:16\b|17\b)/.test(key) && <rect x=".25" y="111" width="1.6" height="16" rx=".8" fill={finish[2]} stroke={finish[0]} strokeWidth=".4"/>}
      {camera === 'plateau' && <rect x="7.3" y="57.7" width="78.2" height="121.5" rx="11.7" fill={finish[0]} fillOpacity=".29" stroke={finish[2]} strokeOpacity=".45" strokeWidth=".9"/>}
      <Cameras kind={camera} id={id} lidar={camera === 'plateau' || (camera === 'triple' && !key.startsWith('11'))} legacy={legacy}/>
      <g transform={`translate(46.5 ${camera === 'plateau' ? 118 : /^(?:7|8|x)/.test(key) ? 76 : 97}) scale(.72)`} fill={finish[2]} opacity=".74">
        <path d="M.6-8c-.2-3.1 2.5-6 6.1-6.7.2 3.2-2.5 6.5-6.1 6.7Zm.2 1.4c3.5-.1 6.5-3.7 11 1.1-5.4 3.1-4.2 10.3.8 12.4-1.6 3.3-3.9 7.7-7.5 7.7-2.2 0-3.2-1.4-5.5-1.4-2.5 0-3.4 1.5-5.6 1.5-3.3 0-6-4.1-7.6-7.5-2.5-5.7-2.3-13.6 3.5-16 4.5-1.9 7.3 2.2 10.9 2.2Z"/>
      </g>
    </g>
  </g>;
}
