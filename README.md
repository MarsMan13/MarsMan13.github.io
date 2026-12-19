# Geon Choi — research portfolio

[Live website](https://marsman13.github.io/) · Static HTML, CSS and JavaScript on GitHub Pages.

## Edit content

Edit [index.html](index.html) once for all six layouts. The opening scene, About and Contact share one document. Each research entry is a single article under `#publications` with direct paper and code links. The study details include the full citation, approach, results and additional resources. Give new articles distinct IDs.

The HTML remains readable with JavaScript disabled. No build step, analytics, external fonts or third-party runtime is required.

## Preview

Serve the repository root with any local HTTP server, for example `python -m http.server 8000 --bind 127.0.0.1`. Opening the HTML directly uses CSS in place of the WebGL texture layer.

An ordinary visit picks a random style. Where session storage is available, the last style in this tab is excluded. A link below opens a specific design. Reloading resumes random selection. The header picker preserves open research details. The pause button stops the scene, typography, cursor trails and paper sketches. System reduced motion disables those effects automatically.

| Style | Link |
| --- | --- |
| Frutiger Aero | [Preview](https://marsman13.github.io/?theme=aero) |
| Retro Webcore | [Preview](https://marsman13.github.io/?theme=retro) |
| Glitch Art | [Preview](https://marsman13.github.io/?theme=glitch) |
| Acid Graphics | [Preview](https://marsman13.github.io/?theme=acid) |
| Holographic Graphics | [Preview](https://marsman13.github.io/?theme=holo) |
| Y2K Futurism | [Preview](https://marsman13.github.io/?theme=y2k) |

## Files and behavior

- [style.css](style.css) controls shared typography, layout, the style dialog, transitions and printing.
- [themes.css](themes.css) defines the six layouts, including their mobile breakpoints.
- [app.js](app.js) controls the dialog, motion toggle, email copying and Seoul time. The short script in the HTML picks a style before CSS loads.
- [motion.js](motion.js) adds pointer movement, bubbles and pixel trails to the artwork.
- [optics.js](optics.js) runs one WebGL 2 shader for the active panorama. It responds to mouse and touch, suspends on scroll or tab changes and falls back to CSS if the graphics context is unavailable.
- [figures.js](figures.js) projects three original 3D sketches onto the paper list. The sketches are hidden on small screens.
- Update the version query on changed assets in the HTML, CSS and JS together when publishing to avoid reusing stale cached resources.
- [ASSETS.md](ASSETS.md) lists visual references, original generation prompts and font licensing.

## Release checks

Check the six links on desktop and mobile. Open all study details with a keyboard, change styles, check the selected style and confirm the expanded content is preserved. Test refresh, reduced motion and the no-JavaScript view. Publish the checked tree to the root of the `master` branch and verify the resulting Pages build.
