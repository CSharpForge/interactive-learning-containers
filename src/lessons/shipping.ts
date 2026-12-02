import type { FleetServer, Hue, Lesson, Params, Status, Step } from '../story/types'
import { chip, m } from './helpers'

const SVC = { id: 'svc', icon: 'lb', hue: 'violet' as Hue }
const pod = (i: number, status: Status, c?: ReturnType<typeof chip>, traffic = 1): FleetServer => ({ id: `pod${i}`, icon: 'build', hue: 'mint', status, traffic: status === 'fail' || status === 'skipped' || status === 'idle' ? 0 : traffic, chip: c })

/* ---------- 10: the scheduler ---------- */

const NODE_CAP = 4
const POD_COUNT = 6

/** Spread pods over nodes, always choosing the node with the most free room; null when nothing fits. */
export function place(size: number, count: number): { nodes: number[]; pending: number } {
  const used = [0, 0, 0]
  let pending = 0
  for (let k = 0; k < count; k++) {
    let best = -1
    used.forEach((u, i) => { if (NODE_CAP - u >= size && (best === -1 || u < used[best])) best = i })
    if (best === -1) pending++
    else used[best] += size
  }
  return { nodes: used, pending }
}

function schedulerStory(p: Params): Step[] {
  const size = Number(p.size)
  const steps: Step[] = []
  const push = (key: string, tag: Step['tag'], count: number, text?: string) => {
    const { nodes, pending } = place(size, count)
    const placed = count - pending
    const servers: FleetServer[] = nodes.map((u, i) => ({ id: `node${i + 1}`, icon: 'server', hue: 'butter', status: u > 0 ? 'ok' : 'idle', stack: u, traffic: u > 0 ? 1 : 0, chip: chip('chips.units', { n: u, cap: NODE_CAP }) }))
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { id: 'sched', icon: 'cpu', hue: 'violet', status: count > 0 && count < POD_COUNT ? 'running' : pending > 0 ? 'fail' : 'idle', chip: pending > 0 ? chip('chips.pending', { n: pending }) : chip('chips.podSize', { n: size }) }, servers },
      metrics: [m('placed', placed, 'count', placed > 0 ? 'ok' : 'idle'), m('pending', pending, 'count', pending > 0 ? 'fail' : 'ok'), m('used', Math.round((nodes.reduce((a, b) => a + b, 0) / (NODE_CAP * 3)) * 100), 'pct', pending > 0 ? 'running' : 'ok')],
      params: { size, cap: NODE_CAP, pods: POD_COUNT, pending: place(size, POD_COUNT).pending, perNode: Math.floor(NODE_CAP / size), wasted: NODE_CAP - Math.floor(NODE_CAP / size) * size },
    })
  }
  push('start', 'trigger', 0)
  push('first', 'build', 3)
  push('next', 'build', POD_COUNT)
  const { pending } = place(size, POD_COUNT)
  push(pending > 0 ? 'resultPending' : 'resultAll', pending > 0 ? 'problem' : 'result', POD_COUNT)
  push('why', 'idea', POD_COUNT)
  return steps
}

export const scheduler: Lesson = {
  id: 'scheduler',
  minutes: 3,
  controls: [{ id: 'size', kind: 'slider', min: 1, max: 3, step: 1, unit: 'count' }],
  defaults: { size: 3 },
  story: schedulerStory,
}

/* ---------- 11: readiness and liveness probes ---------- */

