// Detailed fixtures share their final player lines with the league tables.
// Historical substitutes outside the playable squads can still appear in the match log.
function matchPlayer(code) {
  const p = playerByCode(+code)
  if (p) return p
  const raw = openingMatches.extra[code]
  if (!raw) return null
  const [en, club, type, name] = raw
  const role = ['','GK','CB','CM','ST'][type]
  return {name, club, code: +code, en, photo:photos[code], role, pos:rolePosition(role), historical:true}
}

function showMatchPlayer(code) {
  const p = matchPlayer(code)
  if (!p) return
  if (!p.historical) return showPlayer(code)
  dialog('历史球员', `<div class="profile" style="--d:#${deep[p.club]}">${playerFace(p,84)}<div><h2>${p.name}</h2><small>${p.en}</small>
    <small>${names[p.club]} · ${posZH[p.pos]}</small></div></div>${leagueProfile(p)}
    <small>此球员仅在开局历史战报中收录。</small>`)
}

function rateMatchLine(row, score, seed) {
  const {side, goals, assists, minutes, code, saves, yellow, red, own} = row
  const role = row.role || matchPlayer(code).role
  const defending = ['GK','DF'].includes(rolePosition(role))
  const balance = Math.sign(score[side] - score[1-side])
  const played = Math.min(minutes / 90, 1)
  const defensive = defending ? (row.clean ? .75 : -.22 * score[1-side] * played) : 0
  const variation = ((Math.imul(seed + 17, 37) + code * 31) % 7 - 3) * .1
  const player=matchPlayer(code)
  const positionPenalty=row.role&&!player.historical?(100-positionFamiliarity(player,role))*.018:0
  const grade = 6.35 + goals * 1.18 + assists * .76 + saves * .23 + defensive
    + balance * .32 * played - .18 * yellow - .95 * Number(red) - .85 * (own || 0) + variation - positionPenalty
  return Math.round(clamp(grade, 3, 10) * 10) / 10
}

function byMatchRating(a,b) {
  return b.rating-a.rating || b.goals-a.goals || b.assists-a.assists || b.saves-a.saves ||
    b.minutes-a.minutes || a.code-b.code
}

function openingReport(index) {
  const [,home,away,h,a] = fixtures[index]
  const score = [h,a]
  const ratings = openingMatches.games[index].flatMap((team,side) => team.map(
    ([code,minutes,started,goals,assists,saves,yellow,red,own,clean]) => {
      const row = {code, side, minutes, started: !!started, goals, assists, saves, yellow,
        red: !!red, cards: yellow+red, own, clean: !!clean}
      row.rating = rateMatchLine(row,score,index)
      return row
    }))
  return {ids:[home,away],score,ratings:ratings.sort(byMatchRating),historical:true,events:[]}
}

// Each simulated side stores compact numeric appearance rows and goal tuples.
// Reopening a report never reads the current team sheet, fitness or transfer list.
function simReport(index, packed) {
  const [,home,away,h,a] = s.games[index]
  const score = [h,a], events = [], ratings = []
  for (const [side,[appearances,goals]] of packed.entries()) {
    for (const [minute,actor,assist] of goals) {
      events.push({minute,side,kind:'goal',actor,assist:assist || undefined,text:assist?'配合破门':'进球'})
    }
    for (const [code,start,minutes,saves,booking,slot,stored] of appearances) {
      const red = booking < 0, yellow = Number(booking > 0)
      const ownGoals = goals.filter(g=>g[1]===code).length
      const assists = goals.filter(g=>g[2]===code).length
      const clean = minutes >= 60 && !packed[1-side][1].some(([m])=>m>start&&m<=start+minutes)
      const row = {code,side,started:start===0,minutes,saves,yellow,red,cards:red?1:yellow,
        goals:ownGoals,assists,clean,role:slotRoles[slot]}
      row.rating = stored ? stored/10 : rateMatchLine(row,score,index)
      ratings.push(row)
      if (booking) events.push({side,minute:Math.abs(booking),actor:code,
        kind:red?'red':'card',text:red?'直接红牌罚下':'领到黄牌'})
      if (start) {
        const off = appearances.find(r=>!r[1] && r[2]===start && r[5]===slot)
        if (off) events.push({side,minute:start+1,kind:'sub',actor:code,out:off[0]})
      }
    }
  }
  const half = [0,0], running = [0,0]
  events.sort((a,b)=>a.minute-b.minute || Number(b.kind==='sub')-Number(a.kind==='sub'))
  for (const e of events) if (e.kind==='goal') {
    running[e.side]++
    e.score = running.slice()
    if (e.minute<=45) half[e.side]++
  }
  return {ids:[home,away],score,half,ratings:ratings.sort(byMatchRating),events,simulated:true,
    estimated:index < (s.leagueStats.estimatedThrough || 0)*10}
}

function reportFor(index) {
  const m = s.games[index]
  if (m?.length !== 5) return null
  if (!s.season && index < 160) return openingReport(index)
  const managed = s.reports[Math.floor(index / 10)+1]
  if (managed?.ids?.[0]===m[1]) return managed
  const packed = s.leagueStats.matches[index]
  return packed ? simReport(index,packed) : null
}

let viewedFixture = null, reportOrigin = null
function fixtureReport(index) {
  if (s.games[index]?.length !== 5) return
  if (page !== 6) reportOrigin = page === 1 ? {filterMine,focusRound,scroll:window.scrollY} : null
  viewedFixture = index
  viewRound = Math.floor(index/10)+1
  modal.close()
  page=6
  render()
  window.scrollTo(0,0)
}
function backToFixtures() {
  const previous = reportOrigin
  filterMine = previous?.filterMine ?? false
  focusRound = previous?.focusRound ?? viewRound
  viewedFixture = reportOrigin = null
  navRound()
  window.scrollTo(0,previous?.scroll || 0)
}

function archiveSummary(report, profile, name) {
  const {ids,ratings,score,historical} = report
  const stack = (side, key) => ratings.filter(p=>p.side===side && p[key]).map(p=>
    profile(p.code, name(p.code) + (p[key]>1 ? ' ×'+p[key] : ''))).join('') || '<small>—</small>'
  const row = (label,key)=>`<div>${[0,1].map(i=>`<span>${stack(i,key)}</span>`).join('<b>'+label+'</b>')}</div>`
  const stats = [0,1].map(i=>{
    const team = ratings.filter(p=>p.side===i)
    return {goals:score[i], assists:sum(team.map(p=>p.assists)), saves:sum(team.map(p=>p.saves)),
      cards:sum(team.map(p=>p.yellow)), reds:team.filter(p=>p.red).length,
      subs:team.filter(p=>!p.started).length}
  })
  const card = `<section class="box rpt-block arc-lines"><h3>${ico('flag')}比赛记录
      ${btn('球员评分'+ico('right',14),'jumpToGrades()','link')}</h3>
    <div>${ids.map(id=>`<span>${badge(id,22)}${names[id]}</span>`).join('<b>对阵</b>')}</div>
    ${row('进球','goals')}${row('助攻','assists')}${ratings.some(p=>p.own)?row('乌龙球','own'):''}
    ${row('黄牌','yellow')}${row('红牌','red')}
    <small>${historical ? '来自 FPL 逐场数据。进球与助攻分列，乌龙球列在触球球员所属一侧。' : '点击球员姓名查看赛季表现。'}</small>
    </section>`
  return {card,stats}
}

function jumpToGrades() {
  const grades = root.querySelector('.rpt-grades')
  grades.open = true
  grades.scrollIntoView({block:'start'})
}
