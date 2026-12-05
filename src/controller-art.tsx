import {useId} from 'react';
import {dualSense, dualShock, leftJoy, onePad, proPad, rightJoy, seriesPad, vintagePads} from './controller-contours';

type Model = 'dualSense' | 'edge' | 'dualShock' | 'joy' | 'joy2' | 'pro' | 'pro2' | 'series' | 'one' | 'elite' | 'other' | keyof typeof vintagePads;
type Props = {device: {family: string; model: string}; label?: string; className?: string};

function controllerModel({family, model}: Props['device']): Model {
  if (/joy.con/i.test(model)) return /joy.con\s*2/i.test(model) ? 'joy2' : 'joy';
  if (/dualsense/i.test(model)) return /edge/i.test(model) ? 'edge' : 'dualSense';
  if (/dualshock\s*3/i.test(model)) return 'dualShock3';
  if (/dualshock/i.test(model)) return 'dualShock';
  if (/elite/i.test(model)) return 'elite';
  if (/xbox\s*one/i.test(model)) return 'one';
  if (/xbox\s*360/i.test(model)) return 'xbox360';
  if (/wii remote/i.test(model)) return 'wiiRemote';
  if (/wii u pro/i.test(model)) return 'wiiUPro';
  if (/mega drive|genesis/i.test(model)) return 'megaDrive';
  if (/nintendo|switch/i.test(family + ' ' + model)) return /switch\s*2/i.test(model) ? 'pro2' : 'pro';
  if (/autre accessoire/i.test(model)) return 'other';
  return 'series';
}

const shellColors = {
  porcelain: ['#ffffff', '#f3f5f7', '#bdc6cf'], midnight: ['#606a78', '#3c4552', '#252b33'],
  carbon: ['#474952', '#292d34', '#191b22'], steel: ['#e3e7e9', '#b0b8c2', '#6e7885'],
  cobalt: ['#4985e1', '#1d5abc', '#143e89'], ocean: ['#5094bf', '#22638f', '#153851'],
  neonBlue: ['#43dcf1', '#0fbad9', '#008aac'], neonRed: ['#ff796a', '#ff5147', '#d73739'],
} as const;
type Material = keyof typeof shellColors;
const materials: Record<Model, readonly Material[]> = {
  dualSense: ['porcelain','carbon'], edge: ['porcelain','carbon','steel'], dualShock: ['midnight','ocean'],
  series: ['cobalt'], one: ['midnight'], elite: ['carbon'], pro: ['carbon','midnight'], pro2: ['carbon','midnight','steel'],
  joy: ['neonBlue','neonRed'], joy2: ['carbon'], other: ['steel','carbon','midnight'],
  dualShock3: ['midnight'], xbox360: ['midnight'], wiiRemote: ['midnight'], wiiUPro: ['midnight'], megaDrive: ['midnight'],
};
function paint(id: string, material: Material) { return `url(#${id}-${material})`; }

function Stick({x, y, radius=4.2, ring='#616873'}: {x:number; y:number; radius?:number; ring?:string}) {
  return <g transform={`translate(${x} ${y}) scale(${radius/4.2})`}>
    <circle r="4.7" fill="#12171f" stroke={ring} strokeWidth=".48"/>
    <circle cy="-.18" r="3.95" fill="#737882"/>
    <circle cy="-.43" r="3.6" fill="#2a2e36"/>
    <path d="M-2.95-.85a3.1 3.1 0 0 1 4.1-2.4" fill="none" stroke="#9ca3ae" strokeWidth=".37" strokeLinecap="round"/>
    <path d="M-2.4 1.15a2.8 2.8 0 0 0 4.6-.05" fill="none" stroke="#1c2028" strokeWidth=".45" strokeLinecap="round"/>
  </g>;
}

