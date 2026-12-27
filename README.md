# Rythmpaata

A music player for learning songs by ear. Play a song, and where it gets hard, press "Practice a part": that part
repeats, as slowly as you need, until you have it. *Paata* is Telugu for song.

**Listen now:** https://rythmpaata.vercel.app

![Practising eleven seconds of a song: the part is yellow in the timeline and in the muggu](docs/practice.jpg)

Every song draws its own muggu, the chalk drawings made in front of Telugu homes. The line grows while the song plays
and closes when it ends. The timeline is a muggu of one row.

<img src="docs/phone.jpg" alt="The same part on a phone" width="260" align="right">

## What it does

- **Practice a part**: repeats the last 10 seconds. Drag the two handles to the exact start and end, choose 0.5x or
  0.75x (the pitch stays the same), name the part, and it waits for you on the Practice page.
- **Listen**: 26 free songs come with the site, seven of them Carnatic. With a free Jamendo key there are thousands
  more, by mood or by search.
- **Player**: shuffle, repeat, speed, volume, the space bar, and the buttons on your headphones or lock screen.
- **No account needed**: the first song you like or part you save makes a guest account. Sign up later and
  everything comes with you.

## Built with

React 19, Redux Toolkit (RTK Query), React Router and Vite for the website. Node.js, Express and MongoDB (Mongoose) for
the API. No component library and no icon pack: the drawings, icons and controls are in this repository.

```
browser ── website (React) ── /api ── Express ── MongoDB   accounts, favourites, saved parts
   │                                     └────── Jamendo   more songs (optional)
   └── the songs come straight from Wikimedia Commons and Jamendo
```

## Problems worth reading about

- **A loop that turns in time.** The browser reports the time of a song only about four times a second, so a repeated
  part would run on for up to a quarter of a second. While a song plays, the player looks on every frame instead. Only in a
  hidden tab, where the browser draws no frames, a part can still run on that long. [`audio.js`](Frontend/src/player/audio.js)
- **Time stays out of Redux.** The time changes 60 times a second. In the store it would redraw the page every time, so
  the timeline and the muggu listen to the audio and change only themselves. Everything that changes on a click (song,
  order, speed, part) is in the store. [`playerSlice.js`](Frontend/src/player/playerSlice.js)
- **One closed line around every dot.** Between two dots the line can cross, stay or pass by. These choices come from the
  song's id, and the program follows the line to see if it really is one line. The first version found one for only 4
  songs in 10. Other dot patterns, and one symmetry at a time instead of all, made it work for every song, and 60 times
  faster. [`muggu.js`](Frontend/src/muggu/muggu.js)
- **Shuffle like a deck of cards.** Picking a random next song repeats some songs and forgets others. Here the list is
  mixed once, so every song plays before any song comes again.
- **There is always music.** If Jamendo is slow, down or not set up, the built-in songs still play. Answers are
  remembered for a short time, so the site stays fast. [`songs.js`](Backend/services/songs.js)

## Run it on your computer

You need Node.js 24 and MongoDB.

```
npm run setup
cp Backend/.env.example Backend/.env
```

Put any long random text after `JWT_SECRET=` in `Backend/.env`. Then use two terminals:

```
npm run api
npm run web
```

Open http://localhost:5174.

## Tests

```
npm test
```

The API tests run against a throw-away MongoDB database and a pretend Jamendo. The website tests cover the
repeating part, the drawings, the order of the songs and the times. GitHub runs them on every push.

What was wrong before, which ways there were to repair it, and why one was chosen is written in
[DECISIONS.md](DECISIONS.md).

## Where things are

| Folder | What is in it |
|---|---|
| `Frontend/src/player` | the audio engine, the player and the practice feature |
| `Frontend/src/muggu` | the drawing method and the timeline |
| `Frontend/src/pages` | one file per page |
| `Frontend/src/api.js` | every call the website makes to the API |
| `Backend/controllers` | what each API address does |
| `Backend/services` | Jamendo and the emails |
| `Backend/data/songs.js` | the built-in songs with their artists and licences |
| `api/index.js`, `vercel.json` | how it runs on Vercel, see [DEPLOY.md](DEPLOY.md) |

## Credits and background

The player links to the page and licence of every song. The built-in songs are by Kevin MacLeod, Ramakrishnan Murthy, the
Musopen Symphony Orchestra and other artists who share their work on [Wikimedia Commons](https://commons.wikimedia.org).

The first version was my course project at WSA (Webstack Academy), and there is a
[video of it](https://youtu.be/oegbTDAWAfY). This version has its own API, design, drawings and practice feature. The
course version is kept under the tag `course-version`.

Made by K Tharachand Chowdary.
