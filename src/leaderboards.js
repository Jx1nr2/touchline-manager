const leaderCategories = {
  goals:    {tab: '射手榜', title: '进球', unit: '球', prize: '金靴', extra: 'assists'},
  assists:  {tab: '助攻榜', title: '助攻', unit: '次', prize: '助攻王', extra: 'goals'},
  involved: {tab: '参与进球', title: '参与进球', unit: '球', extra: 'goals'},
  clean:    {tab: '零封榜', title: '零封', unit: '场', prize: '金手套', extra: 'saves'},
  saves:    {tab: '扑救榜', title: '扑救', unit: '次', extra: 'clean'},
  average:  {tab: '场均评分榜', title: '场均评分', unit: '分', extra: 'motm'},
  motm:     {tab: '全场最佳榜', title: '全场最佳', unit: '次', extra: 'average'},
  yellow:   {tab: '黄牌榜', title: '黄牌', unit: '张', extra: 'red'},
  red:      {tab: '红牌榜', title: '红牌', unit: '张', extra: 'yellow'}
}
const leaderCup = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10"/></svg>'
let boardKey = 'table', boardClub = -1, boardPage = 0
const boardSize = 12
const boardNumber = (key,value) => key === 'average' ? value.toFixed(2) : value
const cardBoard = () => boardKey === 'red' || boardKey === 'yellow'
const ratingBoard = () => boardKey === 'motm' || boardKey === 'average'

function boardLinks() {
  return ['goals','assists','average'].map(key =>
    btn(leaderCategories[key].tab + ico('right',13), "nav(2,'" + key + "')", 'link')).join('')
}

function league() {
  const round = s.leagueStats.round
  const hint = round ? '第 ' + round + ' 轮结束' : '赛季尚未开赛'
  const tabs = Object.entries({table: {tab: '积分榜'}, ...leaderCategories}).map(([key, item]) =>
    `<button onclick="nav(2,'${key}')" aria-pressed="${key === boardKey}">${item.tab}</button>`).join('')
  return `<div class="lb-page">
    <div class="heading lb-heading"><div><h2>联赛榜单</h2><small>英超 · ${seasonLabel()} 赛季 · ${hint}</small></div>
    ${btn('返回主帅中心','nav(0)')}</div>
    <div class="lb-tabs" role="group" aria-label="选择榜单">${tabs}</div>
    <div id="league-content">${boardKey === 'table' ? leagueTable() : playerBoard()}</div>
  </div>`
}

function updateBoard(club, index = 0) {
  boardClub = club
  boardPage = index
  $('league-content').innerHTML = playerBoard()
  window.scrollTo(0, 0)
}

function leagueProfile(p) {
  const line = readLeagueLine(p.code)
  if (!line.minutes) return '<p><b>本赛季英超</b>　暂无出场记录</p>'
  const record = p.pos === 'GK'
    ? `${line.clean} 场零封 · ${line.saves} 次扑救`
    : `${line.goals} 球 · ${line.assists} 助攻 · 参与 ${line.involved} 球`
  return `<p><b>本赛季英超</b>　${line.apps} 场 · ${line.minutes} 分钟 · ${record}<br>
    场均 ${line.average.toFixed(2)} 分 · 全场最佳 ${line.motm} 次 · 黄牌 ${line.yellow} 张 · 红牌 ${line.red} 张</p>`
}

