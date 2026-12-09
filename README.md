# Emil Tagiev — Interactive Portfolio

Personal portfolio for **SITE 1101, ADA University**. A dark, framed-grid site (inspired by the reference recording) with an interactive 3D **Digital Universe** at its heart.

## Run it

```bash
npm install
npm run dev        # local dev server with hot reload → http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

Requires Node.js 18 or newer.

## Deploy

`npm run build` produces a static `dist/` folder. All paths are relative and navigation uses hash routes (`#about`, `#projects`…), so it works on any static host without extra configuration:

- **Netlify / Vercel**: import the repo; build command `npm run build`, output folder `dist`.
- **GitHub Pages**: push `dist/` to a `gh-pages` branch (or use the official Pages action).

## Editing content

All text lives in `src/data/` — no need to touch components.

| What | File |
| --- | --- |
| Name, emails, status line | `src/data/profile.ts` |
| Projects, descriptions, videos | `src/data/projects.ts` |
| Interests | `src/data/interests.ts` |
| Cloud/DevOps technologies | `src/data/career.ts` |
| About Me neural-network nodes | `src/data/about.ts` |
| The five orbiting universe objects | `src/data/sections.ts` |
| Cosmic Probe fragments, required count, secret debrief | `src/data/mission.ts` |
| Portrait | `src/assets/portrait-*.webp` |

## Structure

```
src/
  App.tsx               page shell, page transitions
  pages/                Home, About, Projects, ProjectDetail, Interests, Career, Mission, Contact
  components/
    universe/           the Digital Universe (React wrapper + labels + tour)
    galaxy/             the Project Galaxy
    mission/            Cosmic Probe game HUD + the classified debrief
    about/              neural network, chapter guide, stack layers, cloud scaling demo
    career/             cloud infrastructure map, CI/CD pipeline
    demos/              logic-gate simulator, terminal, line-follower simulation, classroom
    fx/                 background atmosphere, dither band, starburst, warp transition
    layout/             navbar, footer, call-to-action
    ui/                 buttons, badges, reveal text, accordion, marquee, YouTube embed
  three/                Three.js scenes (loaded on demand)
  game/                 Cosmic Probe engine (Canvas 2D), world layout, saved progress
  lib/                  router, navigation + transitions, smooth scroll, hooks
  data/                 all content
  styles/               design tokens and CSS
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

## Cosmic Probe (the #mission page)

An interactive mini-game, required for the course. A probe launches from the Sun; the player scans the three project planets, collects data fragments (skills, facts, jokes, quotes), avoids bug-asteroids and returns to the Sun to unlock a secret "Mission debrief".

- **Canvas 2D, no game library.** `src/game/engine.ts` runs a fixed-step simulation (120 updates per second, so physics behave the same on a 60 Hz or 120 Hz screen) and draws each frame. Glows are pre-rendered sprites instead of `shadowBlur`, which keeps it fast on phones.
- **React only for the HUD.** The engine sends events (scan complete, fragment collected, bug hit…) and `src/components/mission/CosmicProbe.tsx` turns them into the glass panels, so React re-renders a few times per mission, not every frame.
- **Controls:** W A S D / arrow keys; on touch, drag anywhere to steer and swipe for a push. Esc or P pauses. The game pauses itself when you scroll away, switch tabs or click outside it.
- **Progress:** leaving to open a project keeps the flight in memory; the unlocked debrief is remembered in `localStorage`.
- **Accessibility:** keyboard playable, events announced to screen readers, reduced-motion mode removes shake, glitch and camera effects.
- The page is loaded on demand (`React.lazy`), so it adds nothing to the first load of the rest of the site.

## Notes

- `npm run build:preview` builds the version published as the claude.ai preview. That sandbox blocks third-party iframes, so videos open on YouTube there; the normal build embeds them inline.
- Fonts (Inter, Inter Tight, JetBrains Mono) are bundled locally via Fontsource — no external requests.
