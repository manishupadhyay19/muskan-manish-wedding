# Manish & Muskan: Animated Wedding Invitation

A single-page, mobile-first animated invitation for the wedding of **Manish Upadhyay** and **Muskan Joshi**
(22, 23 and 24 January 2027, Ranayara near Jaora, M.P. and Choti Sadri). It is plain HTML, CSS and JavaScript, with
**no build step and no server**. Open `index.html` in a browser to see it. Any static host can serve it.

## What the guest sees

1. **Opening gate**: maroon-and-gold doors with an "Open Invitation" seal. Tapping it opens the doors and starts the music.
2. **Hero**: the couple's photo in an arch, names, dates, a live countdown, and falling marigold petals.
3. **22 Jan (Ranayara)**: Haldi and DJ Night.
4. **23 Jan (Ranayara)**: Mata Pujan and rituals, then Pratibhoj (dinner).
5. **24 Jan, baraat journey**: scrolling moves the baraat along a road from Ranayara to Choti Sadri, with a km counter and a sky that goes from night to sunrise.
6. **24 Jan (Choti Sadri)**: Chidi Tilak and Sagai, Fera, and the Reception (with fireworks).
7. **Venues**: Google Maps for both places, plus a route between them.
8. **How to reach**: nearest airport, railway station and road notes for both places.
9. **Footer**: closing blessing, optional Call/WhatsApp buttons, and a Share button.

Every function has an "Add to calendar" button (it downloads a `.ics` file), and one button saves all dates.

## Files

```
wedding-invitation/
├── index.html        all text, times, venues, maps  (most edits happen here)
├── style.css         colours, fonts, sizes, animations
├── script.js         behaviour; settings are in CONFIG at the top
├── music.js          built-in soft backup tune (used only if the song file is missing)
├── README.md         this file
└── assets/
    ├── couple.webp   hero photo (transparent cut-out)
    ├── music.m4a     background song (plays when guests open the invitation)
    └── README.txt    short note about the assets
```

## Preview it on your computer

Double-click `index.html`, or run `open index.html` in Terminal on a Mac.
To see the phone layout in Chrome, press **⌘ + Option + I**, then **⌘ + Shift + M**.
After any edit, save the file and **hard-refresh** the browser (⌘ + Shift + R).

---

## How to change things

### Change a function's time

Open `index.html` and find the function's `<article class="event"> ... </article>` block. Change **two** things:

| What | Where in the block | Example |
|---|---|---|
| The time guests **see** | `<p class="time">2:00 PM</p>` | `3:00 PM` |
| The time the **calendar** uses | `data-start="2027-01-22T14:00"` (24-hour, India time) | `2027-01-22T15:00` |

Optionally, change `data-dur` (length in minutes) so the calendar entry has the right duration.

- **Baraat time:** it is in the `<section class="journey">` block. Change the text `24 January · 6:00 AM` (class `j-eyebrow`) **and** that section's `data-start`.
- **Countdown:** if the **first** function of the wedding changes, also update `countdownTo` in `script.js` (`CONFIG`).

### Change a date or weekday

- The big day header, e.g. `<span class="num">22</span> ... <em>Friday</em>`. There is one per day.
- The `data-start` of each event on that day.
- The hero line `22 · 23 · 24 January 2027`, the three day buttons under the welcome text, and the `<title>` and description at the top.
- `countdownTo` in `script.js`.

### Change the text of a function

Inside the event's block, edit `<h3>` (the name) and `<p class="desc">` (the one-line description).

### Add or remove a function

- **Add:** copy a whole `<article class="event"> ... </article>` block, paste it in the right day, and edit the text, `data-start`, `data-dur` and the time.
- **Remove:** delete that whole block.

### Change a venue or map

In the **VENUES** section, each venue card has two links:

1. The map shown on the page: `<iframe src="https://maps.google.com/maps?q=Ranayara@23.7983417,75.0114612&z=12&output=embed">`
   The part after `q=` is `Name@latitude,longitude`. `z` is the zoom (bigger = closer).
   To get coordinates: in Google Maps, right-click the exact spot and click the numbers at the top of the menu.
2. The **"Open in Google Maps"** button's `href`. Paste any Google Maps share link.

