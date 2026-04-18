# SpatialAI Focus

SpatialAI Focus is a fullscreen industrial safety dashboard prototype built with Next.js, React, Tailwind CSS v4, React Three Fiber, and Zustand. It presents a cinematic landing page and a browser-based "digital twin" dashboard that simulates workers moving around heavy machinery, calculates proximity risk, and surfaces live safety alerts in a glassmorphism-style control overlay.

This repository currently behaves like a frontend demo/prototype rather than a production-integrated platform. The dashboard uses an in-memory mock simulation, but the store is already shaped to support real-time worker updates and alerts from an external source such as WebSockets.

## What the App Does

The app has two user-facing routes:

- `/`
  - A polished landing page with animated 3D visuals, motion-driven hero content, and a CTA that links into the dashboard.
- `/dashboard`
  - A live 3D monitoring scene showing worker avatars and machine zones.
  - A top control panel that simulates upload, processing, live, and stop states.
  - A left analytics panel showing worker totals, unsafe-worker counts, and a site risk score.
  - A right alerts panel listing generated high-risk events and allowing worker selection.

## Key Behaviors

- Fullscreen, immersive UI with no document scrolling.
- Client-rendered Three.js scenes via `@react-three/fiber`.
- Animated UI panels using `framer-motion`.
- Centralized dashboard state with Zustand.
- Mock worker movement updated on a timer.
- Risk scoring based on worker distance from two machine centers.
- Alert generation for critical proximity events.
- Worker highlighting in 3D when selected from the alerts panel.

## Tech Stack

- Next.js `16.2.3`
- React `19.2.4`
- TypeScript
- Tailwind CSS v4 via `@tailwindcss/postcss`
- React Three Fiber + Drei
- Framer Motion
- Zustand
- Lucide React
- Socket.IO client dependency included, but not yet wired into the UI

## Architecture Overview

### App Router

The project uses the Next.js App Router inside `src/app`.

- `src/app/layout.tsx`
  - Root layout.
  - Loads global CSS and Geist fonts.
- `src/app/page.tsx`
  - Landing page.
  - Entire page is a client component because it includes animated and WebGL-driven content.
- `src/app/dashboard/page.tsx`
  - Dashboard entry route.
  - Dynamically imports the 3D scene with SSR disabled.

### Why the Dashboard Scene Is Dynamically Imported

`src/app/dashboard/page.tsx` loads `Scene3D` using `next/dynamic` with `ssr: false`. This avoids server-side rendering problems for browser-only Three.js code and prevents `window` reference errors during rendering.

### State Management

All dashboard runtime state lives in [`src/store/useDashboardStore.ts`](./src/store/useDashboardStore.ts).

It manages:

- App lifecycle state: `IDLE`, `UPLOADED`, `PROCESSING`, `LIVE`, `ERROR`
- Worker list
- Alert list
- Selected worker ID
- Aggregate stats
- Mock simulation interval

It also exposes two integration-oriented handlers:

- `handleWorkerUpdate(worker)`
- `handleNewAlert(alert)`

These functions suggest the intended future shape of a real streaming backend connection.

## Risk Model

The dashboard currently models two fixed machine locations:

- `[0, 0, 0]`
- `[8, 0, 8]`

Each simulated worker is assigned a risk level from its nearest machine:

- `LOW`
- `MEDIUM`
- `HIGH`
- `CRITICAL`

Thresholds in the current store logic:

- `< 1.0` -> `CRITICAL`
- `< 3.0` -> `HIGH`
- `< 6.0` -> `MEDIUM`
- otherwise -> `LOW`

Workers in `HIGH` or `CRITICAL` count toward the "At Risk" analytics metric. Critical workers also have a random chance each tick to generate a new alert.

## UI Composition

### Landing Page

The landing page in [`src/app/page.tsx`](./src/app/page.tsx) includes:

- A 3D animated "AI core" sphere
- Floating torus rings and sparkles
- Motion-animated header and hero copy
- A CTA button linking to `/dashboard`
- Three feature cards describing the product concept

### Dashboard

The dashboard is split into two layers:

- Background 3D layer
  - [`src/components/Scene3D.tsx`](./src/components/Scene3D.tsx)
