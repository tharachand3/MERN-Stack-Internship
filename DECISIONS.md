# Decisions

What was wrong, what could be done about it, and why this way was chosen. The newest round is first. Inside a round, the
worst problem comes first, and "Say it in one line" is the short answer for an interview.

## Round of 27 December 2026: eight checks, then one fix at a time

Eight checks looked at the project from different sides: breakage, errors, logic, security, layout, accessibility,
speed, and tests. They only read the code. Every problem was then tried out again before it came on the list, in a real
browser or with the real database library. Problems that could not be shown were dropped.

The work was done on the branch `better-and-ready`. It started from `hosting`, not from `main`, because the live site was
built from `hosting`, which was two commits ahead.

**Released on 27 December 2026, 3:53 PM IST.** The branch was merged into `main` and put online from there. All 57 tests
passed before and after the merge. On the live site, at phone width, a song played, "Practice a part" repeated with "Save
part" in view, Back closed the player while the music went on, and two hearts were saved and removed again.

### 1. Changing your email broke your password

**What was wrong.** You changed only your email, typed the right current password, and the page said "Changes saved".
After signing out, the right password did not work any more.

**Why it happened.** The password is never loaded with the user, to keep it safe. To compare it, the code fetched the
saved hash and put it on the user: `user.password = saved`. Mongoose saw a field that was empty before and is filled
now, and marked it as changed. The rule "hash the password when it changes" then hashed the hash.

**Options.**
1. Compare on a second copy of the user, and never touch the one that gets saved.
2. Load the password with every request, so that nothing looks changed. Then the hash travels through all the code.
3. Before hashing, test if the text already looks like a hash. That is a guess, and a guess is weak in a login.

**Chosen: 1.** It removes the cause. The other two hide it.

**Test.** Change the email, compare the stored hash with the one before, then sign in with the new email.

**Say it in one line.** "I assigned a value just to compare it, but on a Mongoose document every assignment is a change
that will be saved."

**Good to know.** Anybody who already changed their email on the live site needs a new password, because the old one
cannot be got back from a hash of a hash. "Forgot password" can give them one only after the password emails are set up on
the live site, and on the day of this release they were not. The steps are in [DEPLOY.md](DEPLOY.md).

### 2. Two hearts pressed close together, and one was lost

**What was wrong.** Pressing a second heart before the first one had answered gave "Something went wrong on our side",
and that song was not saved.

**Why it happened.** Each request loaded the whole list, added one song in our own code, and saved the whole list back.
When two requests do this at the same time, both start from the same old list. Mongoose notices this by a version number
and refuses the second one. This is called a race: the result depends on who comes first.

**Options.**
1. Let MongoDB make the change itself, in one step: `$push` to add and `$pull` to remove.
2. Keep the code, and when the second one is refused, load the list again and try once more.
3. Block all hearts on the page while one is waiting. Two open tabs would still break it.

**Chosen: 1.** There is no moment between loading and saving any more, so there is nothing to race for. The checks "not
already there" and "at most 500" are part of the same step.

**Test.** Four hearts at the same moment are all kept, and the same heart pressed twice at once is kept only once.

**Say it in one line.** "Read, change, write is not safe when two requests come together, so I moved the change into one
atomic update in the database."

### 3. A new visitor's first heart disappeared

**What was wrong.** On a first visit, two hearts pressed quickly both looked saved. Later only the second song was in
Favourites. Pressing "Save part" twice could also save the part twice.

**Why it happened.** Somebody without an account becomes a guest at the first save. Both hearts asked for a guest, so
there were two guests, and the cookie of the second replaced the cookie of the first. The first song was kept for a
guest that nobody could reach any more.

**Options.**
1. Share one running request: while a guest is being made, everybody waits for the same answer.
2. Make a guest for every visitor when the page opens. Then the database fills up with people who only listen.
3. Block every heart until the first answer. That is slow to look at, and "Save part" would need the same.

**Chosen: 1.** It is a small function, [`oneAtATime.js`](Frontend/src/lib/oneAtATime.js), and it can be tested alone.
"Save part" now also stays off from the first press until the answer.

**Test.** Two who ask at the same time get one piece of work. In the browser, two hearts now make one guest with both songs.

**Say it in one line.** "Two callers needed the same thing at the same time, so I let them share one promise."

