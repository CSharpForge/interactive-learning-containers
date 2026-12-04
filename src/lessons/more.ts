import type { FleetServer, Hue, Lesson, Params, SeqMessage, Status, Step } from '../story/types'
import { chip, m, route } from './helpers'

const PLANE = { id: 'plane', icon: 'cpu', hue: 'violet' as Hue }

/* ---------- 13: rolling updates ---------- */

type Pod = { v: 1 | 2; state: 'ready' | 'starting' | 'broken' | 'gone' }

function rollingStory(p: Params): Step[] {
  const rolling = p.strategy !== 'recreate'
  const bad = p.bad === true
  const steps: Step[] = []

  const view = (key: string, tag: Step['tag'], pods: Pod[], hubChip: string) => {
    const ready = pods.filter((x) => x.state === 'ready').length
    const servers: FleetServer[] = pods.map((x, i) => ({
      id: `pod${i + 1}`,
      icon: 'build',
      hue: x.v === 1 ? 'sky' : bad ? 'peach' : 'mint',
      status: x.state === 'ready' ? 'ok' : x.state === 'starting' ? 'running' : x.state === 'broken' ? 'fail' : 'skipped',
      traffic: x.state === 'ready' ? 1 / Math.max(ready, 1) : 0,
      chip: chip(x.state === 'ready' ? 'chips.version' : x.state === 'broken' ? 'chips.notReady' : x.state === 'starting' ? 'chips.starting' : 'chips.removed', { n: x.v }),
    }))
    steps.push({
      key,
      tag,
      scene: { kind: 'fleet', lb: { ...PLANE, status: ready === 0 ? 'fail' : 'ok', chip: chip(hubChip) }, servers },
      metrics: [m('readyPods', ready, 'count', ready === 0 ? 'fail' : ready < 3 ? 'running' : 'ok'), m('errors', ready === 0 ? 100 : 0, 'pct', ready === 0 ? 'fail' : 'ok')],
    })
  }
  const v1 = (): Pod => ({ v: 1, state: 'ready' })

  view('start', 'trigger', [v1(), v1(), v1()], 'chips.rolloutStart')
  if (rolling) {
    view('surge', 'deploy', [v1(), v1(), v1(), { v: 2, state: 'starting' }], 'chips.surge')
    if (bad) {
      view('stuck', 'problem', [v1(), v1(), v1(), { v: 2, state: 'broken' }], 'chips.stalled')
      view('undo', 'result', [v1(), v1(), v1()], 'chips.undone')
      return steps
    }
    view('half', 'deploy', [v1(), v1(), { v: 2, state: 'ready' }], 'chips.rolling')
    view('done', 'result', [{ v: 2, state: 'ready' }, { v: 2, state: 'ready' }, { v: 2, state: 'ready' }], 'chips.rolloutDone')
    return steps
  }
  view('stop', 'problem', [{ v: 1, state: 'gone' }, { v: 1, state: 'gone' }, { v: 1, state: 'gone' }], 'chips.allStopped')
  if (bad) {
    view('broken', 'problem', [{ v: 2, state: 'broken' }, { v: 2, state: 'broken' }, { v: 2, state: 'broken' }], 'chips.outage')
    view('undo', 'result', [v1(), v1(), v1()], 'chips.undone')
    return steps
  }
  view('starting', 'deploy', [{ v: 2, state: 'starting' }, { v: 2, state: 'starting' }, { v: 2, state: 'starting' }], 'chips.waiting')
  view('done', 'result', [{ v: 2, state: 'ready' }, { v: 2, state: 'ready' }, { v: 2, state: 'ready' }], 'chips.rolloutDone')
  return steps
}

export const rollingUpdate: Lesson = {
  id: 'rolling-update',
  minutes: 3,
  controls: [{ id: 'strategy', kind: 'select', options: ['rolling', 'recreate'] }, { id: 'bad', kind: 'toggle' }],
  defaults: { strategy: 'rolling', bad: false },
  story: rollingStory,
}

/* ---------- 14: config and secrets ---------- */

function secretsStory(p: Params): Step[] {
  const baked = p.baked === true
  const ids = ['dev', 'registry', 'host', 'ctr']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  const rebuilds = baked ? 1 : 0
  const push = (key: string, at: string, tag: Step['tag'], inImage: number, chips = {}) =>
    steps.push({
      key,
      tag,
      scene: route(ids, st, at, 'image', chips),
      metrics: [m('inImage', inImage, 'count', inImage > 0 ? 'fail' : 'ok'), m('rebuilds', rebuilds, 'count', rebuilds > 0 ? 'fail' : 'ok')],
    })

  st.dev = 'running'
  push('build', 'dev', 'build', baked ? 1 : 0, { dev: chip(baked ? 'chips.secretInside' : 'chips.noSecret') })
  st.dev = 'ok'; st.registry = 'running'
  push('push', 'registry', 'build', baked ? 1 : 0, { registry: chip(baked ? 'chips.secretInside' : 'chips.noSecret') })
  st.registry = baked ? 'fail' : 'ok'
  if (baked) {
    push('readable', 'registry', 'problem', 1, { registry: chip('chips.readable') })
    st.host = 'ok'; st.ctr = 'ok'
    push('rotate', 'host', 'problem', 1, { host: chip('chips.rebuildNeeded') })
    return steps
  }
  st.host = 'running'
  push('inject', 'host', 'deploy', 0, { host: chip('chips.injected') })
  st.host = 'ok'; st.ctr = 'ok'
  push('rotateOk', 'ctr', 'result', 0, { ctr: chip('chips.injected') })
  return steps
}

