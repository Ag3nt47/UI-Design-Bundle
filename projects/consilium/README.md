# Consilium interaction and theme package

This package preserves two reusable parts of Consilium's interface: the expandable update control and three structural theme languages. The update control remains a normal clickable button with three hover/focus actions, followed by a lazy, multi-column project picker. The themes make GlassOS, Netrunner and Retro84 structurally distinct instead of merely swapping colors.

Open [`reusable/index.html`](reusable/index.html) for the update-control demonstration. Open [`reusable/theme-identities.html`](reusable/theme-identities.html) for side-by-side GlassOS, Netrunner and Retro84 previews. Both are offline, use synthetic content, and do not inspect a filesystem, contact GitHub, run an AI, install an update, or mutate a repository.

## Reuse

Copy the three files in `reusable/` and preserve the `consilium-update-*` class namespace. The demonstration JavaScript shows pointer, focus, Escape, click-outside, multi-selection, and reduced-motion behavior. Replace its fixed `tree` object and sample callbacks with application-owned data and actions.

The primary button remains independently clickable. The action menu opens on hover or keyboard focus; Arrow Up and Alt+Arrow Down move focus into it. In the project browser, Up/Down move between rows, Left opens a folder, Right returns to its parent, Enter focuses one repository immediately, and Space or the circular tick builds a multi-selection. Container folders expand instead of masquerading as selectable projects. A 260 ms close delay gives the pointer time to cross layered surfaces. The project cascade uses adjacent columns rather than an unbounded recursive DOM tree.

Production integrations should:

- load child folders lazily and bound traversal, entry count, and depth;
- exclude hidden, dependency, generated, and build-cache directories;
- distinguish GitHub-backed repositories from local-only folders;
- make bulk actions review-first rather than treating a menu click as installation or merge authority;
- retain ordinary permission, approval, worktree, and verification rules;
- preserve keyboard access and the reduced-motion path.

## Theme identities

The theme preview uses four files:

- `consilium-theme-stage.css` supplies neutral sample layout only;
- `consilium-glassos-theme.css` supplies frosted translucent panes with a specular top-left rim, 14–18 px card radii, pill badges and controls, muted #94A3B8 labels, tabular monospace telemetry, hover elevation, liquid-glass sheen and glowing progress endpoints, mirroring Consilium main @158ebbf;
- `consilium-netrunner-theme.css` supplies chamfered HUD framing, micro-index tags, segmented telemetry, signal colors, scanlines and reduced-motion behavior;
- `consilium-retro84-theme.css` supplies violet-magenta depth, neon cyan/pink frames, amber warning accents, terminal readouts and CRT grid treatment;
- `theme-identities.html` is a passive side-by-side preview with no JavaScript.

The app can reuse the theme selectors without the preview stage by mapping the documented component classes to its own cards, telemetry tracks and composer. None of the theme files imports a remote font or asset.

## Provenance and scope

This is an original, service-free adaptation of Consilium desktop interactions added in December 2026. Tokens, timings and motion policies are recorded in `design-tokens.json` and `effects.json`. The package is MIT-licensed with the rest of this collection. No source application data, credentials, repository names, local paths, network calls, updater backend, or AI orchestration code is included.