### 4. The arrow keys could not move the yellow handles

**What was wrong.** The two handles set where a part starts and ends. With the mouse they worked. With the arrow keys the
handle jumped back every time, so people who use the keyboard could not use the main feature exactly.

**Why it happened.** A slider can only stand on "minimum plus a number of steps". The step is 0.1, and the minimum was
the start of the part minus half its length. For a part of 11 seconds one key press changed that half by 0.05. So the
allowed places lay between two tenths, the browser moved the value to the closest one, and our own rounding moved it
back.

**Options.**
1. Keep the room around the part in whole seconds, so the steps always fall on tenths.
2. Set `step="any"`. Then one key press moves by a hundredth of the whole slider, which is not a fixed amount.
3. Catch the arrow keys and move the handle in our own code. That means writing again what the browser already does.

**Chosen: 1.** One `Math.ceil`, in [`view.js`](Frontend/src/muggu/view.js). It moved to its own file so that it can be
tested. Also, visiting a handle with the Tab key does not jump the music back to the start of the part any more.

**Test.** Eight presses move the handle by eight tenths, for six lengths, both handles, both directions. With the old rule
this test fails.

**Say it in one line.** "The value was right but the grid under it had moved, so the browser kept snapping it back."

### 5. "Save part" was below the edge of the screen

**What was wrong.** On common phones, and on a laptop of 1366 x 768 with the browser's bars, the row with "Save part" was
cut off while practising. The player can be scrolled, but nothing shows that. A new visitor could set a part and never
learn that it can be kept.

**Why it happened.** The drawing never became smaller than 170 pixels, so everything below it was pushed down.

**Options.**
1. Let the drawing become smaller, but only while a part is being practised.
2. Make all buttons smaller. Then they are harder to press with a thumb.
3. Fix "Save part" to the bottom edge. It would cover other controls on the smallest phones.

**Chosen: 1.** While you practise, the buttons matter more than the picture. On a tall screen nothing changes, because the
drawing still fills all free space. On short screens the drawing also gives up a little before practising, so that the
hint next to "Practice a part" is not cut.

**Test.** Measured in a browser at ten sizes from 320 x 568 to 1366 x 633. Before, eight of nine needed scrolling. Now
none of them does.

**Say it in one line.** "I tested with the height that is left after the browser's own bars, not the height of the phone."

### 6. Opening the player on a phone lost your place in the list

**What was wrong.** You scrolled down to a song, opened the player, closed it, and the list was back at the top.

**Why it happened.** To stop the page behind the player from scrolling, its height was set to one screen. A page of one
screen has nothing to scroll, so the browser set the scroll position to 0.

**Options.**
1. Forbid scrolling on the page, and leave its height alone.
2. Remember the position when the player opens and scroll back when it closes. This needs more code, and the page jumps.

**Chosen: 1.** One line of CSS on `html`. There is nothing to restore, because nothing is lost.

**Test.** In a browser at 360 x 676: position 1200 before, 0 after with the old rule, 1200 after with the new one.

**Say it in one line.** "To lock scrolling, lock the scrolling. Do not change the height."

### 7. The Back button left the site instead of closing the player

**What was wrong.** On a phone the player covers the whole screen. People press Back to leave a screen like that. The
page below changed instead, or the site closed and the music stopped.

**Why it happened.** "Open" was only a `useState`. The browser knew nothing about it, so for Back it did not exist.

**Options.**
1. Make opening the player a step in the history, with the router we already use.
2. Give the player its own address, like `/player`. Then the list below is gone, and sharing that address shows nothing.
3. Listen to the browser's `popstate` event ourselves. Two parts of the code would then manage one history.

**Chosen: 1.** "Open" is kept in the state of the history step. The address does not change and the list stays where it
is. The arrow and Escape go one step back too, so no extra steps pile up. A second quick press on the arrow does nothing.

**Test.** In a browser: opened and closed by Back, by the arrow, by Escape, from Search, and after a reload.

**Say it in one line.** "If something looks like a screen, Back must close it, so it belongs in the history."

### 8. With the keyboard you walked behind the open player

**What was wrong.** On a phone, or on a laptop zoomed to 150% and more, the player covers the page. The Tab key still
went to the menu and to every song behind it, more than 60 stops that nobody could see. After closing the player, the
keyboard was nowhere.

