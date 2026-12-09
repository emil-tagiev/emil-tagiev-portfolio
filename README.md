# Emil Tagiev — Interactive Portfolio

Personal portfolio for **SITE 1101 — Principles of Information Systems, ADA University**. A dark, framed-grid site with an interactive 3D **Digital Universe** at its heart, built as a React + TypeScript single-page app and hosted on GitHub Pages.

- **Live site:** https://emil-tagiev.github.io
- **Repository:** https://github.com/emil-tagiev/emil-tagiev.github.io

## Assignment checklist

| Requirement | Where to find it |
| --- | --- |
| Home page with a profile photo and a short summary | `#home` — `src/pages/Home.tsx`, photo in `src/components/home/Portrait.tsx` |
| About page: background, qualifications, activities | `#about` — `src/pages/About.tsx` (Background, Activities and qualifications, Why IT, Cloud & DevOps) |
| Projects page: Project 1, Project 2 (Hour of Code), Project 3 (Robotics), each with title, description and image | `#projects` — overview cards in `src/components/projects/ProjectCards.tsx`; full pages `#project-01` … `#project-03` with video and an interactive demo |
| Navigation bar and footer | `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx` |
| Icon linking to this GitHub repository | "GitHub @emil-tagiev" button at the bottom of every page (`Footer.tsx`) |
| Modular, clean code and a README | components, pages, data and styles in separate folders (see **Structure**); this file |
| Commits showing progress | the commit history of `main` |
| Hosted on GitHub Pages | https://emil-tagiev.github.io (see **Publish**) |
| Bonus: interactive gamified About page | `#mission` — **Cosmic Probe**, the game version of the About page (see below) |

## Run it

```bash
npm install
npm run dev        # local dev server with hot reload → http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

Requires Node.js 18 or newer.

## Publish

The live site is **https://emil-tagiev.github.io**. `npm run build` produces a static `dist/` folder; all paths are relative and navigation uses hash routes (`#about`, `#projects`…), so it works on any static host without extra configuration.

- **Automatic:** every push to `main` runs the GitHub Actions workflow in `.github/workflows/deploy.yml`, which installs the dependencies, type-checks, builds and deploys the site to GitHub Pages.
- **Manual (the earlier route):** build locally and push `dist/` to the `gh-pages` branch:

```bash
git add -A && git commit -m "Describe the change" && git push    # save the source on GitHub (main)
npm run build && (cd dist && touch .nojekyll && git init -b gh-pages && git add -A && git commit -m "Publish site" && git push -f https://github.com/emil-tagiev/emil-tagiev.github.io.git gh-pages)
```

## Editing content

All text lives in `src/data/` — no need to touch components.

| What | File |
| --- | --- |
| Name, email, GitHub links, status line | `src/data/profile.ts` |
| Projects, descriptions, videos, optional project photos | `src/data/projects.ts` |
| Interests | `src/data/interests.ts` |
| Cloud/DevOps technologies (map tooltips + terminal text) | `src/data/career.ts` |
| About Me neural-network nodes, activities, skills | `src/data/about.ts` |
| The five orbiting universe objects | `src/data/sections.ts` |
| Cosmic Probe fragments, required count, secret debrief | `src/data/mission.ts` |
| Portrait | `src/assets/portrait-*.webp` |

## Structure

```
.
├── .github/workflows/   GitHub Actions workflow (builds and deploys on every push to main)
├── public/              files copied into the build as they are (favicon)
├── src/                 all source code — see below
├── index.html           the single HTML page Vite starts from
├── package.json         npm scripts and dependencies
├── package-lock.json    exact dependency versions (written by npm, not edited by hand)
├── tsconfig.json        TypeScript settings
└── vite.config.ts       Vite build settings
```

```
src/
  main.tsx              entry point: loads fonts and styles, mounts <App />
  App.tsx               page shell, page transitions
  pages/                one file per page: Home, About, Projects, ProjectDetail,
                        Interests, Career, Mission, Contact
  components/
    layout/             navbar, footer (with the GitHub link), contact call-to-action, logo
    ui/                 shared building blocks: buttons, badges, window frame, reveal text,
                        accordion, marquee, YouTube embed, email button + Mail/Gmail/Outlook menu
    universe/           the home page Digital Universe (React wrapper, labels, tour)
    galaxy/             the Project Galaxy on the Projects page
    projects/           project overview cards (title, description, image)
    about/              neural network, chapter guide, activities timeline, stack layers, cloud scaling demo
    career/             cloud infrastructure map, its terminal window, CI/CD pipeline
    interests/          animated interest glyphs
    home/               portrait
    demos/              logic-gate simulator, terminal, line-follower simulation, classroom
    mission/            Cosmic Probe game HUD + the classified debrief
    fx/                 background atmosphere, dither band, starburst, warp transition
  three/                Three.js scenes (loaded on demand)
  game/                 Cosmic Probe engine (Canvas 2D), world layout, sprites, saved progress
  lib/                  router, navigation + transitions, smooth scroll, hooks, email links
  data/                 all text content (edit these to change what the site says)
  styles/               design tokens (global.css) and the CSS for layout, UI, pages,
                        project cards, the activities timeline, the 3D universe and the game
  assets/               portrait images
```

## Technologies, and why they are here

