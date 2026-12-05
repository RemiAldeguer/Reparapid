import {useId} from 'react';

// Industrial references: Samsung Design, Galaxy S24 and Galaxy Z Fold6 / Z Flip6;
// Samsung product galleries for the A series and the silver-blue S25 Ultra.
type Finish = readonly [light: string, dark: string];
type Camera = 'rings' | 'ultra' | 'pillar' | 'contour' | 'island' | 'horizontal';
type Galaxy = {finish: Finish; glass: string; camera: Camera; radius: number; width: number; keyIsland?: boolean; heavyRings?: boolean; stylus?: boolean};

const designs: Record<string, Galaxy> = {
  s25ultra: {finish: ['#c7d7e3','#8092aa'], glass:'#6685a9', camera:'ultra', radius:10, width:97, heavyRings:true, stylus:true},
  s24ultra: {finish: ['#a69bca','#655d7e'], glass:'#7f6aaf', camera:'ultra', radius:4, width:97, stylus:true},
  s25: {finish: ['#60799f','#34475f'], glass:'#4e80bc', camera:'rings', radius:15, width:88, heavyRings:true},
  s24: {finish: ['#fff0c1','#ddc284'], glass:'#bda57c', camera:'rings', radius:13, width:87},
  s23: {finish: ['#a0a797','#626c60'], glass:'#7b957f', camera:'rings', radius:15, width:86},
  a56: {finish: ['#c8d3ad','#95a685'], glass:'#96af87', camera:'pillar', radius:14, width:94, keyIsland:true},
  a55: {finish: ['#cfe6f2','#91adc7'], glass:'#73afc6', camera:'rings', radius:13, width:94, keyIsland:true},
  a54: {finish: ['#decef1','#ac98c7'], glass:'#b897da', camera:'rings', radius:16, width:92},
  s22: {finish: ['#eac8c2','#c89792'], glass:'#be8a8b', camera:'contour', radius:15, width:86},
  s21: {finish: ['#c3b9df','#8e85b0'], glass:'#aca0d4', camera:'contour', radius:16, width:87},
  s20: {finish: ['#c9e6f4','#85abc8'], glass:'#709ec4', camera:'island', radius:14, width:85},
  s10: {finish: ['#c5eddf','#72b2aa'], glass:'#55b3b0', camera:'horizontal', radius:14, width:86},
  a52: {finish: ['#b2d8e6','#81a9c5'], glass:'#85b2d0', camera:'island', radius:14, width:92},
  a14: {finish: ['#a5baa2','#718572'], glass:'#7d9e86', camera:'rings', radius:12, width:94},
  note20: {finish: ['#d4a08c','#ab7768'], glass:'#bd827a', camera:'island', radius:6, width:97, stylus:true},
};

function CameraEye({x, y, size = 8, darkRing = false}: {x:number; y:number; size?:number; darkRing?:boolean}) {
  return <g transform={`translate(${x} ${y}) scale(${size / 8})`}>
    <circle r="8" fill={darkRing ? '#373a42' : '#b5bcc6'} stroke="#444954" strokeWidth="1.1"/>
    <circle cy="-.2" r="6.25" fill="#141820" stroke="#66717b" strokeWidth=".7"/>
    <circle cx=".25" cy=".2" r="3.5" fill="#24374a"/>
    <circle cx=".6" cy=".6" r="1.9" fill="#0c1520"/>
    <circle cx="-1.7" cy="-2.1" r="1" fill="#9cabbc" opacity=".8"/>
  </g>;
}

