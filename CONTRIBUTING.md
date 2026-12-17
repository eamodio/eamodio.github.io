# Contributing to Eric Amodio's Website

Thank you for your interest in contributing to this project! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v22 or higher)
- [pnpm](https://pnpm.io/) (preferred package manager)

### Setup

1. Fork and clone the repository:

   ```bash
   git clone https://github.com/eamodio/eamodio.github.io.git
   cd eamodio.github.io
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Start the development server:
   ```bash
   pnpm run dev
   ```

The site will be available at `http://localhost:4321/`

## 🛠️ Development Workflow

### Available Scripts

- `pnpm run dev` - Start the development server with integrated checking
- `pnpm run build` - Sync types, run `check` (Oxlint + TS 7 type checking), and build `./dist/`
- `pnpm run preview` - Preview the production build
- `pnpm run check` - Run Oxlint with type checking (TS7 / tsgolint)
- `pnpm run check:fix` - Run Oxlint with auto-fix enabled
- `pnpm run check:astro` - Run `astro check` for `.astro` template diagnostics (currently blocked upstream because `@astrojs/check` does not yet support TypeScript 7.0)
- `pnpm run format` - Format code with oxfmt
- `pnpm run format:check` - Check code formatting with oxfmt
- `pnpm run test:ux` - Run Playwright tests in `tests/`

### Development Guidelines

1. **Code Quality**: This project uses integrated linting and formatting tools
2. **TypeScript**: Strict TypeScript configuration is enforced
3. **Component Structure**: Follow the existing patterns in `src/components/`
4. **Styling**: Use CSS modules or component-scoped styles

## 🔍 Code Quality & Linting

This project uses [oxlint](https://github.com/oxc-project/oxc) for fast, comprehensive linting integrated directly into the development workflow.

### Linting Features

- **Automatic Integration**: Linting runs automatically during development (`pnpm run dev`)
- **Hot Reload**: TypeScript/JavaScript files are linted when changed
- **Build Integration**: Linting is part of the build process
- **Fast Performance**: Ultra-fast Rust-based linter

### Linting Rules

The project follows strict linting rules configured in `.oxlintrc.json`:

- **TypeScript Rules**: Comprehensive TypeScript-specific linting
- **ESLint Compatible**: Standard JavaScript/TypeScript best practices
- **Error vs Warning**: Critical issues fail builds, style issues show warnings

### What Gets Linted

- All TypeScript files (`.ts`, `.tsx`)
- JavaScript files (`.js`, `.jsx`)
- Excludes: Astro files (`.astro`), build outputs, configuration files

### Working with Linting

The linter provides immediate feedback:

- ✅ **Green**: No issues found
- ⚠️ **Yellow**: Warnings to review
- ❌ **Red**: Errors that must be fixed

## 🏗️ Project Structure

```
src/
├── components/          # Astro and Lit web components
│   └── base/           # Base element classes
├── content/            # Content collections
│   └── blog/          # Blog posts (Markdown)
├── data/               # Site, history, and log data
├── layouts/           # Astro layouts
├── pages/             # Astro pages and routes
├── styles/            # Global CSS styles
├── types.ts           # Shared TypeScript types
└── utils/             # Utility functions
tests/                  # Playwright UX tests
```

## 📝 Content Guidelines

### Blog Posts

Blog posts are located in `src/content/blog/` and use Markdown with frontmatter:

```markdown
---
title: 'Your Post Title'
description: 'Brief description'
pubDate: 2025-10-03
tags: ['tag1', 'tag2']
---

Your content here...
```

### Components

This project uses [Lit](https://lit.dev/) for web components. Follow the existing patterns:

```typescript
import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('my-component')
export class MyComponent extends LitElement {
	@property({ type: String })
	title = '';

	static styles = css`
		/* Component styles */
	`;

	render() {
		return html` <div>${this.title}</div> `;
	}
}
```

## 🧪 Testing

- Playwright UX tests live in `tests/`
- Run them with `pnpm run test:ux`
- Ensure all tests pass before submitting PRs

## 📋 Pull Request Process

1. **Fork & Branch**: Create a feature branch from `main`
2. **Develop**: Make your changes following the guidelines above
3. **Test**: Ensure all scripts pass:
   ```bash
   pnpm run build        # Full build with astro sync, check (Oxlint + TS 7), and static site generation
   pnpm run format:check # Format check
   pnpm run test:ux      # Playwright UX tests
   ```
4. **Format**: Run `pnpm run format` to format your code
5. **Commit**: Use clear, descriptive commit messages
6. **PR**: Submit a pull request with:
   - Clear description of changes
   - Reference any related issues
   - Screenshots for UI changes

### Commit Message Format

Use conventional commit format:

```
type(scope): description

feat(blog): add new post about web components
fix(header): resolve mobile menu alignment
docs(readme): update setup instructions
```

## 🐛 Reporting Issues

When reporting issues, please include:

- **Environment**: Node.js version, browser, OS
- **Steps to Reproduce**: Clear reproduction steps
- **Expected vs Actual**: What should happen vs what happens
- **Screenshots**: For visual issues
- **Console Errors**: Any relevant error messages

## 💡 Suggesting Features

For feature requests:

- Check existing issues first
- Provide clear use cases
- Consider implementation complexity
- Be open to discussion and feedback

## 📄 License

By contributing, you agree that your contributions will be licensed under the same license as the project (MIT License).

## 🙏 Recognition

Contributors will be recognized in the project's documentation and release notes.

## 📞 Getting Help

- **Issues**: Use GitHub issues for bugs and feature requests
- **Discussions**: Use GitHub discussions for questions and ideas
- **Contact**: Reach out to [@eamodio](https://github.com/eamodio) for major contributions

---

Thank you for contributing to make this project better! 🎉