function SymbolKeys({x,y,kind}: {x:number; y:number; kind:'pearl'|'edge'|'classic'}) {
  const dark = kind !== 'pearl', ink = dark ? '#e5e9ef' : '#687584';
  return <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
    {[[0,-4.75],[-4.75,0],[4.75,0],[0,4.75]].map(([cx,cy]) => <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="2.29" fill={dark ? '#323640' : '#f7fbff'} stroke={dark ? '#111621' : '#99a5b2'} strokeWidth=".45"/>)}
    <g fill="none" strokeWidth=".42"><path d="m0-5.98 1.26 2.12h-2.52z" stroke={kind==='classic' ? '#6fd9bb' : ink}/><rect x="-5.81" y="-1.08" width="2.12" height="2.12" stroke={kind==='classic' ? '#e7a7c7' : ink}/><circle cx="4.75" r="1.16" stroke={kind==='classic' ? '#fb9a92' : ink}/><path d="m-1 3.75 2 2m0-2-2 2" stroke={kind==='classic' ? '#a0caf8' : ink}/></g>
  </g>;
}

function SonyPad({id,model}: {id:string; model:'dualSense'|'edge'|'dualShock'}) {
  const classic = model === 'dualShock', edge = model === 'edge';
  return <g strokeLinejoin="round">
    {classic ? <>
      <path d={dualShock.heel} fill={paint(id,'midnight')} stroke="#253645" strokeWidth=".65"/>
      <path d={dualShock.shoulders} fill="#1c2633" stroke="#1c2633" strokeWidth=".75"/>
      <path d={dualShock.case} fill={paint(id,'ocean')} stroke="#1c3547" strokeWidth=".6"/>
      <path d={dualShock.touch} fill="#293745" stroke="#152333" strokeWidth=".55"/>
      <path d="M23 14h18" fill="none" stroke="#49aafd" strokeWidth=".55" strokeLinecap="round"/>
      <path d={dualShock.directions} fill="#25303c" stroke="#99a9b5" strokeWidth=".2"/>
      <path d="M18.8 16.9v1.8m26.2-1.8v1.8" stroke="#a0afbd" strokeWidth=".7" strokeLinecap="round"/>
      <circle cx="32" cy="32.1" r="1.55" fill="#243542" stroke="#93a2ae" strokeWidth=".3"/>
    </> : <>
      <path d={dualSense.shoulders} fill="#252a33" stroke="#222731" strokeWidth=".7"/>
      <path d="M14 13Q21 10.1 32 10.8q12-.7 18 2.2l2 15-12 9H24l-12-9z" fill={edge ? '#2f3541' : '#dfe5eb'}/>
      <path d={dualSense.insert} fill={paint(id,'carbon')} stroke="#252b33" strokeWidth=".6"/>
      <path d={dualSense.wings} fill={paint(id,'porcelain')} stroke="#8895a4" strokeWidth=".5"/>
      <path d="M19 13.2q.18 1.6 1.28 6.7.7 3.85 1.58 4.35m20.3 0q1-.64 1.67-4.35 1.06-4.98 1.21-6.7" fill="none" stroke="#2273ef" strokeWidth=".71" strokeLinecap="round"/>
      <path d={dualSense.touch} fill={paint(id,edge ? 'carbon' : 'porcelain')} stroke={edge ? '#171c26' : '#acb7c1'} strokeWidth=".42"/>
      <path d={dualSense.directions} fill={edge ? '#303640' : '#c1cbd4'} stroke={edge ? '#111620' : '#8c98a4'} strokeWidth=".35"/>
      <path d={dualSense.menu} fill={edge ? '#313641' : '#a9b4be'}/>
      <path d="M30.3 35.1h3.4" stroke="#bcc4cd" strokeWidth=".48" strokeLinecap="round"/>
      <path d="M31.55 29.8v3l.72.19V30.8q1.6.27.85 1.14l.22.23c1.9-.94.47-2.05-1.79-2.37Zm-.52 1.7c-1.6.42-1.47.94-.16 1.07m1.88-.04c1.46-.31 1.8-.08.78.35" fill="#c4cbd2" stroke="#c4cbd2" strokeWidth=".2"/>
      {edge && <path d="m20.4 37.8.8 2.64 1.9-.58-.65-2.18m18.35 0L40.1 40l1.98.46.74-2.66" fill={paint(id,'steel')} stroke="#303943" strokeWidth=".3"/>}
    </>}
    <SymbolKeys x={classic ? 52 : 51.9} y={classic ? 24 : 23} kind={classic ? 'classic' : edge ? 'edge' : 'pearl'}/>
    <Stick x={21.68} y={classic ? 33 : 31.7} ring={edge ? '#b1bdc8' : '#6c7884'}/><Stick x={42.25} y={classic ? 33 : 31.7} ring={edge ? '#b1bdc8' : '#6c7884'}/>
    <path d="M30 26.45h.32m1.41 0h.32m1.4 0h.32m-3.1 1h.32m1.38 0h.32" stroke={classic ? '#a5b7c8' : '#657482'} strokeWidth=".49" strokeLinecap="round"/>
  </g>;
}

