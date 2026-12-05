import {useId} from 'react';

// Rear assemblies are drawn in the same 102 × 194 handset coordinate system.
function OpticalLens({x, y, r = 9, rim = '#a4b8bf'}: {x: number; y: number; r?: number; rim?: string}) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r={r + .8} fill="#303941"/>
    <circle r={r} fill="#111923" stroke={rim} strokeWidth="1.5"/>
    <circle r={r * .62} fill="#273447"/>
    <circle r={r * .32} fill="#0b1321"/>
    <ellipse cx={-r * .23} cy={-r * .28} rx={r * .21} ry={r * .12} fill="#9dc6db" opacity=".8"/>
  </g>;
}

function Flash({x, y}: {x: number; y: number}) {
  return <circle cx={x} cy={y} r="3.1" fill="#fff5d8" stroke="#82817e" strokeWidth=".8"/>;
}

type Finish = readonly [light: string, middle: string, dark: string];
function FinishPaint({id, colors}: {id: string; colors: Finish}) {
  return <linearGradient id={id} x1="0%" y1="0%" x2="95%" y2="84%">
    <stop stopColor={colors[0]}/><stop offset=".47" stopColor={colors[1]}/><stop offset="1" stopColor={colors[2]}/>
  </linearGradient>;
}

function BackGlass({id, colors, radius}: {id: string; colors: Finish; radius: number}) {
  return <>
    <rect x="2.5" y=".7" width="102" height="194" rx={radius} fill={colors[2]} stroke="#394547" strokeWidth="1.4"/>
    <rect width="102" height="194" rx={radius} fill={`url(#${id})`} stroke={colors[2]} strokeWidth="1.3"/>
    <rect x="1.6" y="1.5" width="98.8" height="190.8" rx={radius - 1.5} fill="none" stroke="#fff" strokeOpacity=".52" strokeWidth="1"/>
    <path d="M104.4 47v19m0 8v12" fill="none" stroke={colors[2]} strokeWidth="2.8" strokeLinecap="round"/>
  </>;
}

type XiaomiModel = 'xiaomi14' | 'xiaomi13' | 'note14' | 'note13' | 'note11' | 'note10' | 'poco';
const xiaomiColors: Record<XiaomiModel, Finish> = {
  xiaomi14: ['#abc5b9','#76958a','#425f53'],
  xiaomi13: ['#f8fffc','#dce9e5','#a6bcb9'],
  note14: ['#b2d8e6','#82b2cf','#497c9c'],
  note13: ['#ceeee3','#a6dbc9','#74b39e'],
  note11: ['#c2d5ee','#a0b7d9','#7788af'],
  note10: ['#c1d5e0','#8cabbc','#5e7888'],
  poco: ['#c5d6ef','#759ccc','#4e74ab'],
};
function xiaomiModel(name: string): XiaomiModel {
  if (/poco/i.test(name)) return 'poco';
  if (/note\s*10/i.test(name)) return 'note10';
  if (/note\s*11/i.test(name)) return 'note11';
  if (/note\s*13/i.test(name)) return 'note13';
  if (/note\s*14/i.test(name)) return 'note14';
  return /xiaomi\s*13/i.test(name) ? 'xiaomi13' : 'xiaomi14';
}

function XiaomiCamera({model, finish}: {model: XiaomiModel; finish: Finish}) {
  if (model === 'xiaomi14' || model === 'xiaomi13') {
    const newer = model === 'xiaomi14';
    return <g>
      <rect x="6" y="7" width={newer ? 51 : 45} height={newer ? 51 : 43} rx="9" fill="#394748" stroke="#607475" strokeWidth="2"/>
      <rect x="7" y="7" width={newer ? 48 : 43} height={newer ? 48 : 41} rx="8" fill="#151d22" stroke="#b0bfc0" strokeWidth="1.3"/>
      <path d="M11 12q2-3 7-3h30" fill="none" stroke="#617376" strokeWidth="1.3"/>
      <OpticalLens x={19} y={20} r={8}/><OpticalLens x={19} y={newer ? 40 : 37} r={7.8}/>
      <OpticalLens x={newer ? 41 : 38} y={newer ? 40 : 21} r={7.7}/>
      <rect x={newer ? 38 : 35} y={newer ? 18 : 34} width="6" height="3.6" rx="1.8" fill="#fff6da"/>
    </g>;
  }
  if (model === 'note13' || model === 'note14') {
    const island = model === 'note14';
    return <g>
      {island && <rect x="6" y="8" width="48" height="49" rx="12" fill={finish[0]} stroke={finish[2]} strokeWidth="1.4"/>}
      <OpticalLens x={20} y={22} r={9.8} rim={finish[0]}/>
      <OpticalLens x={20} y={45} r={9.8} rim={finish[0]}/>
      <OpticalLens x={42} y={island ? 37 : 23} r={5.5} rim={finish[0]}/>
      <Flash x={42} y={island ? 21 : 44}/>
    </g>;
  }
  const poco = model === 'poco', note11 = model === 'note11';
  return <g>
    <rect x="7" y="8" width={note11 ? 31 : 29} height="56" rx={poco ? 12 : 7} fill={poco ? finish[0] : '#343c48'} stroke="#859397" strokeWidth="1.5"/>
    <OpticalLens x={21} y={22} r={9}/>
    <OpticalLens x={poco ? 20 : 16} y={49} r={poco ? 7 : 4.5}/>
    <OpticalLens x={poco ? 31 : 28} y={poco ? 36 : 39} r={3.6}/>
    {note11 && <OpticalLens x={16} y={38} r={3.6}/>}
    <Flash x={poco ? 42 : 29} y={poco ? 18 : 54}/>
  </g>;
}

