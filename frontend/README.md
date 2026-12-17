# ./

## Shows backend

The board loads published upcoming shows from PostgreSQL and submits the post-show modal through the shows service. Submissions publish immediately. The form closes and clears only after a successful save; failures preserve the draft and allow a retry.

Flyer URLs are optional. Leave the field blank for a show without a flyer; its card still displays the lineup, date, location, and likes.

Pxlkit tabs switch between **All Shows** (the default upcoming-show list) and **This Week**. The weekly view filters those shows to Monday through Sunday in `America/New_York`, matching the service's calendar timezone, and displays the date range. It refreshes the week when the window regains focus and once a minute while open. Both views share show and like updates without fetching again on tab changes. Tabs support arrow keys, Home, and End through Pxlkit.

Show cards use Pxlkit's `PixelCard`, `PixelCardBody`, `PixelCardFooter`, badges, and buttons. Each card has the same flyer, details, and footer heights. Flyers can be opened at full size, while missing or failed images use an equally sized date fallback. Long titles use two lines with the full text available on hover. Long lineups start with three bands and expand inside a scrollable area without resizing the card. The grid uses one, two, or three equal-width columns according to viewport width and scrolls with the page.

Dark mode is the default, independent of the OS preference. The header's Pxlkit “Light mode” switch uses `useDarkMode()` to save the choice in `localStorage` under `pxlkit:dark-mode`. A small bootstrap in `index.html` applies the saved palette before Vue mounts. Theme switching still works in memory when storage is blocked.

Each show displays its persisted like count beside the pixel heart. Clicking the heart likes or unlikes it for the current browser. Requests are disabled while saving, errors retain the previous count/state, and the backend's anonymous cookie remembers likes after a refresh. The footer promotes Tourpass with “Find your scene on Tourpass” and links to `https://tourpass-app.com`.

Configure the backend's direct PostgreSQL connection to `2.25.88.113:32769` as described in [the shows service README](../services/shows-service/README.md). From the repository root, run the backend in one terminal:

```sh
cd services/shows-service
pnpm dev
```

Run the frontend in a second terminal:

```sh
cd frontend
pnpm dev
```

During local development, Vite forwards `/api/shows` to `http://127.0.0.1:3000/shows`, so browser requests stay on the frontend origin. Database credentials belong only in the backend's `.env`.

Production builds call `https://api.flhcshows.com/shows` directly. Requests include the backend's visitor cookie so likes remain remembered across refreshes. The shows service allows credentialed requests from `https://flhcshows.com` and `https://www.flhcshows.com`; deploy its CORS configuration along with the frontend change.

Set the optional `VITE_SHOWS_API_BASE_URL` in the frontend build environment to override the backend base URL (see `.env.example`). It is public configuration embedded by Vite at build time and must not contain credentials. Leave it unset to keep the defaults above; copying the example locally will point development at the production API. A different frontend origin also needs to be allowed by the backend's CORS configuration.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
pnpm install
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

### Type-Check, Compile and Minify for Production

```sh
pnpm build
```
