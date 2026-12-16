# CinemaBox TV — Architecture & Design

## Design Movement
Cinematic streaming lounge: dark neo-noir interface with warm marquee accents, adapted for 10-foot TV viewing.

## Core Principles
- Remote-first: every interactive element has a large, obvious focus ring.
- Quiet hierarchy: hero content reads first; shelves remain scannable at a distance.
- Fast surface: static demo data, CSS gradients, no heavy runtime dependencies.
- Filmic contrast: deep navy-black layers with amber as the single action color.

## Color Philosophy
The near-black navy base recedes like a dark theater. Amber-gold signals active intent and premium moments. Muted steel-blue supports secondary controls without competing with the hero.

## Layout Paradigm
A left-weighted hero rail opens into a two-zone catalog: a vertical folder rail inside each section and a five-card-per-row content grid. On TV, the navigation sits high and the content breathes across a 16:9 canvas rather than collapsing into a phone-style central column.

## Signature Elements
1. Amber pill selection for the active section and primary action.
2. Tall poster cards with generous rounded corners and a soft blue edge glow on focus.
3. A translucent “glass” utility rail over a full-bleed cinematic hero.

## Interaction Philosophy
Use arrow keys to move between the vertical folder rail and the card grid, Enter/Space to select, and Escape/Backspace to close details. Focus is never hidden; focused folders and cards scale slightly and expose a bright outline.

## Animation
Use restrained 180–260ms ease-out transitions. Hero background drifts subtly; cards lift on focus. Avoid rapid parallax or looping motion that could distract from viewing.

## Typography System
Use Inter/system sans. Headings are bold and compact; metadata is uppercase and letter-spaced; body copy is muted and capped at two lines.

## Brand Essence
A focused movie-night launcher for Android TV and Google TV viewers who want a cinematic catalog without UI clutter. Personality: atmospheric, direct, inviting.

## Brand Voice
Headlines and CTAs are short and confident: “Your night starts here.” / “Play featured.”

## Wordmark & Logo
A compact “C” aperture mark: two amber crescent strokes framing a small navy center, paired with the CinemaBox wordmark.

## Signature Brand Color
Marquee Amber `#FFB52E`.

## Technical Shape
Vite + vanilla TypeScript/CSS, no backend in prototype. Data is isolated in `src/data.ts` so TMDB/Xtream adapters can replace it later. `src/main.ts` owns focus navigation, folders, catalog cards, the Live TV preview player, the full-screen player, details, subtitle toggling, and playback controls. The player accepts a provider stream URL later; the current build uses a public demo MP4 and a local WebVTT fixture. Runtime serves `/manus-routes.json` for the root route.
