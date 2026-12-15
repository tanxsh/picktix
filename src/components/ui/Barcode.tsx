interface BarcodeProps {
  code: string;
  className?: string;
}

export default function Barcode({ code, className = "" }: BarcodeProps) {
  const bars: React.JSX.Element[] = [];
  let x = 0;
  for (const ch of code) {
    const width = (ch.charCodeAt(0) % 3) + 1;
    bars.push(<rect key={`${x}-${ch}`} x={x} y={0} width={width} height={36} />);
    x += width + 2;
  }
  if (bars.length === 0) return null;
  return (
    <svg
      viewBox={`0 0 ${Math.max(x, 1)} 36`}
      className={className}
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      preserveAspectRatio="none"
    >
      {bars}
    </svg>
  );
}