function LetterKeys({x,y,nintendo=false,mono=false,small=false}: {x:number; y:number; nintendo?:boolean; mono?:boolean; small?:boolean}) {
  const letters = nintendo ? ['X','A','B','Y'] : ['Y','B','A','X'];
  const colors = ['#ffd773','#ff8a84','#93db8a','#8fc6ff'];
  return <g transform={`translate(${x} ${y}) scale(${small ? .9 : 1})`}>
    {[[0,-4.55],[4.55,0],[0,4.55],[-4.55,0]].map(([cx,cy],i) => <g key={i}>
      <circle cx={cx} cy={cy} r={nintendo ? 2.39 : 2.22} fill="#1d222b" stroke="#7c8591" strokeWidth=".36"/>
      <text x={cx} y={cy+.09} dy=".34em" textAnchor="middle" fill={nintendo || mono ? '#ecf0f3' : colors[i]} fontFamily="Arial, sans-serif" fontWeight="700" fontSize="2.85">{letters[i]}</text>
    </g>)}
  </g>;
}

function Cross({x,y}: {x:number;y:number}) {return <path transform={`translate(${x} ${y})`} d="M-1.48-4.65h2.96v3.17h3.17v2.96H1.48v3.17h-2.96V1.48h-3.17v-2.96h3.17z" fill="#252b34" stroke="#8a929d" strokeWidth=".47" strokeLinejoin="round"/>;}

function XboxPad({id,model}: {id:string; model:'series'|'one'|'elite'}) {
  const elite = model==='elite', one = model==='one', shell = one ? onePad : seriesPad;
  return <>
    <path d={shell.shoulders} fill="#353b43" stroke="#151c25" strokeWidth=".65"/>
    <path d={shell.case} transform="translate(0 1.05)" fill={one || elite ? '#141b25' : '#bfc9d3'} stroke={one || elite ? '#141b25' : '#97a5b2'} strokeWidth=".5"/>
    <path d={shell.case} fill={paint(id,elite ? 'carbon' : one ? 'midnight' : 'cobalt')} stroke={one || elite ? '#181e27' : '#224b87'} strokeWidth=".65" strokeLinejoin="round"/>
    {!elite && <g fill="none" strokeLinecap="round"><path d="M2.1 48q.4 4.8 2.98 4.28m56.85-4.86q-.62 4.44-2.95 4.72" stroke={one ? '#66707d' : '#6d99dc'} strokeWidth=".59"/><path d="M11.5 13.36q4.55-1.6 8.44-1.15m24-.02q4.15-.46 8.6 1.25" stroke={one ? '#73808d' : '#8db7f4'} strokeWidth=".44"/></g>}
    {elite && <path d="M6.4 28.5Q3.8 35 1.4 47.1q-.64 4.96.94 5.57 2.28.65 8.82-10.86l3.51-5.26Q9.14 35 6.4 28.5Zm51.2 0q2.6 6.5 5 18.6.64 4.96-.94 5.57-2.28.65-8.82-10.86l-3.51-5.26q5.53-1.55 8.27-8.05Z" fill="#23272e"/>}
    <Stick x={15.55} y={21.85} ring={elite ? '#d2d7dc' : '#69798c'}/><Stick x={40.3} y={31.6} ring={elite ? '#d2d7dc' : '#69798c'}/>
    {one ? <Cross x={23.2} y={32.05}/> : <g transform="translate(23.4 32.1)">
      <path d="m-2.28-4.67 4.55 0 2.66 2.69v4.22L2.41 4.85h-4.79l-2.54-2.66v-4.17z" fill={elite ? '#aeb8c2' : '#424b56'} stroke={elite ? '#e1e6e9' : '#18222f'} strokeWidth=".5"/>
      <path d="M-2.28-4.67h4.55L1.48-1.5h-3zM-4.92-2.02l3.43.53v3.02L-4.92 2.2z" fill={elite ? '#dce3e7' : '#747c87'}/>
      <path d="m2.27-4.67 2.66 2.69-3.46.49zM1.48 1.53l3.45.71L2.41 4.85l-1.02-3.3z" fill={elite ? '#89949f' : '#343c46'}/>
      <path d="M-1.49 1.53h2.97l.93 3.32h-4.79z" fill={elite ? '#74818f' : '#252c36'}/>
    </g>}
    <LetterKeys x={48.35} y={21.9} mono={elite}/>
    <g transform="translate(32 15.1)"><circle r="2.45" fill="#f2f5f7" stroke="#27303b" strokeWidth=".36"/><path d="M-1.73-1.7q1.2-.24 1.73.5.8-.8 1.73-.5Q.85-.73.37-.28q1.13 1.03 1.5 2.04Q.68.35 0 .11-.81.57-1.88 1.78q.4-1.13 1.54-2.06-.77-.79-1.39-1.42Z" fill="#364250"/></g>
    <g fill="#252c35" stroke="#939faa" strokeWidth=".22"><circle cx="27.28" cy="21.8" r="1.36"/><circle cx="36.5" cy="21.8" r="1.36"/></g>
    <path d="M26.65 21.6h.85v.67h-.85zm.34-.36h.86v.68m8.07-.66h1.24m-1.24.54h1.24m-1.24.53h1.24" fill="none" stroke="#e1e8ed" strokeWidth=".2"/>
    {!one && <g transform="translate(32 25.6)">{elite ? <><circle r="1.09" fill="#707b87"/>{[-1.2,0,1.2].map(x=><circle key={x} cx={x} cy="2.8" r=".25" fill="#cfd5dc"/>)}</> : <rect x="-1.5" y="-.78" width="3" height="1.56" rx=".6" fill="#253246" stroke="#9fb3d2" strokeWidth=".24"/>}</g>}
  </>;
}

