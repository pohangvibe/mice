# Pohang After the Event — MICE Edition

An evening-course planner for people attending conferences, exhibitions and business events in Pohang.
Guests open the page from a QR code on their badge or event guide, choose where they start (the venue or their hotel), the day, when they are free and for how long, and answer two quick taste questions. The page then builds an evening course that fits the time available and returns them to where they started, with travel times, transport costs, opening-hour checks, partner perks and useful Korean phrases. Korean and English are both supported.

This edition extends [What's Your Pohang Vibe?](https://pohangvibe.github.io/), which recommends one-day courses to international visitors. The original site remains unchanged; this edition reuses its place and restaurant data and its pixel-art assets.

## How it works
- **Event pages:** adding `?event=<code>` to the address shows the event name and preselects the venue (for example, `?event=hackathon`).
- **Course generation in the browser:** a depth-first search combines evening-friendly places, a dinner restaurant and an optional café, discards any branch that would miss opening hours or the return time, and scores the rest by the guest's taste, travel time and use of the available time. A ten-minute buffer is kept before the return time.
- **Travel estimates:** taxi times and fares follow a model fitted to the Kakao Mobility route data collected for the original site; bus legs use the routes recorded there (lines 207, 9000 and 305). If the bus cannot fit the time window, the course switches to taxis and says so.
- **Stay extension:** the result links to the full-day course on the original site that matches the same taste, and guests whose event ends on a Friday see a stay-extension offer.
- **Partner perks:** perks and the stay-extension discount shown on the page are demonstration examples, not real partnerships.

## Build
`src/base.html` is a copy of the original site. `python3 build.py` takes its assets, place and restaurant data and styles, adds `src/app.js` and `src/extra.css`, and writes `index.html`.