- Foreground control layer
  - [`src/components/MainOverlay.tsx`](./src/components/MainOverlay.tsx)

Overlay subcomponents:

- [`src/components/ControlPanel.tsx`](./src/components/ControlPanel.tsx)
- [`src/components/AnalyticsPanel.tsx`](./src/components/AnalyticsPanel.tsx)
- [`src/components/AlertsPanel.tsx`](./src/components/AlertsPanel.tsx)

### 3D Scene

The scene renders:

- Two heavy machine models
- Two circular danger boundaries
- A grid floor
- Floating worker humanoid markers
- Orbit controls with restricted pan and zoom behavior
- A highlight sphere around the selected worker

Worker color encodes risk:

- Green -> `LOW`
- Yellow -> `MEDIUM`
- Orange -> `HIGH`
- Red -> `CRITICAL`

## Project Structure

```text
.
|-- public/
|-- src/
|   |-- app/
|   |   |-- dashboard/page.tsx
|   |   |-- favicon.ico
|   |   |-- globals.css
|   |   |-- layout.tsx
|   |   `-- page.tsx
|   |-- components/
|   |   |-- AlertsPanel.tsx
|   |   |-- AnalyticsPanel.tsx
|   |   |-- ControlPanel.tsx
|   |   |-- MainOverlay.tsx
|   |   `-- Scene3D.tsx
|   `-- store/
|       `-- useDashboardStore.ts
|-- eslint.config.mjs
|-- next.config.ts
|-- package.json
|-- postcss.config.mjs
`-- tsconfig.json
```

## Styling Notes

Global styling is defined in [`src/app/globals.css`](./src/app/globals.css).

Notable patterns:

- Tailwind CSS is imported via `@import "tailwindcss";`
- Theme variables are defined with `@theme inline`
- The app uses reusable utility classes such as:
  - `.glass-panel`
  - `.glass-panel-hover`
  - `.text-glow`
  - `.text-glow-red`
- `body` disables scrolling to preserve the fullscreen control-room layout

## Development

### Prerequisites

- Node.js 20+ recommended
- npm

### Install

```bash
npm install
```

### Run the Development Server

```bash
npm run dev
```

Open `http://localhost:3000`.

### Available Scripts

- `npm run dev` - start the Next.js development server
- `npm run build` - create a production build
- `npm run start` - run the production server
- `npm run lint` - run ESLint

## Current Implementation Status

This codebase is visually strong and structurally clean for a prototype, but several areas are still mock/demo-only:

- No backend or persistence layer
- No actual camera/video upload flow
- No live Socket.IO connection despite `socket.io-client` being installed
- No authentication, tenanting, or role-based access
- No API routes or server actions
- No test suite
- Default Next.js metadata is still present in `layout.tsx`
- `public/` still contains starter SVG assets that are not used by the current UI

## Validation Status

I checked the project as part of documenting it.

### Lint

`npm run lint` does not currently pass.

Existing issues found:

- `src/components/AnalyticsPanel.tsx`
  - Uses `Math.random()` during render, which violates React purity lint rules.
  - Has an unused `ShieldCheck` import.
- `src/components/AlertsPanel.tsx`
  - Has an unused `Info` import.
- `src/components/Scene3D.tsx`
  - `WorkerNode` accepts an `id` prop that is never used.

### Build

`npm run build` did not complete in this environment because of a filesystem permission error when Next tried to open:

```text
.next/trace-build
```

That means the README should not claim the project is currently production-build verified from this workspace session.

## Likely Next Steps

If this prototype is expanded into a real product, the most natural follow-on tasks are:

- Replace the mock interval simulation with live worker telemetry
- Connect `socket.io-client` to a real streaming backend
- Add machine and zone configuration from external data
- Add worker details and selection-driven drill-down views
- Persist alerts and analytics history
- Introduce tests for store logic and route rendering
- Fix the current lint violations
- Replace placeholder metadata and rename the package from `temp-app`

## Notes for Contributors

- The project uses the Next.js App Router from inside `src/app`.
- The dashboard scene is intentionally client-only because of WebGL/Three.js usage.
- Zustand is the single source of truth for dashboard runtime state.
- Any future real-time integration should likely start in `useDashboardStore.ts`.

## License

No license file is currently present in this repository.
