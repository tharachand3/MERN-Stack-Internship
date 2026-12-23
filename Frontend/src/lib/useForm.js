import { useState } from "react";
import { reason } from "../api.js";

// Sends the fields of a form. Returns what to put on the form, and what went wrong.
export const useForm = (send) => {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setProblem("");
    try {
      await send(Object.fromEntries(new FormData(form)), form);
    } catch (error) {
      setProblem(reason(error));
    }
    setBusy(false);
  };
  return { onSubmit, problem, busy };
};
