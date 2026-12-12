# Window, loading and interaction motion

Every project includes a detailed `effects.json` and README with implementation references. This cross-project index helps select an effect; it distinguishes native windows from renderer overlays.

| Project / effect | Original behavior | Reuse entry |
| --- | --- | --- |
| AngeronaSuite window opening | Widening native window mask, **360 ms OutCubic**. | `source/src/angerona/gui/header_controls.py`; project showcase. |
| AngeronaSuite window closing | Reverse mask, **max(90, 320 × progress) ms InCubic**. Completion determines actual close/hide handling. | Same controller and its application wiring. |
| Angerona orb collapse/restore | Animated trail connecting full window and holographic orb, **440 ms InOutCubic**. Main minimize/close controls use the orb lifecycle. | `gui/holographic_orb.py`, original main-window wiring. |
| Angerona radial menu | Orb menu expands/collapses over **260 ms OutCubic**. | `gui/holographic_orb.py`. |
| Angerona indicators | Paint/timer-based progress, ambient telemetry, global loading and character/evidence art; detailed classes in its catalog. | `gui/animations.py`, `system_pulse.py`, `orbital_dashboard.py`, and related presentation modules. |
| Optimus window opening | Native mask reveal, **240 ms OutCubic**. | `source/src/optimus/widgets/header_controls.py`. |
| Optimus window closing | Reverse mask, **max(80, 180 × progress) ms InCubic**; coordinates child dialogs. | Same controller. |
| Optimus loading | Progress ring animation; section-local custom-GIF player; starfield ambience. The original 54-frame third-party art is omitted from the open-source release. | `widgets/loading.py`, `widgets/local_loading.py`, extracted starfield. Keep asset notice. |
| Palamedes power on | Renderer starts `opening`, enters `on` at **1050 ms**. Overlay's **950 ms** boot fade/scale, **900 ms** loading strip. | `original/src/App.jsx`, `styles.css`; namespaced reusable effects. |
| Palamedes power off | **350 ms** overlay fade-in, **400 ms** shell dim, then standby at **500 ms**. Native window stays open. | `powerOff()` and `.power-closing`. |
| Palamedes lazy workspace loader | Circular orbit rotation, **1800 ms linear infinite**. | `Loading`, `.loading-orbit`; reusable loading orbit. |
| Palamedes screen / popup | Screen entrance **300 ms**, mode picker **160 ms**, backdrop and toast **200 ms**. Settings/toast exit removes the node immediately. | Named original CSS keyframes; reusable screen/modal examples. |
| Palamedes busy / mobile | Busy spinner **1000 ms**; mobile slide **250 ms**; common control transitions **180 ms**. | Original component and responsive CSS. |
| GlassOS 0.1.78 focus | Focused TV tile scales to **1.06** over **120 ms** with a blue rim and glow; overflowing rows pan over **150 ms** with a conditional **24 px** alpha feather. | `projects/glass-tv/reusable/glass-tv.css`. |
| Glass TV Control Center | Right-side sheet enters/exits with a **180 ms** transform/opacity transition. | Reusable preview; production integration should map Back to close. |
| Glass TV update activity | Header and per-row rings rotate every **750 ms**; progress/result text remains separate from animation. | Reusable preview busy-state sample and project effect catalog. |
| Glass TV background view | Chrome fades over **180 ms** and returns on any remote key. | Reusable preview `setBackgroundView`. |
| GlassOS loading | Glass cube icon inside a **1500 ms** rotating ring, with “Loading GlassOS Homescreen” until the menu paints. | Reusable preview boot overlay; optional held fixture. |
| GlassOS home reveal | Menu fades over the background with a **650 ms** cubic-bezier(0.22,0.61,0.36,1) transition. | `.glass-tv-chrome`. |
| GlassOS notifications | Downward entry **380 ms**, at least **5000 ms** readable time, upward exit **280 ms**; occupied slots wait for exit completion. | `glass-tv-notifications.js` and `.css`; reduced motion removes movement. |
| GlassOS download emblem | **1600 ms** glow/scale pulse on the download symbol; sample install remains indeterminate. | Remote Update's explicitly labeled offline fixture. |
| GlassOS installation | A green segment moves **-105% → 320%** over **2400 ms linear**, exits right, then resets left with normal-direction repeats. | Remote Update's sample installation; numeric percentage is absent. |
| GlassOS Under the Sea | Original blue/teal gradient with a matching swatch; no media or playback claim. | `.glass-tv-theme-undersea` and `.glass-tv-swatch-undersea`. |
| GlassOS energy volume | Fill follows a supplied0–100 level over180ms; up/right and down/left energy pulses last720ms and clip to the current fill width. Muting keeps the saved level and removes the pulse; reduced motion disables movement. | `glass-tv-volume.js` and `.css`; silent labeled fixture controls. |
| GlassOS completion sample | One transient success notice for the fixed offline completion, with at least 5000 ms readable time; later menu navigation and Stop do not reopen or resolve it early. | `glass-tv.js:remoteState`. |
| Consilium update action orbit | Hover/focus reveal over **280 ms** with a **260 ms** close delay; the ordinary update button remains clickable. | `projects/consilium/reusable/consilium-update-orbit.css`. |
| Consilium project cascade | Folder hover/focus/click adds a column over **220 ms**; the overall cascade settles over **300 ms**. A plain project click focuses it, while its tick, Space or modifier-click builds a multi-selection. | `projects/consilium/reusable/consilium-update-orbit.js`; fixed synthetic preview data. |

The simple `source://angerona-legacy` legacy copy has no authored opening animation; close hides to tray. Palamedes' Electron shell shows at `ready-to-show` and uses native close/minimize without a custom native tween. These absences are recorded so future integrations do not mistake a browser power effect for a native window effect.

The source snapshot establishes implementation intent. New recordings show the isolated components exercised with synthetic content, where available. Existing upstream demonstration GIFs retain their original captions. A screenshot alone establishes appearance, not timing.
