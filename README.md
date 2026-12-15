# IRONLINE

A coached training floor in Khalda for people who want to get properly strong.

**Live demo:** [English](https://naderdweik.github.io/ironline/) · [العربية](https://naderdweik.github.io/ironline/ar/)

> **Concept project.** IRONLINE is a fictional business, not a real client. This site was designed and built as a portfolio piece by Nibnee.

![IRONLINE, English version](screenshots/en.webp)

<details>
<summary>Arabic version</summary>

![IRONLINE, Arabic version](screenshots/ar.webp)

</details>

## The brief (fictional)

Ironline ran its whole timetable through Instagram stories and WhatsApp replies. Members missed classes, coaches double-booked spots, and new visitors had no idea where to start.

## The solution

A bold, bilingual site built around a live weekly timetable: filter by discipline and time, book or waitlist a spot in one tap, then claim a free trial pass that tells the front desk exactly what you came for.

## Features

- Weekly timetable with discipline & time filters
- One-tap booking, waitlist and “My bookings”
- Membership plans with animated billing toggle
- Illustrated coach profiles
- Free trial pass form with live ticket preview
- Training split helper
- Member dashboard with bookings, streak and macro calculator

## Pages

Home · Classes · Plans · Coaches · Free trial

## Built with

- [Astro](https://astro.build) and TypeScript
- [GSAP](https://gsap.com) for animation
- English (`/`) and right-to-left Arabic (`/ar`)

## Run it locally

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static build in dist/
```

## Code layout

- `src/site/`: the website itself: page sections, content in both languages, and artwork
- `src/layouts/Shell.astro`: HTML shell, photo credits and language switch
- `src/pages/`: the English and Arabic routes

Photos are from [Unsplash](https://unsplash.com), loaded from its CDN, with photographers credited in the site footer.
