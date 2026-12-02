import { describe, expect, it } from 'vitest'
import { lessonHref, parseHash } from './router'

describe('router', () => {
  it('parses a lesson number', () => expect(parseHash('#/containers/2')).toEqual({ lesson: 2 }))
  it('treats an empty hash as no lesson', () => expect(parseHash('')).toEqual({ lesson: null }))
  it('rejects junk', () => {
    expect(parseHash('#/containers/abc').lesson).toBeNull()
    expect(parseHash('#/containers/0').lesson).toBeNull()
    expect(parseHash('#/containers/1.5').lesson).toBeNull()
  })
  it('builds hrefs', () => expect(lessonHref('containers', 3)).toBe('#/containers/3'))
})
