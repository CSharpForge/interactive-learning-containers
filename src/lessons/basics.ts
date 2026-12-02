import type { Lesson, Params, StackLayer, Status, Step } from '../story/types'
import { chip, m, route } from './helpers'

/* ---------- 1: containers vs virtual machines ---------- */

function vmStory(p: Params): Step[] {
  const vm = p.mode === 'vm'
  // Top to bottom.
  const layers = vm
    ? [{ id: 'app', hue: 'mint' as const, mb: 50 }, { id: 'guest', hue: 'peach' as const, mb: 1500 }, { id: 'hyper', hue: 'butter' as const, mb: 0 }, { id: 'hw', hue: 'sky' as const, mb: 0 }]
    : [{ id: 'app', hue: 'mint' as const, mb: 50 }, { id: 'engine', hue: 'peach' as const, mb: 0 }, { id: 'os', hue: 'butter' as const, mb: 0 }, { id: 'hw', hue: 'sky' as const, mb: 0 }]
  const keys = vm ? ['hardware', 'hypervisor', 'guestOs', 'appVm', 'compareVm'] : ['hardware', 'hostOs', 'runtime', 'appCt', 'compareCt']
  const steps: Step[] = []

  keys.forEach((key, i) => {
    const present = Math.min(i + 1, layers.length) // layers present from the bottom
    const fresh = i < layers.length ? layers.length - 1 - i : -1
    const stackLayers: StackLayer[] = layers.map((l, idx) => ({
      id: l.id, hue: l.hue,
      status: idx === fresh ? 'running' : idx >= layers.length - present ? 'ok' : 'skipped',
      chip: l.id === 'guest' ? chip('chips.mb', { n: 1500 }) : l.id === 'app' ? chip('chips.mb', { n: 50 }) : l.id === 'os' || l.id === 'engine' ? chip(l.id === 'os' ? 'chips.shared' : 'chips.light') : undefined,
    }))
    const size = layers.slice(layers.length - present).reduce((a, l) => a + l.mb, 0)
    const last = i === keys.length - 1
    steps.push({
      key,
      tag: last ? 'idea' : i === layers.length - 1 ? 'result' : 'build',
      scene: { kind: 'stack', layers: stackLayers },
      metrics: [m('size', size, 'MB', size > 0 ? (size > 500 ? 'fail' : 'ok') : 'idle'), m('start', last || i === layers.length - 1 ? (vm ? 40 : 1) : null, 's', vm ? 'fail' : 'ok'), m('density', last ? (vm ? 8 : 100) : null, 'count', last ? (vm ? 'running' : 'ok') : 'idle')],
      params: { guest: 1500, app: 50, vmTotal: 1550, vmStart: 40, ctStart: 1, vmDensity: 8, ctDensity: 100 },
    })
  })
  return steps
}

export const containerVsVm: Lesson = {
  id: 'container-vs-vm',
  minutes: 3,
  controls: [{ id: 'mode', kind: 'select', options: ['container', 'vm'] }],
  defaults: { mode: 'container' },
  story: vmStory,
}

/* ---------- 2: image layers and the build cache ---------- */

const LAYERS = [
  { id: 'code', hue: 'mint' as const, mb: 2, secs: 5 },
  { id: 'deps', hue: 'butter' as const, mb: 30, secs: 30 },
  { id: 'runtime', hue: 'sky' as const, mb: 40, secs: 15 },
  { id: 'base', hue: 'peach' as const, mb: 5, secs: 10 },
] // top to bottom

