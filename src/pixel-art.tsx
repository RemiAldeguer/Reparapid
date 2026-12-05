import {useId} from 'react';

// Original rear and profile views of the Pixel. References: Google's Pixel 9 Pro
// design story (raised capsule) and Pixel 8 design notes (continuous metal bar).
type PixelFinish = {
  shell: string; shade: string; edge: string; top?: string;
};
const finishes: Record<string, PixelFinish> = {
  '9': {shell:'#f3b3c2',shade:'#dc91a2',edge:'#ba8492'},
  '9pro': {shell:'#e3c9cc',shade:'#be9ea4',edge:'#b1a0a4'},
  '8': {shell:'#a6b0a7',shade:'#85938a',edge:'#acb5ae'},
  '8pro': {shell:'#a0c4ef',shade:'#789dce',edge:'#aabdd2'},
  '8a': {shell:'#bcdeb1',shade:'#94ba91',edge:'#c6dac3'},
  '7': {shell:'#e5e3bf',shade:'#c6c79e',edge:'#c9ccae'},
  '7pro': {shell:'#9aa9a2',shade:'#717e77',edge:'#b5a98b'},
  '7a': {shell:'#ffae9b',shade:'#ee8d7e',edge:'#e5aaa0'},
  '6': {shell:'#bdd5ca',shade:'#9bb8ad',edge:'#6b7775',top:'#dbe9c0'},
  '6pro': {shell:'#eadaae',shade:'#cbb990',edge:'#b4ac96',top:'#f2e7cb'},
  '6a': {shell:'#acbca4',shade:'#8fa38b',edge:'#717b72',top:'#c5d1bd'},
  '5': {shell:'#a8bab1',shade:'#8b9b93',edge:'#828e87'},
  '4a': {shell:'#4c5158',shade:'#343943',edge:'#70757c'},
};

function Optic({x, y, large = false}: {x:number; y:number; large?:boolean}) {
  const size = large ? 8.6 : 6.7;
  return <g transform={`translate(${x} ${y})`}>
    <circle r={size} fill="#111922" stroke="#71808b" strokeWidth=".8"/>
    <circle r={size*.71} fill="#283746"/>
    <circle cx=".45" cy=".35" r={size*.45} fill="#0d1724"/>
    <ellipse cx="-2.1" cy="-2.2" rx="1.25" ry=".88" transform="rotate(-25)" fill="#9bb3c5"/>
  </g>;
}

function SignatureBar({id, generation, pro, width:w}: {id:string; generation:number; pro:boolean; width:number}) {
  const metal = `url(#${id}-metal)`;
  if (generation <= 5) return <>
    <rect x="7" y="7" width="31" height="31" rx="8" fill="#222730" stroke="#707981" strokeWidth="1.4"/>
    <Optic x={17} y={17}/>
    {generation === 5 && <Optic x={28} y={27}/>}
    <circle cx={29} cy={15} r="2.65" fill="#fbf4df"/>
    <circle cx={w/2} cy="54" r="8.5" fill="#48554d" opacity=".21" stroke="#495550" strokeWidth="1.2"/>
  </>;
  if (generation === 9) return <>
    <rect x="6" y="23.5" width={w-11} height="31" rx="15.5" fill="#75626b" opacity=".5"/>
    <rect x="5.3" y="20" width={w-11} height="31" rx="15.5" fill={metal} stroke="#867981" strokeWidth="1.1"/>
    <rect x="10" y="24.5" width={pro ? 62 : 52} height="21.4" rx="10.7" fill="#1e222b" stroke="#8a898e" strokeWidth=".8"/>
    <Optic x={23} y={35.1} large/><Optic x={pro ? 42 : 48} y={35.1}/>
    {pro && <><rect x="54.7" y="29.1" width="11.6" height="12" rx="2.6" fill="#344352" stroke="#788086" strokeWidth=".8"/><circle cx={w-18.5} cy="42.5" r="2.8" fill="#616771"/></>}
    <circle cx={w-18.5} cy={pro ? 30.3 : 35.1} r="3.7" fill="#fbefce" stroke="#bdb09d" strokeWidth=".7"/>
    <path d={`M18.5 22.3h${w-39}`} stroke="#fff" opacity=".7" strokeWidth=".85"/>
  </>;
  const sixth = generation === 6;
  return <>
    <path d={`M0 26q${w/2} 2 ${w} 0v28q-${w/2} 2 -${w} 0Z`} fill={sixth ? '#222733' : metal} stroke={sixth ? '#333d48' : '#87929a'} strokeWidth="1.1"/>
    <path d={`M.8 27.1q${w/2} 2 ${w-1.6} 0`} stroke="#faf9f6" strokeWidth=".8" opacity=".7"/>
    {!sixth && <rect x="7" y="30" width={pro && generation === 8 ? 68 : 48} height="20.5" rx="10.3" fill="#222934"/>}
    <Optic x={18.5} y={40} large/><Optic x={40.7} y={40}/>
    {pro && (generation === 7 ? <g><circle cx="67" cy="40" r="9" fill="#1e252e"/><Optic x={67} y={40}/></g>
      : <rect x="56" y="34" width="12" height="12" rx="2" fill="#344354" stroke="#798793" strokeWidth="1"/>)}
    <circle cx={w-15} cy={pro && generation === 8 ? 35 : 40} r="3.4" fill="#f3e7c7" stroke="#aaa190" strokeWidth=".6"/>
    {pro && generation === 8 && <circle cx={w-15} cy="46" r="2.8" fill="#63717b"/>}
  </>;
}

