import { useState } from "react";
import { smallPhoto } from "../lib/photo.js";

// Shrinks the chosen photo in the browser, so it is only a few kilobytes to send.
export default function PhotoField({ saved = "" }) {
  const [photo, setPhoto] = useState(saved);
  const [problem, setProblem] = useState("");

  const choose = async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    try {
      setPhoto(await smallPhoto(file));
      setProblem("");
    } catch {
      setProblem("That file is not a photo this browser can open. Try a JPG or PNG.");
    }
  };

  return (
    <div className="photo-field">
      <input type="hidden" name="photo" value={photo} />
      <span className="face">{photo && <img src={photo} alt="Your photo" />}</span>
      <label className="button line">
        {photo ? "Change photo" : "Add a photo"}
        <input type="file" accept="image/*" className="hidden" onChange={choose} />
      </label>
      {photo && <button type="button" className="link" onClick={() => setPhoto("")}>Remove</button>}
      {problem && <p className="problem" role="alert">{problem}</p>}
    </div>
  );
}