function NintendoPro({id, modern}: {id:string; modern:boolean}) {
  return <g strokeLinejoin="round">
    <path d={proPad.shoulders} fill={paint(id,modern ? 'steel' : 'carbon')} stroke={modern ? '#818a94' : '#242935'} strokeWidth=".65"/>
    {modern && <path d="M10.25 14.76c4.92-3.54 9.02-3.93 14.57-4.16q7.18-.48 14.36 0c5.55.23 9.65.62 14.57 4.16l-6.21 3.96H16.46Z" fill={paint(id,'steel')} stroke="#78838f" strokeWidth=".42"/>}
    <path d={proPad.handles} fill={paint(id,modern ? 'carbon' : 'midnight')} stroke="#242930" strokeWidth=".65"/>
    <path d={proPad.case} fill={paint(id,modern ? 'midnight' : 'carbon')} stroke="#252b32" strokeWidth=".62"/>
    <path d="M21.5 12.12q10.5 1.12 21 0" fill="none" stroke={modern ? '#b7bdc3' : '#7b838c'} strokeWidth={modern ? '.42' : '.33'}/>
    {!modern && <path d="M3.08 41.56q-1.28 8.09 1.23 10.77m56.61-10.77q1.28 8.09-1.23 10.77" fill="none" stroke="#72808b" strokeWidth=".45" strokeLinecap="round"/>}
    <Stick x={14.2} y={22.9} ring="#777d85"/><Stick x={40.3} y={31.7} ring="#777d85"/>
    <LetterKeys x={48.8} y={22.95} nintendo/><Cross x={22} y={31.65}/>
    <path d="M22.76 18h2.22m14.82-1.11v2.23m-1.11-1.12h2.21" stroke="#d5dce2" strokeWidth=".58" strokeLinecap="round"/>
    <rect x="26.15" y="21.4" width="2.62" height="2.62" rx=".4" fill="#1f232b" stroke="#969da5" strokeWidth=".27"/><circle cx="27.46" cy="22.7" r=".62" fill="#73808b"/>
    <circle cx="36.5" cy="22.72" r="1.55" fill="#272c34" stroke="#a9b0ba" strokeWidth=".36"/><path d="m35.66 22.67.84-.68.84.68v.81h-1.68z" fill="#cbd2d9"/>
    {modern && <g transform="translate(32 27.1)"><rect x="-1.35" y="-1.35" width="2.7" height="2.7" rx=".63" fill="#262c34" stroke="#aab1b9" strokeWidth=".35"/><path d="M.52-.52a.7.7 0 1 0 0 1.04" fill="none" stroke="#e1e6e9" strokeWidth=".36"/></g>}
    <g transform="translate(32 18.1)" fill="none" stroke="#aeb5bd" strokeWidth=".32"><path d="M-.45-1.55h-.74q-.95 0-.95 1v1.13q0 .97.95.97h.74ZM.46-1.55h.77q.89 0 .89.9v1.23q0 .97-.89.97H.46Z"/><circle cx="-1.27" cy="-.5" r=".26"/><circle cx="1.27" cy=".49" r=".26"/></g>
  </g>;
}

