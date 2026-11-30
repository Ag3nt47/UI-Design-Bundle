# Glass TV theme package

Glass is a 1920×1080 launcher visual system designed for a television viewed from across the room. This public package preserves its themes, focus behavior, Control Center, update activity treatment and clean-background mode without publishing the privileged webOS integration.

[Open the service-free preview](reusable/index.html) directly in a browser. No build, package install, account or network connection is required.

![Glass TV Aurora theme with synthetic launcher tiles](media/screenshots/glass-tv-aurora.png)

## Included

- Seven theme treatments: Aurora, Deep Ocean, Sunset, Graphite, Forest, Live Aquarium and Aerial Scenery.
- A 10-foot focus system with large targets, directional navigation, strong focused-state contrast and Back behavior.
- A compositing-light glass treatment made from flat translucent layers, gradients, opacity and transforms.
- Control Center sheet motion, update activity spinner/progress sample, notices and a “View Background” mode.
- A responsive browser harness that scales the authored 1920×1080 surface without changing its layout geometry.
- Machine-readable [design tokens](design-tokens.json), [effect inventory](effects.json) and [extraction manifest](extraction-manifest.json).

## Deliberately excluded

This is a theme package, not the installable TV application. It does not include:

- webOS service calls, updater logic, root/boot hooks or system-setting actions;
- TV addresses, SSH material, app inventory, logs or viewing data;
- Aerial catalogs, network video URLs, Aquarium/Aerial footage or third-party app artwork;
- an IPK, device deployment script or auto-start configuration.

The preview substitutes CSS ambience for the two live-video themes and uses synthetic tile labels. A product integration should inject licensed/local media and implement platform actions behind a narrow adapter.

## Preview controls

| Input | Action |
| --- | --- |
| Arrow keys | Move focus between TV tiles |
| Enter / Space | Activate the focused tile |
| Escape / Backspace | Close the open panel |
| `B` or “View Background” | Hide the interface; any key restores it |

Theme and focus preferences are stored in browser `localStorage`. Delete those two values or use a private window for a fresh preview.

## Reuse

Copy `reusable/index.html`, `reusable/glass-tv.css` and `reusable/glass-tv.js` together. Keep the `glass-tv-` class prefix if embedding the package into a larger page. The JavaScript is intentionally ES5-compatible for older TV browser engines.

For a real television app:

1. Keep the theme layer responsible only for presentation, focus and user-visible state.
2. Put app launching, input switching, picture/sound settings, media selection and update operations behind a platform adapter.
3. Release video decoders when the launcher is hidden or a static theme is selected.
4. Use truthful update phases; if the platform does not report install percentage, show “Installing…” with an activity spinner instead of inventing a number.
5. Treat Back as panel-close before handing it to the platform shell.
6. Respect reduced-motion preference and retain a static fallback for every live theme.

The reusable adaptation is covered by the repository's [MIT license](../../LICENSE). No license to omitted third-party media or platform trademarks is granted.
