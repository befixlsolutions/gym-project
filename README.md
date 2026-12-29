# Aaroh

A fitness web app in English and Hindi. A short quiz builds a training week from your days, equipment and joints to protect. The app then runs each session, suggests the next weight, shows what has recovered and tracks food and progress.

Orange means work and blue means rest, on every screen.

## Run it

You need Node 22 and a MongoDB database.

```sh
npm install
cp server/.env.example server/.env   # then fill it in
npm run dev
```

The web app opens on http://localhost:5173 and the API on http://localhost:4000. The first start downloads the free exercise art (about 25 MB). Without a connection the app still runs with its own 30 animated moves.

### Environment

| Name | Needed | What it is |
|---|---|---|
| `MONGODB_URI` | Always | Connection string with a database name |
| `JWT_SECRET` | In production | Long random value that signs logins. The API refuses to start in production without it. |
| `CLIENT_ORIGIN` | If the web app is on another domain | Allowed origin. Default `http://localhost:5173` |
| `PORT` | No | API port. Default `4000` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_PLAN_ID`, `RAZORPAY_WEBHOOK_SECRET` | To sell Coach | See [Payments](#payments). All four or none. |

Make a secret with `openssl rand -base64 48`.

## Checks

```sh
npm run check   # types
npm test        # plan, camera rules, motion figure, training logic, who has Coach
npm run build -w client

# The payment API against a stand-in Razorpay. Needs a throwaway database.
TEST_MONGODB_URI=mongodb://localhost:27017/aaroh-billing-test npm run test:billing
```

## Where things are

| Path | What it holds |
|---|---|
| `shared/` | Rules used by both sides: plan builder, weight suggestions, recovery, weekly climb, foods |
| `client/src/motion/` | The animated figure, drawn from joints in code, and the body map |
| `client/src/pages/` | One file per screen |
| `client/src/locales/` | All text, `en.json` and `hi.json` |
| `server/src/app.ts` | The API |
| `shared/billing.ts`, `server/src/billing.ts` | Coach price, who has access, and the Razorpay routes |
| `scripts/fetch-media.mjs` | Downloads the RepDB art at build time |

### Add an exercise

1. Add it to `shared/exercises.ts` with both languages.
2. Add a pose to `client/src/motion/rig.ts`. A pose takes `p`, from 0 at the start to 1 at the hardest point, and returns the joints.
3. Run `npm test`. It fails if a bone stretches, a planted hand slides or a pose is missing.

### How the numbers work

- **Next weight:** when every planned set reaches the top of the rep range, the weight goes up by 2.5 kg, or 5 kg for barbell legs and hips. If the best set falls below the range, it goes down one step. Otherwise it stays and the target is one more rep.
- **Recovery:** 24 hours plus 6 for each hard set, up to 72 hours. A muscle that only helps counts half. This is an estimate from logged sets, not a measurement.
- **Calories and protein:** Mifflin-St Jeor with a training-day factor, and 1.6 to 1.8 g of protein per kilogram.

## Payments

Coach costs ₹799 a month through Razorpay Subscriptions, by UPI Autopay or card. While the Razorpay values are empty, checkout is closed and all coach notes are free to read. Once all four are set, the first day of notes stays free and the rest needs Coach.

1. In the Razorpay dashboard, switch to **Test mode** and create API keys. Put `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `server/.env`.
2. Turn on UPI under **Subscriptions → Settings**.
3. Run `npm run razorpay:plan`. It finds or makes the monthly plan and prints `RAZORPAY_PLAN_ID`.
4. Add a webhook to `https://your-domain/api/billing/webhook` with every `subscription.*` event. Choose a long random secret and set it as `RAZORPAY_WEBHOOK_SECRET` too.
5. Buy Coach once with a Razorpay test card, then cancel it. The screen says "Test mode" while test keys are in use.
6. For real money, finish Razorpay's KYC and repeat steps 1 to 4 in **Live mode**. The keys, plan and webhook are separate there.

Keep the keys in `server/.env` or the Vercel settings, never in the repository.

The server refuses to sell a plan that is not exactly ₹799 a month. To change the price, change `COACH_INR` in `shared/billing.ts` and run step 3 again. People who already pay keep their old price.

## Deploy

`vercel.json` is ready for Vercel. Set `MONGODB_URI` and `JWT_SECRET` in the project settings before the first deploy, and the four Razorpay values when you want to sell Coach.

## Credits and licences

See [THIRD_PARTY.md](THIRD_PARTY.md). Two rules matter most: keep the RepDB credit visible, and do not commit `client/public/repdb`.

Aaroh is training education, not medical care.
