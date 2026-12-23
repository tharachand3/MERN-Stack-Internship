import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { clock } from "../lib/time.js";
import { changePart, hearPartAgain, seek, useTime } from "../player/audio.js";
import { selectPlayer } from "../player/playerSlice.js";
import { braid } from "./muggu.js";

const UNIT = 9; // half the distance between two dots, in pixels
const MARGIN = 2;

const useWidth = () => {
  const box = useRef(null);
  const [width, setWidth] = useState(360);
  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);
  return [box, width];
};

const Row = ({ drawing, name, ...rest }) => (
  <svg className={`braid ${name}`} viewBox={`0 0 ${drawing.width} ${drawing.height}`} aria-hidden="true" {...rest}>
    {name === "braid-plan" && drawing.dots.map(({ x, y }) => <circle key={x} cx={x} cy={y} r="1.9" />)}
    <path d={drawing.path} />
  </svg>
);

// What the timeline shows: the whole song, or the part with a little room around it.
// In a long song ten seconds are a few pixels, too small to set by hand.
const viewOf = (part, length) => {
  if (!part) return { from: 0, to: length || 1 };
  const room = Math.max(5, (part.end - part.start) / 2);
  return { from: Math.max(0, part.start - room), to: Math.min(length, part.end + room) };
};

// One end of the part that repeats. Drag it, or use the arrow keys.
const Handle = ({ end, part, view, setHeld }) => {
  const dispatch = useDispatch();
  const again = () => dispatch(hearPartAgain());

  const hold = () => {
    setHeld(view);
    const held = new AbortController();
    const release = () => {
      held.abort();
      setHeld(null);
      again();
    };
    // On the window, because the pointer may have left the slider by then.
    window.addEventListener("pointerup", release, { signal: held.signal });
    window.addEventListener("pointercancel", release, { signal: held.signal });
  };

  return (
    <input
      type="range"
      className="handle"
      min={view.from}
      max={view.to}
      step="0.1"
      value={part[end]}
      onChange={(event) => dispatch(changePart({ [end]: Number(event.target.value) }))}
      onPointerDown={hold}
      onKeyUp={again}
      aria-label={end === "start" ? "Start of the part" : "End of the part"}
      aria-valuetext={clock(part[end], true)}
    />
  );
};

// A row of dots with the chalk line woven around the part you have heard.
export default function Timeline() {
  const dispatch = useDispatch();
  const { part, length } = useSelector(selectPlayer);
  const [box, width] = useWidth();
  const count = Math.max(8, Math.floor((width - 2 * MARGIN) / (2 * UNIT)));
  const drawing = useMemo(() => braid(count, { unit: UNIT, margin: MARGIN }), [count]);
  const heard = useRef(null);
  const slider = useRef(null);
  const now = useRef(null);
  const [held, setHeld] = useState(null); // the view stands still while a handle is dragged
  const view = held ?? viewOf(part, length);
  const share = (seconds) => Math.min(Math.max((seconds - view.from) / (view.to - view.from), 0), 1) * 100;

  useTime((time, seconds) => {
    heard.current.style.clipPath = `inset(0 ${100 - share(time)}% 0 0)`;
    const text = clock(time);
    if (slider.current) slider.current.value = time;
    if (now.current.textContent === text) return;
    now.current.textContent = text; // only once a second
    slider.current?.setAttribute("aria-valuetext", `${text} of ${clock(seconds)}`);
  }, `${view.from} ${view.to}`);

  return (
    <div className="timeline">
      <div className="track" ref={box}>
        <Row drawing={drawing} name="braid-plan" />
        <Row drawing={drawing} name="braid-heard" ref={heard} />
        {part ? (
          <>
            <Row
              drawing={drawing}
              name="braid-part"
              style={{ clipPath: `inset(0 ${100 - share(part.end)}% 0 ${share(part.start)}%)` }}
            />
            <Handle end="start" part={part} view={view} setHeld={setHeld} />
            <Handle end="end" part={part} view={view} setHeld={setHeld} />
          </>
        ) : (
          <input
            type="range"
            className="seek"
            ref={slider}
            min="0"
            max={length || 1}
            step="1"
            defaultValue="0"
            onInput={(event) => dispatch(seek(Number(event.target.value)))}
            aria-label="Position in the song"
          />
        )}
      </div>
      <p className="times">
        {part && <span>{clock(view.from)}</span>}
        <span ref={now} className="times-now">0:00</span>
        <span>{clock(part ? view.to : length)}</span>
      </p>
    </div>
  );
}
