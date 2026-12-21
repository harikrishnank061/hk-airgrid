# HK AirGrid

A browser based photo puzzle you can solve with hand gestures or a mouse. Capture an image with a webcam or upload one, choose a 3×3 to 6×6 grid, then swap tiles to restore the picture. The supplied HK mark is used throughout the interface.

## Features

- Live camera preview, manual center crop, and automatic capture when two hands frame an area.
- MediaPipe hand landmark tracking for pinch and release tile swaps.
- Click or touch tile selection when a camera or hand tracking is unavailable.
- Four grid sizes, pause and restart controls, a reference image, hints, sound settings, and camera selection.
- Personal run history, move efficiency, and achievements stored in the current browser.
- Responsive layouts and accessible labels for primary controls.

## Quick start

Requires Node.js 24 and npm.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. Camera access needs `localhost` or HTTPS and browser permission. Hand tracking downloads MediaPipe model and WASM assets from external hosts, so it needs a network connection.

## How to play

1. Open **Dashboard**, select a difficulty, then choose **Camera Capture** or **Upload Image**. Uploads are limited to 10 MB.
2. Start the puzzle from the photo preview. Click or tap one tile and then another to swap them.
3. For gestures, enable the hand control, pinch over a tile, move to another tile, and release. If tracking fails, click or touch controls remain available.
4. Finish the image to see the result and save a run to **Personal Bests** on this browser.

**Placed** shows the percentage of tiles currently in the right position. **Move efficiency** compares the minimum swaps needed for the initial shuffle with the swaps used to solve it. Legacy records have no efficiency value because the old accuracy value only indicated completion.

## Stack and architecture

| Layer | Implementation |
| --- | --- |
| App and routing | React 19, TanStack Start, file based TanStack Router routes |
| Build and hosting | Vite, Nitro adapter for Vercel |
| UI | Tailwind CSS 4, Framer Motion, Lucide icons, Recharts |
| Computer vision | MediaPipe Tasks Vision in the browser |
| Game state | Zustand with browser persistence for settings and results |
| Tests | Node test runner for image validation, puzzle logic, and state migration |

The main flow is `dashboard → camera/upload → play → result → personal bests`. Camera and gesture processing run in the browser. `src/lib/puzzle.ts` contains pure shuffle and scoring logic. `src/hooks/useHandTracking.ts` owns model loading and frame inference. `src/lib/store.ts` owns settings, records, and achievements. Route components in `src/routes/` coordinate those pieces and render the UI. See [architecture notes](docs/ARCHITECTURE.md) for the data flow and module boundaries.

Captured or uploaded photos stay in memory and are cleared by a page reload. Records and settings are stored in `localStorage` under the original `aeropuzzle-store` key to preserve previous users' data after the rename. There is no account, backend database, shared leaderboard, or model training. The AI feature is inference with a pretrained hand tracking model.

## Verification

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

GitHub Actions runs these checks on push and pull request. The [UAT and UX review](docs/UAT.md) lists browser flows verified on desktop and mobile, fixes made, and device checks that require a person in front of a camera.

## Deploy

The project uses the Nitro Vite plugin required for TanStack Start on Vercel. Import the Git repository into Vercel with the **TanStack Start** framework preset, leave the root directory at the repository root, and deploy. No application environment variables are required. The production site must use HTTPS for camera access. Open `/`, `/dashboard`, `/camera`, and `/play` directly after deployment to confirm server routing.

## Known limits

- Hand framing and pinch accuracy depend on lighting, camera placement, and device performance.
- Personal Bests are local to each browser; clearing site data removes them.
- Photos do not survive a reload, so an interrupted puzzle must start with a new photo.
- The hand tracking model needs access to its external asset host.

## License

No license is specified. All rights are reserved by the project owner.
