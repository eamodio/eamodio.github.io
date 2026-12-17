# AI Agent Guide for Eric Amodio's Personal Website

## Project Overview

This is Eric Amodio's personal website and blog built with **Astro** and **Lit** web components.

### Key Information

- **Owner**: Eric Amodio (@eamodio) - Software Engineer, Former CTO at GitKraken, creator of GitLens
- **Framework**: Astro v7+ with static site generation
- **Components**: Lit web components for interactive elements
- **Deployment**: GitHub Pages (https://eamodio.github.io/eamodio.github.io/)
- **Production URLs**: https://amod.io
- **Local Dev**: http://localhost:4321 (Astro default)

## Project Structure

```
/
├── public/                 # Static assets (logos, icons, images)
├── src/
│   ├── components/        # Reusable components
│   ├── layouts/
│   │   └── base-layout.astro # Main layout template
│   └── pages/
│       └── index.astro    # Homepage
├── astro.config.mjs       # Astro configuration
├── package.json           # Dependencies and scripts
└── tsconfig.json          # TypeScript configuration
```

## Technology Stack & Dependencies

### Core Framework

- **Astro**: v7+ - Static site generator with component islands
- **Lit**: v3.3+ - Web components library for interactive elements
- **TypeScript**: Strict mode enabled for type safety

### Key Features

- **Static Site Generation**: Optimized for GitHub Pages deployment
- **Component Islands**: Hydration only where needed for performance
- **Web Standards**: Modern CSS with color-mix(), CSS custom properties
- **Accessibility**: WCAG compliance, semantic HTML, ARIA attributes
- **Theme System**: Dark/light mode with system preference detection
- **Responsive Design**: Mobile-first, flexible layouts
- **Performance**: Optimized for fast load times, lazy loading, code splitting
- **SEO**: Proper meta tags, structured data, social media cards

## Development Guidelines

### Code Style & Standards

1. **Accessibility First**: Always include proper ARIA labels, semantic HTML, and keyboard navigation
2. **Performance**: Use Astro's static generation, minimize JavaScript, optimize images
3. **Modern CSS**: Leverage CSS custom properties, color-mix(), and modern layout techniques
4. **TypeScript**: Use strict typing for all components and utilities
5. **Web Components**: Use Lit for interactive components that need client-side behavior
6. **Naming Conventions**: Consistent and descriptive names for files (kebab-case), components, and variables
7. **Conventions** Use standard Javascript conventions like for...of over forEach, etc

### Component Architecture

- **Astro Components**: For static content and layouts (.astro files)
- **Lit Components**: For interactive elements requiring client-side JavaScript (.js/.ts files)
- **Styling**: Component-scoped CSS with global design tokens in `src/layouts/base-layout.astro` and `src/styles/global.css`

### Design System

The project uses a minimal color palette system with CSS custom properties:

```css
:root {
	/* Base Colors - Primary theme variables */
	--base-background: #120024; /* Deep purple background */
	--base-text: #f2e8f7; /* Light purple text */
	--base-accent: #914db3; /* Purple accent */

	/* Derived colors using color-mix() for consistency */
	--background-primary: var(--base-background);
	--background-secondary: color-mix(in srgb, var(--base-background) 85%, var(--base-accent) 15%);
	/* ... additional derived colors */
}
```

## Development Commands

```bash
# Development
pnpm run dev          # Start dev server at localhost:4321

# Building & Testing
pnpm run build        # Sync types, run check (Oxlint + TS 7), and build production site (does not run format checks)
pnpm run preview      # Preview production build locally
pnpm run check        # Run Oxlint with type checking (TS7 / tsgolint)
pnpm run check:fix    # Run Oxlint with auto-fix enabled
pnpm run check:astro  # Run astro check on .astro templates (currently blocked upstream: @astrojs/check lacks TS 7.0 support)
pnpm run format       # Format codebase with oxfmt
pnpm run format:check # Check formatting with oxfmt
pnpm run test:ux      # Run Playwright UX tests
```

## Content Migration Strategy

### Current Content Sources

- **Main Site**: https://amod.io - Professional portfolio, about, projects
- **Blog**: https://blog.amod.io - Technical articles, thoughts, updates
- **Target**: Single consolidated Astro site with all content

### SEO & URL Preservation

- Maintain existing URL structure where possible
- Implement proper redirects for changed URLs
- Preserve meta tags, structured data, and social media cards
- Ensure Core Web Vitals compliance

## Accessibility Requirements

### WCAG Compliance

- **Level AA compliance** minimum
- Semantic HTML structure with proper heading hierarchy
- ARIA labels and descriptions for interactive elements
- Keyboard navigation support for all interactive components
- Color contrast ratios meeting WCAG standards
- Screen reader compatibility

### Implementation Examples

```astro
<!-- Proper semantic structure -->
<header role="banner">
  <nav aria-label="Main navigation">
    <a href="#main" class="skip-link">Skip to main content</a>
  </nav>
</header>

<main id="main" role="main">
  <!-- Main content -->
</main>
```

## Performance Optimization

### Astro Best Practices

- Use static generation for all possible content
- Minimize client-side JavaScript with component islands
- Optimize images with proper formats and sizes
- Implement proper caching headers for GitHub Pages

### Lit Component Guidelines

- Use `@customElement` decorator for proper registration
- Implement proper lifecycle methods (connectedCallback, disconnectedCallback)
- Use shadow DOM for style encapsulation when appropriate
- Minimize bundle size with tree-shaking

## GitHub Pages Deployment

### Configuration

The site is configured for GitHub Pages deployment with:

- **Base URL**: `/` (repository name)
- **Site URL**: `https://amod.io`
- **Output**: Static files in `dist/` directory
- **Build Process**: Automated via GitHub Actions (if configured)

### Asset Handling

- All assets use relative paths compatible with base URL
- SVG icons and logos are optimized for web delivery
- Proper cache headers for static assets

## Common Tasks & Patterns

### Adding New Pages

1. Create `.astro` file in `src/pages/`
2. Use `BaseLayout` for consistent structure
3. Add navigation links if needed
4. Ensure proper meta tags and accessibility

### Creating Interactive Components

1. Use Lit for client-side interactivity
2. Register with `@customElement` decorator
3. Implement proper TypeScript types
4. Add to component library in `src/components/`

### Theme System Usage

The theme toggle system supports:

- System preference detection
- Local storage persistence
- Smooth transitions between themes
- Proper ARIA labeling for accessibility

## Troubleshooting

### Common Issues

1. **Build Failures**: Check TypeScript and lint errors with `pnpm run check` (`pnpm run check:astro` is currently blocked upstream because `@astrojs/check` does not yet support TypeScript 7.0)
2. **Asset Loading**: Verify paths are relative to base URL
3. **Component Hydration**: Ensure Lit components are properly imported
4. **GitHub Pages**: Check base URL configuration in astro.config.mjs

### Debug Commands

```bash
pnpm run check        # Type checking and lint
pnpm run check:astro  # Astro template checking (blocked upstream on TS 7.0)
pnpm run build        # Full build with error reporting
pnpm run preview      # Test production build locally
```

---

**Note for AI Assistants**: Always prioritize accessibility, performance, and web standards when making suggestions or modifications. Respect the existing design system and component architecture. When in doubt, ask for clarification rather than making assumptions about design or functionality requirements.