function probesStory(p: Params): Step[] {
  const readiness = p.readiness === true
  const liveness = p.liveness === true
  const steps: Step[] = []
  let restarts = 0

  const push = (key: string, tag: Step['tag'], pods: FleetServer[], errors: number, ready: number, text?: string) =>
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { ...SVC, status: errors > 0 ? 'fail' : 'ok' }, servers: pods },
      metrics: [m('errors', errors, 'pct', errors > 0 ? 'fail' : 'ok'), m('readyPods', ready, 'count', ready === 3 ? 'ok' : 'running'), m('restarts', restarts, 'count', restarts > 0 ? 'running' : 'ok')],
      params: {},
    })
  const ok = (i: number) => pod(i, 'ok', chip('chips.ready'))

  push('start', 'trigger', [ok(1), ok(2), pod(3, 'running', chip('chips.starting'), readiness ? 0 : 1)], 0, 2)
  if (readiness) push('warmR', 'build', [ok(1), ok(2), pod(3, 'running', chip('chips.notReady'), 0)], 0, 2)
  else push('warmNoR', 'problem', [ok(1), ok(2), pod(3, 'fail', chip('chips.failing'))], 33, 3)
  push('ready', 'result', [ok(1), ok(2), ok(3)], 0, 3)
  push('hang', 'problem', [ok(1), ok(2), pod(3, 'fail', chip('chips.hung'), readiness ? 1 : 1)], readiness ? 0 : 33, readiness ? 3 : 3, 'hang')
  if (liveness) {
    restarts = 1
    push('restart', 'result', [ok(1), ok(2), pod(3, 'running', chip('chips.restarted'), 0)], 0, 2)
    push('recovered', 'result', [ok(1), ok(2), ok(3)], 0, 3)
  } else if (readiness) {
    push('removed', 'build', [ok(1), ok(2), pod(3, 'fail', chip('chips.notReady'), 0)], 0, 2)
    push('stuck', 'idea', [ok(1), ok(2), pod(3, 'fail', chip('chips.stuckForever'), 0)], 0, 2)
  } else {
    push('hurting', 'problem', [ok(1), ok(2), pod(3, 'fail', chip('chips.hung'))], 33, 3)
    push('stuckBad', 'idea', [ok(1), ok(2), pod(3, 'fail', chip('chips.hung'))], 33, 3)
  }
  return steps
}

export const probes: Lesson = {
  id: 'probes',
  minutes: 3,
  controls: [{ id: 'readiness', kind: 'toggle' }, { id: 'liveness', kind: 'toggle' }],
  defaults: { readiness: true, liveness: true },
  story: probesStory,
}

/* ---------- 12: ship a service (sandbox) ---------- */

function shipStory(p: Params): Step[] {
  const replicas = Number(p.replicas)
  const probesOn = p.probes === true, limits = p.limits === true, autoscale = p.autoscale === true
  const steps: Step[] = []
  let worst = 0

  const push = (key: string, tag: Step['tag'], count: number, status: (i: number) => Status, errors: number, text?: string, extra: Record<string, number> = {}) => {
    worst = Math.max(worst, errors)
    steps.push({
      key, tag, text,
      scene: { kind: 'fleet', lb: { ...SVC, status: errors > 0 ? 'fail' : 'ok' }, servers: Array.from({ length: count }, (_, i) => pod(i + 1, status(i), chip(status(i) === 'ok' ? 'chips.ready' : status(i) === 'running' ? 'chips.starting' : 'chips.failing'))) },
      metrics: [m('errors', errors, 'pct', errors > 0 ? 'fail' : 'ok'), m('pods', count, 'count', 'ok'), m('worst', worst, 'pct', worst > 0 ? 'fail' : 'ok')],
      params: { replicas, worst, ...extra },
    })
  }

  push('start', 'trigger', replicas, () => 'ok', 0)
  const spikePods = autoscale ? Math.max(replicas, 3) : replicas
  const spikeErr = spikePods >= 3 ? 0 : Math.round((1 - spikePods / 3) * 100)
  push('spike', spikeErr > 0 ? 'problem' : 'build', spikePods, (i) => (spikeErr > 0 ? 'fail' : i >= replicas ? 'running' : 'ok'), spikeErr, undefined, { spikePods, spikeErr })
  const leakErr = limits ? (spikePods >= 3 ? 0 : Math.round(100 / spikePods / 2)) : 100
  push(limits ? 'leakLimited' : 'leakUnlimited', 'problem', spikePods, (i) => (limits ? (i === 0 ? 'running' : 'ok') : 'fail'), leakErr, undefined, { leakErr })
  const deployErr = probesOn ? 0 : 25
  push(probesOn ? 'deployProbes' : 'deployNoProbes', probesOn ? 'result' : 'problem', spikePods, (i) => (i === 0 && !probesOn ? 'fail' : 'ok'), deployErr, undefined, { deployErr })
  const key = worst === 0 ? 'resultPerfect' : worst < 35 ? 'resultOk' : 'resultBad'
  push(key, worst === 0 ? 'result' : 'idea', spikePods, () => 'ok', 0, key, { worst })
  return steps
}

export const shipIt: Lesson = {
  id: 'ship-it',
  minutes: 4,
  controls: [
    { id: 'replicas', kind: 'slider', min: 1, max: 4, step: 1, unit: 'count' },
    { id: 'probes', kind: 'toggle' },
    { id: 'limits', kind: 'toggle' },
    { id: 'autoscale', kind: 'toggle' },
  ],
  defaults: { replicas: 2, probes: false, limits: false, autoscale: false },
  story: shipStory,
}
