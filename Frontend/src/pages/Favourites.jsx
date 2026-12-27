import { useCanSave, useGetAccountQuery, useGetFavouritesQuery } from "../api.js";
import GuestNote from "../components/GuestNote.jsx";
import SongList from "../components/SongList.jsx";
import Status from "../components/Status.jsx";

export default function Favourites() {
  const { data: user, isLoading: asking, error: accountError, refetch: askAgain } = useGetAccountQuery();
  const { data: songs, error, isLoading, refetch } = useGetFavouritesQuery(undefined, { skip: !user });
  const canSave = useCanSave();
  const empty = !asking && !accountError && !error && (!user || songs?.length === 0);

  return (
    <>
      <title>Favourites, Rythmpaata</title>
      <h1>Favourites</h1>
      {!canSave && <p className="status">This server has no database yet, so songs cannot be saved.</p>}
      {canSave && empty && <p className="status">Press the heart next to a song and it appears here. You do not need an account.</p>}
      {canSave && accountError && <Status error={accountError} retry={askAgain} />}
      {error && <Status error={error} retry={refetch} />}
      {(asking || isLoading) && <Status />}
      {user && songs?.length > 0 && (
        <>
          <GuestNote things="favourites" />
          <SongList songs={songs} label="Favourites" />
        </>
      )}
    </>
  );
}
