# amod.io

Personal website and blog for Eric Amodio ([@eamodio](https://github.com/eamodio)), built with **Astro 7** and **Lit** web components.

## Project Structure

```text
/
├── public/           # Static assets (images, icons, fonts)
├── scripts/          # Asset optimization and utility scripts
├── src/
│   ├── components/   # Astro and Lit web components
│   ├── content/      # Blog posts (Markdown content collection)
│   ├── data/         # Site, history, career log, and project data
│   ├── layouts/      # Astro layouts
│   ├── pages/        # Astro routes
│   ├── styles/       # Global and page stylesheets
│   └── utils/        # Shared utilities
├── tests/            # Playwright UX tests
└── astro.config.mjs  # Astro configuration
```

## Commands

Requires Node.js 22+ and `pnpm`.

| Command                 | Action                                                                         |
| :---------------------- | :----------------------------------------------------------------------------- |
| `pnpm install`          | Install dependencies                                                           |
| `pnpm run dev`          | Start local dev server at `localhost:4321`                                     |
| `pnpm run build`        | Sync types, run `check` (Oxlint + TS 7 type checking), and build `./dist/`     |
| `pnpm run preview`      | Preview the production build locally                                           |
| `pnpm run check`        | Run Oxlint with type-aware checking (`oxlint-tsgolint`)                        |
| `pnpm run check:fix`    | Run Oxlint with auto-fix enabled                                               |
| `pnpm run check:astro`  | Run `astro check` on `.astro` templates (currently blocked upstream on TS 7.0) |
| `pnpm run format`       | Format codebase with `oxfmt`                                                   |
| `pnpm run format:check` | Check formatting with `oxfmt`                                                  |
| `pnpm run test:ux`      | Run Playwright tests in `tests/`                                               |
