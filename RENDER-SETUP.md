# Getting the Confirm Email button working on ethicalinverse.space

Right now the live site is a Render **Static Site**. A static site only serves
files, so `/api/send-email` never runs and no email is sent. The site has to run
as a Node **Web Service** instead.

## 1. Upload these files to GitHub

- `index.html`, `app.js`, `styles.css`, `legal.css`
- `pricing.html`, `terms.html`, `privacy.html`, `refund.html`, `delivery.html`, `contact.html`
- `server.js`, `package.json`
- the whole `api/` folder: `_utils.js`, `create-order.js`, `send-email.js`

Never upload `.env` (it holds your secret keys) or the `.claude` folder.

## 2. Create a Web Service on Render

New → Web Service → pick the same GitHub repo.

| Setting | Value |
|---|---|
| Runtime | Node |
| Build command | `npm install` |
| Start command | `npm start` |

## 3. Add environment variables (Web Service → Environment)

| Name | Value |
|---|---|
| `RESEND_API_KEY` | your Resend API key (same as in `.env`) |
| `EMAIL_FROM` | `INVERSE MATRIX <hello@ethicalinverse.space>` |
| `RAZORPAY_KEY_ID` | your Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | your Razorpay key secret |
| `COURSE_DRIVE_LINK` | leave empty for the "Hello" test email; paste the Drive link later |

Do not add `PORT`; Render sets it.

The Razorpay secret is at Razorpay Dashboard → Account & Settings → API Keys.
It is shown only once. If you lost it, click Regenerate. That also gives a new
key ID, so update `RAZORPAY_KEY_ID` and the `RAZORPAY_KEY` line in `app.js`.
Paste the secret into your local `.env` too.

## 4. Move the domain to the Web Service

1. Old Static Site → Settings → Custom Domains → remove `ethicalinverse.space`.
2. New Web Service → Settings → Custom Domains → add `ethicalinverse.space` (and `www`).
3. In Cloudflare DNS, point the record to the new `...onrender.com` address Render shows.

## 5. Check it worked

- `https://ethicalinverse.space/refund.html` opens (it was "not found" before).
- Make a test payment and click Confirm Email. It should say
  "✓ Email confirmed! Check your email." and the email should arrive.
- If it shows "Email is not set up on the server yet.", a key is missing in
  Render: open Web Service → Logs. The log line names the missing variable.

Note: on Render's free plan the Web Service sleeps after about 15 minutes with no
visitors, so the first visit after that can take up to a minute to load.
