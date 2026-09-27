# Geon Choi — Research Portfolio

An experimental, static research portfolio designed for `https://marsman13.github.io/`.

## Publish on GitHub Pages

1. Create a public repository named `MarsMan13.github.io`.
2. Put the contents of this directory at the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, then `main` and `/(root)`.
5. Save. GitHub will publish the site at `https://marsman13.github.io/`.

No build step or package installation is required.

## Update content

Profile data, project details, external links, and analytics configuration live in `data/content.js`. Visible editorial copy also appears in `index.html` so the page remains search-friendly.

The project currently omits a CV because no public CV file or URL was provided. Add the PDF to `assets/` and link it only when the final file is ready.

## Analytics

Analytics is intentionally disabled until a real tracking ID is available. To enable Google Analytics 4, edit the final block in `data/content.js`:

```js
analytics: {
  provider: "ga4",
  siteId: "G-YOURMEASUREMENTID"
}
```

The site does not transmit analytics data while these values are empty.

## Local preview

Serve the directory with any static HTTP server. Opening `index.html` directly may work, but an HTTP server gives the closest match to GitHub Pages.

## Design and accessibility

- Custom WebGL field with no external runtime dependencies
- Keyboard-accessible navigation and project dialog
- Responsive layouts for mobile and desktop
- `prefers-reduced-motion` support
- Static fallback if WebGL is unavailable
- All research content remains real HTML; the canvas is decorative and hidden from assistive technology

The MapleStory music reference was not used because no redistribution license was supplied. The site is silent by default.