**Why it happened.** Covering something with CSS only changes what you see. The page below stays active.

**Options.**
1. Mark the page behind as `inert` while the player is open. The browser then skips it for keyboard and screen reader.
2. Catch the Tab key and send it back to the first button. This is called a focus trap, and it misses screen readers.
3. Use the `<dialog>` element. On a laptop the player is not a dialog but a part of the page, so there would be two.

**Chosen: 1.** One word, and it is part of the browser. When the player closes, the keyboard goes back to the strip that
opened it. When the window becomes wide while the player is open, the page becomes active again by itself.

**Test.** 30 presses of Tab in the open player: none behind it. After Escape: on the strip.

**Say it in one line.** "Hidden for the eyes is not hidden for the keyboard. `inert` hides it for both."

### 9. After some buttons the keyboard was nowhere, and Space played music instead

**What was wrong.** Press a heart with the Space key, then press Space again to undo it. The heart did not change and the
music started. The same happened after "Practice a part", "Stop repeating", removing a part and signing in.

**Why it happened.** The browser takes the keyboard away from a button that is switched off or removed. The heart was
switched off while the server answered, and the other buttons disappear after a press. With the keyboard nowhere, Space
means play and pause here.

**Options.**
1. Do not switch the button off, but ignore a second press. When a button disappears, move the keyboard to the next
   sensible place.
2. Give up the Space shortcut. This hides one result and leaves people lost on the page.

**Chosen: 1.** The keyboard moves only after a press by the person, so nothing jumps when the next song starts.

**Test.** In a browser with the keyboard only: heart twice, practise, save, stop, remove, sign up.

**Say it in one line.** "`disabled` also takes the focus away, so for a short wait I ignore the second press instead."

### 10. The song you reached with the Tab key was hidden, and "Nothing found" was silent

**What was wrong.** Two small ones for people who do not use a mouse or do not see the screen.
- On a small or zoomed window, about every fifth stop of the Tab key was completely behind the red strip at the bottom.
- A search without a result showed "Nothing found", but a screen reader said nothing.

**Why it happened.** The browser scrolls a reached button just into the window, and it does not know that a strip lies
over the lower edge. A screen reader only reads changes inside a place marked as `role="status"`, and that place has to
be there before the change.

**Options for the strip.** `scroll-padding-bottom` tells the browser how much of the edge is taken. The other way is to
scroll by hand after every Tab, which is more code and can fight with the browser.

**Chosen.** `scroll-padding-bottom` with the height of the strip, and one status place that is always on the search page.
It also says how many songs were found.

**Test.** 51 presses of Tab at three window sizes: 11 hidden stops before on a phone, 0 now.

**Say it in one line.** "The browser can do this itself. It only needed to know about my strip."

### 11. When the server was not reachable, saved songs looked deleted

**What was wrong.** If the call "who am I" failed, Favourites and Practice said "Press the heart next to a song and it
appears here". For somebody with 40 saved songs that reads as "all gone". The menu also said "Sign in".

**Why it happened.** The pages knew three answers: waiting, a person, nobody. An error was treated as "nobody".

**Options.**
1. Treat "I could not find out" as its own case, with a message and "Try again".
2. Ask again by itself until it works. The visitor then looks at "Loading" and does not know why.

**Chosen: 1.** The account page already did it this way, with the same component. The menu shows nothing after an error,
because then nobody knows if you are signed in.

**Test.** In a browser with the call failing and then working again: the message, "Try again", and the songs are back.

**Say it in one line.** "'No data' and 'the request failed' are two different states, and mixing them scares people."

### 12. The main feature had no test

**What was wrong.** The line that turns a part back to its start could be deleted, and all tests still passed. The test
for the drawings passed too when half of the line was missing.

**Why it happened.** The player needs an `<audio>` element and a screen that draws frames, and Node.js has neither. The
drawing test looked for the letter "Z" at the end of the path, but our code always writes a "Z".

**Options.**
1. Give the real player code a pretend `<audio>` and a pretend screen, about 60 lines inside the test.
2. Test in a real browser with a package like Playwright. Closer to real life, but slower, and a new package.
3. Try it by hand before every release. People forget.

