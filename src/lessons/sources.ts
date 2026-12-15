/** What each lesson is based on: book chapters first, then at most one official page to check it online. */
export interface Source { label: string; url: string }
export interface Book { title: string; authors: string; edition?: string; year: number; url: string; chapters: Record<number, string> }
/** A chapter of a book; `url` points at that chapter when the book is free to read online. */
export interface Reading { book: keyof typeof BOOKS; chapter: number; url?: string }

/** Chapter titles are copied from each publisher's table of contents (checked 2026-12-15). */
export const BOOKS = {
  kuar: { title: "Kubernetes: Up and Running", authors: "Brendan Burns, Joe Beda, Kelsey Hightower, Lachlan Evenson", edition: "3rd edition", year: 2022, url: "https://www.oreilly.com/library/view/kubernetes-up-and/9781098110192/",
    chapters: { 1: "Introduction", 2: "Creating and Running Containers", 3: "Deploying a Kubernetes Cluster", 4: "Common kubectl Commands", 5: "Pods", 6: "Labels and Annotations", 7: "Service Discovery", 8: "HTTP Load Balancing with Ingress", 9: "ReplicaSets", 10: "Deployments", 11: "DaemonSets", 12: "Jobs", 13: "ConfigMaps and Secrets", 14: "Role-Based Access Control for Kubernetes", 15: "Service Meshes", 16: "Integrating Storage Solutions and Kubernetes", 19: "Securing Applications in Kubernetes" } },
  ddd: { title: "Docker Deep Dive", authors: "Nigel Poulton", edition: "2025 edition", year: 2025, url: "https://leanpub.com/dockerdeepdive",
    chapters: { 1: "Containers from 30,000 feet", 5: "The Docker Engine", 6: "Working with Images", 7: "Working with containers", 8: "Containerizing an app", 9: "Multi-container apps with Compose", 13: "Docker Networking", 15: "Volumes and persistent data", 16: "Docker security" } },
} satisfies Record<string, Book>

export const READING: Record<string, Reading[]> = {
  'autoscaling': [{ book: 'kuar', chapter: 9 }],
  'config-secrets': [{ book: 'kuar', chapter: 13 }, { book: 'kuar', chapter: 2 }],
  'container-vs-vm': [{ book: 'ddd', chapter: 1 }, { book: 'ddd', chapter: 7 }],
  'graceful-shutdown': [{ book: 'kuar', chapter: 5 }, { book: 'ddd', chapter: 7 }],
  'image-layers': [{ book: 'ddd', chapter: 6 }, { book: 'ddd', chapter: 8 }, { book: 'kuar', chapter: 2 }],
  'ingress': [{ book: 'kuar', chapter: 8 }],
  'isolation': [{ book: 'ddd', chapter: 16 }, { book: 'kuar', chapter: 2 }],
  'lifecycle': [{ book: 'ddd', chapter: 6 }, { book: 'ddd', chapter: 7 }],
  'networking': [{ book: 'ddd', chapter: 13 }],
  'pods': [{ book: 'kuar', chapter: 5 }, { book: 'kuar', chapter: 9 }, { book: 'kuar', chapter: 10 }],
  'probes': [{ book: 'kuar', chapter: 5 }],
  'rolling-update': [{ book: 'kuar', chapter: 10 }],
  'scheduler': [{ book: 'kuar', chapter: 5 }],
  'services': [{ book: 'kuar', chapter: 7 }],
  'ship-it': [{ book: 'kuar', chapter: 5 }, { book: 'kuar', chapter: 10 }],
  'volumes': [{ book: 'ddd', chapter: 15 }, { book: 'kuar', chapter: 5 }, { book: 'kuar', chapter: 16 }],
}

/** Lessons no book on the list covers, and why; they rest on their official page instead. */
export const WITHOUT_BOOK: Record<string, string> = {
}

/** One official page per lesson, so a reader without the book can still check the idea. */
export const SOURCES: Record<string, Source[]> = {
  'autoscaling': [{ label: "Kubernetes docs: Horizontal Pod Autoscaling", url: "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/" }],
  'config-secrets': [{ label: "Kubernetes docs: Secrets", url: "https://kubernetes.io/docs/concepts/configuration/secret/" }],
  'container-vs-vm': [{ label: "Docker docs: What is a container?", url: "https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/" }],
  'graceful-shutdown': [{ label: "Kubernetes docs: Pod lifecycle (termination of Pods)", url: "https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/" }],
  'image-layers': [{ label: "Docker docs: Understanding image layers", url: "https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/" }],
  'ingress': [{ label: "Kubernetes docs: Ingress", url: "https://kubernetes.io/docs/concepts/services-networking/ingress/" }],
  'isolation': [{ label: "Docker docs: Resource constraints", url: "https://docs.docker.com/engine/containers/resource_constraints/" }],
  'lifecycle': [{ label: "Docker docs: What is an image?", url: "https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/" }],
  'networking': [{ label: "Docker docs: Bridge network driver", url: "https://docs.docker.com/engine/network/drivers/bridge/" }],
  'pods': [{ label: "Kubernetes docs: Pods", url: "https://kubernetes.io/docs/concepts/workloads/pods/" }],
  'probes': [{ label: "Kubernetes docs: Liveness, readiness and startup probes", url: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/" }],
  'rolling-update': [{ label: "Kubernetes docs: Deployments", url: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/" }],
  'scheduler': [{ label: "Kubernetes docs: Resource management for pods and containers", url: "https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/" }],
  'services': [{ label: "Kubernetes docs: Service", url: "https://kubernetes.io/docs/concepts/services-networking/service/" }],
  'ship-it': [{ label: "Kubernetes docs: Deployments", url: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/" }],
  'volumes': [{ label: "Docker docs: Volumes", url: "https://docs.docker.com/engine/storage/volumes/" }],
}
