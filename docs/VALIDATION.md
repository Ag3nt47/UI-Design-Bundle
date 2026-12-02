# Validation and capture methods

## Source integrity

The final `validation-report.json` is produced by `python tools/validate_bundle.py`. It verifies every extraction-manifest file against its published SHA-256 and byte count, parses Python source without importing application services, checks collection documentation links, and checks text for credential-shaped content. The privacy pass records pre-redaction digests separately when a copied file changes.

Before publication redaction, the project-specific checks verified 116 Angerona original files, 327 Optimus files, and 49 Palamedes files. Optimus' history includes 47 source distributions and 1,386 UI/asset references stored as 149 unique revisions. The manifest is the authority for final counts and any later additions. Non-open media exclusions reduced the published Optimus file list.

## Angerona

- Original public demonstration screenshots use explicitly synthetic data. The credits screenshot and original full walkthrough GIF were omitted from this public collection because they contained unnecessary author names/handles.
- `media/screenshots/effects-playground.png` is a new isolated Qt showcase of original presentation components, with synthetic content and no security services or desktop capture.
- `media/demo/effects-playground.gif` records 51 frames of that showcase, including a real reveal/close controller, loading widgets and orb collapse/restore. It composites only the showcase's own Qt content, masks and trail geometry; it does not claim to record the operating-system compositor.
- The showcase explicitly registers installed Segoe UI/Consolas fonts so offscreen rendering has readable glyphs. Font files are not bundled. A documented ASCII marker replaces the threat-overlay emoji only in the harness to avoid a headless color-emoji discovery stall; its original animation implementation remains preserved.
- Static checks parsed 83 Python sources and verified the 12 documented original effect references before the publication privacy pass. Screenshot and GIF generation exited successfully and were visually inspected.

## Optimus

- Selected existing fixture screenshots carry the provenance in `reference/media/manifest.json`: version 0.12.24, mock backend, synthetic metrics and no maintenance actions. The extracted current source is 0.12.31; those older captures are visual references rather than claimed recordings of the newer build.
- `reference/showcase.png` is a new synthetic rendering of the actual Qt widgets, starfield and loaders. `legacy-holographic-orb.png` exercises the historical original orb class without service callbacks.
- `reference/showcase-effects.gif` is an 82-frame offscreen composite of actual Qt window masks and widget content. Its companion JSON records mask state. Opening and closing include partial mask widths, demonstrating both directions of the real controller. Starfield and original Qt ring animations run in the recording. Third-party character artwork and the older captures containing it are omitted. The local custom-GIF player source remains available for an asset with a suitable license.
- All three showcase scripts ran successfully. Static validation parsed 294 Python files before the final publication pass. Native compositor, monitor-DPI and full maintenance-application behavior are outside this isolated visual check.

## Palamedes

The browser captures use a separate copy of the original renderer, fresh storage and blocked external requests. A six-effect React compatibility fix discards the Boolean returned by storage writes; otherwise React 19 StrictMode reports an invalid cleanup function and can unmount the application. The archived source is preserved apart from publication privacy substitutions. The [fix and preparation script](../projects/palamedes/reusable/STORAGE-EFFECT-FIX.md) are supplied for reuse.

Screenshots cover actual rendered application states rather than substitute mock screens. Boot/loading/shutdown motion uses the original CSS definitions with deterministic browser animation sampling. The lazy workspace loader is held by delaying its real module request. AI, OCR downloads, desktop updating and external network integrations are not invoked. All ten captured states passed nonblank pixel checks, the browser reported zero page errors, and a fresh preview production build passed (2,719 modules transformed).

## Glass TV

- The public package is a service-free adaptation of the authored launcher presentation layer. It contains no `PalmServiceBridge` calls, Luna service URIs, app updater, boot hook, device address, streaming URL or local TV path.
- The preview uses synthetic tiles and CSS-only substitutes for Aquarium, Under the Sea and Aerial Scenery. No third-party footage or remote catalog is bundled.
- Arrow keys, Enter and Escape exercise the same 10-foot navigation states expected from a TV remote. Theme and focus preferences use browser `localStorage` only.
- Static inspection checks the eight theme identifiers, Control Center transition, focus scaling, activity spinner, reduced-motion handling and absence of external URLs.
- The December 1 presentation refresh tracks GlassOS 0.1.78. Its notification lifecycle has ten deterministic timing/queue scenarios, including full readable time, lost animation events, same-key reopening, hidden time and shutdown cleanup. The adapted JavaScript also parses on the older Node 0.12.2 runtime used for compatibility checks.
- The real Chrome acceptance check exercises seventeen groups: the exact loading icon/message and 650 ms menu reveal, clean quick row, far-right-and-back navigation with conditional feathering, Settings child/back/usage ordering, theme order, labeled sample remote states with download glow, and failed-update retry with a green indeterminate install segment. Deterministic animation sampling proves that the segment leaves right and resets left, using a 2.4-second linear normal-direction cycle. The connectivity checks add manual labeled network fixtures, owned keyboard and password cleanup, Settings Back return, passive acquiring/casting badge fixtures, and explicit Screen Share receiver-result fixtures. It reports zero page errors and zero external requests. This is a browser adaptation check, not a TV boot or native service check.
- The nine GlassOS screenshots capture only the isolated service-free preview. App labels, pairing code, computer label and update progress, network names and receiver availability are synthetic fixture data. The home and Remote Update captures use a synthetic noon clock; the loading capture holds the authored overlay through its documented fixture query.

## Gallery and publication

The static gallery embeds a generated catalog, so its filters and references work without a backend. Its small motion study is explicitly a CSS adaptation of selected timings; the original Qt implementations remain the authority for native window behavior. Reduced-motion CSS is provided.

Publication checks include a privacy redaction pass, visual review of selected captures, verification that required asset notices remain, and a final remote tree/readme check. No secrets, live runtime data, private source-location map or installed dependencies are included. Required legal attribution and the public hosting account remain visible as explained in [PRIVACY.md](PRIVACY.md).

Final collection counts are generated rather than kept by hand. See [the machine-readable result](validation-report.json) for the current preserved-file, byte and syntax totals.

The 0.1.78 presentation check additionally selects the Under the Sea gradient, verifies its original color stops and on-screen media-free label, and captures it without footage. The fixed completion sample is shown once, remains readable after Stop, expires naturally, and stays suppressed on revisiting the panel and on a fresh document reload. All screenshots use the isolated browser and synthetic state.

The 0.1.78 refresh has seventeen real Chrome acceptance groups, including the silent Luxe-defaults note. The preview adds no audio element, media asset, TV volume operation or external request; native audibility is outside this browser check.

The volume acceptance checks supplied levels, rapid repeats, mute retaining level,0/100 bounds, invalid values, destruction,720ms directional animation and reduced motion in actual Chrome. S/I shortcuts exercise owned Settings/Inputs fixtures. There is no audio playback, native call or device-volume write. The native boot/persistence path is not included or verified by this public check.

For 0.1.78, five paired Chrome PNG captures compare pulse-off and pulse-on pixels at 1/33/100 (up) and 1/33 (down). The built-in PNG decoder finds visible changed pulse pixels, and all remain inside the computed current fill rectangle. No image library or external dependency is needed.
