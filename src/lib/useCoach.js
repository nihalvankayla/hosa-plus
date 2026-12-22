import { useEffect, useMemo, useRef, useState } from 'react'
import { useAccount } from '../contexts/AccountContext.jsx'
import { usePlanner } from '../contexts/PlannerContext.jsx'
import { useStudy } from '../contexts/StudyContext.jsx'
import { PROJECTS } from '../data/projects.js'
import { loadSheets } from '../data/sheets.js'
import { trainersFor } from '../data/trainers.js'
import { call, isNotReady } from './chapterApi.js'
import { estimateScore, latestScores, nextSteps } from './coach.js'
import { measureArial } from './portfolioCheck.js'
import { projectState } from './project.js'
import { readingState } from './reading.js'

// Everything the home screen's coach needs, from the student's real progress.
export function useCoach() {
  const study = useStudy()
  const { event, cards, progress, stats, days, today, plan, ready, status } = study
  const { isPreview } = useAccount()
  const { missions } = usePlanner()
  const [sheets, setSheets] = useState([])
  const [judgings, setJudgings] = useState([])
  const [space, setSpace] = useState(null)

  useEffect(() => {
    let alive = true
    loadSheets(event.id).then((found) => alive && setSheets(found)).catch((error) => console.error(error))
    return () => { alive = false }
  }, [event.id])
  useEffect(() => {
    call('my_judgings').then(setJudgings).catch((error) => { if (!isNotReady(error)) console.error(error) })
  }, [])
  useEffect(() => {
    if (event.kind !== 'project') return undefined
    let alive = true
    call('project_space').then((found) => alive && setSpace(found)).catch((error) => { if (!isNotReady(error)) console.error(error) })
    return () => { alive = false }
  }, [event.kind])

  const settled = ready && status !== 'loading'
  const coach = useMemo(() => {
    const scores = latestScores(sheets, judgings, stats.runs)
    const judged = scores.filter((item) => item.last)
    const project = space && PROJECTS[event.id] ? projectState({ event, project: PROJECTS[event.id], space, stats, measure: measureArial }) : null
    const reading = event.id === 'medical-reading' ? readingState(stats.checks.books?.done, today) : null
    return {
      scores,
      judged: judged.length ? Math.round(judged.reduce((sum, item) => sum + item.last.percent, 0) / judged.length) : null,
      estimate: estimateScore({ event, cards, progress, stats, days, today }),
      project: project ? project.percent : null,
      reading,
      steps: nextSteps({ event, plan, stats, project, reading, today, scores, missions, trainers: trainersFor(event.id) }),
    }
  }, [cards, days, event, judgings, missions, plan, progress, sheets, space, stats, today])

  // Officers see these three numbers on the readiness board, never the work behind them.
  const isProject = event.kind === 'project'
  const now = isProject ? coach.judged : coach.estimate?.now ?? null
  const later = isProject ? null : coach.estimate?.later ?? null
  const sent = useRef('')
  const canShare = settled && !isPreview
  useEffect(() => {
    const key = [now, later, coach.project].join()
    if (!canShare || key === sent.current || key === ',,') return undefined
    const timer = setTimeout(() => {
      sent.current = key
      call('save_readiness', { score_now: now, score_later: later, project_done: coach.project }).catch((error) => { if (!isNotReady(error)) console.error('Could not update readiness:', error) })
    }, 1500)
    return () => clearTimeout(timer)
  }, [canShare, coach.project, later, now])

  return { ...coach, settled }
}
