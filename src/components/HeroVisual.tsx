/** Original SVG artwork (no stock photos): isometric server rack + neural network + hosting dashboard. */
export default function HeroVisual() {
  const nodes = [[40, 70], [40, 150], [40, 230], [130, 40], [130, 120], [130, 200], [130, 270], [220, 90], [220, 180], [220, 250]];
  const links: [number, number][] = [[0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 7], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [0, 5], [2, 4]];
  const unit = (y: number, k: number) => (<g key={k} transform={`translate(0 ${y})`}>
    <polygon points="0,20 90,0 180,20 90,40" fill="url(#top)" /><polygon points="0,20 90,40 90,78 0,58" fill="url(#left)" /><polygon points="180,20 90,40 90,78 180,58" fill="url(#right)" />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={12 + i * 18} y={44 - i * 3.2} width="11" height="3.5" rx="1.5" fill="#0b1226" transform={`skewY(${18})`} opacity=".8" />)}
    <circle cx="150" cy="38" r="2.4" fill="#34d399" /><circle cx="160" cy="34" r="2.4" fill="#22d3ee" /></g>);
  return (
    <svg viewBox="0 0 520 470" role="img" aria-label="Illustration of AI neural network connected to cloud hosting servers and a hosting dashboard" className="h-auto w-full">
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#6d5dfc" stopOpacity=".55" /><stop offset="1" stopColor="#6d5dfc" stopOpacity="0" /></radialGradient>
        <linearGradient id="top" x1="0" x2="1"><stop offset="0" stopColor="#8b7dff" /><stop offset="1" stopColor="#22d3ee" /></linearGradient>
        <linearGradient id="left" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a3470" /><stop offset="1" stopColor="#141b3f" /></linearGradient>
        <linearGradient id="right" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2a5e" /><stop offset="1" stopColor="#0c1330" /></linearGradient>
        <linearGradient id="bar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#6d5dfc" /><stop offset="1" stopColor="#14b8d4" /></linearGradient>
        <linearGradient id="link" x1="0" x2="1"><stop offset="0" stopColor="#6d5dfc" /><stop offset="1" stopColor="#14b8d4" /></linearGradient>
      </defs>
      <ellipse cx="270" cy="230" rx="250" ry="200" fill="url(#glow)" />
      {/* neural network */}
      <g transform="translate(0 30)" opacity=".95">
        {links.map(([a, b], i) => <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="url(#link)" strokeOpacity=".55" strokeWidth="1.2" />)}
        {nodes.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="11" fill="#0b1226" stroke="url(#link)" strokeWidth="1.6" /><circle cx={x} cy={y} r="4" fill={i % 3 === 0 ? '#22d3ee' : '#8b7dff'} /></g>)}
      </g>
      {/* data flow */}
      <path d="M235 190 C 290 190, 290 215, 335 215" stroke="url(#link)" strokeWidth="2" fill="none" strokeDasharray="4 6" />
      <path d="M235 270 C 290 270, 290 255, 335 255" stroke="url(#link)" strokeWidth="2" fill="none" strokeDasharray="4 6" />
      {/* server rack */}
      <g transform="translate(320 120)">{[0, 60, 120, 180].map((y, k) => unit(y, k))}</g>
      {/* dashboard window */}
      <g transform="translate(70 335)"><rect width="250" height="120" rx="12" fill="#0b1226" stroke="#ffffff22" /><rect width="250" height="24" rx="12" fill="#ffffff10" />
        <circle cx="16" cy="12" r="3.5" fill="#f87171" /><circle cx="28" cy="12" r="3.5" fill="#fbbf24" /><circle cx="40" cy="12" r="3.5" fill="#34d399" />
        <text x="64" y="16" fill="#ffffff80" fontSize="9" fontFamily="sans-serif">hosting dashboard · uptime · domains</text>
        {[18, 34, 26, 48, 38, 60, 52, 70].map((h, i) => <rect key={i} x={18 + i * 22} y={108 - h} width="12" height={h} rx="3" fill="url(#bar)" opacity=".9" />)}
        <polyline points="18,70 52,60 84,66 118,46 152,52 186,34 228,30" fill="none" stroke="#34d399" strokeWidth="1.6" /></g>
      <text x="360" y="410" fill="#ffffff90" fontSize="11" fontFamily="sans-serif">Cloud hosting · Domains</text>
      <text x="40" y="22" fill="#ffffff90" fontSize="11" fontFamily="sans-serif">Artificial Intelligence</text>
    </svg>);
}
