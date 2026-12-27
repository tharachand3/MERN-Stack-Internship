import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useGetSongsQuery } from "../api.js";
import SongList from "../components/SongList.jsx";
import Status from "../components/Status.jsx";

const PAUSE = 350; // milliseconds without typing before we search

export default function Search() {
  const [params, setParams] = useSearchParams();
  const words = params.get("q") ?? "";
  const [typed, setTyped] = useState(words);
  const { currentData: songs, error, isFetching, refetch } = useGetSongsQuery({ search: words }, { skip: !words });

  // The search is part of the address, so going back or sharing the link works.
  useEffect(() => {
    if (typed.trim() === words) return undefined;
    const timer = setTimeout(() => setParams(typed.trim() ? { q: typed.trim() } : {}, { replace: true }), PAUSE);
    return () => clearTimeout(timer);
  }, [typed, words, setParams]);

  return (
    <>
      <title>Search, Rythmpaata</title>
      <h1>Search</h1>
      <label className="hidden" htmlFor="search">Song, artist or instrument</label>
      <input
        id="search"
        type="search"
        className="search"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        placeholder="Song, artist or instrument"
        maxLength="80"
        autoFocus
      />
      {!words && <p className="status">Try “veena”, “Joplin” or “varnam”.</p>}
      {words && error && <Status error={error} retry={refetch} />}
      {/* Always on the page, because a screen reader only reads changes inside a place it knows. */}
      <div role="status">
        {words && !error && isFetching && <p className="status">Searching</p>}
        {songs?.length === 0 && <p className="status">Nothing found for “{words}”. Try one word, or the name of the artist.</p>}
        {songs?.length > 0 && <p className="hidden">{songs.length === 1 ? "1 song found" : `${songs.length} songs found`}</p>}
      </div>
      {songs?.length > 0 && <SongList songs={songs} label={`Songs for ${words}`} />}
    </>
  );
}
