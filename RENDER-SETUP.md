# Make the Confirm Email button work on ethicalinverse.space

Why it fails now: Render runs the site as a **Static Site**, which can only show
pages. The email code never runs. The fix is a **Web Service**, which runs the
code. Your GitHub repo already has every file it needs.

## Step 0: Get your Razorpay keys ready

Razorpay Dashboard → turn on **Test Mode** → **Account & Settings** → **API Keys**.

- You need the **Key ID** and the **Key Secret**.
- The secret is shown only once, when the key is made. Look in your Downloads
  folder for a file like `rzp-key.csv` that Razorpay may have downloaded then.
- Can't find it? Click **Regenerate Test Key** and copy both values. The Key ID
  changes too: use the new one below.

Also open your `.env` file (`open -e ~/ethical-hacking-course/.env`) and copy the
text after `RESEND_API_KEY=`.

## Step 1: Create the Web Service

1. Render Dashboard → **+ New** (top right) → **Web Service**.
   Not **Static Site**! The right form has **Start Command** and **Instance Type**.
   If you see **Publish Directory**, you picked Static Site: go back.
2. Pick the same GitHub repo your site uses → **Connect**.
3. Fill in the form:

| Field | What to put |
|---|---|
| Name | `inverse-matrix-web` |
| Language | `Node` |
| Branch | the one already shown (usually `main`) |
| Region | `Singapore` (closest to India) |
| Root Directory | leave empty |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | **Free** |

4. **Environment Variables**: click **+ Add Environment Variable** three times:

| NAME_OF_VARIABLE | value |
|---|---|
| `RESEND_API_KEY` | your Resend key from `.env` |
| `RAZORPAY_KEY_ID` | your Razorpay Key ID (`rzp_test_UAM1SXwmXCfgmL` unless you regenerated) |
| `RAZORPAY_KEY_SECRET` | your Razorpay Key Secret |

No quotes, no spaces before or after.

5. Click **Deploy Web Service**. Wait a few minutes until it says **Live**.

## Step 2: Test on the new address first

At the top of the new service page there is a link like
`https://inverse-matrix-web.onrender.com`. Open it, make a test payment as before,
then click **Confirm Email**. You should see "✓ Email confirmed! Check your
email." and get the email. Your real site keeps working while you test.

## Step 3: Move your domain

1. Dashboard → open your **old Static Site** → **Settings** → **Custom Domains**
   → delete `ethicalinverse.space` and `www.ethicalinverse.space`.
2. Dashboard → open **inverse-matrix-web** → **Settings** → **Custom Domains** →
   **+ Add Custom Domain** → type `ethicalinverse.space` → **Save** → **Verify**.
   If `www.ethicalinverse.space` doesn't appear by itself, add it the same way.

Nothing to change at Hostinger: your domain already points to Render.
The site may be down for a minute or two while the domain moves.

## Step 4: Final check

Open `https://ethicalinverse.space`, make a test payment, click Confirm Email.

If you see an error:

| Message | Fix |
|---|---|
| Could not send the email | Domain is still on the old Static Site (Step 3) |
| Email is not set up on the server yet | A key is missing: inverse-matrix-web → Environment |
| We could not verify your payment | Wrong `RAZORPAY_KEY_SECRET`, or it doesn't match `RAZORPAY_KEY_ID` |

When it all works, you can delete the old Static Site.

## Later

- **Course link:** inverse-matrix-web → Environment → add `COURSE_DRIVE_LINK` = your
  Google Drive link → Save. The congratulations email then
  shows the "Open Your Course" button.
- **Updates:** upload changed files to GitHub as usual. Render updates the site
  by itself.
- **Free plan:** the service sleeps after about 15 minutes with no visitors, so
  the first visit after that can take up to a minute to load.
