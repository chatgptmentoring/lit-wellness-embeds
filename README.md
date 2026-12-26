# LIT Wellness Solutions — Wix HTML embeds

Custom-designed sections that drop into the existing Wix site as HTML embeds,
served from GitHub Pages. Design spec = `LITWellness_Wix_Build_Guide.md`
(Newsreader/Karla, `#355D80`, `#A9502F`) and `LitWellnessSolutions Redesign Audit.pdf`.

---

## One-time setup

### Step 1 — Put this folder on GitHub Pages

1. Create a new **public** repo on GitHub, e.g. `lit-wellness-embeds`.
2. Upload **the contents of this `wix-embeds` folder** to the repo root
   (so `01-trust-marquee.html` and the `shared/` folder sit at the top level).
3. Repo → **Settings → Pages** → Source: **Deploy from a branch** →
   Branch: `main`, folder: `/ (root)` → **Save**.
4. Wait ~1 minute. Your base URL is now:

   ```
   https://YOUR-USERNAME.github.io/lit-wellness-embeds/
   ```

5. Test it: open `https://YOUR-USERNAME.github.io/lit-wellness-embeds/preview.html`
   — you should see both sections, and the toolbar should say “auto-height ok”.

> Public repo is required for free GitHub Pages. Nothing sensitive lives here —
> just markup. Every file carries `<meta name="robots" content="noindex">` so
> Google will not index these files and they cannot compete with the real site.

### Step 2 — Turn on auto-resize in Wix (do this once, ever)

Without this, every embed box has a fixed height you'd have to tune by hand for
desktop **and** mobile, on every section. With it, embeds size themselves.

1. In the Wix Editor: **Site → Site History → save a restore point first.**
2. Top bar → **Dev Mode → Turn on Dev Mode.** (Reversible. It does not change
   anything on the live site by itself.)
3. A code panel opens at the bottom. In the file tree on its left, click
   **Site** (the `masterPage.js` file) — *not* Page Code.
4. Paste in the entire contents of `velo/masterPage.js` from this folder.
5. **Save.**

That's it. It runs on every page of the site automatically.

---

## Adding an embed to a page

1. In the Editor, click **Add Elements → Embed Code → Embed HTML**.
2. Drag the box roughly where the section belongs.
3. Click **Enter Code** → choose the **Website address (URL)** tab.
4. Paste the embed's URL, e.g.
   `https://YOUR-USERNAME.github.io/lit-wellness-embeds/01-trust-marquee.html`
