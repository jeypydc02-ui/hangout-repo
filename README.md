# Hangout Invite App

Full flow: visitor clicks Yes → enters name, Gmail, date, time, activity, and drops a pin on the map → submits.
You (admin) get notified, review submissions on `/admin.html`, and Accept/Decline with a message — the visitor gets an email either way.

## 1. Install dependencies
```bash
npm install
```

## 2. Set up MongoDB Atlas
1. Create a free cluster at https://www.mongodb.com/cloud/atlas (same as your capstone project).
2. Get your connection string, e.g.
   `mongodb+srv://<username>:<password>@cluster0.mongodb.net/hangoutApp`

## 3. Set up a Gmail App Password (to SEND emails)
Regular Gmail passwords won't work with Nodemailer. You need an App Password:
1. Go to https://myaccount.google.com/apppasswords (2-Step Verification must be ON).
2. Generate a password for "Mail".
3. Copy the 16-character password — you'll paste it into `.env`.

## 4. Configure environment variables
Copy `.env.example` to `.env` and fill in your real values:
```bash
cp .env.example .env
```

| Variable | What it's for |
|---|---|
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Any long random string, used to sign admin login tokens |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | The credentials YOU use to log into `/admin.html` |
| `GMAIL_USER` | The Gmail address that SENDS notification emails |
| `GMAIL_APP_PASSWORD` | The 16-character app password from step 3 |
| `YOUR_NAME` | Shown in the emails (e.g. "JP") |

## 5. Run locally
```bash
npm run dev
```
- Visitor page: http://localhost:5000
- Admin dashboard: http://localhost:5000/admin.html

## 6. Deploy (same pattern as your other MERN projects)
- **Backend**: Render or Railway (needs to run a persistent Node server)
- **Database**: MongoDB Atlas (already cloud-hosted)
- Set the same environment variables from `.env` in your hosting provider's dashboard — never commit your real `.env` file to GitHub.

Add `.env` and `node_modules` to `.gitignore` before pushing.

## How it works
1. Visitor fills out the form on `index.html` → `POST /api/submit`
   - Saves to MongoDB
   - Emails the visitor: "We got your request"
   - Emails YOU (admin): "New request from ___"
2. You log into `admin.html` → `POST /api/admin/login` → get a JWT token (stored in browser localStorage)
3. Dashboard loads all submissions via `GET /api/admin/submissions` (JWT required)
4. You click Accept/Decline, optionally write a message → `PATCH /api/admin/submissions/:id`
   - Updates the record's status
   - Emails the visitor with your decision + message
