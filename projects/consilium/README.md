# Consilium update action orbit

This package preserves the presentation layer of Consilium's expandable update control: a normal clickable update button with three hover/focus actions, followed by a lazy, multi-column project picker. Hovering or focusing a folder opens the next column; GitHub-backed project rows can be selected together.

Open [`reusable/index.html`](reusable/index.html) directly for the offline demonstration. The preview contains a fixed synthetic folder tree and status messages. It does not inspect a filesystem, contact GitHub, run an AI, install an update, or mutate a repository.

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

## Provenance and scope

This is an original, service-free adaptation of the Consilium desktop interaction added in December 2026. Tokens and timings are recorded in `design-tokens.json` and `effects.json`. The package is MIT-licensed with the rest of this collection. No source application data, credentials, repository names, local paths, network calls, updater backend, or AI orchestration code is included.
