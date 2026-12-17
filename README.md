# Pervenche Storefront & Hotel Partner Platform

A self-contained HTML storefront and hotel partner platform prototype. The interface presents a live-storefront experience with partner, booking, inventory, and transaction sections in a responsive, single-page design.

## Project files

- `pervenche_storefront_hotel_partner_platform (1).html` — complete application markup, styles, and scripts
- `README.md` — project overview and local usage instructions

## Run locally

No build step or package installation is required.

1. Open `pervenche_storefront_hotel_partner_platform (1).html` directly in a modern browser.

Alternatively, serve the project from a local HTTP server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/pervenche_storefront_hotel_partner_platform%20(1).html`.

## Included capabilities

- Instant in-room storefront delivery with a 5-minute target ETA.
- Atomic live-stock checkout charged to the verified guest's room folio.
- Hotel booking management with room availability conflict prevention.
- Demo payment gateway selection for hotel bookings, with paid, pending, and refunded states.
- Booking.com channel controls, availability export, and channel-tagged booking creation.

## Live integration requirements

This is a single-file prototype. Browser localStorage is used for demo data and persists changes on the current device.

Publishing inventory and receiving real reservations from Booking.com requires a Booking.com property account, property ID, and authorization through the Booking.com Connectivity API or approved channel manager.

Processing real hotel payments requires a server-side payment provider integration, such as Razorpay or another gateway, with secure API credentials, webhook verification, and HTTPS. Do not place live secret keys in this HTML file.

## Browser support

Use a current version of Chrome, Firefox, Edge, or Safari.
