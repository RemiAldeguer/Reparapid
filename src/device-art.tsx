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

export {ControllerArt} from './controller-art';