function RearCameras({design, modelKey}: {design:Galaxy; modelKey:string}) {
  const {camera, heavyRings} = design;
  if (camera === 'horizontal') return <g>
    <rect x="14" y="16" width="57" height="16" rx="6" fill="#323c44" stroke="#9eaaa9"/>
    {[23,38,53].map(x => <CameraEye key={x} x={x} y={24} size={5.8}/>)}
    <rect x="61" y="21" width="5.6" height="5.6" rx="2" fill="#e7dab6"/>
  </g>;
  const cluster = camera === 'pillar' || camera === 'contour' || camera === 'island';
  const lensX = cluster ? 18 : 17;
  const ringSize = heavyRings ? 8.6 : camera === 'ultra' ? 8.1 : 7.1;
  return <g>
    {camera === 'pillar' && <rect x="7" y="7" width="22" height="65" rx="11" fill="#3c4442" stroke="#a9b5ad" strokeWidth="1.6"/>}
    {camera === 'contour' && <path d="M1 17Q1 1 16 1h16v56q0 12-12 12H1Z" fill={modelKey === 's21' ? '#b79887' : '#be9792'} stroke="#81787c" strokeWidth="1.05"/>}
    {camera === 'island' && <rect x="6" y="7" width="35" height="63" rx="6" fill={modelKey === 'a52' ? '#8db7ce' : '#394047'} stroke="#71757b" strokeWidth="1.2"/>}
    {[19,39,59].map(y => <CameraEye key={y} x={lensX} y={y} size={ringSize} darkRing={heavyRings || camera === 'pillar'}/>)}
    {camera === 'ultra' && <><CameraEye x={37} y={19} size={5.1} darkRing={heavyRings}/><CameraEye x={37} y={47} size={5.3} darkRing={heavyRings}/></>}
    <circle cx={camera === 'island' ? 33 : 37} cy={camera === 'ultra' ? 32.7 : 27} r="2.65" fill="#fff1d2" stroke="#9e9a94" strokeWidth=".65"/>
    {modelKey === 'a52' && <CameraEye x={33} y={47} size={4.75}/>}
  </g>;
}

function ScreenPattern({modelKey, glow, glass}: {modelKey:string; glow:string; glass:string}) {
  if (modelKey.startsWith('a')) return <>
    <path d="M-20 177Q17 84 47 82t65-68v175Z" fill={glow}/>
    <path d="M-8 168q28-60 61-64t58-32v53q-29 31-63 25-35-7-56 32Z" fill={glass}/>
    <path d="M13 180q28-32 48-23 23 10 46-9v44Z" fill="#263949"/>
  </>;
  if (modelKey === 's25' || modelKey === 's25ultra') return <>
    <path d="M-10 72Q24-2 62 8q18 5 38 44v64Q64 37 29 59 11 67-10 119Z" fill={glow}/>
    <path d="M-4 186q22-97 61-108 24-7 45 14v23Q52 72 25 174Z" fill={glass}/>
    <path d="M32 188q39-97 73-64v64Z" fill={glow}/>
  </>;
  if (modelKey === 's24ultra' || modelKey === 's24') return <>
    <path d="M-8 40 95 0v34l-84 93-15-9Z" fill={glow}/>
    <path d="m-4 125 97-95v48l-53 77-46-10Z" fill="#dfe4ec"/>
    <path d="m-4 125 45 30-45 33Z" fill={glass}/>
    <path d="m40 155 53-77v111H11Z" fill={glow}/>
  </>;
  return <>
    <path d="M-10 8q62 3 82 66 8 24 33 32v68q-37-4-55-41Q35 82-10 77Z" fill={glow}/>
    <path d="M-8 30Q44 40 55 93q9 42 46 58v18q-48-14-62-64Q26 68-8 62Z" fill={glass}/>
    <path d="M-8 150q33-27 53 6l12 28H-8Z" fill={glow}/>
  </>;
}

function Screen({id, design, modelKey}: {id:string; design:Galaxy; modelKey:string}) {
  const {width:w, radius, glass} = design;
  return <g transform="translate(165 24) rotate(9 45 90)">
    <defs>
      <linearGradient id={`${id}-glow`} x1="5%" y1="0%" x2="95%" y2="100%"><stop stopColor="#e9e9eb"/><stop offset=".47" stopColor={glass}/><stop offset="1" stopColor="#34364a"/></linearGradient>
      <clipPath id={`${id}-screen`}><rect x="4" y="4" width={w-8} height="170" rx={Math.max(radius-3,2)}/></clipPath></defs>
    <rect x="1.8" y="2.6" width={w} height="177" rx={radius} fill="#606771" stroke="#44494e"/>
    <rect width={w} height="177" rx={radius} fill="#151820" stroke="#71767e" strokeWidth="1.2"/>
    <g clipPath={`url(#${id}-screen)`}>
      <rect x="4" y="4" width={w-8} height="170" fill="#232536"/>
      <ScreenPattern modelKey={modelKey} glow={`url(#${id}-glow)`} glass={glass}/>
    </g>
    {modelKey === 'a14' ? <path d={`M${w/2-5} 3q5 14 10 0`} fill="#171c24"/> : <circle cx={modelKey === 's10' ? w-13 : w/2} cy="9.5" r="2.05" fill="#0b1017"/>}
  </g>;
}

