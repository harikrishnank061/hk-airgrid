# HK AirGrid UAT and UX review

## Tested in the local browser

| Flow | Result |
| --- | --- |
| Landing page and HK branding | Passed on desktop layout. Logo and page title render. |
| Dashboard navigation and difficulty selection | Passed. Easy selection persisted across navigation. |
| Mobile menu | Passed at a 390 px viewport. Menu opens, exposes routes, and closes after navigation. |
| Camera center capture | Passed. Camera preview, capture preview, and Use Photo opened the puzzle. |
| Camera unavailable during play | Passed. Mouse play remained available after the play screen reported camera permission denied. |
| Tile swap, pause, and resume | Passed. A swap increased the move count; pause and resume changed the game state. The hint button responded, but its visual highlight was not separately verified. |
| Puzzle completion | Passed on a 3×3 puzzle. Completion showed time, moves, and move efficiency. |
| Results and achievements | Passed. The dashboard, Personal Bests, and unlocked count reflected the completed run. |
| Mobile Personal Bests | Passed after fix. The page no longer overflows horizontally; the table scrolls within its card. |
| Browser runtime | No app exception observed. MediaPipe emitted OpenGL and landmark projection warnings in the development server output during camera use. |
| Production preview | Passed. Dashboard and Settings rendered in Chrome without browser console errors. Direct requests to all seven app routes returned HTTP 200 and an unknown route returned HTTP 404. |

## UX fixes made during review

- Added the HK AirGrid name, supplied HK mark, and favicon across the app.
- Contained the Personal Bests table on mobile and hid the chart when there are no runs.
- Added accessible labels to settings and tiles, selected state to difficulty controls, and expanded state to the mobile menu.
- Added a clear **Upload image instead** route from the camera screen.
- Moved the hidden upload input outside its button and gave it an accessible name.
- Added the Nitro Vite adapter for production server routing on Vercel and removed the unused query provider.

## Still requires a person and device

- Verify two-hand framing and pinch dragging with a person visible to the camera under different lighting. The browser test had no hand landmarks to exercise gesture input.
- Verify the image upload flow with a chosen local photo. File validation has automated tests, but the browser upload control was not exercised in this UAT pass.
- Test camera permission denial and retry in Chrome, Edge, and a mobile browser. The local browser reported permission denied on the play screen; the mouse fallback worked.

## Automated checks

`npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` passed after the release changes. Four automated tests passed.

The release dependency update moved TanStack Start to a patched version and Vite to 8.4.5. `npm audit --omit=dev` reported zero vulnerabilities after the update.
