import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { reason, useAccountForSaving, useAddPartMutation, useCanSave } from "../api.js";
import { clock } from "../lib/time.js";
import { changePart, hearPartAgain, practiseLastSeconds, setSpeed, stopPractising } from "./audio.js";
import { selectPlayer, selectSong } from "./playerSlice.js";

const SLOW_SPEEDS = [0.5, 0.75, 1];
const STEP = 0.5; // seconds

const End = ({ label, end, part }) => {
  const dispatch = useDispatch();
  const move = (by) => {
    dispatch(changePart({ [end]: part[end] + by }));
    dispatch(hearPartAgain());
  };
  return (
    <div className="end">
      <span>{label}</span>
      <button type="button" onClick={() => move(-STEP)} aria-label={`${label} half a second earlier`}>−</button>
      <output>{clock(part[end], true)}</output>
      <button type="button" onClick={() => move(STEP)} aria-label={`${label} half a second later`}>+</button>
    </div>
  );
};

// Repeats one part of the song, slower if you like, and keeps it for next time.
export default function Practice() {
  const dispatch = useDispatch();
  const { part, speed } = useSelector(selectPlayer);
  const song = useSelector(selectSong);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [addPart] = useAddPartMutation();
  const accountForSaving = useAccountForSaving();
  const canSave = useCanSave();
  const panel = useRef(null);
  const pressed = useRef(false);
  const practising = Boolean(part);

  // Both buttons that switch the panel disappear with it, so the keyboard moves to the
  // first button of the new one. Only after a press: a new song also changes the panel.
  const change = (action) => {
    pressed.current = true;
    dispatch(action);
  };
  useEffect(() => {
    if (pressed.current) panel.current.querySelector("button").focus({ preventScroll: true });
    pressed.current = false;
  }, [practising]);

  if (!part) {
    return (
      <div className="practice-start" ref={panel}>
        <button type="button" className="button chalk" onClick={() => change(practiseLastSeconds())}>
          Practice a part
        </button>
        <p>Repeats the last 10 seconds. Set the exact start and end after that.</p>
      </div>
    );
  }

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await accountForSaving();
      await addPart({ songId: song.id, name: name.trim() || `Part at ${clock(part.start)}`, ...part, speed }).unwrap();
      setName("");
      toast.success("Saved. You can find it under Practice.");
    } catch (error) {
      toast.error(reason(error));
    }
    setSaving(false);
  };

  return (
    <form className="practice" onSubmit={save} ref={panel}>
      <div className="practice-ends">
        <End label="Start" end="start" part={part} />
        <End label="End" end="end" part={part} />
      </div>
      <fieldset className="practice-speed">
        <legend className="hidden">Speed</legend>
        {SLOW_SPEEDS.map((value) => (
          <label key={value}>
            <input type="radio" name="speed" checked={speed === value} onChange={() => dispatch(setSpeed(value))} />
            <span>{value}x</span>
          </label>
        ))}
        <button type="button" className="button line" onClick={() => change(stopPractising())}>Stop repeating</button>
      </fieldset>
      <div className="practice-save" hidden={!canSave}>
        <label className="hidden" htmlFor="part-name">Name of this part</label>
        <input
          id="part-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Name it, like “first line”"
          maxLength="60"
        />
        <button className="button chalk">{saving ? "Saving" : "Save part"}</button>
      </div>
    </form>
  );
}
