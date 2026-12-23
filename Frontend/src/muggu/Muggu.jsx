import { useEffect, useRef } from "react";
import { useTime } from "../player/audio.js";
import { mugguFor } from "./muggu.js";

const Dots = ({ dots, size }) => dots.map(({ x, y }) => <circle key={`${x} ${y}`} cx={x} cy={y} r={size} />);

// The finished drawing, small, as the picture of a song.
export function MugguTile({ id }) {
  const { width, height, path } = mugguFor(id);
  return (
    <svg className="tile" viewBox={`${-width * 0.09} ${-height * 0.09} ${width * 1.18} ${height * 1.18}`} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

// The drawing that grows with the song: when the song ends, the line is closed.
export function LiveMuggu({ id, part, length }) {
  const { width, height, dots, path } = mugguFor(id);
  const line = useRef(null);
  const chalk = useRef(null);
  const fullLength = useRef(0);

  useEffect(() => {
    fullLength.current = line.current.getTotalLength();
  }, [path]);

  useTime((time, seconds) => {
    const done = seconds ? Math.min(time / seconds, 1) : 0;
    line.current.style.strokeDasharray = `${done} 1`; // draw this share, leave the rest out
    const { x, y } = line.current.getPointAtLength(done * fullLength.current);
    chalk.current.setAttribute("transform", `translate(${x} ${y})`);
  }, path);

  return (
    <svg className="muggu" viewBox={`-2 -2 ${width + 4} ${height + 4}`} aria-hidden="true">
      <path className="muggu-plan" d={path} />
      <Dots dots={dots} size={1.3} />
      <path className="muggu-line" d={path} pathLength="1" ref={line} />
      {part && (
        <path
          className="muggu-part"
          d={path}
          pathLength="1"
          strokeDasharray={`${(part.end - part.start) / length} 1`}
          strokeDashoffset={-part.start / length}
        />
      )}
      <circle className="muggu-chalk" r="2.6" ref={chalk} />
    </svg>
  );
}
