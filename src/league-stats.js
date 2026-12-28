// Keep the season ledger separate from career training and from a player's original league.
function readLeagueLine(code, ledger = s.leagueStats.totals) {
  const [minutes, goals, assists, clean, saves, apps, points, motm, yellow, red] =
    ledger[code] || Array(10).fill(0)
  const average = apps ? Math.round(points * 10 / apps) / 100 : 0
  return {minutes, goals, assists, involved: goals + assists, clean, saves, apps, average, motm, yellow, red}
}

function recordDetailedGame(book, report) {
  for (const row of report.ratings) {
    const keeper = matchPlayer(row.code)?.pos === 'GK'
    const minutes = row.minutes ?? 90
    const clean = keeper && (row.clean ?? (minutes >= 60 && !report.events.some(event =>
      event.kind === 'goal' && event.side !== row.side && event.minute <= minutes)))
    const yellow = row.yellow ?? (report.bookings || []).filter(b =>
      b.code === row.code && (!b.red || b.second)).length
    // Integer tenths keep the average consistent with the rating displayed in the report.
    const line = [minutes, row.goals || 0, row.assists || 0, Number(clean), keeper ? row.saves || 0 : 0,
      1, Math.round(row.rating * 10), Number(row === report.ratings[0]), yellow, Number(!!row.red)]
    const total = book.totals[row.code] ??= Array(10).fill(0)
    line.forEach((n,i) => total[i] += n)
    book.latest[row.code] = line
  }
}

// A separate random stream leaves matches, injuries, negotiations and future draws unchanged.
function simulateLeagueLines(round, id, scored, conceded, appearances) {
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
      return (weights[role] || 1) * Math.exp((p.skills[skill] - 75) / 25 + (positionRating(p,role) - 78) / 36) / attention
    })
    let threshold = draw() * sum(chances)
    return field.find((entry, i) => (threshold -= chances[i]) < 0) || field[0]
  }
  const goals = [], rows = []
  for (let n = 0; n < scored; n++) {
    const minute = 1 + Math.floor(draw() * 90)
    const field = players.filter(x => x.p.pos !== 'GK' && minute > x.start &&
      minute <= x.start + x.minutes && !(x.booking < 0 && minute >= -x.booking))
    const scorer = select(field, scoring, 1)
    if (!scorer) continue
    scorer.goals++
    let assist = 0
    if (field.length > 1 && draw() < .72) {
      const helper = select(field.filter(x => x !== scorer), passing, 2)
      helper.assists++
      assist = helper.p.code
    }
    goals.push([minute,scorer.p.code,assist])
  }
  for (const {p, start, minutes, booking, role} of players) {
    const keeper = p.pos === 'GK'
    const saves = keeper ? Math.max(0, Math.round(3 + (p.skills[0] - 78) / 20 +
      (draw() + draw() + draw() - 1.5) * 3.6 - conceded * .15)) : 0
    rows.push([p.code,start,minutes,saves,booking || 0,slotRoles.indexOf(role)])
  }
  return [rows,goals]
}

function recordLeagueRound(round, lineups, report) {
  const book = s.leagueStats
  if (round <= book.round) return
  book.latest = {}
  const detailed = report?.ratings && report.events ? report : null
  if (detailed) recordDetailedGame(book, detailed)
  for (const [offset, [, home, away, h, a]] of week(round).entries()) {
    if (detailed?.ids.includes(home)) continue
    const index = (round-1)*10 + offset
    const packed = book.matches[index] = [
      simulateLeagueLines(round, home, h, a, lineups[home]),
      simulateLeagueLines(round, away, a, h, lineups[away])
    ]
    const result = simReport(index, packed)
    for (const row of result.ratings) {
      const appearance = packed[row.side][0].find(entry => entry[0] === row.code)
      appearance.push(Math.round(row.rating * 10))
    }
    recordDetailedGame(book, result)
  }
  book.round = round
}