**Chosen: 1.** With a pretend clock the test can say "39.99 seconds: not yet, 40.01 seconds: now". A real browser cannot
be that exact. The drawing test now follows the numbers of the curves.

**Test of the tests.** Four lines were broken on purpose, one at a time, and each time a test failed.

**Say it in one line.** "A test is only worth something if it fails when I break the code, so I broke the code to see."

### 13. When the connection dropped, the player moved two songs ahead

**What was wrong.** You practise a line, the connection drops for a moment, and the player stands on the third song. The
part you had marked but not saved was gone. The message said "press play again", but play started another song.

**Why it happened.** Every loading error was treated as "this file is broken, play the next one". Without a connection
the next one fails too, and the one after that.

**Options.**
1. Look at why it failed. Without a connection, stay and remember the place. With a broken file, go to the next song.
2. Always stay on the song. Then one broken file stops a whole list.
3. Try again by itself every few seconds. Music that starts by itself after a minute is a surprise.

**Chosen: 1.** The browser gives the reason: error code 2 means the network, and `navigator.onLine` is false without any
connection. Play goes on from the same second, with the same part.

**Test.** Lost at 36.5 seconds, play pressed too early, then again with a connection: same song, same part, 36.5 seconds.
The test for a broken file still sees the next song.

**Say it in one line.** "One error handler was covering two different problems, so I split it by the cause."

### 14. After slow practice, every other song was slow too

**What was wrong.** Open a saved part at 0.5x, then pick another song: it also played at half speed. On a phone nothing
shows the speed until the player is opened, so the song only sounded wrong.

**Why it happened.** There is one speed in the player. The part set it, and nothing set it back.

**Options.**
1. Remember the speed from before the part, and bring it back when the part ends.
2. Always go back to 1x. Then somebody who listens at 1.25x loses that choice after each practice.
3. Show the speed on the strip. It explains the slow song, but it does not repair it.

**Chosen: 1.** All the ways to leave a part (stop, next, another song) now go through one function, `endPart`.

**Test.** Three ways to leave a part, two parts after each other, and a chosen 1.25x that comes back each time.

**Say it in one line.** "The slow speed belonged to the part, but I had stored it in the player."

### 15. On a phone nothing showed that the red strip opens the player

**What was wrong.** The first page says: press "Practice a part". On a phone that button is inside the player, and the
player opens from the strip at the bottom. The strip showed a drawing, a name and a play button. Only a screen reader
was told that it opens something.

**Options.** An arrow on the strip, a line of text that explains it, or opening the player by itself with every song.

**Chosen.** The arrow. The open player already closes with an arrow pointing down, so the same arrow pointing up fits.
Opening by itself would cover the list that people are still looking at.

**Say it in one line.** "If I have to explain a button in text, the button is missing something."

### 16. A guest who came back through "I forgot my password" lost the saved songs

**What was wrong.** Signing in with a password brings a guest's songs and parts into the account. Signing in through a
reset link did not. The guest's things stayed behind and were deleted after a few days.

**Why it happened.** The code that moves the things stood in the middle of the sign-in function. The reset link signs a
person in too, but by another way that did not know about it.

**Options.**
1. Move that code into one function, and call it from every place that signs somebody in.
2. Copy it into the reset function. The next change would then have to be made twice.

**Chosen: 1.** While moving it, one more case came up: with more than 500 favourites together, signing in was refused
until the guest removed some. Now the songs beyond 500 stay out and the sign-in works.

**Test.** A guest with a song and a part uses a reset link: both arrive. A reset link that is 15 minutes old is refused,
which had no test before.

**Say it in one line.** "The rule belonged to 'signing in', not to one form, so it needed one place of its own."

### 17. A whole class on one Wi-Fi counted as one person

**What was wrong.** The server allows a number of tries for each internet address: 20 new guests in an hour, 15 sign-ins
in 15 minutes. A college or hostel often shares one address. In a demo the 21st student would press a heart and read
"Too many tries".

**Why it happened.** The numbers were chosen for one person at home. Also, right passwords counted as tries.

**Options.**
1. Higher numbers for guests and sign-ups, and at sign-in count only the wrong passwords.
2. Count each account and not each address. Then somebody can lock you out by typing your email with wrong passwords.
3. No limits. Then guessing passwords is free.

