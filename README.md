# Common Reach

An interactive orbital survey built with Three.js, TypeScript and Vite. The three fictional planets use locally hosted procedural textures and sample measurements.

[Open the survey](https://neromike.github.io/Common-Reach/) · [Design document](Common_Reach_Design_Document.md)

Drag or use the arrow keys with the scene focused to orbit. Pinch, scroll or use + and − to zoom. Switch worlds with the chevrons and open Planet data for measurements. The viewer requires WebGL 2. Automatic rotation starts paused when reduced motion is enabled.

## Development

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`.

## Production checks

Run `npm run build` for strict type checking and a static build in `dist/`. Use `npm run preview` to serve it locally.

Install Chromium once with `npx playwright install --with-deps chromium`, then run `npm test`. Playwright starts the production preview automatically. Set `CHROMIUM_PATH` to use an existing Chromium executable or `SITE_URL` to test a deployed site with a trailing slash.

## Deployment

In Settings → Pages, select GitHub Actions as the source. The Pages workflow builds and tests pull requests and pushes to main. Successful main builds deploy only `dist/`. To redeploy, run the workflow manually on main.
