import { useDispatch, useSelector } from "react-redux";
import { clock } from "../lib/time.js";
import { MugguTile } from "../muggu/Muggu.jsx";
import { playList, togglePlay } from "../player/audio.js";
import { selectPlayer, selectSong } from "../player/playerSlice.js";
import Heart from "./Heart.jsx";

export default function SongList({ songs, label }) {
  const dispatch = useDispatch();
  const onPlayer = useSelector(selectSong);
  const { status } = useSelector(selectPlayer);

  return (
    <ol className="songs" aria-label={label}>
      {songs.map((song, index) => {
        const current = status !== "idle" && song.id === onPlayer?.id;
        return (
          <li key={song.id} data-current={current}>
            <button
              type="button"
              className="song"
              aria-current={current || undefined}
              onClick={() => dispatch(current ? togglePlay() : playList(songs, index))}
            >
              <MugguTile id={song.id} />
              <span className="song-text">
                <b>{song.name}</b>
                <span>{song.artist}</span>
              </span>
              <span className="song-length">{clock(song.seconds)}</span>
            </button>
            <Heart song={song} />
          </li>
        );
      })}
    </ol>
  );
}