function Slab({id, modelKey}: {id:string; modelKey:string}) {
  const design = designs[modelKey];
  const {width:w, radius, finish, keyIsland, stylus} = design;
  return <>
    <defs>
      <linearGradient id={`${id}-back`} x1="4%" y1="0%" x2="90%" y2="100%"><stop stopColor={finish[0]}/><stop offset="1" stopColor={finish[1]}/></linearGradient>
    </defs>
    <Screen id={id} design={design} modelKey={modelKey}/>
    <g transform="translate(80 14) rotate(-8 47 95)">
      <rect x="-.5" y="1" width={w+3.3} height="190" rx={radius} fill={finish[1]} stroke="#51515b" strokeWidth="1.1"/>
      <rect width={w} height="189" rx={radius} fill={`url(#${id}-back)`} stroke="#777984" strokeWidth="1.35"/>
      <rect x="1.4" y="1.4" width={w-2.8} height="186.2" rx={Math.max(2,radius-1)} fill="none" stroke="#fff" strokeWidth="1" opacity=".43"/>
      {keyIsland && <path d={`M${w+2} 48q.4 3.5 2 6v39q-1.6 2.5-2 6`} fill={finish[1]} stroke="#68727b" strokeWidth=".8"/>}
      <path d={`M${w+2} 60v22m0 8v11`} fill="none" stroke="#60636a" strokeWidth="1.6" strokeLinecap="round"/>
      <path d={`M2 32H0m${w} 126h2M${w-14} 187.8v2.6`} fill="none" stroke="#e1e3e5" strokeWidth="1.2"/>
      <RearCameras design={design} modelKey={modelKey}/>
      <text x={w/2} y="160" fill="#37404b" opacity=".52" fontFamily="Arial,sans-serif" fontSize="5.8" fontWeight="650" letterSpacing=".4" textAnchor="middle">SAMSUNG</text>
    </g>
    {stylus && <g transform="translate(54 59) rotate(12 0 59)">
      <path d="M-2.7 1q2.7-2 5.4 0v114l-1.6 6h-2.2l-1.6-6Z" fill="#52535c" stroke="#373740" strokeWidth=".8"/>
      <path d="M-1.5 3v109" stroke={finish[0]} strokeWidth="1.25"/><rect x="1" y="26" width="1.5" height="10" rx=".7" fill="#a5a6ae"/>
      <path d="M-2.6 6h5.2m-3.5 115 .8 3.2.8-3.2" stroke="#42434a" strokeWidth="1"/>
    </g>}
  </>;
}

