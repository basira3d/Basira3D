# Basira 3D — Netlify website (orders by email)

Customer fills the form → taps **Envoyer ma commande** → the order lands in your Gmail inbox.
No WhatsApp step, no extra action for the customer. They get an order number on screen; you call them to confirm.

## Structure
- `public/` — the website (only this folder is public)
- `netlify/functions/commandes.mjs` — receives the order, validates it, recomputes the price, sends the email
- `netlify.toml` — publish folder + functions folder
- `.env.example` — the settings you must create on Netlify (see below)

## 1) Gmail setup (5 minutes, once)
1. In the Gmail account that will send orders: Google Account → Security → turn on **2-Step Verification**.
2. Google Account → Security → **App passwords** → create one named "Basira site". Copy the 16 characters.
   (A normal Gmail password will NOT work.)

## 2) Netlify setup
1. Push this folder to GitHub, import it in Netlify (build command: empty; Netlify reads `netlify.toml`).
2. Project configuration → Environment variables → add:
   - `GMAIL_USER` = the Gmail address
   - `GMAIL_APP_PASSWORD` = the 16-character app password
   - `ORDER_TO` = (optional) where orders go; defaults to `GMAIL_USER`. Several people: `a@gmail.com,b@gmail.com`
3. Redeploy (variables only apply to new deploys).
4. **Place a real test order** on the live site and check the email arrives (also check Spam the first time).

Never put the app password in `public/` or in the code. It lives only in Netlify's variables.

## What the function protects you from
- Price is recomputed on the server, a customer editing the page can't change it.
- Invalid animals/colours/wilayas/phones are rejected; text is escaped in the email.
- Hidden honeypot field + "submitted too fast" check silently drop most bots (they get a fake OK, no email).
- If Gmail fails, the customer sees "Réessayez" and the full order is written to the function log
  (Netlify → Logs → Functions), so an order is never silently lost.

## Things to know
- **No customer confirmation email**: the form doesn't collect an email address, so only you are notified.
- **Delivery fee** is not computed: the email says "à confirmer" and you give the exact price on the call.
- **Gmail limits**: a personal Gmail can send ~500 emails/day, far above a small shop's orders.
- **Cost**: each order is one tiny function run (compute credits, negligible next to the 300 free monthly credits).
- Orders exist only in your inbox: archive them or label them in Gmail, there is no dashboard.

## Test without sending anything
`MAIL_DRY_RUN=1` makes the function log the email instead of sending it.
Locally: `npm install`, copy `.env.example` to `.env`, run `npx netlify dev`.

## Still to check (prices)
7–10 letters use 2,400 DA each (the stated "up to 10 letters" ceiling). If your price grid differs, change
`PRICE_BY_LETTERS` in BOTH `public/assets/app.js` and `netlify/functions/commandes.mjs`.
Same for the delivery starting price shown on the site (`officeDeliveryFrom`).

## UI features
Illustrated SVG animals, keychain-style preview with clickable keys and sound, animated hero demo, sticky live
preview on mobile, 9-animal gallery, per-field validation, bilingual FR/AR with full RTL.
