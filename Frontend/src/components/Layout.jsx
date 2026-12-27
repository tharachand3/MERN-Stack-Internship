import { useCallback, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { useCanSave, useGetAccountQuery, useGetSongsQuery } from "../api.js";
import { focusPage } from "../lib/focusPage.js";
import { useWide } from "../lib/useWide.js";
import { prepareList, togglePlay } from "../player/audio.js";
import Floor, { FloorStrip } from "../player/Floor.jsx";

const AccountLink = () => {
  const { data: user, isLoading, error } = useGetAccountQuery();
  if (!useCanSave() || isLoading || error) return null; // after an error we do not know if you are signed in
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

// After signing in, the form is gone and the keyboard with it. A link in the menu
// is still there after a press, so then nothing has to move.
const useKeyboardOnNewPage = (pathname) => {
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current !== pathname && document.activeElement === document.body) focusPage();
    last.current = pathname;
  }, [pathname]);
};

// On a phone the player covers the whole screen, so people press Back to leave it.
// That is why "open" is a step in the browser's history and not only a state in here.
const useFloor = () => {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const wide = useWide(); // the player stands next to the page then, and covers nothing
  const isOpen = Boolean(state?.player) && !wide;

  const open = () => navigate({ pathname, search }, { state: { player: true }, preventScrollReset: true });
  const close = useCallback(() => {
    if (isOpen) navigate(-1); // a second press must not leave the page as well
  }, [isOpen, navigate]);
  return { isOpen, open, close };
};

// The front of a house: a lime-washed wall with the songs, a yellow threshold,
// and the red floor where the muggu is drawn.
export default function Layout() {
  const floor = useFloor(); // only matters on a phone
  const { pathname } = useLocation();
  useKeyboardOnNewPage(pathname);
  useSpaceBar();
  useFirstSong();

  return (
    <div className="house" data-floor-open={floor.isOpen}>
      <a href="#main" className="skip" inert={floor.isOpen}>Skip to the songs</a>
      <Floor open={floor.isOpen} onClose={floor.close} />
      <div className="threshold" />
      <div className="wall" inert={floor.isOpen}> {/* the Tab key must not walk behind the open player */}
        <header className="top">
          <Link to="/" className="wordmark">Rythmpaata</Link>
          <nav aria-label="Main">
            <NavLink to="/" className={({ isActive }) => (isActive || pathname.startsWith("/mood/") ? "active" : "")} end>Listen</NavLink>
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
      <FloorStrip onOpen={floor.open} hidden={floor.isOpen} />
      <ScrollRestoration />
    </div>
  );
}
