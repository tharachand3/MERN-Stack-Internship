import { useState } from "react";
import toast from "react-hot-toast";
import {
  reason, useAccountForSaving, useAddFavouriteMutation, useCanSave,
  useGetAccountQuery, useGetFavouritesQuery, useRemoveFavouriteMutation,
} from "../api.js";
import Icon from "./Icon.jsx";

export default function Heart({ song }) {
  const { data: user } = useGetAccountQuery();
  const { data: favourites = [] } = useGetFavouritesQuery(undefined, { skip: !user });
  const [add] = useAddFavouriteMutation();
  const [remove] = useRemoveFavouriteMutation();
  const accountForSaving = useAccountForSaving();
  const [pressed, setPressed] = useState(null); // shown until the server has answered

  if (!useCanSave()) return null;
  const saved = Boolean(user) && favourites.some(({ id }) => id === song.id);
  const on = pressed ?? saved;

  const press = async () => {
    if (pressed !== null) return; // still waiting. A disabled button would lose the keyboard's place.
    setPressed(!on);
    try {
      await accountForSaving();
      await (on ? remove : add)(song.id).unwrap();
    } catch (error) {
      toast.error(reason(error));
    }
    setPressed(null);
  };

  return (
    <button
      type="button"
      className="round heart"
      aria-pressed={on}
      onClick={press}
      aria-label={`${song.name} is a favourite`}
    >
      <Icon name="heart" filled={on} />
    </button>
  );
}
