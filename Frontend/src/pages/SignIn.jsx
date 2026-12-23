import { Link, useNavigate } from "react-router-dom";
import { useGetFeaturesQuery, useLogInMutation } from "../api.js";
import Field from "../components/Field.jsx";
import { useForm } from "../lib/useForm.js";

export default function SignIn() {
  const navigate = useNavigate();
  const [logIn] = useLogInMutation();
  const { data: features } = useGetFeaturesQuery();
  const { onSubmit, problem, busy } = useForm(async (values) => {
    await logIn(values).unwrap();
    navigate("/favourites");
  });

  return (
    <div className="form-page">
      <title>Sign in, Rythmpaata</title>
      <h1>Sign in</h1>
      <form onSubmit={onSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="button" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
      </form>
      {features?.passwordReset && <p><Link to="/forgot-password">I forgot my password</Link></p>}
      <p>New here? <Link to="/sign-up">Sign up</Link>, or just listen. You only need an account to keep things for longer than 7 days.</p>
    </div>
  );
}
