import { Link, useNavigate } from "react-router-dom";
import { useGetAccountQuery, useSignUpMutation } from "../api.js";
import Field from "../components/Field.jsx";
import PhotoField from "../components/PhotoField.jsx";
import { useForm } from "../lib/useForm.js";

export default function SignUp() {
  const navigate = useNavigate();
  const { data: user } = useGetAccountQuery();
  const [signUp] = useSignUpMutation();
  const { onSubmit, problem, busy } = useForm(async (values) => {
    await signUp(values).unwrap();
    navigate("/favourites");
  });

  return (
    <div className="form-page">
      <title>Sign up, Rythmpaata</title>
      <h1>Sign up</h1>
      {user?.isGuest && <p>Everything you saved as a guest comes with you.</p>}
      <form onSubmit={onSubmit}>
        <PhotoField />
        <Field label="Name" name="name" autoComplete="name" maxLength="40" required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength="8" hint="At least 8 characters" required />
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="button" disabled={busy}>{busy ? "Signing up" : "Sign up"}</button>
      </form>
      <p>Already have an account? <Link to="/sign-in">Sign in</Link></p>
    </div>
  );
}
