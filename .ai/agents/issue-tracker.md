# Issue tracker: Local Markdown

Issues and specs for this repo live as markdown files under `.ai/features/`.

## Conventions

- One feature per directory: `.ai/features/<feature-slug>/`
- The spec is `.ai/features/<feature-slug>/spec.md`
- The implementation tasks are one ordered checklist at `.ai/features/<feature-slug>/tasks.md`; mark completed tasks `[x]`

## When a skill says "publish to the issue tracker"

Create a new file under `.ai/features/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the task number directly.
