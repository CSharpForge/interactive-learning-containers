/** Official documentation each lesson's facts were checked against (shown under "Checked against"). */
export interface Source { label: string; url: string }

export const SOURCES: Record<string, Source[]> = {
  'container-vs-vm': [
    { label: "Docker docs: What is a container?", url: 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/' },
    { label: "Microsoft Learn: Containers vs. virtual machines", url: 'https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/containers-vs-vm' },
  ],
  'image-layers': [
    { label: "Docker docs: Understanding image layers", url: 'https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/' },
    { label: "Docker docs: Build cache", url: 'https://docs.docker.com/build/cache/' },
    { label: "Docker docs: Building best practices", url: 'https://docs.docker.com/build/building/best-practices/' },
  ],
  'lifecycle': [
    { label: "Docker docs: What is an image?", url: 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/' },
    { label: "Docker docs: What is a registry?", url: 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-registry/' },
  ],
  'isolation': [
    { label: "Docker docs: Resource constraints", url: 'https://docs.docker.com/engine/containers/resource_constraints/' },
    { label: "Linux man page: namespaces(7)", url: 'https://man7.org/linux/man-pages/man7/namespaces.7.html' },
    { label: "Linux man page: cgroups(7)", url: 'https://man7.org/linux/man-pages/man7/cgroups.7.html' },
  ],
  'networking': [
    { label: "Docker docs: Bridge network driver", url: 'https://docs.docker.com/engine/network/drivers/bridge/' },
    { label: "Docker docs: Port publishing and mapping", url: 'https://docs.docker.com/engine/network/port-publishing/' },
  ],
  'volumes': [
    { label: "Docker docs: Volumes", url: 'https://docs.docker.com/engine/storage/volumes/' },
    { label: "Kubernetes docs: Volumes", url: 'https://kubernetes.io/docs/concepts/storage/volumes/' },
  ],
  'pods': [
    { label: "Kubernetes docs: Pods", url: 'https://kubernetes.io/docs/concepts/workloads/pods/' },
    { label: "Kubernetes docs: ReplicaSet", url: 'https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/' },
    { label: "Kubernetes docs: Deployments", url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
  ],
  'services': [
    { label: "Kubernetes docs: Service", url: 'https://kubernetes.io/docs/concepts/services-networking/service/' },
  ],
  'autoscaling': [
    { label: "Kubernetes docs: Horizontal Pod Autoscaling", url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/' },
  ],
  'scheduler': [
    { label: "Kubernetes docs: kube-scheduler", url: 'https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/' },
    { label: "Kubernetes docs: Resource management for pods and containers", url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' },
  ],
  'probes': [
    { label: "Kubernetes docs: Liveness, readiness and startup probes", url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' },
  ],
  'ship-it': [
    { label: "Kubernetes docs: Resource management for pods and containers", url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' },
    { label: "Kubernetes docs: Deployments", url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: "Kubernetes docs: Liveness, readiness and startup probes", url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' },
  ],
  'rolling-update': [
    { label: "Kubernetes docs: Deployments", url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { label: "Kubernetes docs: Liveness, readiness and startup probes", url: 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/' },
  ],
  'config-secrets': [
    { label: "Docker docs: Build secrets", url: 'https://docs.docker.com/build/building/secrets/' },
    { label: "Kubernetes docs: Secrets", url: 'https://kubernetes.io/docs/concepts/configuration/secret/' },
    { label: "Docker docs: Understanding image layers", url: 'https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/' },
  ],
  'ingress': [
    { label: "Kubernetes docs: Ingress", url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/' },
    { label: "Kubernetes docs: Service", url: 'https://kubernetes.io/docs/concepts/services-networking/service/' },
  ],
  'graceful-shutdown': [
    { label: "Kubernetes docs: Pod lifecycle (termination of Pods)", url: 'https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/' },
    { label: "Docker docs: Building best practices (ENTRYPOINT)", url: 'https://docs.docker.com/build/building/best-practices/' },
  ],
}
