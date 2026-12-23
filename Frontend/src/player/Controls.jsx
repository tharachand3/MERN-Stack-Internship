import { useDispatch, useSelector } from "react-redux";
import Heart from "../components/Heart.jsx";
import Icon from "../components/Icon.jsx";
import { setSpeed, setVolume, skip, toggleMute, togglePlay, toggleRepeat, toggleShuffle } from "./audio.js";
import { selectPlayer, selectSong } from "./playerSlice.js";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function PlayButton({ size = 34 }) {
  const dispatch = useDispatch();
  const { status } = useSelector(selectPlayer);
  const on = status === "playing" || status === "loading";
  return (
    <button
      type="button"
      className="play-button"
      data-loading={status === "loading"}
      onClick={() => dispatch(togglePlay())}
      aria-label={on ? "Pause" : "Play"}
    >
      <Icon name={on ? "pause" : "play"} size={size} />
    </button>
  );
}

export default function Controls() {
  const dispatch = useDispatch();
  const { shuffle, repeat, speed, volume, muted } = useSelector(selectPlayer);
  const song = useSelector(selectSong);
  return (
    <div className="controls">
      <div className="controls-main">
        <button type="button" className="round" aria-pressed={shuffle} onClick={() => dispatch(toggleShuffle())} aria-label="Shuffle">
          <Icon name="shuffle" />
        </button>
        <button type="button" className="round" onClick={() => dispatch(skip(-1))} aria-label="Previous song">
          <Icon name="previous" size={28} />
        </button>
        <PlayButton />
        <button type="button" className="round" onClick={() => dispatch(skip(1))} aria-label="Next song">
          <Icon name="next" size={28} />
        </button>
        <button type="button" className="round" aria-pressed={repeat} onClick={() => dispatch(toggleRepeat())} aria-label="Repeat this song">
          <Icon name="repeat" />
        </button>
      </div>
      <div className="controls-more">
        <Heart song={song} />
        <label className="speed">
          <span className="hidden">Speed</span>
          <select value={speed} onChange={(event) => dispatch(setSpeed(Number(event.target.value)))}>
            {SPEEDS.map((value) => (
              <option key={value} value={value}>{value}x speed</option>
            ))}
          </select>
        </label>
        <div className="volume">
          <button type="button" className="round" onClick={() => dispatch(toggleMute())} aria-label={muted ? "Unmute" : "Mute"}>
            <Icon name={muted ? "muted" : "volume"} />
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={muted ? 0 : volume}
            onChange={(event) => dispatch(setVolume(Number(event.target.value)))}
            style={{ "--full": `${(muted ? 0 : volume) * 100}%` }}
            aria-label="Volume"
          />
        </div>
      </div>
    </div>
  );
}