5. Click **Apply**.
6. Stretch the box **full width** (drag the side handles to the edges, or use the
   stretch toggle in the element's layout panel). Width matters; height doesn't —
   the Site Code snippet handles height.
7. **Save.** Then **Preview** to check it — embeds often show as a grey box in
   the Editor canvas and only render properly in Preview and on the live site.

**That is the last time you touch Wix for that section.** Any future change to
the design or copy is a file edit here → push to GitHub → the live site updates
itself within a minute. No re-pasting.

---

## Rules that keep this safe

| Rule | Why |
|---|---|
| Never put a page's **H1 or keyword copy** inside an embed | iframe content is a separate document — Google does not credit it to the Wix page. The 5 keyword-assigned pages (`/`, `/blog`, `/free-resources`, `/culture-of-wellness`, `/mindful-eating-freedom`) must keep real, native Wix text |
| Every embed file keeps its `robots: noindex` meta | stops the GitHub copy competing with the real site |
| Links get `target="_top"` (internal) / `_blank` (external) | otherwise a click loads the page *inside* the little embed box. `shared/embed.js` does this automatically |
| Images come from `static.wixstatic.com` (her Media Manager) | never hotlink the live site's rendered pages; Media Manager URLs are stable and CDN-served |
| Anything Tanya will want to edit herself stays native Wix | she can't edit embedded sections in the Editor |

---

## Files

```
shared/tokens.css   Design tokens — colours, fonts, radii. Change once, all embeds update.
shared/base.css     Reset, type scale, buttons, reveal animation.
shared/embed.js     Auto-height reporting + scroll reveal + link target fixing.
shared/fit.js       Fit-to-box for Wix Classic mobile boxes (13, 14). Load before embed.js.
velo/masterPage.js  The snippet that goes into Wix Site Code (once).
preview.html       Local/hosted test harness. Mimics exactly what Wix does.
NN-name.html        One embed per file.
```

## Section heights — one number each, desktop AND mobile

Live base URL: **https://chatgptmentoring.github.io/lit-wellness-embeds/**

Verified identical at 320 / 390 / 600 / 749 / 750 / 1000 / 1440 / 1920px.
Set the Wix section height once in desktop view; Mobile view never needs
touching.

| # | File | Height | Page |
|---|---|---|---|
| 01 | `01-trust-marquee.html` | 66 | Home |
| 02 | `02-five-pillars.html` | 592 desktop / ~570 mobile slider | Home |
| 03 | `03-pain-points.html` | **250** desktop / ~440 mobile (stacked) | Home |
| 04 | `04-how-we-help.html` | 218 desktop / ~460 mobile (stacked) | Home |
| 05 | `05-services-grid.html` | 656 | Home |
| 06 | `06-testimonials.html` | 388 desktop / ~470 mobile slider | Home |
| 07 | `07-final-cta.html` | 640 | Home |
| 08 | `08-speaking-topics.html` | 342 | /speaking |
| 09 | `09-speaking-videos.html` | 1232 | /speaking |
| 10 | `10-insurance-steps.html` | 400 desktop / ~470 mobile (swipe cards + step nav) | Home + /insurance-coverage |
| 11 | `11-books.html` | **1110** desktop / **~1340 mobile** | Home + /books |
| 12 | `12-hero-visual.html` | 620 | Home hero, beside native text |
| 13 | `13-hero.html?native-h1` | 680 desktop / **~500 mobile** | Home hero — full design, native Wix H1 directly above (recommended) |
| 13 | `13-hero.html` | 800 desktop / **~650 mobile** | Home hero — full design incl. headline (no readable H1; see below) |
| 14 | `14-video-library.html` | 830 desktop / **~940 mobile** | /speaking — full library, all 32 talks (replaces 09) |
| 15 | `15-ask-tanya.html` | 680 desktop / ~600 mobile | Optional full chat panel for an "Ask Tanya" page (the bubble on every page is `tanya-ai/tanya-ai.js` via Wix Custom Code) |
| 18 | `18-privacy-policy.html` | 900 desktop / 720 mobile (document scrolls inside) | /privacy-policy — includes the Consumer Health Data Privacy Notice |
| 19 | `19-terms-and-conditions.html` | 900 desktop / 720 mobile (document scrolls inside) | /terms-and-conditions |
| 16 | `16-who-we-are-video.html` | box width × ~0.56 + 58 (560 wide → 372; mobile 300 → 215) | Home "Who we are" — video beside the native text |
| 17 | `17-food-strip.html` | 84 | Home — sliding "It isn't just about the food!" strip |
| 20 | `20-insurance-coverage.html` | ~3450 desktop (3720 at a 980 window) / ~4900 mobile | /insurance-coverage — the whole page: hero, steps, what we work on, first session, questions, CTA |
| 21 | `21-food-isnt-the-problem.html` | ~4430 desktop (4660 at a 980 window) / ~5650 mobile | /food-isnt-the-problem — landing page for the new book, with an "Ask Tanya AI about this book" button |
| 22 | `22-awards.html` | 450 desktop (470 at a 980 window) / ~840 mobile | Awards strip for any light section — Books, Speaking, About. Same three awards as the home hero, shown open. The BusinessRate card shows the June 2026 Top 10% award in front (`assets/award-businessrate-top10-2026.png`), Best of 2026 behind |
| 23 | `23-speaking-stages.html` | 64 desktop / 84 mobile | /speaking — slim band of event names under the hero. Section colour #223E56. `?p=transport` = transportation names (label "Trusted across transportation"); `?p=about` = awarding bodies (label "Recognized by") |
| 24 | `24-speaking-gallery.html` | 1074 desktop / 561 mobile (swipe rail) | /speaking — "Moments from Tanya's events" photo gallery, 7 pictures (NATERA 2026 photo and IFAH 2021 panel promo in `assets/`). Section colour #FFFFFF |
| 25 | `25-speaking-testimonials.html` | 724 desktop / 779 mobile | /speaking — the four event-host testimonials, one at a time. Section colour #FFFFFF. `?p=transport` = 3 fleet quotes (690 desktop, 656 at 980 / 790 mobile); `?p=about` = 5 client and partner quotes (780 desktop / 840 mobile) |
| 26 | `26-speaking-book.html` | 663 desktop / ~1040 mobile | /speaking — closing "Bring Tanya to your next event or podcast" band. Section colour #355D80. `?p=transport` = no photo, centred fleet CTA (540 desktop / 670 mobile); `?p=about` = Health 2.0 photo, consultation + capability statement (690 desktop / 960 mobile) |
| 27 | `27-results.html` | 600 desktop / ~1040 mobile | /transportation-health — "Proven results" stat cards (Koch Companies results, 25% of turnover tied to health). Section colour #FFFFFF |
| 28 | `28-natera.html` | 580 desktop / 760 mobile | /transportation-health — NATERA 2026 panel: group photo, the three topics, highlight video button (Vimeo). Section colour #FCF8ED |
| 29 | `29-programs.html` | 555 desktop / 1190 mobile | /mindful-eating-freedom — four program cards, each linking to its program page. Section colour #FCF8ED |
| 30 | `30-client-quotes.html` | 815 desktop / 810 mobile (swipe rail) | /mindful-eating-freedom — the client quotes from the old page, no names given. Section colour #FFFFFF. The page also uses `23?p=mindful` (64 / 84) and `26?p=mindful` (640 / 970) |
| 31 | `31-culture-compare.html` | 650 desktop / 1370 mobile | /workplace-wellness — "Culture of wellness vs. workplace wellness" comparison, in the wording of the old infographic. Section colour #FCF8ED. The page also uses `23?p=corporate` (64 / 84), `25?p=corporate` (700 / 845), `26?p=corporate` (640 / 950) and `14?band=flat&cat=culture` |
| 32 | `32-in-numbers.html` | 500 desktop / 910 mobile | /how-we-excel — four facts (25+ years, 500+ reviews, 18 states, Koch retention), each linking to its page. The band paints itself white. The page also uses `23?p=excel` (64 / 84), `25?p=excel` (730 / 845), `26?p=excel` (640 / 890) and `14?band=flat` (all talks) |
| 33 | `33-values.html` | 540 desktop / 720 mobile | /culture-of-wellness — eight of the seventeen "X in place of Y" values; all seventeen are native text. The band paints itself white. The page also uses `23?p=culture` (64 / 84), `25?p=culture` (700 / 845), `26?p=culture` (640 / 940) and `14?band=flat&cat=culture` |
| 34 | `34-tip-sheets.html` | 620 desktop / 830 mobile | /free-resources — the three one-page PDF tip sheets, each card opens its PDF. The band paints itself white. The page also uses `23?p=free` (64 / 84), `26?p=free` (no photo, 540 / 710) and `14?band=flat` (all talks) |
| 35 | `35-where-to-start.html` | 590 desktop / 880 mobile | /founder-tanya-jolliffe-dietitian-nutritionist (Work with Tanya) — six "I want…" tiles that lead to the right service page. The band paints itself white. The page also uses `23?p=work` (64 / 84), `26?p=work` (no photo, 540 / 680), `22-awards.html` (480 / 720: keep the phone box at 720, a taller box cuts the last card) and `14?band=flat&cat=story` |
| 36 | `36-path-finder.html` | 470 desktop / 940 mobile | /nutritional-therapy-services (Nutrition Services) — pick the line that sounds most like you, and the card shows where to start. Nothing is stored or sent. See-through: takes the section colour (cream). The page also uses `23?p=nutrition` (64 / 84), `10-insurance-steps.html?p=nutrition` (540 / 600, title shown, paints itself white, insurance page wording), `25?p=nutrition` (660 / 720) and `26?p=nutrition` (no photo, 540 / 640) |

### 16 — who we are video

"Get To Know L I T Wellness Solutions" (`youtube.com/watch?v=6WETGov_hCs`,
verified embeddable) in a framed poster that plays in place, with "Learn more"
to /ignitechange. **The "Who we are" heading and paragraph stay native Wix** —
they carry assigned keywords; this embed has none. It fills any box; the
height above gives a true 16:9 picture.

### 17 — food strip

"It isn't just about the food!" sliding on a blue band, alternating white and
tan, with a bobbing 🍎 between repeats. Decorative; pauses on hover; static
for reduced-motion visitors.

### 11 — books

Features **Food Isn't the Problem** (published August 31, 2026 · 224 pages ·
LIT Wellness Solutions · ISBN-13 979-8234147899) as an animated 3D book on a
sunrise background taken from its cover, with *The Mindful Me Journey* below.
Buy links: paperback `amazon.com/dp/B0HHCBCQGB`, Kindle `amazon.com/dp/B0HGM7RF35`.
Prices are deliberately not shown — they change. Copy comes only from the
cover and her Amazon description. Cover: official Amazon image resized to
`assets/food-isnt-the-problem.jpg` (720px).