function Flip({old}: {old:boolean}) {
  const rim = old ? '#b6a4cc' : '#99cfcd', face = old ? '#ccb9de' : '#b1e3d8';
  return <g strokeLinejoin="round">
    {/* Closed from behind: the external display of the Flip6 wraps around the two cameras. */}
    <g transform="translate(60 43) rotate(-9 48 53)">
      <rect x="1.5" y="5" width="96" height="112" rx="13" fill={rim} stroke="#5d6871" strokeWidth="1.4"/>
      <rect width="96" height="110" rx="12" fill={face} stroke="#687780" strokeWidth="1.5"/>
      <path d={old ? 'M4 13q0-9 10-9h68q10 0 10 10v23H4Z' : 'M4 14q0-10 10-10h68q10 0 10 10v77q0 9-9 9H41l-13-15H12q-8 0-8-9Z'} fill="#222b34"/>
      {old ? <><CameraEye x={14} y={13} size={5}/><CameraEye x={14} y={28} size={5}/><rect x="36" y="10" width="39" height="21" rx="4" fill="#425161"/></> : <>
        <g transform="translate(50 47)"><circle r="19" fill="#78a8a6"/><path d="M0-15v15l10 5" fill="none" stroke="#f1faf6" strokeWidth="2.6" strokeLinecap="round"/></g>
        <CameraEye x={15} y={97} size={6.8}/><CameraEye x={31} y={97} size={6.8}/>
      </>}
      <path d="M7 111h82" stroke="#4d656c" strokeWidth="1.8"/>
    </g>
    {/* The upper and lower halves of the main screen meet along a horizontal axis. */}
    <path d="m153 49 79-17q7-1 8 7l7 78-95 21-7-78q-1-8 8-11Z" fill={rim} stroke="#47565d" strokeWidth="2.1"/>
    <path d="m153 55 80-17 7 76-84 18Z" fill="#26353d"/>
    <path d="m156 128 73-85 9 44-42 33Z" fill="#9cd5c9"/>
    <path d="m151 138 97-22-17 66q-2 7-9 9l-90 17q-7 1-5-7Z" fill={rim} stroke="#47565d" strokeWidth="2"/>
    <path d="m155 141 87-19-16 60-92 19Z" fill="#283d44"/>
    <path d="m145 174 75-44-11 38-73 28Z" fill="#77aba9"/>
    <path d="m151 138 97-22" stroke="#334148" strokeWidth="3.1"/><path d="m159 137 80-18" stroke="#eaf3f1" strokeWidth=".9"/>
    <circle cx="194" cy="50" r="1.65" fill="#131b24"/>
  </g>;
}

function Fold() {
  return <g strokeLinejoin="round">
    {/* Three-quarter view of the inner screen folded like the leaves of a book. */}
    <path d="m92 34 79 15 71-29q9-4 10 6l5 139q0 6-5 9l-73 32-89-17q-6-2-6-9l-1-138q0-9 9-8Z" fill="#4a5766" stroke="#394353" strokeWidth="2.3"/>
    <path d="m88 39 80 15 6 144-84-16Z" fill="#283b51"/>
    <path d="m174 54 73-28 4 141-72 31Z" fill="#597486"/>
    <path d="m89 134 50-67 32 30 3 82-33-46-51 48Z" fill="#9cbabf"/>
    <path d="m176 97 70-67 2 57-69 99Z" fill="#c6deda"/>
    <path d="m175 96 4 92 70-102 1 47-70 62Z" fill="#819ea4"/>
    <path d="M170.5 52 176 200" stroke="#26364a" strokeWidth="2.7"/><path d="m173 53 5.3 144" stroke="#a7bcc3" strokeWidth=".9"/>
    <g transform="translate(54 42) rotate(-9 30 74)">
      <rect x="-2" y="1" width="61" height="151" rx="6" fill="#3b4e65" stroke="#263444" strokeWidth="1.3"/>
      <rect width="56" height="150" rx="5" fill="#65778e" stroke="#394c64" strokeWidth="1.2"/>
      <rect x="5" y="7" width="17" height="49" rx="8.5" fill="#454d5b"/>
      {[16,31,46].map(y => <CameraEye key={y} x={13.5} y={y} size={6.1}/>)}
      <circle cx="28" cy="22" r="2" fill="#f3e8c6"/><path d="M55 8v134" stroke="#9aa5b1"/>
    </g>
  </g>;
}

export function GalaxyDrawing({model}: {model:string}) {
  const id = `galaxy-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (/fold/i.test(model)) return <Fold/>;
  if (/flip/i.test(model)) return <Flip old={/flip\s*4/i.test(model)}/>;
  const name = model.toLowerCase().split(/[,·]/, 1)[0].replace(/\s+/g,'');
  const modelKey = Object.keys(designs).find(key => name.includes(key)) || 's24ultra';
  return <Slab id={id} modelKey={modelKey}/>;
}
