import { useId, useState } from "react";

export default function Field({ label, hint, type = "text", ...input }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <input id={id} type={secret && shown ? "text" : type} aria-describedby={hint && `${id}-hint`} {...input} />
        {secret && (
          <button type="button" className="link" onClick={() => setShown(!shown)} aria-label={`${shown ? "Hide" : "Show"} the ${label.toLowerCase()}`}>
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}
