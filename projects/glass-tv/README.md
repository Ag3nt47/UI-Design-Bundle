# GlassOS 0.1.78 theme package

Glass is a 1920×1080 launcher visual system designed for a television viewed from across the room. This public package preserves its themes, focus behavior, Control Center, update activity treatment, Wi-Fi and Screen Share sheets, and clean-background mode without publishing the privileged webOS integration.

This December 1 snapshot follows the GlassOS **0.1.78 presentation**. It remains a service-free browser application and reusable theme package; the installable TV application and native services are outside this public package.

[Open the service-free preview](reusable/index.html) directly in a browser. No build, package install, account or network connection is required.

![Glass TV Aurora theme with synthetic launcher tiles](media/screenshots/glass-tv-aurora.png)

## Included

- Eight theme treatments, with **Live 4K first and Aquarium second**, followed by Under the Sea, Aurora, Deep Ocean, Sunset, Graphite and Forest. Under the Sea uses an original blue/teal gradient and matching swatch; no footage or resolution claim is included.
- A 10-foot focus system with large targets, directional navigation, strong focused-state contrast and Back behavior.
- A compositing-light glass treatment made from flat translucent layers, gradients, opacity and transforms.
- GlassOS startup icon and exact “Loading GlassOS Homescreen” message, cleared after the menu paints.
- A **650 ms** menu reveal over the selected background. This preserves the browser presentation without claiming to replace the TV's earlier firmware boot stage.
- Notifications slide down over **380 ms**, stay readable for at least **five seconds after entry**, then leave upward over **280 ms**. Queued replacements wait for the previous card; reduced motion removes movement.
- Conditional **24 px row-edge feathering** and room for every focused border, with navigation across overflowing rows and back.
- A clean Quick Settings row with Remote Update, LG Store, Homebrew Store and Settings. App Updates, Picture, Sound and Network live inside Settings.
- Remote Update's centered version label, connected check, cyan segmented download sample, pulsing download emblem and failure-only Force update control. All remote states are explicitly labeled **offline fixtures**; they make no connection or installation attempt.
- The explicit “Show Complete Once” sample emits one success card for its fixed fixture completion. An in-page flag prevents repeats during navigation; browser storage also prevents repeats after reload. Stop and progress controls leave its five readable seconds intact.
- Sample installation uses a **green** segment that travels continuously left to right, leaves the bar, then resets left every **2.4 seconds**. It carries no numeric install percentage.
- A passive Available Networks badge, manual network selection, password show/hide and the owned TV keyboard. These use fixed synthetic networks; no scan or connection is performed. Password input is cleared on submit, Back, selection change and closing.
- A Screen Share Inputs shortcut and guides for Apple, Windows and Android devices, with labeled synthetic receiver availability and explicit launch-result fixtures. No receiver opens.
- “Preview Network State” in Settings cycles labeled Acquiring network address and Screen sharing active fixtures without changing any network.
- Control Center sheet motion, update activity spinner/progress sample and a “View Scenery” mode.
- Apps, inputs and quick tiles rank by this preview's local usage when returning home; the current selection stays reachable.
- A clean bottom-center energy volume bar with supplied0–100 values, mute retaining the level, and720ms left/right pulses clipped inside the currently filled amount. Settings offers explicitly labeled silent sample controls; no audio or native volume operation runs.
- `S` and `I` preview shortcuts open Glass Settings and the Inputs row. These are browser fixtures; native key routing and TV startup are outside the public package.
- A responsive browser harness that scales the authored 1920×1080 surface without changing its layout geometry. Focusing a sheet input keeps that canvas anchored while each sheet retains its own scrolling.
- Machine-readable [design tokens](design-tokens.json), [effect inventory](effects.json) and [extraction manifest](extraction-manifest.json).

## Sound integration notes

GlassOS uses **Luxe** as the default for focus, select, Back, welcome and goodbye. Welcome and goodbye remain three seconds long. The interface cues are normalized to the welcome cue’s loudness range with a peak ceiling; Glass leaves the TV’s master volume and mute unchanged. The native service repairs its missing interface-cue cache without replaying an old gesture or changing a user’s later sound choices.

The public preview only describes these defaults in Settings → Sounds. It includes no sound bank, audio playback, PulseAudio operation, native cache or volume adapter. Validate actual audibility and volume behavior separately in a device integration.

