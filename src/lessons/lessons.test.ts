import { describe, expect, it } from 'vitest'
import i18n from '../i18n'
import type { Lesson, Params, Step } from '../story/types'
import { chapters, lessons } from './index'

function combos(l: Lesson): Params[] {
  let out: Params[] = [{ ...l.defaults }]
  for (const c of l.controls) {
    const values: (string | number | boolean)[] =
      c.kind === 'select' ? c.options : c.kind === 'toggle' ? [true, false] : [c.min, Math.round((c.min + c.max) / 2 / c.step) * c.step, c.max]
    out = out.flatMap((p) => values.map((v) => ({ ...p, [c.id]: v })))
  }
  return out
}

const has = (key: string) => i18n.exists(key, { lng: 'en' })

describe('lesson registry', () => {
  it('has unique ids, sequential numbers and 12 lessons in 4 chapters', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(lessons.map((l) => l.number)).toEqual(lessons.map((_, i) => i + 1))
    expect(lessons).toHaveLength(12)
    expect(chapters).toHaveLength(4)
  })

  it('has English text for every chapter and lesson header', () => {
    for (const c of chapters) {
      expect(has(`chapters.${c.id}.title`), c.id).toBe(true)
      expect(has(`chapters.${c.id}.blurb`), c.id).toBe(true)
    }
    for (const l of lessons) {
      for (const f of ['title', 'body', 'notice']) expect(has(`lessons.${l.id}.${f}`), `${l.id}.${f}`).toBe(true)
      for (const c of l.controls) {
        expect(has(`lessons.${l.id}.controls.${c.id}.label`), `${l.id} control ${c.id}`).toBe(true)
        if (c.kind === 'select') for (const o of c.options) expect(has(`lessons.${l.id}.controls.${c.id}.options.${o}`), `${l.id} option ${o}`).toBe(true)
      }
    }
  })
})

describe.each(lessons.map((l) => [l.id, l] as const))('story: %s', (_id, lesson) => {
  const base = lesson.textBase ?? `lessons.${lesson.id}.steps`

  it('plays under every control combination with complete text', () => {
    for (const p of combos(lesson)) {
      const steps: Step[] = lesson.story(p)
      const where = JSON.stringify(p)
      expect(steps.length, where).toBeGreaterThanOrEqual(3)
      expect(new Set(steps.map((s) => s.key)).size, `unique keys ${where}`).toBe(steps.length)
      for (const s of steps) {
        for (const f of ['short', 'title', 'body', 'changed']) expect(has(`${base}.${s.text ?? s.key}.${f}`), `${where} ${s.key}.${f}`).toBe(true)
        expect(has(`tags.${s.tag}`), s.tag).toBe(true)
        for (const mt of s.metrics) {
          expect(has(`metrics.${mt.id}`), `metric ${mt.id}`).toBe(true)
          expect(has(`units.${mt.unit}`), `unit ${mt.unit}`).toBe(true)
        }
        const sc = s.scene
        const named = sc.kind === 'route' ? sc.nodes : sc.kind === 'fleet' ? [sc.lb, ...sc.servers] : sc.kind === 'sequence' ? sc.actors : sc.kind === 'stack' ? sc.layers : []
        for (const n of named) {
          expect(has(n.labelKey ?? `nodes.${n.id}`), `label ${n.id}`).toBe(true)
          if (n.chip) expect(has(n.chip.key), n.chip.key).toBe(true)
        }
        if (sc.kind === 'route') expect(sc.at).toBeLessThan(sc.nodes.length)
        if (sc.kind === 'fleet') expect(sc.servers.length).toBeLessThanOrEqual(4)
        if (sc.kind === 'sequence') {
          expect(sc.actors.length).toBeLessThanOrEqual(3)
          expect(sc.messages.length).toBeLessThanOrEqual(sc.rows)
          for (const msg of sc.messages) {
            expect(msg.from).toBeLessThan(sc.actors.length)
            expect(msg.to).toBeLessThan(sc.actors.length)
          }
        }
        if (sc.kind === 'stack') expect(sc.layers.length).toBeLessThanOrEqual(5)
        for (const v of Object.values(s.params ?? {})) if (typeof v === 'string' && v.startsWith('t:')) expect(has(v.slice(2)), v).toBe(true)
      }
    }
  })
})

