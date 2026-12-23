// Runs the API on your own computer. On Vercel, api/index.js is used instead.
import app from "./app.js";

const port = process.env.PORT || 5001;
app.listen(port, () => console.log(`Rythmpaata API: http://localhost:${port}`));
