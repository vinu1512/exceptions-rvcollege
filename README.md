# Pervenche Storefront & Hotel Partner Platform

A storefront and hotel partner platform prototype. The interface presents a live-storefront experience with partner, booking, inventory, and transaction sections in a responsive, single-page design. The markup, styles, and application logic are separated into individual files.

## Project files

- `index.html` — semantic page structure and application markup
- `styles.css` — responsive layout, components, and visual styles
- `app.js` — booking, storefront, payment, delivery, and localStorage behavior
- `README.md` — project overview and local usage instructions

## Run locally

No build step or package installation is required.

1. Open `index.html` directly in a modern browser.

Alternatively, serve the project from a local HTTP server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/index.html`.

## Included capabilities

- Instant in-room storefront delivery with a 5-minute target ETA.
- Product cards show veg, non-veg, or non-food labels and expiry dates.
- Every hotel booking has a GST invoice with taxable value, CGST, SGST, print, and download actions.
- Atomic live-stock checkout charged to the verified guest's room folio.
- Hotel booking management with room availability conflict prevention.
- Demo payment gateway selection for hotel bookings, with paid, pending, and refunded states.
- Booking.com channel controls, availability export, and channel-tagged booking creation.
- Responsive desktop, tablet, and mobile layouts with a dedicated mobile module switcher.
- Live module state, catalog filtering, availability updates, and 5-minute delivery countdown behavior.

## Live integration requirements

This is a front-end prototype. Browser localStorage is used for demo data and persists changes on the current device.

Publishing inventory and receiving real reservations from Booking.com requires a Booking.com property account, property ID, and authorization through the Booking.com Connectivity API or approved channel manager.

Processing real hotel payments requires a server-side payment provider integration, such as Razorpay or another gateway, with secure API credentials, webhook verification, and HTTPS. Do not place live secret keys in this HTML file.

## Browser support

Use a current version of Chrome, Firefox, Edge, or Safari.
