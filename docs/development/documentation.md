# This manual

The manual is MkDocs Material. Pages are Markdown under `docs/`. Navigation is `mkdocs.yml` at the repository root. The application build does not install or run MkDocs.

## Install and serve

Python 3 is required. From the repository root:

```text
py -3 -m pip install -r docs/requirements.txt
py -3 -m mkdocs serve
```

The preview is `http://127.0.0.1:8000`. Build a static copy with:

```text
py -3 -m mkdocs build
```

The build writes `site/`. That directory is a local artifact. Do not commit it.

## What belongs here

Document a behavior that is in the source. Name the file and the symbol. Mark a function that exists but has no test. When an older note under `docs/ARCHITECTURE.md` disagrees with the code, update the manual page that owns the topic and leave a pointer. Do not silently delete the older note.

Mermaid fences are enabled in `mkdocs.yml`. Diagrams that are easier as a picture go in `docs/assets/diagrams/` as SVG. Screenshots go in `docs/assets/screenshots/` and need a caption and alt text. Do not add a screenshot of a state you did not open.

## Maintenance rules

Future edits follow the documentation section of `AGENTS.md`. On Windows the names `AGENTS.md` and `agents.md` are the same file, so the rules live in `AGENTS.md` rather than a second file that would replace the project guide.

## Related

- [Contributing](contributing.md)
- [Changelog](../changelog.md)
