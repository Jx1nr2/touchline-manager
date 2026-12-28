// Saved world state is scoped to one coaching career, never shared between independent saves.
const evoCache=new Map()
function matchRole(id,p,minute){const row=id===s.id?(minute<=45?s.matchDay.initial:s.rosters[id]):s.matchDay.opponent;const i=row?.indexOf(p.code)??-1;return slotRoles[i]||p.role}
function redExposure(side,first){const start=first?0:45,end=start+45;return sum(s.matchDay.bookings.filter(b=>b.side===side&&b.red&&b.minute<=end).map(b=>clamp((end-Math.max(start,b.minute))/45,0,1)))}
function evolutionReady(){
 s.season??=0;s.saveSlot??=s.id;const legacyDiscipline=!s.discipline;s.discipline??={};s.progress??={};s.positionTraining??={};s.contracts??={};s.careerHistory??=[];s.aiMoves??=[];s.reputation??=50
 if(legacyDiscipline){for(const [round,report] of Object.entries(s.reports||{}))for(const b of report.bookings||[]){const d=discipline(b.code);if(!b.red||b.second)d.yellow++}}
 if(s.hurt&&s.outPlayer){const d=discipline(s.outPlayer);d.injury=Math.max(d.injury,s.hurt)}
 for(const [c,t] of Object.entries(s.office?.deals||{}))if(!t.loan&&!s.contracts[c])s.contracts[c]={...t}
 // Recover old end-of-season saves without rerolling contracts on every render.
 if(s.step===4&&!s.review)careerReview()
}
function discipline(code){return s.discipline[code]??={yellow:0,ban:0,injury:0}}
function isLoan(code){return s.transactions?.some(t=>t.code===code&&t.mode==='loan')}
function tickDiscipline(){
 for(const d of Object.values(s.discipline)){d.ban=Math.max(0,d.ban-1);d.injury=Math.max(0,d.injury-1)}
}
function seasonLabel(){let y=2026+(s.season||0);return y+'/'+String(y+1).slice(-2)}
function careerPlayer(raw){
 if(!raw||!s?.progress)return raw
 const g=s.progress[raw.code],age=(raw.age||24)+(s.season||0)
 if(!g&&!s.season)return raw
 const gain=g?.gain||0,stamp=age+':'+gain
 const cache=evoCache.get(raw.code)
 if(cache?.stamp===stamp&&cache.raw===raw)return cache.p
 const skills=raw.skills.map(v=>clamp(Math.round(v+gain),20,97)),ovr=overall(raw.role,skills)
 const p={...raw,age,skills,ovr}
 if(raw.terms){const est=estimate(p);p.terms={...raw.terms,value:est.value,years:Math.max(1,raw.terms.years-(s.season||0))}}
 evoCache.set(raw.code,{stamp,raw,p});return p
}
function training(code,minutes,rating,ai=false){
 const raw=idMap.get(code);if(!raw)return
 const p=playerByCode(code),g=s.progress[code]??={gain:0,minutes:0,apps:0}
 const age=p.age, factor=age<=21?1.5:age<=24?1.15:age<=28?.73:age<=31?.35:.12
 const played=minutes/90,quality=clamp((rating-5)*.47,.35,1.45)
 const potential=Math.max(.10,1-Math.max(0,p.ovr-83)/17)
 let delta=played*.16*factor*quality*potential
 if(age>=33)delta-=.035
 if(ai&&minutes===0&&age<29)delta-=.008
 g.gain=Math.round(clamp(g.gain+delta,-15,Math.min(12,97-raw.ovr))*1000)/1000
 if(minutes>0){g.minutes+=minutes;g.apps++}
}
function growthHTML(p){
 const g=s.progress?.[p.code],original=idMap.get(p.code)
 const diff=p.ovr-original.ovr
 const d=s.discipline?.[p.code]
 return '<p><b>生涯成长</b>　'+sign(diff)+' 综合 · '+(g?.apps||0)+' 场 · '+(g?.minutes||0)+' 分钟　|　估计身价 '+fmt(activeTerms(p).value)+'</p><small>根据出场时间、比赛评分和年龄缓慢变化；其他球队为模拟估计。</small>'+(d?'<p><b>纪律记录</b>　累计黄牌 '+d.yellow+' · 剩余停赛 '+d.ban+' 场 · 伤缺 '+d.injury+' 场</p>':'')
}
function sentOff(code,minute=90){return !!s.matchDay?.bookings?.some(b=>b.code===code&&b.red&&b.minute<=minute)}
function redCount(side,minute){return s.matchDay.bookings.filter(b=>b.side===side&&b.red&&b.minute<=minute).length}
function aiLineup(id,against){
 let list=players(id),eligible=p=>{const d=s.discipline[p.code];return !d?.injury&&!d?.ban&&!s.transactions.some(t=>t.code===p.code&&t.mode==='loan'&&t.from===against)}
 return chooseSlots(list.filter(eligible),list.slice(0,11).map(p=>p.code),true).filter(Boolean)
}
function roundLineup(id){
 const d=s.matchDay;d.aiLineups??={};if(!d.aiLineups[id]){const m=week(s.r).find(m=>m[1]===id||m[2]===id);d.aiLineups[id]=aiLineup(id,m[1]===id?m[2]:m[1]).map(p=>p.code)}return d.aiLineups[id].map(playerByCode)
}
function currentLineup(id){
 if(id===s.id)return matchSquad(id)
 if(id===opp())return (s.matchDay.opponent??=roundLineup(id).map(p=>p.code)).map(playerByCode)
 return roundLineup(id)
}
function activeSquad(id,minute){return currentLineup(id).filter(p=>!sentOff(p.code,minute))}
function addBooking(code,side,minute,red=false,second=false){
 let d=s.matchDay
 if(sentOff(code,minute)||red&&redCount(side,minute)>=2)return false
 if(!red&&d.bookings.some(b=>b.code===code&&!b.red)){
  if(redCount(side,minute)>=2)return false
  red=true;second=true
 }
 d.bookings.push({code,side,minute,red,second})
 d.bookings.sort((a,b)=>a.minute-b.minute)
 s.scenes?.push([minute,names[match()[side+1]]+' · '+playerByCode(code).name+' '+(red?(second?'两黄变一红，红牌罚下':'直接红牌罚下'):'领到黄牌')])
 return true
}
function rollCards(first){
 let d=s.matchDay,key=first?'cardsFirst':'cardsSecond'
 if(d[key])return;d[key]=true
 let ours=match()[1]===s.id?0:1
 for(let side=0;side<2;side++){
  const id=match()[side+1],press=side===ours&&s.plan===0
  const n=pick(press?[1,1,2,2,3]:[0,1,1,2,2])
  const mins=Array.from({length:n},()=>(first?1:47)+Math.floor(Math.random()*(first?44:43))).sort((a,b)=>a-b)
  for(let minute of mins){
   const field=activeSquad(id,minute).filter(p=>p.pos!=='GK')
   if(!field.length)continue
   const previously=field.filter(p=>d.bookings.some(b=>b.code===p.code&&!b.red))
   const fresh=field.filter(p=>!previously.includes(p))
   const p=pick(previously.length&&Math.random()<.065?previously:fresh.length?fresh:field)
   const direct=Math.random()<(press?.024:.014)
   addBooking(p.code,side,minute,direct,false)
  }
 }
}
function punish(b){
 const d=discipline(b.code)
 if(!b.red||b.second){
  d.yellow++
  const n=d.yellow
  if((n===5&&s.r<=19)||(n===10&&s.r<=32)||n===15)d.ban+=n===15?3:n===10?2:1
 }
 if(b.red)d.ban+=b.second?1:3
}
function applyMatchEvolution(report,aiBefore={},inactiveBefore=new Set()){
 for(const b of report.bookings)punish(b)
 for(const r of report.ratings){training(r.code,r.minutes,r.rating,r.side!==report.ids.indexOf(s.id));for(const part of r.positions||[])positionTraining(playerByCode(r.code),part.role,part.minutes,r.rating)}
 // All other domestic clubs use the actual simulated result with plausible rotation and minutes.
 const detailed=new Set(report.ids),appearances={}
 for(const m of week(s.r)){
  for(let j=1;j<=2;j++){
   const id=m[j];if(detailed.has(id))continue
   const xi=(aiBefore[id]||aiLineup(id,m[3-j]).map(p=>p.code)).map(playerByCode)
   const played=new Set(xi.map(p=>p.code))
   const reserves=players(id).filter(p=>p.pos!=='GK'&&!played.has(p.code)&&!inactiveBefore.has(p.code)&&!s.discipline[p.code]?.ban&&!s.discipline[p.code]?.injury&&!s.transactions.some(t=>t.mode==='loan'&&t.code===p.code&&t.from===m[3-j]))
   const change=xi.slice(1).sort((a,b)=>condition(a).fitness-condition(b).fitness).slice(0,Math.min(reserves.length,pick([3,4,5])))
   appearances[id]=[]
   function run(p,role,minutes,start=0){
    const minute=start+1+Math.floor(Math.random()*minutes)
    let booking=0
    if(p.pos!=='GK'&&Math.random()<.12*minutes/90){
     const red=Math.random()<.015 && appearances[id].filter(x=>x.booking<0).length<2
     booking=red?-minute:minute
     punish({code:p.code,red,second:false})
     if(red)minutes=minute-start
    }
    appearances[id].push({p,role,minutes,start,booking})
    return booking>=0
   }
   for(const [i,p] of xi.entries()){
    let role=slotRoles[i],sub=change.includes(p)?reserves.sort((a,b)=>strength(b,role)-strength(a,role)).shift():null
    let minutes=sub?pick([55,62,68,74,80]):90
    if(run(p,role,minutes)&&sub)run(sub,role,90-minutes,minutes)
   }
  }
 }
 recordLeagueRound(s.r,appearances,report)
 for(const [id,team] of Object.entries(appearances)){
  for(const {p,role,minutes} of team){
   const grade=readLeagueLine(p.code,s.leagueStats.latest).average
   training(p.code,minutes,grade,true);positionTraining(p,role,minutes,grade)
   spendFitness(p,role,trainingBase[id],minutes)
  }
 }
 for(const p of foreignPlayers){
  if(owner(p.code)<20)continue
  const minutes=Math.random()<clamp((p.starts||0)/16,.12,.9)?pick([65,80,90]):Math.random()<.35?25:0
  const grade=6+Math.random()*1.5;training(p.code,minutes,grade,true);const secondary=positionRoles.filter(r=>r!==p.role&&positionFamiliarity(p,r)>=78);const role=secondary.length&&Math.random()<.18?pick(secondary):p.role;positionTraining(p,role,minutes,grade);spendFitness(p,role,1,minutes)
 }
}
function recordAIMove(code,from,to,cost){s.aiMoves.push({code,from,to,cost,r:s.r})}
function careerReview(){
 if(s.review)return
 let place=rank(),target=goal(s.id),score=clamp(Math.round(s.trust*.62+clamp(72+(target-place)*5)*.38))
 let reputation=clamp(Math.round(s.reputation*.35+score*.65))
 let renew=score>=48&&s.trust>=30&&place<=17
 let candidates=s.teams.filter(t=>t.id!==s.id).map(t=>{
  const gap=table().indexOf(t)+1-goal(t.id)
  const interest=clamp(Math.round(reputation+(gap>0?Math.min(18,gap*3):gap*2)-(base[t.id]-80)*1.9+(t.id+s.season*3)%9-4))
  return {id:t.id,interest}
 }).sort((a,b)=>b.interest-a.interest)
 let offers=candidates.filter(v=>v.interest>=55).slice(0,4)
 if(!renew&&!offers.length&&candidates[0].interest>=35)offers=[candidates[0]]
 s.reputation=reputation;s.review={place,target,score,renew,offers,ended:false}
 log('赛季结束','第 '+place+' 名 · 董事会评价 '+score+' · 教练声望 '+reputation)
}
function ending(){
 careerReview()
 const v=s.review,t=table(),y=me(),games=y.form.slice(s.season?0:16),stats=['w','d','l'].map(x=>games.filter(g=>g===x).length)
 const title=names[s.id]+(v.place===1?' 夺冠！':v.place<=v.target?' 达成目标':' 未达目标')
 const offer=v.offers.map(o=>'<div class="career-offer">'+badge(o.id,44)+'<div><b>'+names[o.id]+'</b><small>目标 '+objective(o.id)+' · 邀请意愿 '+o.interest+'%</small></div>'+btn('接受邀请','confirmNext('+o.id+')','btn',v.ended)+'</div>').join('')
 return '<section class="hero scene0">'+lineupBanner()+'<div class="kicker"><strong>赛季收官</strong> '+seasonLabel()+'</div><h1 class="sm">'+title+'</h1><p>第 '+v.place+' 名 · '+y.pts+' 分 · 执教 '+stats.join(' / ')+'（胜 / 平 / 负）</p>'+btn('最终积分榜','nav(2)','glass')+'</section><section class="box page"><h2>教练生涯 · 赛季评估</h2><p>董事会评价 '+v.score+' / 100　·　信任 '+s.trust+'　·　声望 '+s.reputation+'</p><p>'+(v.renew?'董事会愿意续约。':'董事会不再提供续约合同。')+'</p>'+trend()+seasonPrizes()+'<h3>开启下一赛季</h3><p>保留当前世界、球员成长和已完成的转会；租借到期后归还母队。现有数据仅覆盖这 20 家俱乐部的完整阵容，跨赛季暂采用固定联赛名单。</p><div class="actions">'+btn('继续执教 '+names[s.id],'confirmNext('+s.id+')','primary',!v.renew||v.ended)+btn('结束执教','confirmRetire()','btn',v.ended)+'</div><h3>其他球队邀请</h3>'+(offer||'<p>暂无符合条件的邀请。</p>')+(v.ended?'<p class="bad">此段执教生涯已结束。可查看日志或返回选队开启独立生涯。</p>':'')+'<h3>历年执教记录</h3>'+s.careerHistory.map(h=>'<p>'+h.label+' · '+names[h.id]+' · 第 '+h.place+' 名 · '+h.pts+' 分 · 董事会 '+h.score+'</p>').join('')+'</section>'
}
function confirmNext(id){if(s.step!==4||s.review.ended||!(id===s.id?s.review.renew:s.review.offers.some(o=>o.id===id)))return
 dialog('开启下一赛季','<p>确认'+(id===s.id?'继续执教':'接受邀请并执教')+names[id]+'？将延续现有球员、已经完成的永久转会及培养成果。</p><div class="actions">'+btn('取消','modal.close()')+btn('确认开启','nextSeason('+id+')','primary')+'</div>')
}
function confirmRetire(){dialog('结束执教','<p>确认结束这段生涯？既有成绩将保留，可返回选队另开生涯。</p><div class="actions">'+btn('取消','modal.close()')+btn('确认结束','s.review.ended=true;modal.close();render()','primary')+'</div>')}
function returnLoans(){
 for(const tr of s.transactions.filter(t=>t.mode==='loan')){
  const from=tr.from,to=owner(tr.code);if(to>=20||from===to)continue
  const row=s.rosters[to],idx=row.indexOf(tr.code)
  if(idx<11){let replacement=row.slice(11).find(c=>playerByCode(c).pos===playerByCode(tr.code).pos)||row[11];if(replacement!=null){row[idx]=replacement;row[row.indexOf(replacement,11)]=tr.code}}
  row.splice(row.indexOf(tr.code),1)
  if(from<20)s.rosters[from].push(tr.code)
  delete s.office.deals[tr.code]
 }
}
function replenish(outgoing,controlled){
 for(let id=0;id<20;id++){
  if(id===controlled)continue
  const sales=outgoing.filter(t=>t.from===id&&t.mode!=='loan'),row=s.rosters[id]
  if(!sales.length)continue
  for(const tr of sales.slice(0,2)){
   const lost=playerByCode(tr.code),count=row.filter(c=>playerByCode(c).pos===lost.pos).length
   const minimum={GK:2,DF:6,MF:5,FW:4}[lost.pos]
   if(count>=minimum&&row.length>=20)continue
   let budget=money(Math.max(0,Math.min(funds[id]+tr.cost*.65,Math.max(funds[id],tr.cost*.9))-(s.office.ai[id]||0)))
   const options=allPros.map(p=>playerByCode(p.code)).filter(p=>p.pos===lost.pos&&owner(p.code)!==id&&owner(p.code)!==controlled&&owner(p.code)>=28&&activeTerms(p).value<=budget&&p.ovr>=lost.ovr-12)
   options.sort((a,b)=>Math.abs(a.ovr-lost.ovr)-Math.abs(b.ovr-lost.ovr)||activeTerms(a).value-activeTerms(b).value)
   const p=options[0];if(!p)continue
   const from=owner(p.code),cost=activeTerms(p).value;row.push(p.code);recordAIMove(p.code,from,id,cost);s.office.ai[id]=money((s.office.ai[id]||0)+cost)
   s.news.unshift(names[id]+' · 补充'+posZH[p.pos]+' '+p.name+' · '+fmt(activeTerms(p).value))
  }
 }
}
function nextSeason(id){
 const v=s.review;if(s.step!==4||v.ended||!(id===s.id?v.renew:v.offers.some(o=>o.id===id)))return
 const old=s.id,tableBefore=table().map(t=>({id:t.id,place:table().indexOf(t)+1,pts:t.pts,gd:t.gd})),outgoing=[...s.transactions,...s.aiMoves]
 s.careerHistory.push({label:seasonLabel(),id:old,place:v.place,pts:me().pts,score:v.score,table:tableBefore})
 returnLoans()
 const priorBudget=s.cash,priorRoom=s.office.room
 for(const [c,t] of Object.entries(s.contracts))t.years=Math.max(1,t.years-1)
 for(const d of Object.values(s.discipline)){d.yellow=0;d.injury=Math.max(0,d.injury-3)}
 s.season++;s.id=id;s.r=1;s.step=0;s.hurt=0;s.outPlayer=null;s.energy=92;s.mood=68;s.trust=id===old?clamp(55+Math.round((v.score-55)*.4)):60
 s.teams=initial.map(t=>{let x=empty(t.id),avg=sum(players(t.id).slice(0,11).map(p=>p.ovr))/11,baseline=sum(pool[t.id].slice(0,11).map(p=>p.ovr))/11
  const shift=(avg-baseline)*.025;x.attack=clamp(t.attack*.65+shift,-.55,.65);x.block=clamp(t.block*.65+shift,-.55,.65);return x})
 s.games=fixtures.map(m=>m.slice(0,3));s.cash=money(funds[id]*(.8+v.score/200)+(id===old?Math.min(priorBudget,25)*.5:0))
 s.office={room:Math.max(30,salaryPools[id]+(id===old?Math.min(60,priorRoom*.3):0)),opening:s.cash,talks:{},watch:[],deals:{},ledger:[],ai:{},retained:0}
 s.transactions=[];s.aiMoves=[];s.news=[];s.reports={};s.used=[];s.postDeck=[];s.practice=[0,0,0];s.plot={seen:[],pending:[]};s.story=null;s.storyStamp=null;s.matchDay=null;s.positions=[rank()];s.log=[];s.signed=[];s.sold=[];s.pledge=0;s.review=null;s.prediction=null;s.forecast=null;s.promoted=null;s.state={}
 replenish(outgoing,id)
 fitnessSetup(true)
 leagueStatsReady()
 modal.close();prepare();resetMarket();nav(0)
 log('新赛季开启',names[id]+' · '+seasonLabel()+' · 阵容与历史已继承');save();render()
}