### 14 — video library

One player plus a scrollable playlist of all 32 talks from `links.txt`, with
category tabs (Driver Health 7 · Mindful Eating 7 · Wellness Culture 7 ·
Podcasts & Interviews 5 · Her Story & Awards 6) and search. Shows a still
poster until someone presses play, so the page never loads 32 YouTube
players. Talks play in place (youtube-nocookie). Carries its own heading —
/speaking has no assigned keywords, so no native H2 is needed.

URL options: `?band=flat` paints one solid #1D3449 (for a full-width Wix
section painted the same colour, as on the new /speaking). `?cat=driver` (or `eating`, `culture`, `podcast`, `story`)
opens on one topic — e.g. `14-video-library.html?cat=driver` on
/transportation-health. `?v=VIDEO_ID` opens on a specific talk.

All 32 IDs verified public and embeddable (Sep 2026). To add a talk, add one
line to `TALKS` in the file; the height does not change.

### 13-hero on mobile (Wix Classic)

The Classic mobile view is a fixed 320px page and **the embed box height is
set separately there** — it does not follow the embed's content, and Wix page
code cannot resize an HTML embed. Left at Wix's default the box is ~200px tall.

13-hero therefore **fits itself to whatever box it gets**: too short and the
whole hero scales down, too tall and it centres on the same background. It is
never cropped. For it to look right, in **Mobile view** select the embed, drag
its side handles to the page edges, and drag the bottom handle down to about
the mobile height above. Being 20-40px off is invisible.

