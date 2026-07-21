const DESKTOP_STARS = 70;
const MOBILE_STARS = 30;

function starStyle(index: number) {
  const x = ((index * 47) % 1000) / 10;
  const y = ((index * 83) % 1000) / 10;
  const size = 0.8 + (index % 3) * 0.6;
  const duration = 2.2 + (index % 7) * 0.35;
  const delay = ((index * 13) % 40) / 10;
  return { x, y, size, duration, delay };
}

const stars = Array.from({ length: DESKTOP_STARS }, (_, i) => starStyle(i));

export function Starfield() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      {stars.map((s, i) => (
        <span
          key={i}
          // Stars past the mobile budget are dropped by CSS rather than by a
          // matchMedia listener, which keeps this a zero-JS server component.
          className={i < MOBILE_STARS ? "star" : "star hidden md:block"}
          style={
            {
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              // Only the largest stars get a glow — box-shadow is per-element
              // paint work, and it is invisible on the sub-pixel ones.
              boxShadow:
                s.size > 1.2 ? "0 0 6px 1px rgba(255,255,255,0.25)" : undefined,
              "--star-duration": `${s.duration}s`,
              "--star-delay": `${s.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
