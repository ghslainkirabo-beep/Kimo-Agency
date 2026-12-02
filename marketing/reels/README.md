# KIMO reels (2 Dec 2026)

Short vertical videos (1080×1920, 30 fps) for Instagram, TikTok, Facebook and WhatsApp status, to attract clients.
Style: calm kinetic type on the KIMO cream with a faint blue lens haze; one idea per screen; words rise from a soft blur;
a hand-drawn line draws itself; Egyptian Blue cards with ticks, terracotta accents; ends on the site URL and "Real people. Real checks."

- `scam-check/` — "Real offer, or a trap?" (26 s). `reel.html` is the whole timeline (`setT(ms)` poses every frame);
  `cap.py` captures frames (needs `geist.woff2` and `icon.svg` beside the html: copy from the site build / `public/`).
  Encode: `ffmpeg -framerate 30 -i f%04d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p -movflags +faststart out.mp4`.

Rules: only true content from the site (no invented clients, numbers or reviews); no music we don't own — add a
licensed sound inside the app when posting; every post is shown to the user before it goes out.

Next when asked: turn this into a reusable template (script → reel), 3 languages (rw/en/fr), 9:16 + 1:1 + 4:5,
and a 30-idea calendar (safety, study, work, visas, Rwanda trips, behind KIMO). Rhythm: about 1 good reel a day.
