# Implement these interfaces in a new project

## Choose a starting point

| What you want | Copy and adapt |
| --- | --- |
| Angerona's complete dark dashboard look | `projects/angerona/source/src/angerona/gui/theme.py`, the desired widget, and its explicitly imported presentation helpers. Use the project design token catalog as the palette reference. |
| Angerona native window reveal and reverse close | `gui/header_controls.py` with its mask overlay/controller; study `showcase.py` for a service-free connection. Keep the animation object alive for its full lifetime. |
| Angerona orb and collapse/restore | `gui/holographic_orb.py`, the `CollapseTrail` and orb classes, and the original `main_window.py` wiring documented in the project guide. The orb effect is separate from ordinary panel opening. |
| Optimus native window reveal and reverse close | `projects/optimus/source/src/optimus/widgets/header_controls.py`. Preserve its reduced-motion handling and child-dialog coordination. Do not call `close()` before its reverse animation finishes. |
| Optimus progress rings and local loading | `widgets/loading.py` and `widgets/local_loading.py`, plus their assets/notices. Progress rings and local button/section busy states have different lifecycles. |
| Optimus starfield | Its extracted `reusable/starfield.py` and the showcase; retain the paint/timer behavior and stop timers when hidden. |
| Palamedes motion without the math application | `projects/palamedes/reusable/PalamedesEffects.jsx` and `palamedes-effects.css`. See that directory's README for imports and lifecycle examples. |
| Palamedes instrument case and backlight | The `.instrument-shell`, `.instrument-top`, `.instrument-screen`, `.instrument-bottom` markup in `original/src/App.jsx` and matching original CSS rules. Keep `--backlight` and `--screen-brightness` as theme inputs. |
| Palamedes skins and complete workspace | `original/src/styles.css`, the desired component and its imports. The original stylesheet has global rules; scope them before embedding into an established application. |
| Glass TV themes and 10-foot focus model | `projects/glass-tv/reusable/`. Open `index.html` without a server, then copy the namespaced HTML/CSS/JS into a TV web application. The preview deliberately contains no webOS services, updater, device paths or streaming catalog. |
| Consilium cascading update actions | `projects/consilium/reusable/`. Copy its three namespaced HTML/CSS/JS files, provide a bounded lazy folder source, and wire review-first callbacks. The preview uses a fixed synthetic tree and no services. |
| An older Optimus visual treatment | Read the Optimus variants inventory and materialization instructions; compare content hashes before copying. |

Paths above are relative to the repository, with `gui/` shorthand scoped to the relevant project's extracted `src` tree. Exact signatures and source references are in each project guide; source code is authoritative.

## Port the design deliberately

1. Select a single reference screen and theme. Copy its token values, typography stack, corner radii, spacing, borders, gradients and shadows before combining themes.
2. Copy one presentation component and its necessary imports. Replace service callbacks, process actions and telemetry providers with explicit inputs from the new application.
3. Model motion as states: opening → open → closing → closed, and idle → busy → complete/error. Preserve the original easing and timings. Treat close as asynchronous when an exit effect is running.
4. Keep animation/timer ownership explicit. Cancel stale callbacks on unmount/destruction, prevent a delayed shutdown from overriding a new opening action, and clean up overlays when their target disappears.
5. Preserve keyboard access, focus, contrast and reduced-motion behavior. Native Qt masks and browser transforms use different rendering systems; compare the result visually at normal and high DPI.
6. Retain the original license and asset notices beside copied code. Test the new application with synthetic data before connecting its real services.

## Framework boundaries

Angerona and Optimus use **PySide6 / Qt Widgets**: custom `paintEvent` art, Qt timers, `QVariantAnimation` / property animations, window masks and native widget ownership. They are directly reusable in another Qt application. A React port must reconstruct the drawing and lifecycle in canvas, SVG or CSS; simply copying a Python class into JavaScript does not preserve behavior.

Palamedes uses **React / CSS** in a browser or Electron renderer. Its reusable effect components need React and their CSS; the entire original renderer also needs the dependencies in its package lock. The boot strip is decorative timed progress. A real task's progress value should come from the task rather than from that timer.

Glass TV uses **plain HTML / CSS / ES5-compatible JavaScript** for an older television browser. Its 1920×1080 design surface is scaled to the preview window, focus is explicit rather than pointer-dependent, and animations use opacity/transform/composited gradients. The reusable package substitutes CSS ambience for live video. A device integration should own media decoding, app launch, system settings and update services outside the theme layer. The 0.1.78 preview adds namespaced Wi-Fi and Screen Share sheets through `glass-tv-connectivity.js`, whose adapter returns only labeled synthetic state. Copy all twelve files from `reusable/` together. Password fields stay in memory and are cleared on submission, selection change, Back, hiding or closing; the preview adapter never records them.

Consilium's update action package uses **plain HTML / CSS / JavaScript** and a fully namespaced DOM. The primary update control stays clickable while pointer hover or keyboard focus reveals the action orbit. Its project cascade should be backed by lazy, bounded directory reads; do not recursively enumerate an entire disk from the renderer. Keep bulk review separate from installation, merging, and publishing authority.

The gallery includes browser studies of native reveals to make their timing easy to compare. Those studies are labeled adaptations. Use the Qt implementations to obtain actual native window behavior.

## Run the visual references

Follow the project README for each showcase. They are intentionally separate from normal application entry points. The original UI source is preserved for reference; importing the complete main application can create services, timers, network clients or system operations. Use the explicit showcase entry points while evaluating visuals.

When integrating only styles, do not copy application configuration, user data or secrets. This collection includes no API keys and does not require provisioning any key to preview the effects.

The 0.1.78 public preview adds an original Under the Sea CSS gradient and a labeled once-only completion card. The fixed sample completion receipt is local presentation state only; no package, recovery worker or native update API is published.

The 0.1.78 sound notes describe the native Luxe defaults for all five event cues and cache repair. The reusable preview stays silent: it contains no sound assets or playback/volume service. Device adapters must follow the existing TV master volume and mute, keep explicit later choices, and avoid replaying a gesture while repairing a missing cue.

GlassTVVolume is a presentation-only energy bar. It accepts a supplied valid0–100 level and Boolean mute, expands/contracts the fill over180ms, and runs directional720ms pulses. Invalid values hide the view;4400ms of inactivity hides it; destroy removes owned nodes/timers. It never calls a device API. The Settings controls and S/I preferred-panel shortcuts are explicitly browser fixtures.

The 0.1.78 follow-up nests the volume pulse inside its filled rail and clips that rail. The supplied-value API, 720ms timing and silent fixture controls are unchanged. No private boot, update worker, root service or TV acceptance file is included.
