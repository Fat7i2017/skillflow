type IconProps = { name: string; size?: number; filled?: boolean };

export function Icon({ name, size = 20, filled = false }: IconProps) {
  return (
    <span
      className="material-symbol"
      aria-hidden="true"
      style={{
        fontSize: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 500, 'GRAD' 0, 'opsz' 24`,
      }}
    >
      {name}
    </span>
  );
}