function layersStory(p: Params): Step[] {
  const change = String(p.change) // 'code' | 'deps'
  const steps: Step[] = []
  const n = LAYERS.length

  const stack = (status: (idx: number) => Status, chipKey: (idx: number) => string | undefined): StackLayer[] =>
    LAYERS.map((l, idx) => ({ id: l.id, hue: l.hue, status: status(idx), chip: chipKey(idx) ? chip(chipKey(idx)!, { n: l.mb, s: l.secs }) : undefined }))

  // First build, bottom to top.
  const order = ['base', 'runtime', 'deps', 'code']
  let total = 0
  order.forEach((id, k) => {
    const idx = LAYERS.findIndex((l) => l.id === id)
    total += LAYERS[idx].secs
    steps.push({
      key: id, tag: 'build',
      scene: { kind: 'stack', layers: stack((i) => (i === idx ? 'running' : i > idx ? 'ok' : 'skipped'), (i) => (i >= idx ? 'chips.mbSecs' : undefined)) },
      metrics: [m('buildTime', total, 's', 'ok'), m('rebuilt', k + 1, 'count', 'ok'), m('cached', 0, 'pct', 'idle')],
      params: { total, ...Object.fromEntries(LAYERS.map((l) => [`${l.id}Secs`, l.secs])) },
    })
  })

  const changed = LAYERS.findIndex((l) => l.id === change)
  const rebuilt = changed + 1 // this layer and every layer above it
  const secs = LAYERS.slice(0, rebuilt).reduce((a, l) => a + l.secs, 0)
  const cachedPct = Math.round(((n - rebuilt) / n) * 100)
  steps.push({
    key: change === 'code' ? 'editCode' : 'editDeps', tag: 'problem',
    scene: { kind: 'stack', layers: stack((i) => (i === changed ? 'fail' : 'ok'), () => 'chips.mbSecs') },
    metrics: [m('buildTime', total, 's', 'ok'), m('rebuilt', 0, 'count', 'idle'), m('cached', null, 'pct', 'idle')],
    params: { secs, rebuilt, cachedPct },
  })
  steps.push({
    key: change === 'code' ? 'rebuildCode' : 'rebuildDeps', tag: 'result',
    scene: { kind: 'stack', layers: stack((i) => (i <= changed ? 'running' : 'ok'), (i) => (i <= changed ? 'chips.rebuilt' : 'chips.cached')) },
    metrics: [m('buildTime', secs, 's', secs > 20 ? 'fail' : 'ok'), m('rebuilt', rebuilt, 'count', 'ok'), m('cached', cachedPct, 'pct', cachedPct > 50 ? 'ok' : 'running')],
    params: { secs, rebuilt, cachedPct, total },
  })
  steps.push({
    key: 'why', tag: 'idea',
    scene: { kind: 'stack', layers: stack(() => 'ok', () => undefined) },
    metrics: [m('buildTime', secs, 's', 'ok'), m('rebuilt', rebuilt, 'count', 'ok'), m('cached', cachedPct, 'pct', 'ok')],
    params: { secs, total },
  })
  return steps
}

export const imageLayers: Lesson = {
  id: 'image-layers',
  minutes: 3,
  controls: [{ id: 'change', kind: 'select', options: ['code', 'deps'] }],
  defaults: { change: 'code' },
  story: layersStory,
}

/* ---------- 3: from build to running container ---------- */

function lifecycleStory(p: Params): Step[] {
  const pulled = p.pulled === true
  const ids = ['dev', 'registry', 'host', 'ctr']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let pull: number | null = null
  let start: number | null = null

  const push = (key: string, tag: Step['tag'], at: string, packet: string, chips = {}) =>
    steps.push({
      key, tag,
      scene: route(ids, st, at, packet, chips),
      metrics: [m('pull', pull, 's', pull === null ? 'idle' : pull > 3 ? 'running' : 'ok'), m('start', start, 's', start === null ? 'idle' : 'ok'), m('total', pull !== null && start !== null ? pull + start : null, 's', pull !== null && start !== null ? 'ok' : 'idle')],
      params: { pull: pulled ? 0 : 8, start: 1 },
    })

  st.dev = 'running'
  push('build', 'build', 'dev', 'Dockerfile')
  st.dev = 'ok'; st.registry = 'running'
  push('push', 'deploy', 'registry', 'image')
  st.registry = 'ok'; st.host = 'running'
  if (pulled) {
    pull = 0
    push('pullSkip', 'result', 'host', 'image', { host: chip('chips.hasImage') })
  } else {
    pull = 8
    push('pull', 'deploy', 'host', 'image', { host: chip('chips.pulled', { n: 77 }) })
  }
  st.host = 'ok'; st.ctr = 'running'
  push('run', 'build', 'ctr', 'run', { ctr: chip('chips.starting') })
  start = 1
  st.ctr = 'ok'
  push('live', 'result', 'ctr', 'GET /', { ctr: chip('chips.running') })
  st.ctr = 'skipped'
  push('replace', 'idea', 'host', 'image', { ctr: chip('chips.removed'), host: chip('chips.hasImage') })
  return steps
}

export const lifecycle: Lesson = {
  id: 'lifecycle',
  minutes: 3,
  controls: [{ id: 'pulled', kind: 'toggle' }],
  defaults: { pulled: false },
  story: lifecycleStory,
}
