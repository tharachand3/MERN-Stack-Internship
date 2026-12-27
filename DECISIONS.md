# Decisions

What was wrong, what could be done about it, and why this way was chosen. The newest round is first. Inside a round, the
worst problem comes first, and "Say it in one line" is the short answer for an interview.

## Round of 27 December 2026: eight checks, then one fix at a time

Eight checks looked at the project from different sides: breakage, errors, logic, security, layout, accessibility,
speed, and tests. They only read the code. Every problem was then tried out again before it came on the list, in a real
browser or with the real database library. Problems that could not be shown were dropped.

The work is on the branch `better-and-ready`. It starts from `hosting`, not from `main`, because the live site was built
from `hosting`, which is two commits ahead.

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
cannot be got back from a hash of a hash.