// Older saves have reports for the managed club, but only results for the other games.
// Roll back recorded transfers to avoid awarding goals before an overseas player arrived.
function restoreLeagueRounds(from, through) {
  const squads = s.rosters.map(row => row.slice())
  const moves = [...s.transactions, ...s.aiMoves].sort((a, b) => b.r - a.r)
  const unplaced = new Map(Object.entries(s.discipline).map(([code,d])=>[+code,d.yellow || 0]))
  if (!s.season && s.initialCardsApplied) {
    for (const [code,row] of Object.entries(s.leagueStats.totals)) {
      unplaced.set(+code,(unplaced.get(+code)||0)-row[8])
    }
  }
  for(const report of Object.values(s.reports)) {
    for(const card of report.bookings || []) if(!card.red || card.second) {
      unplaced.set(card.code,(unplaced.get(card.code)||0)-1)
    }
  }
  const history = {}
  for (let r = Math.max(s.r, through); r >= from; r--) {
    if (r <= through) {
      history[r] = squads.map((row,id) => {
        const eligible = row.map(playerByCode)
        const keeper = eligible.find(p => p.pos === 'GK')
        const field = eligible.filter(p => p.pos !== 'GK').slice(0, 10)
        const xi = [keeper, ...field].map((p, i) => ({p, role: slotRoles[i], start: 0, minutes: 90}))
          .filter(x => x.p)
        if (!s.reports[r]?.ids?.includes(id)) {
          for (const entry of xi) {
            const code = entry.p.code, left = unplaced.get(code)
            if (left > 0 && (left >= r-from+1 || (code+r*31)%100 < 100*left/(r-from+1))) {
              entry.booking = 1+(code+r*7)%89
              unplaced.set(code,left-1)
            }
          }
        }
        return xi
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

function usableLeagueBook(book, through, size = 10) {
  if (book?.season !== s.season || !Number.isInteger(book.round) ||
      book.round < (s.season ? 0 : 16) || book.round > through) return false
  if (book.estimatedThrough != null && !Number.isInteger(book.estimatedThrough)) return false
  if (size === 10) {
    if (!book.matches || typeof book.matches !== 'object') return false
    for (let i = s.season ? 0 : 160; i < book.round*10; i++) {
      if (s.reports[Math.floor(i/10)+1]?.ids?.[0] === s.games[i][1]) continue
      const game = book.matches[i]
      if (!Array.isArray(game) || game.length !== 2 || !game.every((side,j) =>
        Array.isArray(side) && side.length === 2 && side.every((entries,k) =>
          Array.isArray(entries) && (k ? entries.length === s.games[i][3+j] : entries.length > 0) &&
          entries.every(row => Array.isArray(row) && row.length === (k ? 3 : 7) &&
            row.every(Number.isSafeInteger) && idMap.has(row[k ? 1 : 0]))))) return false
    }
  }
  return [book.totals, book.latest].every(rows => rows && typeof rows === 'object' &&
    Object.entries(rows).every(([code, row]) => matchPlayer(code) && Array.isArray(row) &&
      row.length === size && row.every(v => Number.isSafeInteger(v) && v >= 0)))
}

function leagueStatsReady() {
  const through = me().form.length
  const old = s.leagueStats
  if (!old?.matches || !usableLeagueBook(old, through)) {
    const book = s.leagueStats = {season: s.season, round: 0, totals: {}, latest: {}, matches: {}}
    if (s.season === 0) {
      for (let i = 0; i < 160; i++) {
        if (i % 10 === 0) book.latest = {}
        recordDetailedGame(book, openingReport(i))
      }
      book.round = 16
    }
    if (book.round < through) {
      restoreLeagueRounds(book.round + 1, through)
      // Pre-archive saves retain their original five season totals even though the
      // individual lines of their non-managed fixtures can only be estimated.
      if (usableLeagueBook(old, through, 5) && old.round === through) {
        for (const [code, row] of Object.entries(old.totals)) {
          const total = book.totals[code] ??= Array(10).fill(0)
          total.splice(0,5,...row)
        }
        book.legacyTotals = true
      }
    }
  }
  if (s.leagueStats.round < through) restoreLeagueRounds(s.leagueStats.round + 1, through)
  // Carry known bookings forward without imposing new bans for past matches.
  if (!s.season && !s.initialCardsApplied) {
    for (const match of openingMatches.games) {
      for (const team of match) for (const row of team) {
        if (row[6] && idMap.has(row[0])) discipline(row[0]).yellow += row[6]
      }
    }
    s.initialCardsApplied = true
  }
}

function rankedPlayers(key) {
  const book = s.leagueStats
  const keepers = key === 'clean' || key === 'saves'
  const rows = []
  for (const [code, values] of Object.entries(book.totals)) {
    const p = matchPlayer(+code)
    if (!p || (keepers && p.pos !== 'GK')) continue
    const line = readLeagueLine(code)
    if (!line[key]) continue
    const delta = readLeagueLine(code, book.latest)[key]
    rows.push({...line, p, id: p.historical ? p.club : owner(p.code), value: line[key], delta})
  }
  rows.sort((a, b) => b.value - a.value || (key==='average' ? b.apps-a.apps : 0) ||
    a.minutes - b.minutes || a.p.code - b.p.code)
  for (const [i, row] of rows.entries()) {
    row.rank = i && rows[i - 1].value === row.value ? rows[i - 1].rank : i + 1
  }
  return rows
}
