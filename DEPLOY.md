# Putting Rythmpaata online

The website and the API run as one Vercel project, so they share one address. Accounts and saved parts are in MongoDB
Atlas. Both have free plans that do not expire.

## 1. Create the project

1. In Vercel, choose **Add New**, then **Project**, and import this repository. If it is not in the list, choose
   **Adjust GitHub App Permissions** and allow it.
2. Leave the build settings as they are. `vercel.json` already has them.
3. Under **Environment Variables**, add `JWT_SECRET` with a long random text. To make one:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
4. Choose **Deploy**. You can already play songs, but not save anything yet.

## 2. Add the database

1. Open https://vercel.com/marketplace/mongodbatlas and choose **Install**. Take the **Free** cluster, the **Free plan** and
   the region closest to your visitors. For India that is Mumbai.
2. When the cluster is ready, connect it to this project: **Projects**, then **Connect Project**. Vercel fills in
   `MONGODB_URI` by itself.
3. Open **Deployments** and redeploy the latest one, so it can see the new setting.

A cluster you already have works too, even one that another project uses. Add its address as `MONGODB_URI`, but look at
the end first: after `mongodb.net/` there may be the name of the other project's database, and then both projects would
write into it. Change that name to `rythmpaata`, or remove it. Without a name this project uses `rythmpaata` by itself.
Also allow access from anywhere (`0.0.0.0/0`) in Atlas under **Network
Access**, because Vercel has no fixed address. The database is still protected by its password.

## 3. Optional features

The website hides whatever is not set up. Add these in **Settings**, **Environment Variables**, then redeploy.

| Feature | Needs |
|---|---|
| Thousands more songs | `JAMENDO_CLIENT_ID`, free at https://devportal.jamendo.com (for non-commercial sites) |
| Password reset emails | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USERNAME`, `EMAIL_PASSWORD`, `EMAIL_FROM` |

## 4. How it stays online

- Every push to `main` is tested on GitHub. When the repository is connected under **Settings**, **Git**, Vercel also
  publishes it.
- The site runs on Node.js 24, the version that the tests use. `package.json` says so.
- Atlas pauses a free cluster that nobody uses for 30 days. Vercel opens `/api/health` once a day, which reads from the
  database, so that never happens.
- Without the database or Jamendo the site still plays the built-in songs.
- Guest accounts delete themselves after 7 days, so the free storage does not fill up.

If something does look wrong, open `/api/health` first. It says whether the database can be reached.
