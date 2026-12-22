const cream = '#f6eeeb', red = '#e0392f', deep = '#8c1d18', ground = '#181818';

/* Two-colour pictures for the dark commitments section, drawn on a 72 px square. */
const pictures = {
  // A stopwatch: the filled quarter is the time already saved.
  speed: <>
    <path d="M6 30h9M3 41h10M8 52h7" stroke={red} strokeWidth="4"/>
    <path d="M36 5h12M42 6v8M61 17l5 5" stroke={cream} strokeWidth="5"/>
    <circle cx="42" cy="41" r="25" fill={ground} stroke={cream} strokeWidth="5"/>
    <path d="M42 41V24a17 17 0 0 1 17 17z" fill={red}/>
    <path d="M42 26v15l9 7" stroke={cream} strokeWidth="4.5"/><circle cx="42" cy="41" r="3.5" fill={cream}/>
  </>,
  // A screwdriver working on a circuit board chip.
  skill: <>
    <path d="M14 33H7M14 43H7M14 53H7M24 63v6M34 63v6M44 63v6M54 43h6M54 53h6" stroke={cream} strokeWidth="4"/>
    <rect x="14" y="27" width="40" height="36" rx="6" fill={ground} stroke={cream} strokeWidth="5"/>
    <g transform="translate(24 53) rotate(45)">
      <path d="M-7-59q0-5 5-5h4q5 0 5 5v21l-3 4v29L2 0h-4l-2-5v-29l-3-4z" fill={ground} stroke={ground} strokeWidth="9"/>
      <path d="M-2.5-33h5v26l1 2L2 0h-4l-1.5-5 1-2z" fill={cream}/><path d="M-4-38h8v5h-8z" fill={cream}/>
      <path d="M-7-59q0-5 5-5h4q5 0 5 5v18q0 3-3 3h-8q-3 0-3-3z" fill={red}/><path d="M-2.6-57v13M2.6-57v13" stroke={deep} strokeWidth="2.6"/>
    </g>
  </>,
  // The shop front, under its striped awning.
  shop: <>
    <path d="M11 34v29h50V34" fill={ground} stroke={cream} strokeWidth="5"/>
    <path d="M12 9h48l7 20.5H5z" fill={cream}/><path d="M12 9h12l-3.5 20.5H5zM36 9h12l3.5 20.5H36z" fill={red}/>
    <path d="M5 29h15.5a7.75 7.75 0 0 1-15.5 0zM36 29h15.5a7.75 7.75 0 0 1-15.5 0z" fill={red}/><path d="M20.5 29H36a7.75 7.75 0 0 1-15.5 0zM51.5 29H67a7.75 7.75 0 0 1-15.5 0z" fill={cream}/>
    <path d="M42 63V45h11v18" fill={red} stroke={cream} strokeWidth="4"/><rect x="19" y="45" width="15" height="10" rx="1.5" fill={deep} stroke={cream} strokeWidth="4"/>
  </>,
};

export function CommitmentIcon({name}: {name: keyof typeof pictures}) {
  return <svg className="rp-commitment-icon" width="72" height="72" viewBox="0 0 72 72" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{pictures[name]}</svg>;
}
