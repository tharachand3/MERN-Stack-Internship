import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForgotPasswordMutation, useResetPasswordMutation } from "../api.js";
import Field from "../components/Field.jsx";
import { useForm } from "../lib/useForm.js";

export function ForgotPassword() {
  const [ask] = useForgotPasswordMutation();
  const [sent, setSent] = useState("");
  const { onSubmit, problem, busy } = useForm(async (values) => {
    const { message } = await ask(values).unwrap();
    setSent(message);
  });

  return (
    <div className="form-page">
      <title>Forgot password, Rythmpaata</title>
      <h1>Forgot your password?</h1>
      {sent ? (
        <p role="status">{sent} It works for 15 minutes.</p>
      ) : (
        <form onSubmit={onSubmit}>
          <Field label="Email" name="email" type="email" autoComplete="email" hint="We send you a link to choose a new password" required />
          {problem && <p className="problem" role="alert">{problem}</p>}
          <button className="button" disabled={busy}>{busy ? "Sending" : "Send the link"}</button>
        </form>
      )}
      <p><Link to="/sign-in">Back to sign in</Link></p>
    </div>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [reset] = useResetPasswordMutation();
  const { onSubmit, problem, busy } = useForm(async ({ password }) => {
    await reset({ token, password }).unwrap();
    toast.success("Password changed. You are signed in.");
    navigate("/favourites", { replace: true });
  });

  return (
    <div className="form-page">
      <title>New password, Rythmpaata</title>
      <h1>Choose a new password</h1>
      <form onSubmit={onSubmit}>
        <Field label="New password" name="password" type="password" autoComplete="new-password" minLength="8" hint="At least 8 characters" required />
        {problem && <p className="problem" role="alert">{problem} <Link to="/forgot-password">Get a new link</Link></p>}
        <button className="button" disabled={busy}>{busy ? "Saving" : "Save password"}</button>
      </form>
    </div>
  );
}
