# context.md

## Project Context

This project is an Angular application focused on building clean, maintainable, and reusable UI features.

The UI should follow a modern, minimal, component-based design inspired by shadcn/ui:
- clean spacing
- neutral colors
- rounded corners
- subtle borders
- accessible interactions
- consistent typography
- simple layouts
- low visual noise

The goal is not to copy React/shadcn directly, but to reproduce the same design philosophy using Angular-compatible tools and patterns.

---

## Tech Stack

- Angular
- TypeScript
- SCSS or Tailwind CSS, depending on the project setup
- Angular Router
- Reactive Forms when forms are needed
- RxJS for async flows
- Existing UI/component libraries should be preferred when available

---

## UI Component Strategy

Avoid creating components from scratch unless truly necessary.

Priority order:

1. Use an existing component from the project or UI library.
2. If the existing component is close but not perfect, wrap it with a custom Angular component.
3. If the behavior exists but styling is missing, create a styled wrapper.
4. Only create a component from scratch when:
   - no existing component solves the problem
   - wrapping would make the solution more complex
   - the component has unique business behavior
   - the component will be reused enough to justify it

Custom components should be small, focused, reusable, and consistent with the design system.

---

## Design Guidelines

The interface should resemble shadcn-style UI:

- prefer composition over large monolithic components
- use cards, containers, badges, buttons, inputs, dialogs, dropdowns, tables, tabs, and alerts consistently
- use soft borders instead of heavy shadows
- keep spacing predictable
- avoid excessive colors
- use clear hover, focus, disabled, loading, and error states
- use responsive layouts by default
- prioritize readability over decoration

Default visual style:

- rounded corners
- subtle border
- muted backgrounds
- clear hierarchy
- compact but readable spacing
- accessible contrast

---

## Angular Best Practices

Use Angular features idiomatically:

- prefer standalone components when the project supports them
- keep components small and focused
- separate smart/container components from presentational components when useful
- use services for business logic and API communication
- avoid putting heavy logic directly inside templates
- use Reactive Forms for complex forms
- use typed forms when possible
- unsubscribe safely using Angular patterns such as `takeUntilDestroyed`
- use `async` pipe where appropriate
- avoid manual subscriptions unless side effects are needed
- keep routing lazy-loaded when possible

---

## TypeScript Guidelines

- avoid `any`
- define explicit interfaces/types for API responses, DTOs, forms, and view models
- keep types close to the feature when feature-specific
- move shared types to a shared/common folder only when reused
- prefer readable names over abbreviations
- avoid unnecessary abstractions

---

## Architecture Guidelines

Use a feature-based structure when possible:

```txt
src/app/
  core/
    services/
    interceptors/
    guards/
  shared/
    components/
    directives/
    pipes/
    utils/
  features/
    feature-name/
      components/
      pages/
      services/
      models/
      feature.routes.ts