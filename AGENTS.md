# Vaidya PHR Frontend (`phr_frontend`) — Agent Instructions

> Inherits root rules from [`../../AGENTS.md`](file:///../../AGENTS.md).

## 1. Stack & Conventions
- **Tech:** React, TypeScript, Vite, Nginx.
- Keep route pages thin and decompose reusable UI widgets, record viewers, and modals into modular components (`<= 300 lines` target).
- Centralize API calls in `src/services/` rather than calling `fetch()` directly in components.
- Verify production build (`npm run build`) before deploying.
