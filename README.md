# Wingspan Travels website

A responsive multi-page travel website based on the supplied plan and redesigned around the provided flight-booking UI reference. Open `index.html` in a browser, or serve this folder with any static web server.

## Current build

- Pages: Home, Services, Destinations, About us, and Contact. Shared navigation and footers connect the experience.
- The home trip planner gathers a service and destination before continuing to the enquiry page; it is not a live booking or seat search.
- Responsive layouts adapt from a single column on phones to multi-column cards and content on larger screens.
- Existing brand colours, font choices, supplied WebP images, motion preferences, keyboard focus, and Botpress chat are retained.
- The enquiry form prepares a WhatsApp message; it does not save enquiries. The Google Sheets workflow belongs to Phase 5.
- The Botpress webchat embed supplied by the owner is included in `index.html`; it loads the widget from Botpress at runtime. This replaces the Chatbase choice named in the PDF plan.
- The four photos extracted from `Travel Photography Portfolio.pdf` are stored as optimized WebP files under `assets/` and used for the hero and service rows.
- The optional business email, landmark, and verified map pin remain unprovided. Google Maps opens an address search instead of asserting an unverified pin.

## Project files

- `index.html` — home page, trip planner, and service overview
- `services.html` — flight, visa preparation, and tour support
- `destinations.html` — Dubai, United Kingdom, and Canada planning pages
- `about.html` — local team, trust details, and safety guidance
- `contact.html` — office details, map, and enquiry form
- `styles.css` — design tokens, responsive layouts, and shared components
- `app.js` — enquiry prefill, WhatsApp form handoff, and progressive motion
- `assets/favicon.svg` — simple ink and gold favicon
- `assets/hero.webp`, `assets/service-flights.webp`, `assets/service-visa.webp`, and `assets/service-tours.webp` — supplied illustrations
- `plan.md` — text extracted from the supplied PDF

The static enquiry form does not store or submit details; the visitor reviews and sends the prepared WhatsApp message themselves. Chat messages are handled by the connected Botpress service.
