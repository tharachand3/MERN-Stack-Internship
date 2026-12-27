// Asks Jamendo (jamendo.com), a library of songs whose artists allow free listening.
const HOUR = 60 * 60 * 1000;
const PATIENCE = 3000; // milliseconds. Our own songs wait for this answer too.
const remembered = new Map(); // question -> { songs, until }

const licenceName = (url) => {
  const [, kind, version] = url?.match(/licenses\/([a-z-]+)\/([\d.]+)/) ?? [];
  return kind ? `CC ${kind.toUpperCase()} ${version}` : undefined;
};

const toSong = (track) => ({
  id: `jamendo-${track.id}`,
  name: track.name,
  artist: track.artist_name,
  about: track.album_name && track.album_name !== track.name ? `From ${track.album_name}` : undefined,
  seconds: Number(track.duration),
  audio: track.audio,
  cover: track.image || undefined,
  page: track.shareurl,
  source: "Jamendo",
  licence: licenceName(track.license_ccurl),
  licencePage: track.license_ccurl || undefined,
});

const ask = async (question) => {
  if (!process.env.JAMENDO_CLIENT_ID) return [];

  const query = new URLSearchParams({ format: "json", imagesize: "300", audioformat: "mp32", ...question });
  const known = remembered.get(String(query));
  if (known?.until > Date.now()) return known.songs;

  const address = process.env.JAMENDO_URL || "https://api.jamendo.com/v3.0/tracks/";
  const response = await fetch(`${address}?client_id=${encodeURIComponent(process.env.JAMENDO_CLIENT_ID)}&${query}`, {
    signal: AbortSignal.timeout(PATIENCE),
  });
  const { headers, results } = await response.json();
  // Jamendo answers "200 OK" for errors too. The real result is in its own header.
  if (headers?.status !== "success") throw new Error(`Jamendo: ${headers?.error_message || response.status}`);

  const songs = results.filter((track) => track.audio).map(toSong);
  if (remembered.size > 300) remembered.clear();
  remembered.set(String(query), { songs, until: Date.now() + HOUR });
  return songs;
};

const LIST = { limit: "20", boost: "popularity_month", groupby: "artist_id" }; // one song per artist

export const jamendo = {
  popular: () => ask(LIST),
  mood: (words) => ask({ ...LIST, fuzzytags: words }), // songs that match any of the words
  search: (words) => ask({ search: words, limit: "20" }),
  byId: async (id) => (await ask({ id: id.replace("jamendo-", "") }))[0],
};
