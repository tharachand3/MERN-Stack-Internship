import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <>
      <title>Page not found, Rythmpaata</title>
      <h1>There is no page here</h1>
      <p className="status">The address may have a typing mistake. <Link to="/">Go to the songs</Link></p>
    </>
  );
}
