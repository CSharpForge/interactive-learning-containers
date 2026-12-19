# containers — Containers, interactive

Follows the standard in `../CLAUDE.md` (same approach as the Dilum Sanjaya style:
one topic, short visual lessons, original content). Only app-specific notes live here.

- Topic: containers and Kubernetes basics. Live at https://containers.visualizedalgorithms.org. Route topic id: `containers`.
- Accent color: teal (`--accent` in `src/styles/tokens.css`, light + dark values).
- Languages: English (source) and Arabic (RTL). The Arabic should be reviewed by a native speaker.
- 16 lessons in 5 chapters (see `src/lessons/index.ts`):
  1. Containers 101: containers vs VMs (stack, mode select), image layers and the build cache (select), from Dockerfile to running container (toggle).
  2. Running containers: isolation and memory limits (slider), container networking (publish toggle), volumes (toggle).
  3. Kubernetes basics: pods and desired state (replicas + crash), services (toggle), autoscaling (CPU target slider).
  4. Shipping safely: the scheduler (pod size slider), readiness and liveness probes (2 toggles), ship a service (sandbox: 1 slider, 3 toggles).
- Scenes used: `StackScene` (layers), `RouteScene`, `FleetScene` (hub + up to 4 pods or nodes, cubes for memory or CPU). `SequenceScene` and `ChartScene` are kept in the shared engine.
- Adding a lesson: write its story in `src/lessons/<chapter>.ts`, register it in `src/lessons/index.ts`,
  add `lessons/text/<id>.en.json` and `.ar.json`. `npm test` tells you exactly which keys are missing.
- Lint is ESLint on purpose: `oxlint` crashes on CPUs without AVX2. TypeScript is pinned to 6.0.x
  because typescript-eslint does not support 7 yet.
- Deploy: `./deploy.sh` (CI builds the image, the shared script in CSharpForge/app-deploy runs container `ila-containers` on 192.168.0.200 behind NPM; `--rollback`, `--status`). Runbook: `../CLAUDE.md`.

## Books
Lessons are based on: Kubernetes: Up and Running, 3rd edition; Docker Deep Dive, 2025 edition. See `src/lessons/sources.ts` and the parent CLAUDE.md, "Books first".
