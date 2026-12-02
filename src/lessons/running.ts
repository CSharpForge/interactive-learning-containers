import type { FleetServer, Lesson, Params, Status, Step } from '../story/types'
import { chip, m, route } from './helpers'

/* ---------- 4: isolation and resource limits ---------- */

const LEAK_TO = 400
const OTHERS = 60

function isolationStory(p: Params): Step[] {
  const limit = Number(p.limit)
  const killed = limit < LEAK_TO
  const steps: Step[] = []

  const push = (key: string, tag: Step['tag'], o: { used: number; shown: boolean; dead: boolean; leaking: boolean }) => {
    const servers: FleetServer[] = [1, 2, 3].map((i) => {
      const leaky = i === 2
      const mem = leaky ? o.used : OTHERS
      const dead = leaky && o.dead
      return {
        id: `c${i}`, icon: 'build', hue: 'mint',
        status: dead ? 'fail' : leaky && o.leaking ? 'running' : 'ok',
        stack: dead ? 0 : Math.min(Math.max(1, Math.round(mem / 70)), 6), traffic: 1,
        chip: dead ? chip('chips.killed') : chip(o.shown ? 'chips.memLimit' : 'chips.mem', { n: mem, limit }),
      }
    })
    steps.push({
      key, tag,
      scene: { kind: 'fleet', lb: { id: 'host', icon: 'server', hue: 'violet', status: 'ok', chip: chip('chips.sharedKernel') }, servers },
      metrics: [m('memory', o.dead ? 0 : o.used, 'MB', o.dead ? 'fail' : o.used >= limit ? 'running' : 'ok'), m('limit', limit, 'MB', 'ok'), m('killed', o.dead ? 1 : 0, 'count', o.dead ? 'fail' : 'ok'), m('neighbours', 0, 'count', 'ok')],
      params: { limit, leak: LEAK_TO, others: OTHERS },
    })
  }

  push('share', 'trigger', { used: OTHERS, shown: false, dead: false, leaking: false })
  push('limits', 'build', { used: OTHERS, shown: true, dead: false, leaking: false })
  push('leak', 'problem', { used: Math.min(LEAK_TO, limit), shown: true, dead: false, leaking: true })
  if (killed) push('killed', 'result', { used: limit, shown: true, dead: true, leaking: false })
  else push('fits', 'result', { used: LEAK_TO, shown: true, dead: false, leaking: false })
  push('why', 'idea', { used: killed ? limit : LEAK_TO, shown: true, dead: killed, leaking: false })
  return steps
}

export const isolation: Lesson = {
  id: 'isolation',
  minutes: 3,
  controls: [{ id: 'limit', kind: 'slider', min: 128, max: 512, step: 128, unit: 'MB' }],
  defaults: { limit: 256 },
  story: isolationStory,
}

/* ---------- 5: container networking ---------- */

function networkStory(p: Params): Step[] {
  const publish = p.publish === true
  const ids = ['users', 'host', 'web', 'db']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let reachable: number | null = null

  const push = (key: string, tag: Step['tag'], at: string, packet: string, chips = {}) =>
    steps.push({
      key, tag,
      scene: route(ids, st, at, packet, chips),
      metrics: [m('published', publish ? 1 : 0, 'count', 'ok'), m('reachable', reachable, 'count', reachable === null ? 'idle' : reachable ? 'ok' : 'fail'), m('dbExposed', 0, 'count', 'ok')],
      params: {},
    })

  st.web = 'ok'; st.db = 'ok'
  push('start', 'trigger', 'web', 'GET', { web: chip('chips.privateIp', { n: 2 }), db: chip('chips.privateIp', { n: 3 }) })
  st.web = 'running'
  push('inside', 'build', 'db', 'SQL', { web: chip('chips.privateIp', { n: 2 }), db: chip('chips.dbName') })
  st.web = 'ok'; st.users = 'running'
  if (publish) {
    st.host = 'ok'; reachable = 1
    push('outsideYes', 'deploy', 'web', 'GET', { host: chip('chips.forward') })
    st.users = 'ok'
    push('replyYes', 'result', 'users', '200', { host: chip('chips.forward') })
    push('whyYes', 'idea', 'users', '200', { host: chip('chips.forward'), db: chip('chips.private') })
  } else {
    st.host = 'fail'; st.users = 'fail'; reachable = 0
    push('outsideNo', 'problem', 'host', 'GET', { host: chip('chips.noRule') })
    push('whyNo', 'idea', 'users', 'ERR', { host: chip('chips.noRule') })
  }
  return steps
}

export const networking: Lesson = {
  id: 'networking',
  minutes: 3,
  controls: [{ id: 'publish', kind: 'toggle' }],
  defaults: { publish: false },
  story: networkStory,
}

/* ---------- 6: volumes ---------- */

function volumesStory(p: Params): Step[] {
  const volume = p.volume === true
  const ids = ['ctr1', 'volume', 'ctr2']
  const st: Record<string, Status> = {}
  const steps: Step[] = []
  let kept: number | null = null

  const push = (key: string, tag: Step['tag'], at: string, packet: string, chips = {}) =>
    steps.push({
      key, tag,
      scene: route(ids, st, at, packet, chips),
      metrics: [m('files', kept, 'count', kept === null ? 'idle' : kept > 0 ? 'ok' : 'fail'), m('safe', kept === null ? null : kept > 0 ? 100 : 0, 'pct', kept === null ? 'idle' : kept > 0 ? 'ok' : 'fail')],
      params: {},
    })

  st.ctr1 = 'running'
  push('start', 'trigger', 'ctr1', 'orders.db', { ctr1: chip('chips.version', { n: 1 }) })
  st.ctr1 = 'ok'
  if (volume) {
    st.volume = 'ok'
    push('writeVol', 'build', 'volume', 'orders.db', { volume: chip('chips.mounted') })
  } else {
    push('writeNoVol', 'build', 'ctr1', 'orders.db', { ctr1: chip('chips.inLayer') })
  }
  st.ctr1 = 'skipped'
  push('remove', 'problem', 'ctr1', 'rm', { ctr1: chip('chips.removed') })
  st.ctr2 = 'running'
  push('newOne', 'build', 'ctr2', 'run', { ctr2: chip('chips.version', { n: 2 }) })
  if (volume) {
    kept = 1; st.ctr2 = 'ok'
    push('readVol', 'result', 'ctr2', 'orders.db', { volume: chip('chips.mounted'), ctr2: chip('chips.sees') })
  } else {
    kept = 0; st.ctr2 = 'fail'
    push('readNoVol', 'problem', 'ctr2', '404', { ctr2: chip('chips.empty') })
  }
  push('why', 'idea', 'ctr2', volume ? 'orders.db' : '404', {})
  return steps
}

export const volumes: Lesson = {
  id: 'volumes',
  minutes: 3,
  controls: [{ id: 'volume', kind: 'toggle' }],
  defaults: { volume: false },
  story: volumesStory,
}
