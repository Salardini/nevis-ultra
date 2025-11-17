# Repository Guidelines

## Project Structure & Module Organization
React + Vite code sits at the repo root (`src/main.jsx`, `src/App.jsx`). Domain screens live in `src/pages/`, shared UI in `src/components/`, business logic in `src/services/api.js`, and global state in `src/store/` (Zustand + context). Utilities in `src/utils/` handle validation, monitoring, and error boundaries, while Tailwind utilities live in `src/index.css`. Tests belong in `src/__tests__/`. The FastAPI backend stays in `nevis-app/`.

## Build, Test, and Development Commands
`npm install` bootstraps dependencies. `npm run dev` launches Vite (mock Firebase kicks in when `VITE_FIREBASE_*` vars are absent). `npm run build` outputs `dist/`, and `npm run preview` serves that build for smoke checks. `npm run lint` runs ESLint + React plugin; fix warnings before committing. `npm run test` runs Vitest (supports `--watch`). Backend endpoints run via `cd nevis-app && uvicorn backend-production:app --reload` inside a virtualenv seeded from `requirements.txt`.

## Coding Style & Naming Conventions
Stick to ES modules, functional components, and two-space indentation. Component files are PascalCase `.jsx`, hooks/utilities camelCase `.js`. Favor descriptive prop/state names and colocate styles via Tailwind utility classes; shared tokens extend `.btn-*` or `.card` in `src/index.css`. State changes belong in `useAppStore` or context providers, not module-level singletons. ESLint enforces most rules, so run it early; there is no Prettier pass.

## Testing Guidelines
Vitest owns unit coverage; house specs in `src/__tests__/` with `*.test.js` (see `validation.test.js`). Mock Firebase/auth using `src/firebase.js` helpers. Add success and failure cases whenever you add validators, store mutations, or `services/api.js` endpoints, and re-run `npm run test` (or `npm run test -- --watch`) before every push/PR.

## Commit & Pull Request Guidelines
Mirror the workflow from `LOCAL_DEVELOPMENT_GUIDE`: branch per feature, keep commits focused, and use short imperative subjects plus an optional scope (`feat: expand WorkflowBuilder metrics`). Reference ticket IDs in the body and squash noisy fixups locally. PRs should describe the change, call out env/config updates, attach UI screenshots or API payload examples, and mention if backend files in `nevis-app/` were touched. Confirm lint, tests, and both dev servers succeed before requesting review.

## Security & Configuration Tips
Never commit PHI, secrets, or service-account keys. Frontend settings belong in `.env` using `VITE_*` prefixes; backend secrets live in `nevis-app/.env`. Leave the Axios interceptors and monitoring hooks intact so Bearer tokens, session tracking, and HIPAA logging stay enforced. Whenever you toggle between mock and production modes, explain the expected Firebase/Vertex AI behavior in the PR so reviewers can validate safely.
