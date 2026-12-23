# Architecture

The app's structure as a [C4 model](https://c4model.com/), drawn as Mermaid diagrams (GitHub renders
them inline).

| Diagram | Shows |
|---|---|
| [c4-context.md](c4-context.md) | The app, its player, and the outside services it uses |
| [c4-containers.md](c4-containers.md) | The parts that run separately in the browser: page, service worker, cache |
| [c4-components-practice-page.md](c4-components-practice-page.md) | Inside the page: view, engine, scheduler, theory, piano |

There is no deployment diagram: the app is static files on any HTTP server.

## Keeping it current

These diagrams describe the code as it is. A change that adds, removes, renames or rewires a
container, a component or an outside service updates the affected diagrams in the same change. With
OpenSpec, the change's `design.md` says which diagrams change and the diagram update is a task in
`tasks.md`; before the change is archived, the diagrams are checked against the code. Agents use the
`c4-architecture` skill (`.claude/skills/c4-architecture/`) for the notation and conventions.
