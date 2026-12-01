/** Two overlapping circles: two people side by side ("saathi" = companion). */
export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="16" r="9" fill="var(--moss)" />
      <circle cx="20" cy="16" r="9" fill="var(--lavender-strong)" style={{ mixBlendMode: "multiply" }} />
    </svg>
  );
}
