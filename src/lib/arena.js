// Live Arena timing. Every device follows the same schedule from the shared start time.
export const REVEAL = 5 // seconds to see the answer after each question

export function whereAt(game, now) {
  if (game.ended) return { phase: 'over' }
  if (!game.starts_at) return { phase: 'lobby' }
  const since = (now - new Date(game.starts_at).getTime()) / 1000
  if (since < 0) return { phase: 'countdown', left: Math.ceil(-since) }
  const length = game.seconds + REVEAL
  const round = Math.floor(since / length) + 1
  if (round > game.rounds) return { phase: 'over' }
  const inside = since - (round - 1) * length
  return inside < game.seconds ? { phase: 'question', round, left: game.seconds - inside } : { phase: 'reveal', round, left: length - inside }
}

// 500 for a right answer, up to 500 more for speed, and 100 for each answer in your streak, up to 500.
export const pointsFor = (left, seconds, streak) => 500 + Math.round(500 * Math.min(1, Math.max(0, left / seconds))) + 100 * Math.min(5, Math.max(0, streak - 1))

export const TEAMS = [null, { name: 'Blue', color: '#1d6fd1' }, { name: 'Red', color: '#c81e1e' }, { name: 'Green', color: '#047857' }, { name: 'Purple', color: '#6d28d9' }]

// Averages keep teams fair when one has more players.
export function teamScores(players, teams) {
  return Array.from({ length: teams }, (_, i) => i + 1).map((team) => {
    const mine = players.filter((player) => player[1] === team)
    return { team, size: mine.length, score: mine.length ? Math.round(mine.reduce((sum, player) => sum + player[2], 0) / mine.length) : 0 }
  }).sort((a, b) => b.score - a.score)
}