export const configSecrets: Lesson = {
  id: 'config-secrets',
  minutes: 3,
  controls: [{ id: 'baked', kind: 'toggle' }],
  defaults: { baked: true },
  story: secretsStory,
}

/* ---------- 15: ingress ---------- */

const ROUTES: Record<string, { id: string; path: string } | null> = { shop: { id: 'shop', path: '/shop' }, api: { id: 'api', path: '/api' }, unknown: null }

function ingressStory(p: Params): Step[] {
  const req = String(p.request)
  const target = ROUTES[req]
  const path = target ? target.path : '/nope'
  const steps: Step[] = []

  const view = (key: string, tag: Step['tag'], o: { hub: Status; hit: boolean; status: number | null; hubChip?: string }) => {
    const servers: FleetServer[] = ['shop', 'api', 'blog'].map((id) => ({
      id,
      icon: 'build',
      hue: id === 'shop' ? 'mint' : id === 'api' ? 'sky' : 'butter',
      status: o.hit && target?.id === id ? 'ok' : 'idle',
      traffic: o.hit && target?.id === id ? 1 : 0,
      chip: chip('chips.route', { p: id === 'blog' ? '/blog' : id === 'shop' ? '/shop' : '/api' }),
    }))
    steps.push({
      key,
      tag,
      scene: { kind: 'fleet', lb: { id: 'ingress', icon: 'lb', hue: 'violet', status: o.hub, chip: o.hubChip ? chip(o.hubChip, { p: path }) : undefined }, servers },
      metrics: [m('requests', o.hub === 'idle' ? 0 : 1, 'count', o.hub === 'idle' ? 'idle' : 'ok'), m('published', 1, 'count', 'ok'), m('httpStatus', o.status, 'count', o.status === null ? 'idle' : o.status === 200 ? 'ok' : 'fail')],
      params: { path },
    })
  }

  view('start', 'trigger', { hub: 'idle', hit: false, status: null })
  view('arrive', 'build', { hub: 'running', hit: false, status: null, hubChip: 'chips.requestPath' })
  if (target) {
    view('match', 'build', { hub: 'ok', hit: false, status: null, hubChip: 'chips.matched' })
    view('deliver', 'result', { hub: 'ok', hit: true, status: 200, hubChip: 'chips.matched' })
    return steps
  }
  view('nomatch', 'problem', { hub: 'fail', hit: false, status: 404, hubChip: 'chips.noRule' })
  return steps
}

export const ingress: Lesson = {
  id: 'ingress',
  minutes: 3,
  controls: [{ id: 'request', kind: 'select', options: ['shop', 'api', 'unknown'] }],
  defaults: { request: 'shop' },
  story: ingressStory,
}

/* ---------- 16: graceful shutdown ---------- */

export const NEEDS_S = 12
export const INFLIGHT = 3

function shutdownStory(p: Params): Step[] {
  const handles = p.handles === true
  const grace = Number(p.grace)
  const completes = handles && grace >= NEEDS_S
  const dropped = completes ? 0 : handles ? Math.max(1, Math.round(INFLIGHT * (1 - grace / NEEDS_S))) : INFLIGHT
  const sent: SeqMessage[] = []
  const steps: Step[] = []
  let inFlight = INFLIGHT
  let lostNow = 0
  let seconds: number | null = null

  const push = (key: string, tag: Step['tag'], kube: [Status, string | undefined], app: [Status, string | undefined]) =>
    steps.push({
      key,
      tag,
      scene: {
        kind: 'sequence',
        actors: [
          { id: 'kubelet', icon: 'cpu', hue: 'violet', status: kube[0], chip: kube[1] ? chip(kube[1], { n: grace }) : undefined },
          { id: 'ctr', icon: 'build', hue: 'mint', status: app[0], chip: app[1] ? chip(app[1], { n: inFlight }) : undefined },
        ],
        messages: [...sent],
        rows: 3,
      },
      metrics: [m('inFlight', inFlight, 'count', inFlight > 0 ? 'running' : 'ok'), m('droppedReqs', lostNow, 'count', lostNow > 0 ? 'fail' : 'ok'), m('seconds', seconds, 's', seconds === null ? 'idle' : 'running')],
      params: { grace, needs: NEEDS_S, dropped, inflight: INFLIGHT },
    })

  push('serving', 'trigger', ['idle', undefined], ['ok', 'chips.inFlight'])
  sent.push({ from: 0, to: 1, label: 'SIGTERM', kind: 'ok' })
  seconds = 0
  push('terminate', 'deploy', ['running', 'chips.grace'], ['running', 'chips.inFlight'])
  if (completes) {
    seconds = NEEDS_S; inFlight = 0
    push('drain', 'build', ['running', 'chips.grace'], ['running', 'chips.draining'])
    push('exitClean', 'result', ['ok', undefined], ['ok', 'chips.exited'])
    return steps
  }
  if (handles) push('drainShort', 'build', ['running', 'chips.grace'], ['running', 'chips.draining'])
  else push('ignores', 'problem', ['running', 'chips.grace'], ['running', 'chips.ignoring'])
  seconds = grace
  sent.push({ from: 0, to: 1, label: 'SIGKILL', kind: 'warn' })
  inFlight = 0; lostNow = dropped
  push('killed', 'problem', ['ok', undefined], ['fail', 'chips.killed'])
  return steps
}

export const gracefulShutdown: Lesson = {
  id: 'graceful-shutdown',
  minutes: 3,
  controls: [{ id: 'handles', kind: 'toggle' }, { id: 'grace', kind: 'slider', min: 5, max: 30, step: 5, unit: 's' }],
  defaults: { handles: true, grace: 30 },
  story: shutdownStory,
}
