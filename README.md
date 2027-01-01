# SeatLock — Live Venue Seat Reservation

SeatLock is a lightweight, zero-build seat reservation interface for live venues. It runs entirely in the browser using plain HTML, CSS, and JavaScript, with no frameworks, dependencies, or build step required.

## Features

- Interactive 4 × 5 seating map with 20 seats across rows A–D
- VIP seating at $120 and Standard seating at $75
- Live order summary with selected seats, subtotal, 10% service fee, promo discounts, and grand total
- Promo code `EARLY15` for 15% off
- Remaining Seats counter and instant booking feedback
- Responsive dark interface with keyboard-friendly controls

## Run Locally

Open `index.html` in any modern browser. No installation or server is needed.

## Project Files

- `index.html` — page structure and booking summary layout
- `styles.css` — dark theme, responsive layout, and interaction states
- `seatEngine.js` — seat map rendering, selection, pricing, and booking logic
