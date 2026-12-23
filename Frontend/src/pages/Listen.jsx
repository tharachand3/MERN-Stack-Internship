import { NavLink, useParams } from "react-router-dom";
import { useGetSongsQuery } from "../api.js";
import SongList from "../components/SongList.jsx";
import Status from "../components/Status.jsx";

const MOODS = ["carnatic", "chill", "happy", "relaxing", "workout", "rock"];
const title = (mood) => mood[0].toUpperCase() + mood.slice(1);

export default function Listen() {
  const { mood } = useParams();
  const { data: songs, error, isFetching, refetch } = useGetSongsQuery(mood ? { mood } : {});

  return (
    <>
      <title>{mood ? `${title(mood)} songs, Rythmpaata` : "Rythmpaata: learn a song, one part at a time"}</title>
      <div className="intro">
        <h1>Learn a song, one part at a time</h1>
        <p>
          Play a song. Where it gets hard, press “Practice a part”: that part repeats, as slowly as you need, until you
          have it.
        </p>
      </div>
      <nav className="moods" aria-label="Moods">
        <NavLink to="/" end>All</NavLink>
        {MOODS.map((name) => <NavLink key={name} to={`/mood/${name}`}>{title(name)}</NavLink>)}
      </nav>
      {error && <Status error={error} retry={refetch} />}
      {!error && isFetching && <Status>Loading songs</Status>}
      {!error && !isFetching && <SongList songs={songs} label={mood ? `${title(mood)} songs` : "All songs"} />}
    </>
  );
}
