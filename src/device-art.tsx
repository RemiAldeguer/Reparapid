import {useId} from 'react';

type Device = {family: string; model: string};
export function PhoneArt({device, label, className = ''}: {device: Device; label?: string; className?: string}) {
  const id = useId().replace(/:/g, ''), apple = device.family === 'iPhone', pixel = device.family === 'Google Pixel';
  const model = device.model.split('·')[0];
  const home = apple && /\b(?:SE|7|8)\b/i.test(model), island = apple && /(?:15|16|17)|14\s*Pro/i.test(model);
  const appleCameras = home || /\bXR\b/.test(model) ? [[179,40]] : /Pro/.test(model) ? [[179,40],[197,53],[179,66]] : [[179,40],[197,66]];
  const pixelGeneration = Number(/Pixel\s*(\d)/i.exec(model)?.[1]);
  const pixelBar = pixel && pixelGeneration >= 6;
  return <svg className={`rp-console-svg guide-device-art${className ? ` ${className}` : ''}`} width="320" height="220" viewBox="0 0 320 220" aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label} data-guide-device="smartphone" focusable="false">
    <defs><linearGradient id={`${id}-case`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={apple ? '#b9c6d4' : pixel ? '#a4c7c4' : '#899cc1'}/><stop offset="1" stopColor={apple ? '#687f98' : pixel ? '#51818a' : '#4e628f'}/></linearGradient><linearGradient id={`${id}-screen`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#1c3f60"/><stop offset="1" stopColor="#091523"/></linearGradient></defs>
    <ellipse cx="163" cy="202" rx="90" ry="8" fill="#33495c" opacity=".13"/>
    <g transform="rotate(8 200 109)"><rect x="161" y="20" width="91" height="174" rx="15" fill={`url(#${id}-case)`} stroke="#4d667e" strokeWidth="1.7"/>{pixelBar ? <><rect x="161" y="43" width="91" height="26" fill="#536978"/><rect x="169" y="47" width="65" height="18" rx="9" fill="#162a3b"/>{(/Pro/.test(model) ? [180,199,218] : [180,199]).map(x=><circle key={x} cx={x} cy="56" r="6" fill="#0b1725" stroke="#71899c"/>)}<circle cx="241" cy="56" r="3" fill="#e7e2cf"/></> : <><rect x="168" y="28" width={apple ? 40 : 26} height={apple ? 43 : 65} rx="9" fill={apple ? '#9aacbd' : '#627797'}/>{(apple ? appleCameras : pixel ? pixelGeneration === 4 ? [[179,40]] : [[179,40],[197,60]] : /Flip/i.test(model) ? [[181,40],[181,62]] : [[181,40],[181,62],[181,84]]).map(([x,y])=><g key={y}><circle cx={x} cy={y} r="7" fill="#182a3a" stroke="#bdccd8" strokeWidth="1.4"/><circle cx={x} cy={y} r="3" fill="#416279"/></g>)}<circle cx={apple ? 197 : 210} cy={apple ? 34 : 41} r="3" fill="#e4e5d7"/></>}<path d="M199 119h13m-6-6v13" stroke="#fff" strokeOpacity=".16" strokeWidth="3" strokeLinecap="round"/></g>
    <g transform="rotate(-8 119 113)"><rect x="77" y="20" width="96" height="180" rx="17" fill="#2b3b4a" stroke="#9caebe" strokeWidth="2"/><rect x="82" y={home ? 40 : 25} width="86" height={home ? 138 : 170} rx={home ? 2 : 12} fill={`url(#${id}-screen)`}/><path d="M84 142 166 69v89l-48 35H84z" fill="#42748a" opacity=".45"/><path d="M85 66 163 29v24L85 127z" fill="#699eaa" opacity=".22"/>{home ? <><path d="M112 30h24" stroke="#748697" strokeWidth="3" strokeLinecap="round"/><circle cx="125" cy="189" r="7" fill="#142536" stroke="#7b8da1"/></> : island ? <rect x="112" y="30" width="29" height="8" rx="4" fill="#08121e"/> : apple ? <path d="M104 25h43v8q0 7-7 7h-29q-7 0-7-7z" fill="#1c2c3a"/> : <circle cx="125" cy="31" r="3" fill="#091523"/>}<path d="M80 47v21m0 8v15m91-30v24" stroke="#adbdca" strokeWidth="2" strokeLinecap="round"/>{!home && <path d="M114 189h23" stroke="#dde7ed" strokeWidth="2.5" strokeLinecap="round"/>}</g>
  </svg>;
}
function ControllerStick({x, y, id, accent = '#51555a', metal = false, small = false}: {x: number; y: number; id: string; accent?: string; metal?: boolean; small?: boolean}) {
  return <g transform={`translate(${x} ${y})${small ? ' scale(.8)' : ''}`}>
    <circle r="19" fill="#15171a" stroke="#090a0c" strokeWidth="1.2"/>
    <circle r="16.7" fill="none" stroke={metal ? '#b1b5b8' : accent} strokeWidth="2.6"/>
    <circle cy="-1.6" r="14.7" fill={`url(#${id}-stick)`} stroke="#17191c" strokeWidth="1.2"/>
    <circle cy="-2" r="11.5" fill="#24272b" stroke="#41454a" strokeWidth=".9"/>
    <path d="M-10-10a14 14 0 0 1 19 0" fill="none" stroke="#7d8187" strokeOpacity=".45" strokeWidth="1.1"/>
    <path d="M-9 6q9 5 18 0" fill="none" stroke="#101215" strokeWidth="1.2"/>
  </g>;
}

function ControllerDpad({x, y, segmented = false, dish = false, metal = false}: {x: number; y: number; segmented?: boolean; dish?: boolean; metal?: boolean}) {
  const fill = metal ? '#9a9da0' : '#24272b', edge = metal ? '#d2d4d5' : '#55595e';
  return <g transform={`translate(${x} ${y})`}>
    {dish && <><path d="m0-22 16 6 6 16-6 16-16 6-16-6-6-16 6-16z" fill={metal ? '#a0a4a8' : '#141619'} stroke={edge}/><path d="m0-18 13 5 5 13-5 13-13 5-13-5-5-13 5-13z" fill={metal ? '#72767b' : '#2c2f34'}/></>}
    {segmented ? [0,90,180,270].map(angle => <g key={angle} transform={`rotate(${angle})`}><path d="M-5-18H5v10L0-4-5-8z" fill={fill} stroke={edge} strokeWidth=".9"/><path d="m-2-12 2-3 2 3" fill="none" stroke="#91969b" strokeWidth=".9"/></g>) : <><path d="M-6-17H6v11h11V6H6v11H-6V6h-11V-6h11z" fill={fill} stroke={edge} strokeWidth="1.1" strokeLinejoin="round"/><path d="M-4-14H4M-14-4v8" stroke="#85898e" strokeOpacity=".45"/><circle r="3" fill={metal ? '#73777c' : '#1c1e22'}/></>}
  </g>;
}

function PlayStationButtons({x, y, classic = false}: {x: number; y: number; classic?: boolean}) {
  return <g transform={`translate(${x} ${y})`} fill="none" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
    {[[-16,0],[0,-16],[16,0],[0,16]].map(([cx,cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="9.3" fill={classic ? '#25282e' : '#e5e7e9'} stroke={classic ? '#51555e' : '#bfc3c8'} strokeWidth="1"/>)}
    <path d="m0-21 4.5 8h-9z" stroke={classic ? '#71b7ab' : '#7b838c'}/>
    <circle cx="16" r="4.5" stroke={classic ? '#d68d95' : '#7b838c'}/>
    <path d="m-3.5 12.5 7 7m0-7-7 7" stroke={classic ? '#8db7d2' : '#7b838c'}/>
    <rect x="-20" y="-4" width="8" height="8" rx=".4" stroke={classic ? '#c29cbe' : '#7b838c'}/>
  </g>;
}

function LetterButtons({x, y, nintendo = false, elite = false, small = false}: {x: number; y: number; nintendo?: boolean; elite?: boolean; small?: boolean}) {
  const buttons = nintendo ? [['X',0,-16],['A',16,0],['B',0,16],['Y',-16,0]] as const : [['Y',0,-16],['B',16,0],['A',0,16],['X',-16,0]] as const;
  const colors: Record<string,string> = {Y:'#e8c86f', B:'#e27d77', A:'#95bc82', X:'#7eaed5'};
  return <g transform={`translate(${x} ${y})${small ? ' scale(.77)' : ''}`}>
    {buttons.map(([letter,cx,cy]) => <g key={letter}><circle cx={cx} cy={cy} r="9" fill="#1d2024" stroke="#565a60" strokeWidth="1"/><path d={`M${cx-5} ${cy-5}q5-4 10 0`} fill="none" stroke="#fff" strokeOpacity=".13"/><text x={cx} y={cy+.5} fill={nintendo || elite ? '#d4d7db' : colors[letter]} textAnchor="middle" dominantBaseline="central" fontFamily="Arial, sans-serif" fontSize="9" fontWeight="600">{letter}</text></g>)}
  </g>;
}

function PlayStationMark({x, y}: {x: number; y: number}) {
  return <g transform={`translate(${x} ${y})`} fill="#a8aeb6"><path d="M-2-7v13l3 1V-3c4 1 4 5 1 5v3c8 2 9-10-4-12Z"/><path d="M-4 2c-8 2-8 5-1 6V5c-3-1-2-2 1-3Zm6 5v2c9-1 12-5 4-6v2c4 0 3 1-4 2Z"/></g>;
}

function JoyConPair({id, modern}: {id: string; modern: boolean}) {
  const left = modern ? '#69c5ed' : '#12b8d2', right = modern ? '#ed795e' : '#fa554d';
  return <g transform="translate(0 -1)">
    <g transform="rotate(-8 117 111)">
      <path d="M114 27h31v164h-31c-17 0-28-12-28-29V56c0-17 11-29 28-29Z" fill="#111316"/>
      <path d="M114 25h28v164h-28c-16 0-27-12-27-29V54c0-17 11-29 27-29Z" fill={`url(#${id}-${modern ? 'dark' : 'blue'})`} stroke={modern ? '#4a4e52' : '#058aa6'} strokeWidth="1.1"/>
      <path d="M113 28h23" stroke="#fff" strokeOpacity={modern ? '.16' : '.4'} strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="142" y="34" width={modern ? 6 : 5} height="147" rx="2" fill={modern ? left : '#3b3e43'}/>
      <path d="M145 42v27m0 76v26" stroke={modern ? '#318eaf' : '#777c82'} strokeWidth="2"/>
      {[81,132].map(y => <rect key={y} x="143" y={y} width="5" height="12" rx="1" fill="#24272b"/>)}
      {[103,110,117,124].map(y => <rect key={y} x="144" y={y} width="2" height="3" rx=".4" fill={y===103 ? '#a6c76d' : '#626854'}/>)}
      <path d="M129 43h8" stroke={modern ? '#d9dde1' : '#2b343a'} strokeWidth="2.3" strokeLinecap="round"/>
      <ControllerStick x={115} y={77} id={id} accent={modern ? left : '#263f48'} small/>
      {[[-12,0],[0,-12],[12,0],[0,12]].map(([x,y],index) => <g key={index} transform={`translate(${115+x} ${129+y}) rotate(${index===0 ? -90 : index===1 ? 0 : index===2 ? 90 : 180})`}><circle r="6.4" fill="#202529" stroke="#4c565d" strokeWidth=".7"/><path d="m-2.2 1.4 2.2-3 2.2 3z" fill="#bac0c5"/></g>)}
      <rect x="110" y="164" width="10" height="10" rx="2" fill="#242a2f" stroke="#596369" strokeWidth=".9"/><circle cx="115" cy="169" r="2.6" fill="#424b52"/>
    </g>
    <g transform="rotate(8 203 111)">
      <path d="M178 27h28c18 0 29 12 29 29v106c0 17-11 29-29 29h-28Z" fill="#111316"/>
      <path d="M178 25h27c17 0 28 12 28 29v106c0 17-11 29-28 29h-27Z" fill={`url(#${id}-${modern ? 'dark' : 'red'})`} stroke={modern ? '#4a4e52' : '#be3735'} strokeWidth="1.1"/>
      <path d="M185 28h20" stroke="#fff" strokeOpacity={modern ? '.16' : '.4'} strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="172" y="34" width={modern ? 6 : 5} height="147" rx="2" fill={modern ? right : '#3b3e43'}/>
      <path d="M175 42v27m0 76v26" stroke={modern ? '#b75040' : '#777c82'} strokeWidth="2"/>
      {[81,132].map(y => <rect key={y} x="172" y={y} width="5" height="12" rx="1" fill="#24272b"/>)}
      <path d="M184 43h8m-4-4v8" stroke={modern ? '#d9dde1' : '#2b343a'} strokeWidth="2.2" strokeLinecap="round"/>
      <LetterButtons x={205} y={78} nintendo small/>
      <ControllerStick x={205} y={133} id={id} accent={modern ? right : '#613b3a'} small/>
      <circle cx="205" cy={modern ? 164 : 171} r="6.5" fill="#24292e" stroke="#727980" strokeWidth="1"/><path d={`m201 ${modern ? 164 : 171} 4-3 4 3v4h-8z`} fill="#bfc6cd"/>
      {modern && <><circle cx="205" cy="181" r="5.1" fill="#252a2f" stroke="#747b82" strokeWidth=".8"/><text x="205" y="183.8" fill="#d3d8dc" textAnchor="middle" fontSize="7" fontFamily="Arial, sans-serif" fontWeight="600">C</text></>}
    </g>
  </g>;
}

export function ControllerArt({device, label, className = ''}: {device: Device; label?: string; className?: string}) {
  const id = `controller-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const name = device.model.toLowerCase(), joy = /joy.con/.test(name), joy2 = joy && /joy.con\s*2/.test(name);
  const sony = device.family === 'PlayStation', ds4 = /dualshock/.test(name), edge = /dualsense.*edge/.test(name);
  const nintendo = !joy && (device.family === 'Nintendo' || /switch/.test(name)), pro2 = nintendo && /switch\s*2/.test(name);
  const elite = /elite/.test(name), xboxOne = /xbox\s*one/.test(name), generic = /autre accessoire/i.test(name);
  const psBody = 'M80 53C65 51 53 60 47 79L25 158C19 180 29 196 44 193C60 190 69 168 84 146L109 166H211L236 146C251 168 260 190 276 193C291 196 301 180 295 158L273 79C267 60 255 51 240 53C211 57 109 57 80 53Z';
  const xboxBody = 'M84 55C67 50 53 62 47 81L27 151C20 175 28 193 44 190C60 188 72 163 88 146C111 174 209 174 232 146C248 163 260 188 276 190C292 193 300 175 293 151L273 81C267 62 253 50 236 55C209 61 111 61 84 55Z';
  const proBody = 'M85 55C67 51 54 62 48 81L28 151C21 175 28 191 43 190C60 188 73 165 88 145C109 174 211 174 232 145C247 165 260 188 277 190C292 191 299 175 292 151L272 81C266 62 253 51 235 55C207 60 113 60 85 55Z';
  return <svg className={`rp-console-svg guide-device-art${className ? ` ${className}` : ''}`} width="320" height="220" viewBox="0 0 320 220" aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label} data-guide-device="console" focusable="false">
    <defs>
      <linearGradient id={`${id}-light`} x1="0" y1="0" x2=".5" y2="1"><stop stopColor="#fbfcfd"/><stop offset=".6" stopColor="#e5e7ea"/><stop offset="1" stopColor="#c7ccd2"/></linearGradient>
      <linearGradient id={`${id}-dark`} x1=".2" y1="0" x2=".8" y2="1"><stop stopColor="#41454b"/><stop offset=".5" stopColor="#2c3035"/><stop offset="1" stopColor="#1a1d21"/></linearGradient>
      <linearGradient id={`${id}-stick`} x1="0" y1="0" x2=".4" y2="1"><stop stopColor="#54585e"/><stop offset=".5" stopColor="#30343a"/><stop offset="1" stopColor="#16191d"/></linearGradient>
      <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#31cee0"/><stop offset=".6" stopColor="#06b5d2"/><stop offset="1" stopColor="#0897b5"/></linearGradient>
      <linearGradient id={`${id}-red`} x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#ff7366"/><stop offset=".6" stopColor="#f6534c"/><stop offset="1" stopColor="#d73f3e"/></linearGradient>
      <pattern id={`${id}-grip`} width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#8b9097" opacity=".26"/></pattern>
    </defs>
    <ellipse cx="160" cy="204" rx={joy ? 77 : 115} ry="5.5" fill="#17212d" opacity=".12"/>
    {joy ? <JoyConPair id={id} modern={joy2}/> : sony ? <g transform="rotate(-3 160 120)">
      <path d="M61 61V51q14-7 35-2v12m128 0V49q21-5 35 2v10" fill="#25282e" stroke="#555b64" strokeWidth="1.1"/>
      <path d={ds4 ? 'M85 56C65 52 50 63 44 85L26 154C20 179 28 194 43 190C59 186 70 163 85 145L111 166H209L235 145C250 163 261 186 277 190C292 194 300 179 294 154L276 85C270 63 255 52 235 56Z' : psBody} fill={`url(#${id}-${ds4 ? 'dark' : 'light'})`} stroke={ds4 ? '#15181d' : '#939ca7'} strokeWidth="1.4"/>
      <path d="M72 59Q83 56 99 60M221 60q16-4 27-1" fill="none" stroke="#fff" strokeOpacity={ds4 ? '.15' : '.8'} strokeWidth="1.6" strokeLinecap="round"/>
      {!ds4 && <><path d="M108 101q11 13 24 12h56q13 1 24-12l18 30 38 55q-14-3-33-40l-24 20H109l-24-20q-19 37-33 40l38-55Z" fill={edge ? '#111318' : '#25282d'} stroke="#16191d" strokeWidth=".8"/><path d="M118 66 112 94m90-28 6 28" stroke="#7caee1" strokeWidth="2" strokeLinecap="round"/></>}
      <path d="M126 59h68q8 0 8 8l-3 34q-1 6-8 6h-62q-7 0-8-6l-3-34q0-8 8-8Z" fill={ds4 || edge ? '#23262c' : '#e8ebee'} stroke={ds4 ? '#111419' : '#a9b0b9'} strokeWidth="1.2"/>
      <path d="M130 63h60" stroke="#fff" strokeOpacity={ds4 || edge ? '.16' : '.75'} strokeWidth="1.1" strokeLinecap="round"/>
      {ds4 && <path d="M128 62h64" stroke="#6d9cd0" strokeWidth="1.5" strokeLinecap="round"/>}
      <ControllerDpad x={80} y={91} segmented/>
      <PlayStationButtons x={240} y={91} classic={ds4}/>
      <ControllerStick x={111} y={136} id={id} metal={edge}/><ControllerStick x={209} y={136} id={id} metal={edge}/>
      <path d="M108 77v8m104-8v8" stroke={ds4 ? '#a8afb9' : '#8b949f'} strokeWidth="2.4" strokeLinecap="round"/>
      {[[-6,-2],[0,-2],[6,-2],[-3,3],[3,3]].map(([x,y]) => <circle key={`${x}-${y}`} cx={160+x} cy={117+y} r="1.1" fill={ds4 ? '#161a20' : '#8b949e'}/>)}
      <PlayStationMark x={160} y={140}/>
      {!ds4 && <><rect x="155" y="156" width="10" height="3" rx="1.5" fill="#a4aab2"/><path d="M158 155h4" stroke="#e9b56b" strokeWidth="1.1"/></>}
      {edge && <><path d="m111 157 6 8 6-4-5-8m91 4-6 8-6-4 5-8" fill="#545a63" stroke="#a8afb8" strokeWidth=".8"/><path d="M116 174q44 10 88 0" fill="none" stroke="#5d646e" strokeWidth=".7"/></>}
      <path d="M37 165q-3 17 7 18m239-18q3 17-7 18" fill="none" stroke={ds4 ? '#4b5057' : '#f7f9fa'} strokeWidth="2" strokeLinecap="round"/>
    </g> : nintendo ? <g transform="rotate(-3 160 120)">
      <path d="M63 63V54q15-9 36-4v12m122 0V50q21-5 36 4v9" fill="#1c1f23" stroke="#646b72" strokeWidth="1.1"/>
      <path d={proBody} fill={`url(#${id}-dark)`} stroke="#15191e" strokeWidth="1.5"/>
      {pro2 ? <><path d="M48 82q-6 37-20 69-7 28 15 36 13-3 39-41l-11-40Z" fill={`url(#${id}-light)`} stroke="#9aa1a8" strokeWidth=".8"/><path d="M272 82q6 37 20 69 7 28-15 36-13-3-39-41l11-40Z" fill={`url(#${id}-light)`} stroke="#9aa1a8" strokeWidth=".8"/></> : <><path d="M47 89q13 29 35 53l-36 43q-11 1-14-11Z" fill="#42484e" opacity=".58"/><path d="M273 89q-13 29-35 53l36 43q11 1 14-11Z" fill="#42484e" opacity=".58"/></>}
      <path d="M92 60q68 11 136 0" fill="none" stroke="#6c747c" strokeOpacity=".65" strokeWidth="1"/>
      <ControllerStick x={82} y={92} id={id}/><ControllerStick x={205} y={139} id={id}/>
      <ControllerDpad x={123} y={136}/><LetterButtons x={242} y={92} nintendo/>
      <path d="M132 83h8m41-4v8m-4-4h8" stroke="#d5d9de" strokeWidth="2.1" strokeLinecap="round"/>
      <rect x="130" y="110" width="9" height="9" rx="1.8" fill="#1c2025" stroke="#69727b" strokeWidth=".8"/><circle cx="134.5" cy="114.5" r="2" fill="#69727b"/>
      <circle cx="185" cy="114" r="6" fill="#252b31" stroke="#7f8994" strokeWidth="1"/><path d="m181 114 4-3 4 3v3h-8z" fill="#d2d8de"/>
      <path d="M157 85h-5v16h5m6-16h5v16h-5" fill="none" stroke="#b6bec6" strokeWidth="1.3"/><circle cx="155" cy="90" r="1.7" fill="#b6bec6"/><circle cx="165" cy="96" r="1.7" fill="#b6bec6"/>
      {pro2 && <><circle cx="160" cy="123" r="6.3" fill="#20252b" stroke="#8a929b" strokeWidth=".9"/><text x="160" y="126" fill="#e2e6e9" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="8" fontWeight="600">C</text></>}
      {[0,1,2,3].map(i => <rect key={i} x={150+i*6} y="154" width="3" height="2" rx=".5" fill={i===0 ? '#b7c989' : '#5d6655'}/>)}
    </g> : <g transform="rotate(-3 160 120)">
      <path d="M61 65V55q16-9 38-3v12m122 0V52q22-6 38 3v10" fill="#1b1e22" stroke="#50565f" strokeWidth="1.2"/>
      <path d={xboxBody} fill={`url(#${id}-dark)`} stroke="#14171c" strokeWidth="1.5"/>
      <path d="M69 62q17-4 28 2m126 0q11-6 28-2" fill="none" stroke="#7b838d" strokeOpacity=".6" strokeWidth="1.1" strokeLinecap="round"/>
      <path d="M46 86q7 35 38 57l-35 42q-10 5-17-10Z" fill={elite ? '#171a1e' : '#32363d'}/><path d="M274 86q-7 35-38 57l35 42q10 5 17-10Z" fill={elite ? '#171a1e' : '#32363d'}/>
      {elite && <><path d="M46 86q7 35 38 57l-35 42q-10 5-17-10Z" fill={`url(#${id}-grip)`}/><path d="M274 86q-7 35-38 57l35 42q10 5 17-10Z" fill={`url(#${id}-grip)`}/></>}
      <ControllerStick x={82} y={92} id={id} metal={elite}/><ControllerStick x={205} y={139} id={id} metal={elite}/>
      <ControllerDpad x={122} y={138} dish={!xboxOne} metal={elite}/><LetterButtons x={241} y={92} elite={elite || generic}/>
      {!generic && <g transform="translate(160 76)"><circle r="9" fill="#1a1e23" stroke="#626b77" strokeWidth="1"/><circle r="6.2" fill="#e0e5e8"/><path d="M-4.3-4.7Q0-3.7 4.3 4.7M4.3-4.7Q0-3.7-4.3 4.7" fill="none" stroke="#2b3036" strokeWidth="2.1" strokeLinecap="round"/></g>}
      <circle cx="139" cy="106" r="5.5" fill="#23282e" stroke="#646d77" strokeWidth=".8"/><rect x="135" y="103" width="5" height="4" fill="none" stroke="#c6cdd5" strokeWidth=".8"/><path d="M138 102h4v4" fill="none" stroke="#c6cdd5" strokeWidth=".8"/>
      <circle cx="181" cy="106" r="5.5" fill="#23282e" stroke="#646d77" strokeWidth=".8"/><path d="M178 104h6m-6 2h6m-6 2h6" stroke="#c6cdd5" strokeWidth=".8"/>
      {!xboxOne && !elite && <><rect x="154" y="120" width="12" height="8" rx="3" fill="#22272d" stroke="#5d6874" strokeWidth=".8"/><path d="M158 123h4m-2-2v4" stroke="#b8c2cd" strokeWidth=".8"/></>}
      {elite && <><circle cx="160" cy="120" r="4" fill="#3e454e" stroke="#9ba5af" strokeWidth=".8"/>{[0,1,2].map(i => <circle key={i} cx={155+i*5} cy="130" r="1.1" fill={i===0 ? '#e2e7eb' : '#646f7b'}/>)}</>}
      <path d="M107 154q53 10 106 0" fill="none" stroke="#737b87" strokeOpacity=".4" strokeWidth=".8"/>
    </g>}
  </svg>;
}
