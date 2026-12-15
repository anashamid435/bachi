# bachi

## Tech Stack

- **Web app (frontend)**: Next.js — see `web-app/AGENTS.md`
- **Backend API**: NestJS — see `backend/AGENTS.md`
- **Admin panel (React + Vite)**: React (Vite) — see `admin/AGENTS.md`

## Workflow Pipeline

For new projects, establish requirements, data model, and design before implementation. For each feature, confirm behavior and material risks, implement, verify, and review. Show a plan for multi-step work; save it only when requested.

UI acceptance is manual; do not add or run automated UI tests. Add focused backend tests only for material business rules, security, data integrity, or regressions; test-first is not required. Run relevant static and build checks once after changes.

## Coding Standards

- **Function size** — no function may exceed **300–350 lines**; split large functions into smaller, focused ones (several small functions are always preferred over one big function). Follow each sub-project's linked coding standards for the full rules.

## Skills

| Skill | Description |
|-------|-------------|
| create-feature | End-to-end guide for adding a feature across the stack |
| deploy | Dockerize + CI/CD setup (delegates to sub-project deployment skills) |
| add-database-entity | Create entity + API + frontend integration |
| add-authentication | Wire up auth across frontend + backend |


## Project Structure

- `web-app/` — Web app (frontend)
- `backend/` — Backend API
- `admin/` — Admin panel (React + Vite)
- `docs/` — All project documentation
- `.agents/skills/` — cross-cutting skills (`.claude/skills/` remains for Claude Code)

## Documentation Rules

- **Workflow** — use existing requirements and designs for feature work. Show a plan for multi-step changes; verify the affected code once after changes. UI acceptance is manual; add focused backend tests when risk warrants them.
- **Plans** — ask whether to save a plan. If requested, use `docs/plans/YYYY-MM-DD-<topic>.md`.
- **Requirements** — save all requirements documents to `docs/requirements/`
- **Specifications** — write a full specification in `docs/specification.md`, in plain language understandable by both clients and developers
- **ERD** — create and maintain the entity-relationship diagram in `docs/erd.md`

## AGENTS.md Hierarchy

1. **Root `AGENTS.md`** (this file) — global rules, workflow, documentation standards.
2. **Sub-project `AGENTS.md`** (per-module) — stack-specific conventions, patterns, and skills.

When rules conflict, root takes precedence. Always read root first, then the relevant sub-project docs.

## Module Management

This project is scaffolded by `create-fullstack-app`. The installed modules are tracked in `fullstack.config.json`. To add more modules later (backend, web-app, admin, mobile), re-run the CLI inside this directory.

## Global Conventions

- Always read the relevant `AGENTS.md` before working in a sub-project
- For cross-cutting work, start with `.agents/skills/create-feature/`
- **Function size** — no function may exceed **300–350 lines**; split large functions into smaller, focused ones (several small functions are always preferred over one big function)

## Sub-Project Documentation

- [Web app (frontend)](web-app/AGENTS.md)
- [Backend API](backend/AGENTS.md)
- [Admin panel (React + Vite)](admin/AGENTS.md)
