# Mintframe — Finance Visual Framework Studio

Mintframe turns a finance script into a sequenced set of editable, publication-ready visuals. The storyboard splitter, templates, math, and exports work locally without an API key.

## Run locally

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If that port is in use, Next.js prints the alternate local URL.

## Create a storyboard

1. Paste a Short or YouTube script, or load the prefilled multi-paragraph 60-second sample.
2. Select **Generate storyboard**. Mintframe creates 4–8 ordered scenes: a hook, framework visuals matched to script topics, and a takeaway.
3. Select a scene in the strip to edit it. Use the up/down arrows to reorder, the trash icon to delete, or **Add scene** to make another editable slide.
4. Choose **16:9 YouTube Slide**, **9:16 Shorts / Reels**, or **4:5 Carousel** in the canvas bar. Layouts reflow for the selected format.
5. Customize the title, labels, numbers, palette, and currency. Scene edits and the active draft save automatically in this browser.

## Brand kits

Open **Brand kits** to configure or apply a channel preset across every storyboard scene. Four starter themes are included: Midnight Wealth, Clean Editorial Light, Emerald Mint, and Warm Paper. Each kit can store primary, secondary, accent, and background colors; a Modern Sans, Editorial Serif, or Tabular Mono pairing; a default currency; and an optional watermark handle. Save, apply, and remove custom kits in the drawer.

## Finance math

- **Budget and paycheck:** Enter take-home pay and edit percentages. The visuals recalculate each category amount and proportional bar.
- **Compound growth:** Edit monthly contribution, annual return, and years. The chart plots annual values and shows projected value, total contributions, and estimated interest. The example assumes end-of-month contributions and a constant annual rate divided into monthly periods.
- **Emergency fund:** Enter monthly expenses and monthly savings. Milestones recalculate from expenses, and the time-to-six-month goal is estimated as target divided by monthly savings, without interest.
- **Debt payoff:** Enter a balance, monthly payment, and APR. The estimate applies monthly interest before each payment; it excludes fees and other account-specific terms.

## Preview and export

- **Play Animation** previews growing bars, drawing growth curves, and counting values over 2.5 seconds.
- **SVG** downloads a crisp vector slide.
- **PNG** downloads a 2× raster slide. Enable **Transparent background** to omit the canvas fill and export an alpha channel.
- **WebM** records a 2.5-second motion graphic locally using Canvas capture and `MediaRecorder`. Use a current browser with WebM recording support; MP4 export is not included.
- **Download All Slides (.ZIP)** exports each scene as an SVG and 2× PNG, plus a storyboard text file, in one archive.

## Free and Lifetime Pro

- Free users get 3 standard single-slide PNG exports per month. Credits reset automatically by calendar month and are stored in `localStorage`; free PNG files include `Made with Finance Visual Studio` in the corner.
- Lifetime Pro unlocks unlimited exports, ZIP, transparent PNG, WebM, custom Brand Kits, and watermark removal. The `Upgrade to Pro` modal opens for gated actions or when monthly credits run out.
- Pro unlocks with a unique license key issued by Gumroad. `POST /api/verify-license` checks the key with Gumroad using the server-side `GUMROAD_PRODUCT_ID` Worker variable. Verified keys are saved in this browser and checked again when the studio opens.
- **Preview Pro (5 Mins)** activates a one-time, 5-minute local trial. It is stored in `localStorage` and cannot be restarted on that device.
- The checkout CTA uses `NEXT_PUBLIC_CHECKOUT_URL` when set, otherwise it opens the configured Gumroad checkout.

## Local data and privacy

The storyboard draft, saved brand kits, verified Gumroad license key, trial, and free export credits use browser `localStorage`; they are not synced to an account and may be cleared with browser data. The license key is sent to Gumroad's verification endpoint when Pro is activated and when the studio opens. Export a ZIP to keep a portable copy. The storyboard splitter is deterministic and runs in the browser without sending scripts to an AI service.

An optional OpenAI-compatible single-framework endpoint remains available at `POST /api/parse-script`. To configure it, copy `.env.example` to `.env.local` and set `AI_API_KEY`; `AI_BASE_URL` and `AI_MODEL` can be adjusted. Keep the key server-side. `NEXT_PUBLIC_CHECKOUT_URL` is public. `GUMROAD_PRODUCT_ID` is read only by the server route.

## Verify

```bash
npm run lint
npm run build
```

## Cloudflare Worker deployment

`wrangler.jsonc` defines the deployed Worker as `finance-visual-framework-studio`. Its `WORKER_SELF_REFERENCE` service binding uses the exact same Worker name. The Cloudflare OpenNext adapter generates `.open-next/worker.js` and `.open-next/assets` from the Next.js build.

For Cloudflare Workers Builds, set the **Build command** to `npm run build:worker` and the **Deploy command** to `npx wrangler deploy`. The adapter build command runs `next build` and prepares the Worker output before Wrangler deploys it. Set `NEXT_PUBLIC_CHECKOUT_URL` as a build variable if you need to override its default. Add `GUMROAD_PRODUCT_ID` under the deployed Worker's **Settings → Variables and Secrets** so the verification route can read it at runtime.

In Gumroad, enable the product's license keys from **Content → Insert → License key** and copy the product ID shown in that license-key block. Set that ID as the Worker's `GUMROAD_PRODUCT_ID` variable. Gumroad then issues each buyer a unique key for the receipt and product content.

Run `npm run preview` to preview locally in the Workers runtime or `npm run deploy` to build and deploy from a machine authenticated with Wrangler.

The public checkout and license defaults are:

```env
NEXT_PUBLIC_CHECKOUT_URL=https://zainamjad3.gumroad.com/l/fxfvog
GUMROAD_PRODUCT_ID=<copy from the Gumroad License key block>
```

All figures are illustrative, not financial advice, investment recommendations, or guarantees of future returns. Review each scene and its assumptions before publishing.
