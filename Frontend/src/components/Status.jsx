import { reason } from "../api.js";

// What a page shows while it waits, or when a call failed.
export default function Status({ error, retry, children = "Loading" }) {
  if (!error) return <p className="status" role="status">{children}</p>;
  return (
    <div className="status" role="alert">
      <p>{reason(error)}</p>
      {retry && <button type="button" className="button" onClick={retry}>Try again</button>}
    </div>
  );
}
