export function AmbientBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      style={{
        background:
          "radial-gradient(1200px 700px at 85% -10%, rgba(255,255,255,0.9), transparent 60%), radial-gradient(900px 600px at -10% 40%, rgba(196,206,219,0.55), transparent 65%), linear-gradient(180deg, #eef0f3 0%, #e4e8ed 55%, #dde2e8 100%)",
      }}
    />
  );
}
