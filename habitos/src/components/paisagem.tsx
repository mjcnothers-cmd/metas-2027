/** Paisagem noturna original: nuvens, colinas, árvores e aves. */
export function Paisagem() {
  return (
    <svg viewBox="0 0 393 150" className="block w-full" aria-hidden>
      <defs>
        <linearGradient id="nuvem" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#262626" /><stop offset="1" stopColor="#1b1b1b" /></linearGradient>
        <linearGradient id="longe" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#2b2b2b" /><stop offset="1" stopColor="#222222" /></linearGradient>
        <linearGradient id="perto" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#323232" /><stop offset="1" stopColor="#282828" /></linearGradient>
      </defs>
      <g fill="url(#nuvem)">
        <path d="M10 104a34 34 0 0 1 2-56 36 36 0 0 1 62-8 32 32 0 0 1 48 20c8 9 12 26 8 44Z" />
        <path d="M198 112c-4-20 0-40 8-52a27 27 0 0 1 46-18 24 24 0 0 1 22 30c5 12 4 28-4 40Z" />
        <path d="M296 100c0-22 20-42 42-32 14-16 42-14 55 2v30Z" />
      </g>
      <path fill="url(#longe)" d="M0 76c34-8 66 2 96 24s70 28 110 20 86-30 120-36c26-5 48-2 67 2v64H0Z" />
      <Arvore x={40} y={88} e={0.85} opaca={0.72} />
      <Arvore x={277} y={113} e={0.68} opaca={0.72} />
      <Arvore x={345} y={104} e={1.25} opaca={1} />
      <path fill="url(#perto)" d="M0 106c44-14 92-14 138 0s84 20 128 18 84-12 127-16v42H0Z" />
      <g>
        <path fill="#f5d8ae" d="M175 70c9-3 16-2 20 1 1-6 4-11 8-14 0 9-3 17-9 20-6 1-13-2-19-7Z" />
        <path fill="#f5d8ae" opacity=".55" d="M148 27c5 1 8 3 9 6 3-2 6-3 10-3-3 5-7 8-11 8-4-2-7-6-8-11Z" />
        <path fill="#f5d8ae" opacity=".16" d="M89 8c4 0 6 1 7 3 1-2 3-3 5-3-1 4-4 6-6 6-3-1-5-3-6-6Z" />
      </g>
    </svg>
  );
}

function Arvore({ x, y, e, opaca }: { x: number; y: number; e: number; opaca: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M0 0v-14" stroke="#1c1c1c" strokeWidth="1.8" />
      <g opacity={opaca}>
        <path fill="#498a74" d="M0-50c6 0 8 5 9 11 6 3 9 8 8 15-1 8-8 13-17 13s-16-5-17-13c-1-7 2-12 8-15 1-6 3-11 9-11Z" />
        <path fill="#6bb49b" d="M-9-28c0-5 4-7 8-7 0 5-3 8-8 7ZM5-20c0-4 2-6 5-7 2 4 0 8-5 7Z" />
      </g>
    </g>
  );
}
