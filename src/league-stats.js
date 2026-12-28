// Keep the season ledger separate from career training and from a player's original league.
// Compact tuples are persisted in each local save: minutes, goals, assists, clean sheets, saves.
function addLeagueLine(book, code, minutes, goals, assists, clean, saves) {
  const row = book.totals[code] ??= [0, 0, 0, 0, 0]
  row[0] += minutes
  row[1] += goals
  row[2] += assists
  row[3] += clean
  row[4] += saves
  if (goals || assists || clean || saves) book.latest[code] = [minutes, goals, assists, clean, saves]
}

function readLeagueLine(code, ledger = s.leagueStats.totals) {
  const [minutes, goals, assists, clean, saves] = ledger[code] || [0, 0, 0, 0, 0]
  return {minutes, goals, assists, involved: goals + assists, clean, saves}
}

function recordDetailedGame(book, report) {
  for (const row of report.ratings) {
    if (!idMap.has(row.code)) continue
    const keeper = idMap.get(row.code).pos === 'GK'
    const minutes = row.minutes ?? 90
    const clean = keeper && minutes >= 60 && !report.events.some(event =>
      event.kind === 'goal' && event.side !== row.side && event.minute <= minutes)
    addLeagueLine(book, row.code, minutes, row.goals || 0, row.assists || 0,
      Number(clean), keeper ? row.saves || 0 : 0)
  }
}

// A separate random stream leaves matches, injuries, negotiations and future draws unchanged.
function simulateLeagueLines(book, round, id, scored, conceded, appearances) {
  let seed = ((s.season + 1) * 100003 + round * 2017 + id * 613 + scored * 37 + conceded) >>> 0
  function draw() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const players = appearances.map(entry => ({...entry, goals: 0, assists: 0}))
  const scoring = {LB: 1, CB: 1.2, RB: 1, DM: 1.5, CM: 3, AM: 6, LW: 8, ST: 14, RW: 8}
  const passing = {LB: 5, CB: 1.2, RB: 5, DM: 3, CM: 7, AM: 10, LW: 8, ST: 5, RW: 8}
  function select(field, weights, skill) {
    const chances = field.map(({p, role, goals, assists}) => {
      // Spread chances as opponents focus on repeat scorers and creators.
      const repeats = weights === scoring ? goals : assists
      const attention = 1 + .12 * repeats + .55 * Math.max(0, repeats - 1)
      return (weights[role] || 1) * Math.exp((p.skills[skill] - 75) / 25 + (p.ovr - 78) / 36) / attention
    })
    let threshold = draw() * sum(chances)
    return field.find((entry, i) => (threshold -= chances[i]) < 0) || field[0]
  }
  for (let n = 0; n < scored; n++) {
    const minute = 1 + Math.floor(draw() * 90)
    const field = players.filter(x => x.p.pos !== 'GK' && minute > x.start && minute <= x.start + x.minutes)
    const scorer = select(field, scoring, 1)
    if (!scorer) continue
    scorer.goals++
    if (field.length > 1 && draw() < .72) {
      select(field.filter(x => x !== scorer), passing, 2).assists++
    }
  }
  for (const {p, minutes, goals, assists} of players) {
    const keeper = p.pos === 'GK'
    const saves = keeper ? Math.max(0, Math.round(3 + (p.skills[0] - 78) / 20 +
      (draw() + draw() + draw() - 1.5) * 3.6 - conceded * .15)) : 0
    addLeagueLine(book, p.code, minutes, goals, assists, Number(keeper && !conceded && minutes >= 60), saves)
  }
}

function recordLeagueRound(round, lineups, report) {
  const book = s.leagueStats
  if (round <= book.round) return
  book.latest = {}
  const detailed = report?.ratings && report.events ? report : null
  if (detailed) recordDetailedGame(book, detailed)
  for (const [, home, away, h, a] of week(round)) {
    if (detailed?.ids.includes(home)) continue
    simulateLeagueLines(book, round, home, h, a, lineups[home])
    simulateLeagueLines(book, round, away, a, h, lineups[away])
  }
  book.round = round
}

// Older saves have reports for the managed club, but only results for the other games.
// Roll back recorded transfers to avoid awarding goals before an overseas player arrived.
function restoreLeagueRounds(from, through) {
  const squads = s.rosters.map(row => row.slice())
  const moves = [...s.transactions, ...s.aiMoves].sort((a, b) => b.r - a.r)
  const history = {}
  for (let r = Math.max(s.r, through); r >= from; r--) {
    if (r <= through) {
      history[r] = squads.map(row => {
        const eligible = row.map(playerByCode)
        const keeper = eligible.find(p => p.pos === 'GK')
        const field = eligible.filter(p => p.pos !== 'GK').slice(0, 10)
        return [keeper, ...field].map((p, i) => ({p, role: slotRoles[i], start: 0, minutes: 90}))
          .filter(x => x.p)
      })
    }
    for (const t of moves.filter(t => t.r === r)) {
      const team = squads[t.to]
      if (team?.includes(t.code)) team.splice(team.indexOf(t.code), 1)
      if (squads[t.from] && !squads[t.from].includes(t.code)) squads[t.from].push(t.code)
    }
  }
  for (let r = from; r <= through; r++) recordLeagueRound(r, history[r], s.reports[r])
  s.leagueStats.estimatedThrough = through
}

function usableLeagueBook(book, through) {
  if (book?.season !== s.season || !Number.isInteger(book.round) ||
      book.round < (s.season ? 0 : 16) || book.round > through) return false
  if (book.estimatedThrough != null && !Number.isInteger(book.estimatedThrough)) return false
  return [book.totals, book.latest].every(rows => rows && typeof rows === 'object' &&
    Object.entries(rows).every(([code, row]) => idMap.has(+code) && Array.isArray(row) &&
      row.length === 5 && row.every(v => Number.isSafeInteger(v) && v >= 0)))
}

function leagueStatsReady() {
  const through = me().form.length
  if (!usableLeagueBook(s.leagueStats, through)) {
    const book = s.leagueStats = {season: s.season, round: 0, totals: {}, latest: {}}
    if (s.season === 0) {
      for (const p of pool.flat()) {
        book.totals[p.code] = [p.minutes, p.goals, p.assists, p.pos === 'GK' ? p.cleanSheets : 0, p.saves]
      }
      book.round = 16
    }
  }
  if (s.leagueStats.round < through) restoreLeagueRounds(s.leagueStats.round + 1, through)
}

function rankedPlayers(key) {
  const book = s.leagueStats
  const keepers = key === 'clean' || key === 'saves'
  const rows = []
  for (const [code, values] of Object.entries(book.totals)) {
    const p = playerByCode(+code)
    if (!p || !values[0] || (keepers && p.pos !== 'GK')) continue
    const line = readLeagueLine(code)
    if (!line[key]) continue
    const delta = readLeagueLine(code, book.latest)[key]
    rows.push({...line, p, id: owner(p.code), value: line[key], delta})
  }
  rows.sort((a, b) => b.value - a.value || a.minutes - b.minutes || a.p.code - b.p.code)
  for (const [i, row] of rows.entries()) {
    row.rank = i && rows[i - 1].value === row.value ? rows[i - 1].rank : i + 1
  }
  return rows
}
