import type { Chapter, Lesson } from '../story/types'
import { containerVsVm, imageLayers, lifecycle } from './basics'
import { autoscaling, pods, services } from './kubernetes'
import { isolation, networking, volumes } from './running'
import { probes, scheduler, shipIt } from './shipping'

export { TOPIC } from './topic'

export const chapters: Chapter[] = [
  { id: 'basics', lessons: [containerVsVm, imageLayers, lifecycle] },
  { id: 'running', lessons: [isolation, networking, volumes] },
  { id: 'kubernetes', lessons: [pods, services, autoscaling] },
  { id: 'shipping', lessons: [scheduler, probes, shipIt] },
]

export interface NumberedLesson extends Lesson {
  number: number
  chapterId: string
}

/** All lessons in reading order, numbered from 1. */
export const lessons: NumberedLesson[] = chapters
  .flatMap((c) => c.lessons.map((l) => ({ ...l, chapterId: c.id })))
  .map((l, i) => ({ ...l, number: i + 1 }))