- **React + TypeScript** — React builds the UI from reusable components (one `Badge`, one `RouteLink`, used everywhere). TypeScript adds types, so mistakes such as a misspelled route are caught before the site runs.
- **Vite** — the build tool. Instant dev server, and it splits the code so Three.js only downloads when a 3D scene is on screen.
- **Three.js** — WebGL 3D graphics for the Digital Universe and the Project Galaxy: custom shaders for the glowing core and glass rims, thousands of particles that part around the cursor, and camera fly-ins. Used only where 3D adds real value; everything else is HTML/CSS/SVG.
- **GSAP + ScrollTrigger** — timeline animation. Drives the word-by-word heading reveals, scroll-triggered fade-ins, parallax, the portrait reveal, and the 3D camera moves.
- **Motion (Framer Motion)** — animations tied to React state: page transitions, the sliding nav pill, the chapter guide orb, accordions and info panels.
- **Lenis** — smooth, inertial scrolling, synchronised with GSAP.
- **Custom CSS** — design tokens (colours, type scale, spacing) in `styles/global.css`; liquid-glass surfaces with `backdrop-filter`; cursor spotlight via CSS variables; the dot-matrix hover, dither band and grid frame from the reference design.

## Interaction model

- **Mouse:** a soft spotlight follows the cursor; buttons are magnetic; hovering a 3D object enlarges it, brightens its glow, slows its orbit and shows a preview; clicking flies the camera to it and opens the page.
- **Touch:** first tap previews an object, second tap opens it; mouse-only effects switch off.
- **Keyboard:** every 3D object has a real button label — Tab to preview, Enter to travel. Focus moves to the new page after navigation.
- **Reduced motion:** smooth scrolling, reveals and camera flights are disabled; scenes slow to a near-standstill.
- **No WebGL:** a CSS version of the universe with the same five destinations is shown.

## Home portrait

The photo's entrance waits until the image is downloaded and decoded, then the glass card rises in while the photo comes into focus (opacity, scale and a light blur on a wrapper element). The image's own CSS filter is never animated. `index.html` preloads the photo when a visit starts on the home page, with the same `srcset` as the `<img>`, so it downloads once and in parallel with the JavaScript.

## Contact and source code

- **Email button.** A plain `mailto:` link does nothing on a computer without a mail app set up, so every email button and address on the site opens a small menu: **Mail** (the default mail app), **Gmail** or **Outlook** (both open a new message in the browser with the address and subject filled in). Links are built in `src/lib/mail.ts`; the menu is `src/components/ui/MailMenu.tsx`. It works with the keyboard (Enter/↓ to open, arrow keys, Esc) and is rendered outside the page sections so it is never cut off.
- **GitHub.** The link at the very bottom of every page opens this repository. The URLs live in `src/data/profile.ts`.

## Cloud terminal (the #career page)

Selecting a technology on the cloud infrastructure map opens a terminal window that "runs" `cloud-info <name>` and prints **what it is**, **what it is used for** and **why I want to learn it**. The window is tethered to its node by the same animated dashed connector as the project windows on the home page. Everything is typed character by character — the command at a human pace, the output at one steady rate — from a single `requestAnimationFrame` clock that stops the moment the window closes or another technology replaces it, so two sequences can never overlap. Lines are laid out first and revealed as they type, so the window never changes size; clicking the window finishes the typing; screen readers get the whole text at once; with reduced motion it appears instantly. Text comes from `src/data/career.ts`; the component is `src/components/career/CloudTerminal.tsx`.

## Cosmic Probe (the #mission page)

An interactive mini-game and the gamified version of the About page. A probe launches from the Sun; the player scans the three project planets, collects data fragments (skills, facts, jokes, quotes), avoids bug-asteroids and returns to the Sun to unlock a secret "Mission debrief".

- **Canvas 2D, no game library.** `src/game/engine.ts` runs a fixed-step simulation (120 updates per second, so physics behave the same on a 60 Hz or 120 Hz screen) and draws each frame. Glows are pre-rendered sprites instead of `shadowBlur`, which keeps it fast on phones.
- **React only for the HUD.** The engine sends events (scan complete, fragment collected, bug hit…) and `src/components/mission/CosmicProbe.tsx` turns them into the glass panels, so React re-renders a few times per mission, not every frame.
- **Controls:** W A S D / arrow keys; on touch, drag anywhere to steer and swipe for a push. Esc or P pauses. The game pauses itself when you scroll away, switch tabs or click outside it.
- **Progress:** leaving to open a project keeps the flight in memory; the unlocked debrief is remembered in `localStorage`.
- **Accessibility:** keyboard playable, events announced to screen readers, reduced-motion mode removes shake, glitch and camera effects.
- The page is loaded on demand (`React.lazy`), so it adds nothing to the first load of the rest of the site.

## How it was built

I built this site in SITE 1101 together with an AI coding assistant (Claude): I described what I wanted and gave the content (my background, projects and goals), reviewed every version in the browser, asked for changes and fixes, and published it with Git, GitHub and GitHub Pages. The full AI chat is submitted with the project, and the commit history of `main` shows how the site developed.

## Notes

- Fonts (Inter, Inter Tight, JetBrains Mono) are bundled locally via Fontsource — no external requests.
- Project card images are stills from the project videos on YouTube. To use your own photo instead, put it in `src/assets/`, import it in `src/data/projects.ts` and set the project's `image`.
