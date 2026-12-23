import { useState } from "react";
import toast from "react-hot-toast";
import { Navigate } from "react-router-dom";
import { reason, useChangeAccountMutation, useGetAccountQuery, useLogOutMutation } from "../api.js";
import Field from "../components/Field.jsx";
import PhotoField from "../components/PhotoField.jsx";
import Status from "../components/Status.jsx";
import { useForm } from "../lib/useForm.js";

export default function Account() {
  const { data: user, isLoading, error, refetch } = useGetAccountQuery();
  const [change] = useChangeAccountMutation();
  const [logOut] = useLogOutMutation();
  const [leaving, setLeaving] = useState(false);

  const details = useForm(async (values, form) => {
    await change(values).unwrap();
    form.elements.currentPassword.value = "";
    toast.success("Changes saved");
  });
  const password = useForm(async (values, form) => {
    await change(values).unwrap();
    form.reset();
    toast.success("Password changed. Other browsers are signed out.");
  });

  if (isLoading || error) return <Status error={error} retry={refetch} />;
  if (!user || user.isGuest) return <Navigate to={leaving ? "/" : "/sign-in"} replace />;

  const leave = async () => {
    setLeaving(true);
    try {
      await logOut().unwrap();
    } catch (error) {
      setLeaving(false);
      toast.error(`You are still signed in. ${reason(error)}`);
    }
  };

  return (
    <div className="form-page">
      <title>Your account, Rythmpaata</title>
      <h1>Your account</h1>
      <form onSubmit={details.onSubmit}>
        <PhotoField saved={user.photo} />
        <Field label="Name" name="name" defaultValue={user.name} autoComplete="name" maxLength="40" required />
        <Field label="Email" name="email" type="email" defaultValue={user.email} autoComplete="email" required />
        <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" hint="Only needed if you change the email" />
        {details.problem && <p className="problem" role="alert">{details.problem}</p>}
        <button className="button" disabled={details.busy}>{details.busy ? "Saving" : "Save changes"}</button>
      </form>
      <h2>Change password</h2>
      <form onSubmit={password.onSubmit}>
        <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required />
        <Field label="New password" name="newPassword" type="password" autoComplete="new-password" minLength="8" hint="At least 8 characters" required />
        {password.problem && <p className="problem" role="alert">{password.problem}</p>}
        <button className="button" disabled={password.busy}>{password.busy ? "Changing" : "Change password"}</button>
      </form>
      <h2>Sign out</h2>
      <button type="button" className="button line" onClick={leave}>Sign out of this browser</button>
    </div>
  );
}