function Profile({id, finish, generation}: {id:string; finish:PixelFinish; generation:number}) {
  return <g transform="translate(78 24) rotate(-12 16 87)">
    <path d="m5 7 28-5q6-.7 6 6v160q0 6-5 8l-24 6q-8 2-8-7V15q0-6 3-8Z" fill={finish.edge} stroke="#5d616a" strokeWidth="1.3"/>
    <path d="m5 10 24-4q4-.7 4 4v158q0 6-4 7l-21 4q-3 .8-3-4Z" fill="#26313d"/>
    <path d="m8 13 21-4 .2 66L8 102Z" fill={finish.shade}/>
    <path d="m7.7 111 22-29v46l-22 26Z" fill={finish.shell}/>
    <path d="m33 9 2 155" fill="none" stroke="#e1e3e3" strokeWidth="1"/>
    <path d={generation < 6 ? 'm39 12 4 1v25l-4 2z' : 'm39 28 5 1v23l-5 1z'} fill={`url(#${id}-metal)`} stroke="#68727b" strokeWidth="1"/>
    <path d="M37 67v11m0 7v19" stroke="#68727a" strokeWidth="1.4" strokeLinecap="round"/>
  </g>;
}

export function PixelDrawing({model}: {model:string}) {
  const id = `pixel-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const name = model.toLowerCase();
  const match = /pixel\s*(\d+)(a)?(?:\s+(pro))?/.exec(name);
  const key = match ? match[1] + (match[2] || match[3] || '') : '9';
  const finish = finishes[key] || finishes['9'];
  const generation = Number(match?.[1] || 9), pro = Boolean(match?.[3]);
  const w = pro && generation < 9 ? 106 : 100;
  const h = pro && generation < 9 ? 190 : generation <= 5 ? 172 : 183;
  const radius = generation <= 5 ? 14 : generation < 8 ? 11 : 17;
  return <>
    <defs>
      <linearGradient id={`${id}-rear`} x1="0%" y1="0%" x2="95%" y2="100%"><stop stopColor={finish.shell}/><stop offset="1" stopColor={finish.shade}/></linearGradient>
      <linearGradient id={`${id}-metal`} x1="0%" y1="0%" x2="14%" y2="100%"><stop stopColor={finish.edge}/><stop offset=".35" stopColor={finish.shell}/><stop offset=".78" stopColor={finish.edge}/><stop offset="1" stopColor="#929398"/></linearGradient>
    </defs>
    <Profile id={id} generation={generation} finish={finish}/>
    <g transform={`translate(122 ${(213-h)/2}) rotate(7 ${w/2} ${h/2})`}>
      <rect x="2.4" y="1" width={w} height={h+1} rx={radius} fill={finish.edge} stroke="#62646d" strokeWidth="1.5"/>
      <rect width={w} height={h} rx={radius} fill={`url(#${id}-rear)`} stroke="#74767e" strokeWidth="1.3"/>
      <rect x="1.7" y="1.7" width={w-3.4} height={h-3.4} rx={radius-1.5} fill="none" stroke="#fff" opacity=".46" strokeWidth="1.05"/>
      {finish.top && <path d={`M2 25v-${24-radius}q0-${radius} ${radius}-${radius}h${w-4-2*radius}q${radius} 0 ${radius} ${radius}V26Z`} fill={finish.top}/>}
      <SignatureBar id={id} generation={generation} pro={pro} width={w}/>
      <text x={w/2} y={h*.60} fill="#434a52" opacity={key === '4a' ? '.85' : '.46'} fontFamily="Arial,sans-serif" fontSize="16" fontWeight="700" textAnchor="middle">G</text>
      <path d={`M${w+2.25} 66v13m0 8v22`} stroke="#59616b" strokeWidth="1.6" strokeLinecap="round"/>
    </g>
  </>;
}
