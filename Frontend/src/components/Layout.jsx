import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, NavLink, Outlet, ScrollRestoration } from "react-router-dom";
import { useCanSave, useGetAccountQuery, useGetSongsQuery } from "../api.js";
import { prepareList, togglePlay } from "../player/audio.js";
import Floor, { FloorStrip } from "../player/Floor.jsx";

const AccountLink = () => {
  const { data: user, isLoading } = useGetAccountQuery();
  if (!useCanSave() || isLoading) return null;
  if (!user) return <Link to="/sign-in" className="account-link">Sign in</Link>;
  if (user.isGuest) return <Link to="/sign-up" className="account-link">Sign up</Link>;
  return (
    <Link to="/account" className="account-link">
      {user.photo && <img src={user.photo} alt="" width="32" height="32" />}
      {user.name.split(" ")[0]}
    </Link>
  );
};

// The space bar plays and pauses, unless you are typing or on a button.
const useSpaceBar = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    const onKey = (event) => {
      if (event.code !== "Space" || event.target.closest("button, a, input, select, textarea")) return;
      event.preventDefault();
      dispatch(togglePlay());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);
};

// The first song waits on the player, so there is something to press play on.
const useFirstSong = () => {
  const dispatch = useDispatch();
  const { data: songs } = useGetSongsQuery({});
  useEffect(() => {
    if (songs) dispatch(prepareList(songs));
  }, [songs, dispatch]);
};

// The front of a house: a lime-washed wall with the songs, a yellow threshold,
// and the red floor where the muggu is drawn.
export default function Layout() {
  const [floorOpen, setFloorOpen] = useState(false); // only matters on a phone
  const close = useCallback(() => setFloorOpen(false), []);
  useSpaceBar();
  useFirstSong();

  return (
    <div className="house" data-floor-open={floorOpen}>
      <a href="#main" className="skip">Skip to the songs</a>
      <Floor open={floorOpen} onClose={close} />
      <div className="threshold" />
      <div className="wall">
        <header className="top">
          <Link to="/" className="wordmark">Rythmpaata</Link>
          <nav aria-label="Main">
            <NavLink to="/" className={({ isActive }) => (isActive || location.pathname.startsWith("/mood/") ? "active" : "")} end>Listen</NavLink>
            <NavLink to="/search">Search</NavLink>
            <NavLink to="/favourites">Favourites</NavLink>
            <NavLink to="/practice">Practice</NavLink>
          </nav>
          <AccountLink />
        </header>
        <main id="main" tabIndex="-1"><Outlet /></main>
        <footer className="bottom">
          <p>
            Made by K Tharachand Chowdary. <a href="https://github.com/tharachand3/MERN-Stack-Internship">See the code</a>.
            Every song links to its artist’s page in the player.
          </p>
        </footer>
      </div>
      <FloorStrip onOpen={() => setFloorOpen(true)} hidden={floorOpen} />
      <ScrollRestoration />
    </div>
  );
}