function boardSpotlight(row, tied) {
  const {p, id, value, rank} = row
  const category = leaderCategories[boardKey]
  const title = cardBoard() ? '纪律记录' : boardClub < 0 ? (tied ? '并列领跑' : '联赛领跑') : '队内领先'
  const metrics = cardBoard() ? [['黄牌',row.yellow],['红牌',row.red]] :
    ratingBoard() ? [['场均评分',row.average.toFixed(2)],['全场最佳',row.motm]] : ['clean','saves'].includes(boardKey)
    ? [['零封', row.clean], ['扑救', row.saves]]
    : [['进球', row.goals], ['助攻', row.assists]]
  metrics.push(['出场次数', row.apps])
  return `<button class="lb-star box lb-${boardKey}" onclick="showMatchPlayer(${p.code})" style="--player-accent:#${palette[id]};--player-deep:#${deep[id]}">
    <span class="lb-art" style="background-image:url('${stadiums[id]}')">
      ${badge(id, 198)}${playerFace(p, 224)}
      <span class="lb-crown">${cardBoard()?disciplineIcon(boardKey):leaderCup}${title}</span>
      <span class="lb-total">${boardNumber(boardKey,value)}<small>${category.unit}</small></span>
      <span class="lb-name"><b>${p.name}</b><span>${badge(id,21)}${names[id]} · ${roleZH[p.role]}</span></span>
    </span>
    <span class="lb-star-stats">${metrics.map(([label, n]) => `<span><b>${n}</b><small>${label}</small></span>`).join('')}</span>
    <span class="lb-more">${category.tab} · 联赛第 ${rank} 名 ${ico('right',16)}</span>
  </button>`
}

function boardContext(rows) {
  const mine = rows.find(r => r.id === s.id)
  const note = mine ? `<button class="lb-best" onclick="showMatchPlayer(${mine.p.code})">
    ${playerFace(mine.p,49)}<span>${mine.p.name}<small>联赛第 ${mine.rank} 名</small></span>
    <b>${boardNumber(boardKey,mine.value)} ${leaderCategories[boardKey].unit}</b>${ico('right',15)}</button>` : '<small>本队暂时无人上榜</small>'
  return `<section class="box lb-local"><h3>${badge(s.id,22)}${cardBoard()?'本队领牌最多':'本队最佳'}</h3>${note}</section>`
}

function disciplineIcon(key) {
  return '<i class="lb-card lb-card-'+key+'" aria-hidden="true"></i>'
}

function boardRow(row, high, category) {
  const {id, p, rank, value, delta} = row
  const per90 = (value * 90 / row.minutes).toFixed(2)
  const note = boardKey==='average' ? (delta ? delta.toFixed(1) : '—') :
    delta > 0 ? `<span class="lb-delta">+${delta}</span>` : '—'
  const marked = rank <= 3 ? ' lb-podium lb-r' + rank : ''
  return `<button class="lb-line${id === s.id ? ' lb-own' : ''}" onclick="showMatchPlayer(${p.code})">
    <span class="lb-rank${cardBoard()?'':marked}">${rank}</span>
    <span class="lb-person">${playerFace(p,44)}<span><b>${p.name}</b><small>${badge(id,16)}${names[id]} · ${ratingBoard()||cardBoard()?row.apps+' 场':roleZH[p.role]}</small></span></span>
    <span class="lb-mins">${row.minutes}</span>
    <span class="lb-extra">${boardNumber(category.extra,row[category.extra])}</span>
    <span class="lb-rate">${cardBoard()||ratingBoard()?row.apps:per90}</span>
    <span class="lb-change">${note}</span>
    <span class="lb-value"><b>${cardBoard()?disciplineIcon(boardKey):''}${boardNumber(boardKey,value)}</b><i style="--amount:${value * 100 / high}%"></i></span>
  </button>`
}