**Chosen: 1.** 200 guests and 100 sign-ups in an hour. Guessing stays at 15 wrong passwords in 15 minutes, as before.

**Test.** Three wrong passwords and then "too many tries", but ten right ones are fine. The limits were switched off in
the tests, so nobody would have noticed if they broke. The rules of the sign-in cookie now have a test too.

**Say it in one line.** "A limit by address is a limit for everybody behind that address."

### 18. "Kept for 7 days" was not true for things saved later

**What was wrong.** The note for guests said that saved songs and parts are kept for 7 days. The 7 days start with the
first save. A part saved on day 6 was gone one day later.

**Options.**
1. Say the real date: "kept until 3 January".
2. Start the 7 days again with each save. Then the guest, all parts and the cookie have to move together each time, and
   one that is forgotten makes a new bug.

**Chosen: 1.** The promise was wrong, not the rule. The server already knew the date and only had to send it.

**Test.** The answer for a guest holds the date, and the date is written the way it is said in India.

**Say it in one line.** "It was cheaper and safer to correct the sentence than the system."

### 19. One slow minute at Jamendo could hide songs for an hour

This one matters only when a Jamendo key is set up on the server.

**What was wrong.** If Jamendo, the library with thousands more songs, was slow or down for a moment:
- the 26 built-in songs waited for it too, up to 6 seconds;
- a search said "Nothing found", although nobody had looked;
- the hosting kept this short answer for an hour, so it was still shown after Jamendo was back.

**Why it happened.** A failure was turned into an empty list, and an empty list looks like a real answer to everything
that comes after it, also to the cache.

**Options.**
1. Send along if the list is complete, and keep an incomplete one for one minute only.
2. Never keep any answer. Then every visit waits for Jamendo.
3. Send our own songs first and the others later, in two answers. Faster, but the website has to change as well.

**Chosen: 1,** and the server waits 3 seconds and not 6. If a search finds nothing and Jamendo did not answer, the page
says that the search did not work and shows "Try again". Saving a Jamendo song says the reason too.

**Test.** A pretend Jamendo that is down, silent, or fine: the right message and the right time in the cache each time.

**Say it in one line.** "Do not cache an error, and do not dress an error up as an empty result."

### 20. Another website could replace a guest's cookie

**What was wrong.** A low risk, and nothing could be read or stolen. A page on another website could send a form to our
address that makes a new guest. The answer brought a new cookie, and it replaced the old one. A guest has no password, so
the songs saved before were out of reach.

**Why it happened.** The cookie is `SameSite=Lax`, so it does not travel with such a form. That protects what is behind
the cookie. But the rule is about sending cookies, not about receiving a new one.

**Options.**
1. Refuse changes that come from another website. The browser says so in the `Sec-Fetch-Site` header.
2. A secret token in every form (a CSRF token). Stronger for old browsers, but much more code for this small risk.

**Chosen: 1.** Six lines in [`origin.js`](Backend/middleware/origin.js). Requests without the header still work.

**Test.** From another website: changes are refused, reading works. From our own pages everything works.

**Say it in one line.** "SameSite decides when a cookie is sent. It does not stop a new one from being set."

### Left as it is, and why

- **"Next" after opening a saved part plays the same song again.** The player then holds a list with one song. It could go
  through all saved parts instead. Both make sense, so this is a decision about the product and not a repair.
- **The package that sends emails (nodemailer) is several big versions behind.** An upgrade can change how emails are sent,
  and it needs a test with a real mailbox. It is used only when password emails are set up.
- **Signing up always leads to Favourites,** also for somebody who saved only practice parts. The parts are there, under
  Practice, but the first look is an empty page.
- **Two hearts can be answered in the wrong order.** Both are saved, but a heart can look empty until the page is opened
  again. This needs a very slow and uneven connection, and it was not seen in the tests.

### Looked at, and not a problem

- **The loop is on time.** In a real browser a part turned back 0 to 16 ms after its end at 1x, and at most 36 ms at 0.5x.
  The pitch stays the same at every speed, because the browser does that by itself.
- **Drawing many muggus is fast:** 46 new ones take about 15 ms.
- **Redrawing the song list on each player change** is not needed, but nobody could measure a delay. Nothing was changed.
- **Nobody can see or delete the songs of somebody else,** and there is no password or key in the history of the project.
