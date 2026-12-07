# Containers, interactive

Sixteen short, visual lessons on containers and Kubernetes, in English and Arabic. Build image
layers, run and isolate containers, then let Kubernetes place, heal, scale and protect them, and
change a setting (memory limit, volume, replicas, CPU target, health probes...) to see what happens.

**[Try it live →](https://containers.visualizedalgorithms.org)**

![First lesson of Containers, interactive: an interactive diagram next to step-by-step notes](docs/screenshot-lesson.png)

## What you'll learn

**1. Containers 101**

1. Containers vs virtual machines
2. Image layers and the build cache
3. From Dockerfile to running container

**2. Running containers**

4. Isolation and limits
5. Container networking
6. Volumes: data that survives

**3. Kubernetes basics**

7. Pods and desired state
8. Services: a stable address
9. Autoscaling

**4. Shipping safely**

10. The scheduler
11. Health checks: readiness and liveness
12. Ship a service

**5. Going further**

13. Rolling updates and rollbacks
14. Config and secrets
15. Ingress: one door, many apps
16. Graceful shutdown

![Course overview with all 16 lessons](docs/screenshot-overview.png)

## Stack

React, TypeScript and Vite. Hash routing, so the static build works on any host.
Tests with Vitest, linting with ESLint, translations with i18next.
Lessons are data: a story generator plus a text file per language (`src/lessons`).

## Develop

```bash
npm install
npm run dev        # local dev server
npm run typecheck && npm run lint && npm test
npm run build      # static site in dist/
```

## Docker

```bash
docker build -t interactive-learning-containers .
docker run --rm -p 8080:80 interactive-learning-containers
```

## Notes

The teaching approach (one topic per app, short step-by-step lessons with a visual that
responds to you) is inspired by the interactive learning apps of
[Dilum Sanjaya](https://dilum.dev). All lessons, diagrams and styling here are original.

## License

[MIT](LICENSE). Free and open source.
