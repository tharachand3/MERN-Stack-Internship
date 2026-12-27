import { Link } from "react-router-dom";
import { useGetAccountQuery } from "../api.js";
import { day } from "../lib/time.js";

export default function GuestNote({ things }) {
  const { data: user } = useGetAccountQuery();
  if (!user?.isGuest) return null;
  return (
    <p className="note">
      You are a guest, so your {things} are kept until {day(user.expiresAt)}. <Link to="/sign-up">Sign up</Link> to keep them.
    </p>
  );
}
