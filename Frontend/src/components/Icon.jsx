// Drawn with one round line, like the muggus.
const LINES = {
  play: "M8.5 5.5v13l10-6.5z",
  pause: "M9 6v12M15 6v12",
  next: "M6 6.5v11l8.5-5.5zM18 6v12",
  previous: "M18 6.5v11L9.5 12zM6 6v12",
  shuffle:
    "M4 7h3c2 0 3 1.2 4 3l2 4c1 1.8 2 3 4 3h3M4 17h3c1.3 0 2.2-.5 3-1.4M14 8.4c.8-.9 1.7-1.4 3-1.4h3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5",
  repeat: "M17 3.5l3 3-3 3M20 6.5H8a4 4 0 0 0-4 4v1M7 20.5l-3-3 3-3M4 17.5h12a4 4 0 0 0 4-4v-1",
  heart: "M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z",
  volume: "M4.5 9.5v5H8l4.5 4v-13L8 9.5zM16 9a4.3 4.3 0 0 1 0 6M18.6 6.5a7.8 7.8 0 0 1 0 11",
  muted: "M4.5 9.5v5H8l4.5 4v-13L8 9.5zM16.5 9.7l4.6 4.6M21.1 9.7l-4.6 4.6",
  close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  down: "M6 9.5l6 6 6-6",
  up: "M6 14.5l6-6 6 6",
};
const SOLID = ["play", "next", "previous"];

export default function Icon({ name, size = 24, filled = SOLID.includes(name) }) {
  return (
    <svg className={`icon icon-${name}`} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={LINES[name]} fill={filled ? "currentColor" : "none"} />
    </svg>
  );
}