function JoyHalf({id,right,modern}: {id:string;right?:boolean;modern:boolean}) {
  const artwork = right ? rightJoy : leftJoy;
  const trim = right ? '#ff795d' : '#63c9f1', fill = modern ? 'carbon' : right ? 'neonRed' : 'neonBlue';
  const x = right ? 36.55 : 27.35, y = right ? 34.25 : 16.65;
  return <g strokeLinejoin="round">
    <path d={artwork.shoulder} fill="#343b47" stroke="#242933" strokeWidth=".7"/>
    <path d={artwork.case} transform={`translate(${right ? .78 : -.78} .65)`} fill={modern ? '#181e27' : right ? '#b63834' : '#067d98'}/>
    <path d={artwork.case} fill={paint(id,fill)} stroke={modern ? '#272c34' : right ? '#b5353b' : '#087c98'} strokeWidth=".6"/>
    <g transform={`translate(${right ? 25.05 : 38.22} 0)`}>
      <rect x="-.65" y="2.8" width={modern ? 2.98 : 1.65} height="57.5" rx=".82" fill={modern ? trim : '#414a53'}/>
      {[12,42].map(top => <rect key={top} x="-.27" y={top} width="1.38" height="5.4" rx=".55" fill={modern ? '#262d36' : '#8c939a'}/>)}
      {[28.4,30.2,32,33.8].map((cy,i) => <circle key={cy} cx=".36" cy={cy} r=".43" fill={i===0 ? '#d5eba2' : '#6f7980'}/>)}
    </g>
    <Stick x={x} y={y} radius={4.93} ring={modern ? trim : '#425361'}/>
    {right ? <>
      <LetterKeys x={36.5} y={16.65} nintendo small/>
      <path d="M27.85 7.07h2.92m-1.46-1.46v2.92" stroke={modern ? '#c8cfd5' : '#29303a'} strokeWidth=".85"/>
      <circle cx="32.35" cy="46.2" r="2.31" fill="#272c34" stroke="#a8b1bb" strokeWidth=".45"/><path d="m31.18 46.14 1.17-.98 1.17.98v1.12h-2.34Z" fill="#d5dce1"/>
      {modern && <g transform="translate(32.4 53.55)"><rect x="-1.93" y="-1.93" width="3.86" height="3.86" rx=".88" fill="#282d35" stroke="#737b87" strokeWidth=".39"/><path d="M.72-.93a1.13 1.13 0 1 0 0 1.86" fill="none" stroke="#d7dee5" strokeWidth=".42"/></g>}
    </> : <>
      <path d="M32.85 6.97h3.08" stroke={modern ? '#c8cfd5' : '#29303a'} strokeWidth=".85"/>
      {[[27.38,29.52,0],[32.36,34.2,90],[27.38,38.94,180],[22.38,34.2,270]].map(([cx,cy,angle])=><g key={angle} transform={`translate(${cx} ${cy}) rotate(${angle})`}><circle r="2.34" fill="#202731" stroke="#69757f" strokeWidth=".28"/><path d="m-.9.54.9-1.38.9 1.38Z" fill="#bec7cf"/></g>)}
      <rect x="29.87" y="44.33" width="3.72" height="3.72" rx=".57" fill="#252c35" stroke="#7a858e" strokeWidth=".32"/><circle cx="31.73" cy="46.19" r=".9" fill="#9ea9b1"/>
    </>}
  </g>;
}

