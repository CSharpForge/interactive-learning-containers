import type { FleetServer, Hue, Lesson, Params, Status, Step } from '../story/types'
import { chip, m } from './helpers'

const PLANE = { id: 'plane', icon: 'cpu', hue: 'violet' as Hue }
const pod = (i: number, status: Status, c?: ReturnType<typeof chip>, traffic = 1): FleetServer => ({ id: `pod${i}`, icon: 'build', hue: 'mint', status, traffic: status === 'fail' || status === 'skipped' ? 0 : traffic, chip: c })

/* ---------- 7: pods and desired state ---------- */

function podsStory(p: Params): Step[] {
  const replicas = Number(p.replicas)
  const crash = p.crash === true
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], o: { pods: FleetServer[]; running: number; restarts: number; hub: Status }) =>
    steps.push({
      key, tag,
      scene: { kind: 'fleet', lb: { ...PLANE, status: o.hub, chip: chip('chips.want', { n: replicas }) }, servers: o.pods },
      metrics: [m('desired', replicas, 'count', 'ok'), m('running', o.running, 'count', o.running === replicas ? 'ok' : o.running === 0 ? 'idle' : 'running'), m('restarts', o.restarts, 'count', o.restarts > 0 ? 'running' : 'ok')],
      params: { replicas },
    })
  const all = (status: Status, c?: string) => Array.from({ length: replicas }, (_, i) => pod(i + 1, status, c ? chip(c) : undefined))

  push('declare', 'trigger', { pods: all('skipped', 'chips.notYet'), running: 0, restarts: 0, hub: 'running' })
  push('create', 'build', { pods: all('ok', 'chips.running'), running: replicas, restarts: 0, hub: 'ok' })
  if (crash) {
    const crashed = all('ok', 'chips.running')
    crashed[0] = pod(1, 'fail', chip('chips.crashed'))
    push('crash', 'problem', { pods: crashed, running: replicas - 1, restarts: 0, hub: 'running' })
    const healed = all('ok', 'chips.running')
    healed[0] = pod(1, 'ok', chip('chips.newPod'))
    push('heal', 'result', { pods: healed, running: replicas, restarts: 1, hub: 'ok' })
    push('why', 'idea', { pods: healed, running: replicas, restarts: 1, hub: 'ok' })
  } else {
    push('watch', 'build', { pods: all('ok', 'chips.running'), running: replicas, restarts: 0, hub: 'ok' })
    push('why', 'idea', { pods: all('ok', 'chips.running'), running: replicas, restarts: 0, hub: 'ok' })
  }
  return steps
}

export const pods: Lesson = {
  id: 'pods',
  minutes: 3,
  controls: [{ id: 'replicas', kind: 'slider', min: 1, max: 4, step: 1, unit: 'count' }, { id: 'crash', kind: 'toggle' }],
  defaults: { replicas: 3, crash: true },
  story: podsStory,
}

/* ---------- 8: services and stable names ---------- */

function servicesStory(p: Params): Step[] {
  const service = p.service === true
  const steps: Step[] = []
  let ok: number | null = null
  let changes = 0

  const push = (key: string, tag: Step['tag'], ips: number[], fail: boolean, hub: Status) =>
    steps.push({
      key, tag,
      scene: {
        kind: 'fleet',
        lb: { id: 'svc', icon: 'lb', hue: service ? 'violet' : 'sky', status: service ? hub : 'skipped', chip: chip(service ? 'chips.stableName' : 'chips.noService') },
        servers: ips.map((ip, i) => pod(i + 1, fail && i === 1 ? 'fail' : 'ok', chip('chips.ip', { n: ip }), service || i === 1 ? 1 : 0)),
      },
      metrics: [m('success', ok, 'pct', ok === null ? 'idle' : ok === 100 ? 'ok' : 'fail'), m('ipChanges', changes, 'count', changes > 0 ? 'running' : 'ok'), m('stable', service ? 1 : 0, 'count', service ? 'ok' : 'fail')],
      params: {},
    })

  push('pods', 'trigger', [11, 12, 13], false, 'idle')
  ok = 100
  push(service ? 'callSvc' : 'callDirect', 'build', [11, 12, 13], false, 'running')
  changes = 1
  push('restart', 'problem', [11, 21, 13], !service, 'running')
  if (service) {
    push('resultSvc', 'result', [11, 21, 13], false, 'ok')
  } else {
    ok = 0
    push('resultDirect', 'problem', [11, 21, 13], true, 'ok')
  }
  push('why', 'idea', [11, 21, 13], !service, 'ok')
  return steps
}

export const services: Lesson = {
  id: 'services',
  minutes: 3,
  controls: [{ id: 'service', kind: 'toggle' }],
  defaults: { service: true },
  story: servicesStory,
}

/* ---------- 9: autoscaling ---------- */

const LOADS: [string, number][] = [['calm', 60], ['surge', 240], ['scale', 240], ['calmDown', 60], ['scaleIn', 60]]

function autoscaleStory(p: Params): Step[] {
  const target = Number(p.target)
  const MAX = 4
  const want = (load: number) => Math.min(MAX, Math.max(1, Math.ceil(load / target)))
  let pods = want(60)
  const steps: Step[] = []

  for (const [key, load] of LOADS) {
    if (key === 'scale' || key === 'scaleIn') pods = want(load)
    const cpu = Math.round(load / pods)
    const hot = cpu > 100
    const servers: FleetServer[] = Array.from({ length: MAX }, (_, i) => pod(i + 1, i < pods ? (hot ? 'fail' : cpu > target + 10 ? 'running' : 'ok') : 'skipped', i < pods ? chip('chips.cpu', { n: cpu }) : chip('chips.off')))
    steps.push({
      key, tag: key === 'surge' ? 'problem' : key === 'scale' ? 'deploy' : key === 'scaleIn' ? 'result' : 'build',
      scene: { kind: 'fleet', lb: { id: 'hpa', icon: 'cpu', hue: 'violet', status: key === 'scale' || key === 'scaleIn' ? 'running' : 'idle', chip: chip('chips.target', { n: target }) }, servers },
      metrics: [m('load', load, 'count', 'ok'), m('pods', pods, 'count', 'ok'), m('cpu', cpu, 'pct', hot ? 'fail' : cpu > target + 10 ? 'running' : 'ok')],
      params: { target, cpu, pods, load },
    })
  }
  steps.push({ ...steps[steps.length - 1], key: 'why', tag: 'idea' })
  return steps
}

export const autoscaling: Lesson = {
  id: 'autoscaling',
  minutes: 3,
  controls: [{ id: 'target', kind: 'slider', min: 50, max: 90, step: 10, unit: 'pct' }],
  defaults: { target: 60 },
  story: autoscaleStory,
}