The native interface retains the energy bar introduced in0.1.74, with directional720ms pulses and the real TV level/mute. This public package adds its authored presentation through `GlassTVVolume.create({container})`. Supply `update({volume:0..100,muted:boolean})`; invalid or unavailable values hide it. The pulse is a child of the filled rail and clips to that changing width, including very low levels. `hide()` and `destroy()` cancel its timer. The included Settings controls supply silent sample values only. The native volume read/ownership adapter stays outside this public package.

## Deliberately excluded

This is a theme package, not the installable TV application. It does not include:

- webOS service calls, updater logic, root/boot hooks or system-setting actions;
- TV addresses, SSH material, app inventory, logs or viewing data;
- Aerial catalogs, network video URLs, Aquarium/Aerial footage or third-party app artwork;
- an IPK, device deployment script or auto-start configuration.

The preview substitutes CSS ambience for the live-video themes and uses synthetic tile labels. A product integration should inject licensed/local media and implement platform actions behind a narrow adapter.

![Original Under the Sea gradient with synthetic launcher tiles](media/screenshots/glass-tv-undersea.png)

![Silent energy volume fixture](media/screenshots/glass-tv-volume.png)

![Sample completion notification](media/screenshots/glass-tv-complete.png)

![GlassOS loading presentation](media/screenshots/glass-tv-loading.png)

![Remote Update with explicitly labeled sample states](media/screenshots/glass-tv-remote-update.png)

![Green indeterminate installation fixture](media/screenshots/glass-tv-installing.png)

![Wi-Fi keyboard with synthetic network names](media/screenshots/glass-tv-wifi.png)

![Screen Share device guide with offline receiver fixtures](media/screenshots/glass-tv-screen-share.png)

## Preview controls

| Input | Action |
| --- | --- |
| Arrow keys | Move focus between TV tiles |
| `S` / `I` | Open Glass Settings / focus Inputs (browser fixtures) |
| Enter / Space | Activate the focused tile |
| Escape / Backspace | Close the open panel |
| `B` or “View Background” | Hide the interface; any key restores it |

Theme and focus preferences are stored in browser `localStorage`. Delete those two values or use a private window for a fresh preview.

The usage order and sample completion receipt are local too (`glass-tv-usage` and `glass-tv-completion-fixture`). Remove the receipt to replay that one labeled completion fixture. Settings → Network opens the offline Wi-Fi fixture; Inputs → Screen Share opens the device guide. The persistent fixture label distinguishes these from a TV connection. Settings → Preview Startup replays the loading treatment. Add `?state=loading` to hold that presentation for inspection; any key continues into the home menu. Remote Update's “Show…” controls supply fixed sample states, including a 70% download. The existing App Updates “Run Demo” is also a synthetic presentation sequence.

## Reuse

Copy all twelve files under `reusable/` together, including the separate notification module and stylesheet. Keep the `glass-tv-` class prefix if embedding the package into a larger page. The JavaScript is intentionally ES5-compatible for older TV browser engines. The notification module adapts the same lifecycle as the TV presentation with a container option and public class prefix.

For a real television app:

1. Keep the theme layer responsible only for presentation, focus and user-visible state.
2. Put app launching, input switching, picture/sound settings, media selection and update operations behind a platform adapter.
3. Release video decoders when the launcher is hidden or a static theme is selected.
4. Use truthful update phases; if the platform does not report install percentage, show “Installing…” with an activity spinner instead of inventing a number.
5. Treat Back as panel-close before handing it to the platform shell.
6. Respect reduced-motion preference and retain a static fallback for every live theme.

The reusable adaptation is covered by the repository's [MIT license](../../LICENSE). No license to omitted third-party media or platform trademarks is granted.

## Validation

Run `node projects/glass-tv/tests/notification-lifecycle.cjs` from the repository root for deterministic timing/queue checks. The optional `node projects/glass-tv/tests/browser.mjs` uses Node 22+ and an installed Chrome/Chromium (`CHROME_PATH` can select it), captures the isolated preview, and checks navigation, Settings, loading, sample update states, manual Wi-Fi fixtures, credential cleanup, network badge labels and Screen Share actions and absence of external requests. See [validation.json](validation.json) and the collection's [capture notes](../../docs/VALIDATION.md).

The 0.1.78 change contains the pulse inside the current fill. Actual Chrome pixel comparisons at 1%, 33% and 100% (plus both feasible directions) detect no changed pulse pixels outside it.

The public0.1.78 label describes this presentation snapshot. It does not establish an actual firmware boot test, native root persistence, Store styling, update installation or physical-remote routing. Those private platform components are excluded.
