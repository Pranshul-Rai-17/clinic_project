# Dr. Pramod Kumar Rai — Urology Clinic Website (Part 1)

Premium, minimal clinic website built with React (Vite), Tailwind CSS,
React Router, and Framer Motion. This is **Part 1**: project scaffold,
shared components, and the complete Home page only.

## Getting started

```bash
npm install
npm run dev
```

Open the URL Vite prints (typically http://localhost:5173).

To build for production:

```bash
npm run build
npm run preview
```

## Design tokens (Tailwind, see `tailwind.config.js`)

- `clinic-navy` `#0B3556` — primary, headings, nav
- `clinic-blue` `#146A9C` — secondary, links/icons
- `clinic-sky` `#4FA9D6` — light accent, hovers
- `clinic-teal` `#1E8A82` — signature accent (used sparingly: CTAs, cross-mark motif)
- `clinic-fog` `#F4F7F9` — light gray section backgrounds
- `clinic-mist` `#E7EEF2` — borders/dividers
- Display type: **Fraunces** (headings only) · Body/UI type: **Inter**

The recurring "+" cross mark (via `lucide-react`'s `Cross` icon) is the
signature motif throughout — eyebrows, section backgrounds, and cards —
standing in for the generic numbered-step markers you'd see on a templated page.

## Structure

```
src/
  assets/dr-pramod-rai.jpg      doctor's photo (as supplied)
  data/clinicInfo.js            single source of truth: doctor, clinic, timings, services, testimonials
  components/
    Navbar.jsx
    Footer.jsx
    Button.jsx
    SectionTitle.jsx
    FeatureCard.jsx
    HeroSection.jsx
  pages/
    Home.jsx
  App.jsx                       routing (only "/" is wired up)
  main.jsx
  index.css
```

## What's intentionally NOT included yet

Per the current build scope, only the Home page exists. The Navbar and
footer already link to `/about`, `/services`, `/appointment`, and
`/contact` and `App.jsx` has commented-out `<Route>` placeholders — those
pages will be added in a later part.

## Content to update later

- `clinic.phone` / `clinic.phoneDisplay` in `src/data/clinicInfo.js`
- Testimonials are placeholder copy — replace with real patient quotes
  (with permission) before launch.