describe('what the lessons teach', () => {
  const story = (id: string, p: Params) => lessons.find((l) => l.id === id)!.story(p)
  const lastMetric = (steps: Step[], id: string) => steps.at(-1)!.metrics.find((x) => x.id === id)?.n
  const metricAt = (steps: Step[], key: string, id: string) => steps.find((s) => s.key === key)!.metrics.find((x) => x.id === id)?.n

  it('a container is far smaller and starts faster than a virtual machine', () => {
    const ct = story('container-vs-vm', { mode: 'container' }), vm = story('container-vs-vm', { mode: 'vm' })
    expect(lastMetric(vm, 'size')!).toBeGreaterThan(lastMetric(ct, 'size')! * 10)
    expect(lastMetric(ct, 'density')!).toBeGreaterThan(lastMetric(vm, 'density')!)
    expect(lastMetric(ct, 'start')!).toBeLessThan(lastMetric(vm, 'start')!)
  })

  it('changing code rebuilds one layer, changing dependencies rebuilds two', () => {
    const code = story('image-layers', { change: 'code' }), deps = story('image-layers', { change: 'deps' })
    expect(metricAt(code, 'rebuildCode', 'rebuilt')).toBe(1)
    expect(metricAt(deps, 'rebuildDeps', 'rebuilt')).toBe(2)
    expect(metricAt(code, 'rebuildCode', 'buildTime')!).toBeLessThan(metricAt(deps, 'rebuildDeps', 'buildTime')!)
    expect(metricAt(code, 'code', 'buildTime')).toBe(60)
  })

  it('an image already on the server skips the pull', () => {
    expect(story('lifecycle', { pulled: true }).map((s) => s.key)).toContain('pullSkip')
    expect(lastMetric(story('lifecycle', { pulled: true }), 'total')!).toBeLessThan(lastMetric(story('lifecycle', { pulled: false }), 'total')!)
  })

  it('a leak is killed below 400 MB and never touches the neighbours', () => {
    expect(story('isolation', { limit: 256 }).map((s) => s.key)).toContain('killed')
    expect(story('isolation', { limit: 512 }).map((s) => s.key)).toContain('fits')
    expect(lastMetric(story('isolation', { limit: 256 }), 'neighbours')).toBe(0)
  })

  it('nothing is reachable from outside until the port is published, and the database is never exposed', () => {
    expect(lastMetric(story('networking', { publish: false }), 'reachable')).toBe(0)
    expect(lastMetric(story('networking', { publish: true }), 'reachable')).toBe(1)
    expect(lastMetric(story('networking', { publish: true }), 'dbExposed')).toBe(0)
  })

  it('data survives a replaced container only with a volume', () => {
    expect(lastMetric(story('volumes', { volume: true }), 'files')).toBe(1)
    expect(lastMetric(story('volumes', { volume: false }), 'files')).toBe(0)
  })

  it('a crashed pod is replaced so running matches wanted again', () => {
    const s = story('pods', { replicas: 3, crash: true })
    expect(metricAt(s, 'crash', 'running')).toBe(2)
    expect(lastMetric(s, 'running')).toBe(3)
    expect(lastMetric(s, 'restarts')).toBe(1)
  })

  it('a service keeps calls working when a pod changes address, direct calls break', () => {
    expect(lastMetric(story('services', { service: true }), 'success')).toBe(100)
    expect(lastMetric(story('services', { service: false }), 'success')).toBe(0)
  })

  it('a lower CPU target runs more pods in a surge', () => {
    expect(metricAt(story('autoscaling', { target: 50 }), 'scale', 'pods')!).toBeGreaterThan(metricAt(story('autoscaling', { target: 90 }), 'scale', 'pods')!)
    expect(metricAt(story('autoscaling', { target: 60 }), 'surge', 'cpu')!).toBeGreaterThan(100)
  })

  it('big pods leave some unplaced, small ones all fit', () => {
    expect(lastMetric(story('scheduler', { size: 3 }), 'pending')).toBe(3)
    expect(lastMetric(story('scheduler', { size: 2 }), 'pending')).toBe(0)
    expect(lastMetric(story('scheduler', { size: 1 }), 'pending')).toBe(0)
  })

  it('readiness stops early traffic and liveness restarts a hung pod', () => {
    expect(metricAt(story('probes', { readiness: false, liveness: true }), 'warmNoR', 'errors')).toBe(33)
    expect(metricAt(story('probes', { readiness: true, liveness: true }), 'warmR', 'errors')).toBe(0)
    expect(lastMetric(story('probes', { readiness: true, liveness: true }), 'restarts')).toBe(1)
    expect(story('probes', { readiness: true, liveness: false }).map((s) => s.key)).toContain('stuck')
  })

  it('the sandbox is an outage with no safety features and flawless with all of them', () => {
    const weak = { replicas: 1, probes: false, limits: false, autoscale: false }
    expect(story('ship-it', weak).at(-1)!.key).toBe('resultBad')
    expect(story('ship-it', { replicas: 2, probes: true, limits: true, autoscale: true }).at(-1)!.key).toBe('resultPerfect')
    expect(story('ship-it', { replicas: 3, probes: true, limits: true, autoscale: false }).at(-1)!.key).toBe('resultPerfect')
  })
})
