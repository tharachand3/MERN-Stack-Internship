import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { LiveMuggu } from "../muggu/Muggu.jsx";
import Timeline from "../muggu/Timeline.jsx";
import Controls, { PlayButton } from "./Controls.jsx";
import Practice from "./Practice.jsx";
import { selectPlayer, selectSong } from "./playerSlice.js";

// Most licences ask for a credit with a link, and so does Jamendo.
const Credit = ({ song }) => (
  <p className="credit">
    <a href={song.page} target="_blank" rel="noreferrer">{song.source}</a>
    {song.licence && (
      <>
        {", "}
        <a href={song.licencePage} target="_blank" rel="noreferrer">{song.licence}</a>
      </>
    )}
  </p>
);

// The red floor in front of the house, where the muggu is drawn. On a phone it
// opens over the page.
export default function Floor({ open, onClose }) {
  const song = useSelector(selectSong);
  const { part, length } = useSelector(selectPlayer);
  const closeButton = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    closeButton.current.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <section className="floor" data-open={open} data-practising={Boolean(part)} aria-label="Player">
      <div className="floor-top">
        <Link to="/" className="wordmark">Rythmpaata</Link>
        <button type="button" className="round floor-close" onClick={onClose} ref={closeButton} aria-label="Close the player">
          <Icon name="down" size={30} />
        </button>
      </div>
      {song && (
        <>
          <div className="floor-muggu">
            <LiveMuggu id={song.id} part={part} length={length} />
          </div>
          <div className="now">
            {song.cover && <img src={song.cover} alt="" width="64" height="64" />}
            <div aria-live="polite">
              <h2>{song.name}</h2>
              <p>{song.artist}</p>
            </div>
            {song.about && <p className="about">{song.about}</p>}
            <Credit song={song} />
          </div>
          <Timeline />
          <Controls />
          <Practice key={song.id} />
        </>
      )}
    </section>
  );
}

// On a phone: the strip at the bottom that opens the floor.
export function FloorStrip({ onOpen, hidden }) {
  const song = useSelector(selectSong);
  const { length } = useSelector(selectPlayer);
  const openButton = useRef(null);
  const wasHidden = useRef(hidden);

  // When the player closes, the keyboard goes back to the button that opened it.
  useEffect(() => {
    if (wasHidden.current && !hidden) openButton.current?.focus({ preventScroll: true });
    wasHidden.current = hidden;
  }, [hidden]);

  if (!song) return null;
  return (
    <div className="strip" hidden={hidden}>
      <button type="button" className="strip-open" onClick={onOpen} ref={openButton}>
        <LiveMuggu id={song.id} length={length} />
        <span>
          <b>{song.name}</b>
          <span>{song.artist}</span>
        </span>
        <span className="hidden">Open the player</span>
        <Icon name="up" />
      </button>
      <PlayButton size={26} />
    </div>
  );
}