export function XiaomiDrawing({model}: {model: string}) {
  const name = xiaomiModel(model);
  const finish = xiaomiColors[name];
  const id = 'mi-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <>
    <defs>
      <FinishPaint id={id} colors={finish}/>
      <clipPath id={id + '-display'}><rect x="4" y="4" width="89" height="176" rx="11"/></clipPath>
    </defs>
    <g transform="translate(78 30) rotate(-13 48 92) scale(.93)">
      <rect width="97" height="184" rx="15" fill="#192426" stroke="#72938f" strokeWidth="2.2"/>
      <g clipPath={`url(#${id}-display)`}>
        <rect width="97" height="184" fill="#203d46"/>
        <path d="M-5 149C17 93 81 87 111 27V-9H90C74 48 6 81-5 107Z" fill={finish[0]}/>
        <path d="M-4 162c29-56 79-49 111-99v-32C72 92 19 96-4 143Z" fill={finish[2]}/>
        <path d="M-5 184c38-43 92-47 112-83v84Z" fill="#4a6672"/>
      </g>
      <circle cx="48.5" cy="10" r="2.5" fill="#11191f"/>
    </g>
    <g transform="translate(141 15) rotate(9 51 98)">
      <BackGlass id={id} colors={finish} radius={13}/>
      <XiaomiCamera model={name} finish={finish}/>
      <text transform="translate(15 178) rotate(-90)" fill="#284646" opacity=".72" fontSize="7.5" fontFamily="Arial,sans-serif" letterSpacing=".4">{name === 'poco' ? 'POCO' : name.startsWith('note') ? 'Redmi' : 'xiaomi'}</text>
    </g>
  </>;
}

const motoColors = {
  g84: ['#f19aae','#c93966','#8f234b'],
  edge: ['#aabaa7','#769589','#496c63'],
  g54: ['#c4d6ec','#9cb8d7','#637e9c'],
  power: ['#6c737a','#434a55','#252b34'],
} as const;

function MotoHandset({name}: {name: keyof typeof motoColors}) {
  const finish = motoColors[name], edge = name === 'edge';
  const id = 'moto-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <>
    <defs><FinishPaint id={id} colors={finish}/></defs>
    <g>
      <BackGlass id={id} colors={finish} radius={edge ? 17 : 12}/>
      {edge ? <path d="M2 14Q3 3 15 3h34q10 1 11 12l1 28q0 12-14 14H16Q5 57 3 47Z" fill={finish[1]} stroke={finish[0]} strokeWidth="2"/>
        : <rect x="6" y="7" width={name === 'power' ? 25 : 39} height="46" rx={name === 'power' ? 11 : 7} fill={finish[1]} stroke={finish[0]} strokeWidth="1.6"/>}
      <OpticalLens x={18.5} y={19} r={edge ? 8.6 : 8.3} rim={finish[0]}/>
      <OpticalLens x={18.5} y={40} r={name === 'power' ? 6.7 : 8.3} rim={finish[0]}/>
      {edge && <OpticalLens x={42} y={40} r={6.8} rim={finish[0]}/>}
      {name === 'power' && <OpticalLens x={18.5} y={53} r={4.5}/>}
      <Flash x={edge ? 42 : 35} y={18}/>
      <g transform="translate(51 92)" fill={finish[2]}>
        <circle r="11.5" fillOpacity=".2" stroke={finish[2]} strokeWidth=".7"/>
        <path d="m-8.8 5.3 3.9-12.1L0 1.6l4.8-8.4L8.7 5.3C6.5 1.4 4.4-.2 2.8 2L0 5.5-2.9 2c-1.6-2.2-3.7-.7-5.9 3.3Z"/>
      </g>
    </g>
  </>;
}

export function MotoDrawing({model}: {model: string}) {
  if (/^motorola$/i.test(model)) return <>
    <g transform="translate(160 29) rotate(12 51 97) scale(.88)"><MotoHandset name="edge"/></g>
    <g transform="translate(81 12) rotate(-8 51 97)"><MotoHandset name="g84"/></g>
  </>;
  const name = /edge/i.test(model) ? 'edge' : /g\s*54/i.test(model) ? 'g54' : /power/i.test(model) ? 'power' : 'g84';
  return <g transform="translate(108 13) rotate(-9 51 97)"><MotoHandset name={name}/></g>;
}