`wix-mobile-sim.html` reproduces the Classic mobile box sizes for testing.

Held constant by three mechanisms: grids keep their column count from
750px up and shrink the cards rather than wrapping; below 750px they
become sideways-scrolling rails instead of stacking; and each embed sits
in a `.locked` wrapper whose min-height clears its own tallest layout.
Cards have fixed heights, images use fixed pixel heights with
`object-fit` rather than aspect ratios, and long titles are line-clamped.

**Re-measure after any content change.** Adding a card to a rail is free;
adding a ROW is not, and neither is a longer heading.

### Which homepage sections may be embedded

Build Guide 10.2 assigns keywords to most homepage sections, and Google does
not read iframe content, so:

| Homepage section | Keywords assigned? | Approach |
|---|---|---|
| Hero / H1 | yes | **native H1** + embed 12 beside it, or native H1 + embed `13-hero.html?native-h1` below it |
| Trust strip | no | embed 01 |
| Sound familiar? | H2 only | native H2 + embed 03 |
| How we help | H2 only | native H2 + embed 04 |
| Who we are | yes | **native Wix** |
| Insurance | H2 only | native H2 + embed 10 |
| 5 Pillars | no | embed 02 |
| Services grid | card titles | native H2 + keyword sentence, then embed 05 |
| Testimonials | no | embed 06 |
| Final CTA | brand name, already native | embed 07 |

Pages *without* assigned keywords (`/speaking`, `/books`, `/faq`, `/contact`,
`/insurance-coverage`, the About pages) can be embedded much more freely.

## Embed index

| # | Own heading? | Notes |
|---|---|---|
| 01 trust marquee | n/a | decorative |
| 02 five pillars | yes, no keywords | blue band, full-bleed |
| 03 pain points | **no — native H2 required above** | transparent |
| 04 how we help | **no — native H2 required above** | transparent |
| 05 services grid | **no — native H2 + keyword sentence above** | card 6 -> Fay until /insurance-coverage exists |
| 06 testimonials | no | attribution slots empty pending real names |
| 07 final CTA | yes | "Wellness Solutions" is already native site-wide |
| 08 speaking topics | **no — native H2 required above** | copy needs Tanya's sign-off |
| 09 speaking videos | **no — native H2 required above** | replaces the homepage video library |
| 10 insurance steps | **no — native H2 required above** | coverage wording must not be strengthened |
| 11 books | yes | Food Isn't the Problem featured with paperback + Kindle links; Mindful Me Journey below |
| 12 hero visual | n/a — no text at all | **H1 stays native Wix**; place beside it |
| 13 hero (full) | optional | Replaces 12 + the native hero copy. Buttons: Book Free Consultation (Healthie) + Check Your Insurance (Fay). Use `?native-h1` to hide its headline + eyebrow and keep a real Wix H1 above it. Without the parameter the homepage loses its H1 keywords (*nutrition support*, *strict diets*) |

### Deliberately NOT embedded

| Thing | Why it stays native Wix |
|---|---|
| FAQ | Q&A is high-value indexable text and Tanya edits it herself |
| Contact / eBook forms | Wix Forms handle delivery and storage |
| Hero, insurance heading, "who we are" | carry assigned homepage keywords |
| Header, footer, nav | sitewide, and the nav restructure is the audit's #1 item |

### Images

All served from Tanya's own Wix account through the **CDN resizer**, never
the bare original. Appending `/v1/fit/w_N,h_N,al_c,q_85,enc_auto/name.ext`
to a `static.wixstatic.com` URL resizes on request and `enc_auto` serves
AVIF to browsers that take it. This matters more than it sounds:

| Image | Original | Resized (AVIF) |
|---|---|---|
| 2026 award badge | 5.5 MB | 6.6 KB |
| Logo | 2.2 MB | ~35 KB |
| Mindful Me cover | 1.8 MB | 26 KB |
| Portrait | — | 89 KB |

**Never reference a bare `static.wixstatic.com` URL in an embed.**

### Outstanding

| Item | Needed from |
|---|---|
| Testimonial attributions | Tanya |
| High-res speaking photo | Tanya |

