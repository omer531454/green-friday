/** Original vector scene: layered forest, a light-rail train and a soft lime glow. */
function Pine({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -60 L16 -30 H8 L22 -6 H10 L26 18 H-26 L-10 -6 H-22 L-8 -30 H-16 Z M-3 18 H3 V30 H-3 Z"
      fill={fill}
    />
  );
}

const far = Array.from({ length: 26 }, (_, i) => ({ x: i * 62 + ((i * 37) % 23), s: 0.9 + ((i * 13) % 7) / 10 }));
const near = Array.from({ length: 18 }, (_, i) => ({ x: i * 92 + ((i * 53) % 31), s: 1.5 + ((i * 17) % 9) / 10 }));

export function HeroScene() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(1200px_600px_at_75%_10%,rgba(163,230,53,0.20),transparent_60%),radial-gradient(900px_500px_at_10%_30%,rgba(34,197,94,0.15),transparent_60%),linear-gradient(180deg,#04140b_0%,#0b2a1a_55%,#0f3320_100%)]" />
      <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      <div className="absolute right-[8%] top-[14%] h-56 w-56 animate-float rounded-full bg-lime-glow/20 blur-3xl" />

      <svg className="absolute bottom-0 left-0 h-[55%] w-full" viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="hill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#11391f" />
            <stop offset="1" stopColor="#04140b" />
          </linearGradient>
          <linearGradient id="train" x1="0" x2="1">
            <stop offset="0" stopColor="#f8fafc" />
            <stop offset="1" stopColor="#d9f99d" />
          </linearGradient>
        </defs>
        <g opacity=".45">
          {far.map((t, i) => (
            <Pine key={i} x={t.x} y={300} s={t.s} fill="#1f5133" />
          ))}
        </g>
        <path d="M0 330 C300 290 520 350 800 320 S1300 290 1600 330 V500 H0 Z" fill="url(#hill)" />
        {/* rail */}
        <rect x="0" y="372" width="1600" height="3" fill="#a3e635" opacity=".35" />
        <rect x="0" y="380" width="1600" height="1" fill="#ffffff" opacity=".12" />
        <g className="animate-drive" style={{ transformBox: "fill-box" }}>
          <g transform="translate(0 322)">
            <rect x="0" y="0" width="420" height="48" rx="18" fill="url(#train)" />
            <rect x="0" y="30" width="420" height="5" fill="#166534" />
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={26 + i * 42} y="10" width="30" height="14" rx="4" fill="#0b2a1a" opacity=".85" />
            ))}
            <path d="M400 6 Q432 24 404 44 Z" fill="#0b2a1a" opacity=".7" />
            <circle cx="410" cy="38" r="3" fill="#a3e635" />
          </g>
        </g>
        <g>
          {near.map((t, i) => (
            <Pine key={i} x={t.x} y={455} s={t.s} fill="#04140b" />
          ))}
        </g>
        <rect x="0" y="470" width="1600" height="30" fill="#04140b" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-forest-950" />
    </div>
  );
}
