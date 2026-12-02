import type { Chip, Hue, Metric, RouteState, Status, Unit } from '../story/types'

export const m = (id: string, n: number | null, unit: Unit, state: Status = 'idle'): Metric => ({ id, n, unit, state })
export const chip = (key: string, params?: Chip['params']): Chip => ({ key, params })

const STYLE: Record<string, { icon: string; hue: Hue }> = {
  users: { icon: 'users', hue: 'violet' },
  dev: { icon: 'laptop', hue: 'violet' },
  registry: { icon: 'cloud', hue: 'sky' },
  host: { icon: 'server', hue: 'butter' },
  ctr: { icon: 'build', hue: 'mint' },
  ctr1: { icon: 'build', hue: 'sky' },
  ctr2: { icon: 'build', hue: 'mint' },
  volume: { icon: 'cache', hue: 'butter' },
  web: { icon: 'build', hue: 'mint' },
  db: { icon: 'cache', hue: 'peach' },
}

/** A route scene: node ids in order, a status per node, where the marker is, and what it carries. */
export function route(ids: string[], st: Record<string, Status>, at: string, packet: string, chips: Record<string, Chip | undefined> = {}): RouteState {
  return {
    kind: 'route',
    commit: packet,
    at: Math.max(0, ids.indexOf(at)),
    nodes: ids.map((id) => ({ id, ...STYLE[id], status: st[id] ?? 'idle', chip: chips[id] })),
  }
}