function JoyPair({id,modern}: {id:string;modern:boolean}) {
  return <g transform="translate(160 110) scale(2.84)">
    <g transform="translate(-20 -35) rotate(-13 27 31) translate(-27 0)"><JoyHalf id={id} modern={modern}/></g>
    <g transform="translate(20 -28) rotate(10 36 31) translate(-36 0)"><JoyHalf id={id} modern={modern} right/></g>
  </g>;
}

function Cable({id}: {id:string}) {
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <g transform="rotate(-10 32 32)">
      <path d="M12.5 31.7v5.1c0 12.5 15.7 16 24.9 10.1 8.6-5.7 6.6-17.7-1.8-17.7-6.7 0-10.1 7.4-5.5 13.4 7.5 9.9 23.1 3.9 23.1-9.2v-6.15" stroke="#26313e" strokeWidth="2.78"/>
      <path d="M12.25 31.7v5.1c0 9.25 9.46 13.7 17.12 12.31m7.3-19.51c-6.9-.94-11.58 6.1-7.08 12.65m6.8 4.65c8.35 2.95 16.49-3.85 16.49-13.35v-5.92" stroke="#748091" strokeWidth=".62"/>
      <g transform="translate(12.5 21.7)"><path d="M-3.2-6.9h6.4v5.18h-6.4z" fill={paint(id,'steel')} stroke="#54616d" strokeWidth=".48"/><path d="M-1.9-4.9h1.12m1.56 0H1.9" stroke="#475763" strokeWidth=".7"/><rect x="-4.02" y="-1.8" width="8.04" height="10.17" rx="1.3" fill={paint(id,'carbon')} stroke="#1c232d" strokeWidth=".48"/><path d="M-1.5 8.3h3v2.21h-3z" fill="#404c5a"/></g>
      <g transform="translate(53.22 18.98)"><rect x="-2.63" y="-5.11" width="5.26" height="3.54" rx=".91" fill={paint(id,'steel')} stroke="#627281" strokeWidth=".48"/><path d="M-2.35-4.31h4.7" stroke="#909da9" strokeWidth=".46"/><rect x="-3.14" y="-1.62" width="6.28" height="8.95" rx="1.44" fill={paint(id,'midnight')} stroke="#29323d" strokeWidth=".48"/></g>
    </g>
  </g>;
}

function PadDrawing({id,model}: {id:string;model:Exclude<Model,'joy'|'joy2'>}) {
  switch(model) {
    case 'dualSense': case 'edge': case 'dualShock': return <SonyPad model={model} id={id}/>;
    case 'pro': case 'pro2': return <NintendoPro modern={model==='pro2'} id={id}/>;
    case 'series': case 'one': case 'elite': return <XboxPad model={model} id={id}/>;
    case 'other': return <Cable id={id}/>;
    default: { const [body, controls] = vintagePads[model]; return <><path d={body} fill={paint(id,'midnight')}/><path d={controls} fill="#9da8b4"/></>; }
  }
}

export function ControllerArt({device,label,className=''}: Props) {
  const id = `pad-${useId().replace(/[^a-zA-Z0-9_-]/g,'')}`, model = controllerModel(device);
  const joy = model==='joy' || model==='joy2';
  return <svg className={`rp-console-svg guide-device-art${className ? ` ${className}` : ''}`} width="320" height="220" viewBox="0 0 320 220" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-guide-device="console" focusable="false">
    <metadata>Controller silhouettes adapted from Controllercons 2.1, © 2020 Kieran McClung. SIL Open Font License 1.1.</metadata>
    <defs>{materials[model].map(name => <linearGradient key={name} id={`${id}-${name}`} x1="0%" y1="0%" x2="70%" y2="100%"><stop stopColor={shellColors[name][0]}/><stop offset=".53" stopColor={shellColors[name][1]}/><stop offset="1" stopColor={shellColors[name][2]}/></linearGradient>)}</defs>
    {joy ? <JoyPair id={id} modern={model==='joy2'}/> : <g transform={model==='wiiRemote' ? 'translate(160 110) scale(2.9) translate(-32 -32)' : 'translate(160 110) rotate(-4) scale(4.05) translate(-32 -32)'}><PadDrawing id={id} model={model}/></g>}
  </svg>;
}