Also update the `data-map` and `data-loc` on the events held at that venue (they go into the calendar file).

### Change airport, station or road notes

Edit the **HOW TO REACH** section in `index.html`. **The distances there are estimates, so please verify them.**

### Change names, blessing or closing lines

- Opening screen names: search for `GATE` in `index.html`.
- Hero names, blessing and dates: search for `HERO`.
- Closing lines: search for `FOOTER`.

### Show Call / WhatsApp buttons

In `script.js`, fill in `CONFIG.contact`:

```js
contact: { phone: '919876543210', whatsapp: '919876543210' }
```

Use digits with the country code and no `+` or spaces. Leave a value as `''` to hide that button.

### Change the baraat distance or captions

- Distance: `CONFIG.totalKm` in `script.js`.
- Captions under the counter: the `lines` list in `startJourney()` in `script.js`.
- Place names on the road: the two `<text class="lbl">` lines in the journey section of `index.html`.
- How long the scroll animation lasts: `.journey { height: 300vh }` in `style.css` (bigger = slower).

### Change colours or fonts

`style.css`, top of the file: the `:root { ... }` block holds the maroon (`--m*`) and gold (`--gold*`) colours.
Fonts are loaded by the Google Fonts `<link>` in `index.html` and used in `style.css`.

### Change the photo

Replace `assets/couple.webp`. Keep the same file name, or update the `src` in the hero section of `index.html`.
A **transparent cut-out** (WebP or PNG) looks best. The arch background is black with a soft maroon glow (`.arch` in `style.css`).

### Change the song

1. Get the audio file from a copy you own or buy.
2. Trim it and convert it to AAC (`.m4a`), which plays on every phone browser. If you have `ffmpeg`:
   ```bash
   ffmpeg -i song.mp3 -ss 42 -c:a aac -b:a 112k assets/music.m4a
   ```
   `-ss 42` starts at 0:42. Keep the file under about 3 MB so it loads fast on mobile data.
3. Save it as `assets/music.m4a` and hard-refresh. It loops automatically.
4. If the file name or format changes, update the `new Audio('assets/music.m4a')` line in `script.js`.

If `assets/music.m4a` is missing, a very soft built-in tune from `music.js` plays instead.

**Copyright:** the current song is a commercial recording. Sharing a private link with family is low risk. A **public** website can get a takedown. If that happens, delete `assets/music.m4a` and the invitation keeps working with the soft built-in tune.

---

## Put it online and share it

The site is just static files, so any of these work (all free):

- **GitHub Pages:** create a **public** repo on your own GitHub account and put the **contents** of this folder at the top level
  (`index.html` must not be inside a sub-folder). Then go to **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save**.
  After a minute or two your link is `https://<username>.github.io/<repo-name>/`.
- **Netlify Drop:** go to app.netlify.com/drop and drag the folder in.
- **Vercel:** import the folder, then turn **Deployment Protection** off, or guests will see a sign-in page.

When you change something, re-upload or commit the files. The same link updates.

**Sharing:** paste the link in WhatsApp. Open it on your own phone first and tap **Open Invitation** to check the animation, the maps and the sound.

## Check these before sharing

- [ ] All function times, dates and weekdays are correct (each time appears twice: the visible text and `data-start`)
- [ ] Both maps show the right place, and the "Open in Google Maps" buttons open the right spot
- [ ] Airport, station and distance notes in **HOW TO REACH**. They are estimates I wrote, so verify them
- [ ] Choti Sadri is described as "Pratapgarh district, Rajasthan". Please confirm
- [ ] Opening the page on a phone: the gate opens, the music plays, and the baraat road animates
- [ ] Call/WhatsApp numbers filled in (if you want those buttons)

## Notes

- Music and animations only start after the guest taps **Open Invitation**, because phone browsers block sound until a tap.
- The embedded Google Map draws its own blue "Open in Maps" button. The page crops it off (`.map iframe` in `style.css`) because the invitation has its own button.
- The page respects the phone's "reduce motion" setting by turning most animation off.
- The page has no analytics or tracking of its own. The only external requests are Google Fonts and the embedded Google Maps (Google's own cookies may apply to the maps).