function playerBoard() {
  const book = s.leagueStats, category = leaderCategories[boardKey]
  const all = rankedPlayers(boardKey)
  const rows = all.filter(r => boardClub < 0 || r.id === boardClub)
  const count = rows.length, pages = Math.ceil(count / boardSize)
  boardPage = clamp(boardPage, 0, Math.max(0, pages - 1))
  const start = boardSize * boardPage
  const options = [-1, ...initial.map(t => t.id)].map(id =>
    `<option value="${id}" ${id === boardClub ? 'selected' : ''}>${id < 0 ? '全联赛' : names[id]}</option>`).join('')
  const tools = `<div class="lb-tools"><h3>${category.tab} <small>${count} 人</small></h3>
    <div><button aria-pressed="${boardClub === s.id}" onclick="updateBoard(${boardClub === s.id ? -1 : s.id})">只看本队</button>
    <select aria-label="按球队筛选" onchange="updateBoard(+this.value)">${options}</select></div></div>`
  const delta = '第 ' + book.round + ' 轮'
  const head = `<div class="lb-line lb-head"><span>排名</span><span>球员 / 俱乐部</span><span class="lb-mins">出场分钟</span>
    <span class="lb-extra">${leaderCategories[category.extra].title}</span><span class="lb-rate">${cardBoard()||ratingBoard()?'出场次数':'每90分钟'}</span>
    <span class="lb-change">${delta}</span><span>${category.title}</span></div>`
  const body = rows.slice(start, start + boardSize).map(r => boardRow(r, all[0].value, category)).join('')
  const footer = pages > 1 ? `<div class="lb-foot">
    ${btn('上一页', 'updateBoard(boardClub,boardPage-1)', 'btn', !boardPage)}
    <span>${boardPage+1} / ${pages}</span>
    ${btn('下一页', 'updateBoard(boardClub,boardPage+1)', 'btn', boardPage+1 >= pages)}</div>` : ''
  const empty = !book.round ? '首轮完赛后开启排名' : '暂无符合条件的球员'
  const list = count ? head + body + footer : `<div class="lb-empty">${leaderCup}<b>${empty}</b>
    ${boardClub >= 0 ? btn('查看全联赛','updateBoard(-1)','link') : '有数据的球员将在完赛后上榜。'}</div>`
  const featured = count ? boardSpotlight(rows[0], rows[0].value === rows[1]?.value) : ''
  const special = ratingBoard() ? '每场只选一名全场最佳。场均分为所有出场评分的算术平均值，包含替补出场。' :
    cardBoard() ? '模拟比赛中两黄变一红计两张黄牌和一张红牌。' :
    boardKey === 'clean' ? '门将出场至少 60 分钟且在场时未失球，计一次零封。' :
    boardKey === 'involved' ? '参与进球为进球和助攻之和。' : ''
  const details = `<div class="lb-help"><b>统计说明</b>
    <small>${special}仅列出有该项数据的球员。相同数据并列，${boardKey==='average'?'出场次数较多':'出场时间较短'}者在前。按当前俱乐部筛选，保留转会前的英超数据和全联赛排名。</small>
    <small>${s.season ? '' : '前 16 轮使用 FPL 逐场记录。'}评分及全场最佳由游戏计算。每轮完赛后更新。</small>
    ${book.estimatedThrough ? `<small class="lb-legacy">旧存档截至第 ${book.estimatedThrough} 轮缺少个人记录的场次，已按赛果估算。${book.legacyTotals?'原有累计统计保留，补算明细可能与其不同。':''}</small>` : ''}</div>`
  return `<div class="lb-grid"><aside>${featured}${boardContext(all)}${details}</aside>
    <section class="box lb-list">${tools}${list}</section></div>`
}

function seasonPrizes() {
  return '<h3>赛季个人荣誉</h3><div class="lb-prizes">' +
    Object.entries(leaderCategories).filter(([,c]) => c.prize).map(([key, category]) => {
      const rows = rankedPlayers(key)
      if (!rows.length) return ''
      const tied = rows.filter(row => row.rank === 1)
      const best = rows[0]
      return `<button onclick="nav(2,'${key}')">${playerFace(best.p,58)}
        <span><small>${category.prize} · ${best.value} ${category.unit}</small>
        ${best.p.name}${tied.length > 1 ? '等 ' + tied.length + ' 人并列' : ''}</span>${ico('right',16)}</button>`
    }).join('') + '</div>'
}
