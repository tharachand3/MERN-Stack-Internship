import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { reason, useCanSave, useGetAccountQuery, useGetPartsQuery, useRemovePartMutation } from "../api.js";
import GuestNote from "../components/GuestNote.jsx";
import Icon from "../components/Icon.jsx";
import Status from "../components/Status.jsx";
import { focusPage } from "../lib/focusPage.js";
import { clock } from "../lib/time.js";
import { MugguTile } from "../muggu/Muggu.jsx";
import { playList } from "../player/audio.js";
import { selectPlayer, selectSong } from "../player/playerSlice.js";

const Part = ({ saved }) => {
  const dispatch = useDispatch();
  const [remove, { isLoading, isSuccess }] = useRemovePartMutation();
  const onPlayer = useSelector(selectSong);
  const { part } = useSelector(selectPlayer);
  const { id, song, name, start, end, speed } = saved;
  const current = onPlayer?.id === song.id && part?.start === start && part?.end === end;

  const onRemove = async () => {
    if (isLoading || isSuccess) return;
    try {
      await remove(id).unwrap();
      focusPage(); // this row and its button are about to go
      toast.success(`Removed “${name}”`);
    } catch (error) {
      toast.error(reason(error));
    }
  };

  return (
    <li data-current={current}>
      <button
        type="button"
        className="song"
        aria-current={current || undefined}
        onClick={() => dispatch(playList([song], 0, { part: { start, end }, speed }))}
      >
        <MugguTile id={song.id} />
        <span className="song-text">
          <b>{name}</b>
          <span>{song.name}, {clock(start, true)} to {clock(end, true)}</span>
        </span>
        <span className="song-length">{speed}x</span>
      </button>
      <button type="button" className="round" onClick={onRemove} aria-label={`Remove ${name}`}>
        <Icon name="close" />
      </button>
    </li>
  );
};

export default function Parts() {
  const { data: user, isLoading: asking, error: accountError, refetch: askAgain } = useGetAccountQuery();
  const { data: parts, error, isLoading, refetch } = useGetPartsQuery(undefined, { skip: !user });
  const canSave = useCanSave();
  const empty = !asking && !accountError && !error && (!user || parts?.length === 0);

  return (
    <>
      <title>Practice, Rythmpaata</title>
      <h1>Practice</h1>
      {!canSave && <p className="status">This server has no database yet, so parts cannot be saved.</p>}
      {canSave && empty && (
        <ol className="steps">
          <li>Play a song and press “Practice a part” just after the bit you find hard.</li>
          <li>Drag the two yellow handles to its exact start and end, and pick a slower speed.</li>
          <li>Give it a name and save it. It waits for you here.</li>
        </ol>
      )}
      {canSave && accountError && <Status error={accountError} retry={askAgain} />}
      {error && <Status error={error} retry={refetch} />}
      {(asking || isLoading) && <Status />}
      {user && parts?.length > 0 && (
        <>
          <GuestNote things="saved parts" />
          <ol className="songs" aria-label="Saved parts">
            {parts.map((saved) => <Part key={saved.id} saved={saved} />)}
          </ol>
        </>
      )}
    </>
  );
}
