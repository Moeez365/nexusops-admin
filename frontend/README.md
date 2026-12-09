# NexaOps Admin — Frontend

React 19 + Vite 8 + Tailwind CSS v4 admin console for **NexaOps Admin** (`nexusops-admin`).

## Tech Stack
- **UI**: React 19, React Router DOM 7, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Charts & Interactions**: `@tanstack/react-charts`, `@dnd-kit/react`, Google Material Symbols Outlined
- **API**: Axios (`/api` proxy to `http://localhost:5000` in `vite.config.js`)
- **Tooling**: Oxlint (`npm run lint`), native `node --test` (`npm test`), Vite (`npm run build`)

## Commands

```bash
npm install
npm run dev      # http://localhost:5173 (redirects / -> /admin)
npm run lint     # Oxlint (0 warnings/errors expected)
npm test         # node --test src/**/__tests__/*.test.js
npm run build    # Production bundle in dist/
```

See [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) for tokens, component patterns, and routes, and [AGENTS.md](./AGENTS.md) for frontend architecture conventions.
