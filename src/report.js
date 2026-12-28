// Persist the events and player codes at full time. Viewing a report never rerolls it.
function buildReport(){
 const [,home,away]=match(), ids=[home,away], ours=home===s.id?0:1
 const day=s.matchDay||{}
 const finalXI=ids.map(id=>currentLineup(id))
 const initialXI=finalXI.slice()
 if(day.initial?.length===11)initialXI[ours]=day.initial.map(playerByCode)
 const lineup=(side,minute)=>(minute<=45?initialXI:finalXI)[side].filter(p=>!sentOff(p.code,minute))
 const subs=(day.subs||[]).map(swap=>({out:swap.out,in:swap.in}))
 const bookings=[]
 const score=[...s.score],half=[...s.half],xg=s.chance.map(x=>+x.toFixed(2))
 const plan=s.plan, adjust=s.adjust, events=[]
 const roll=(lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1))
 const secondPlan=[0,plan,2][adjust]
 function selectPlayer(side,weights,minute,attribute,exclude=[]){
  const pos=p=>rolePosition(matchRole(ids[side],p,minute));const pool=lineup(side,minute).filter(p=>!exclude.includes(p.code)&&weights[pos(p)])
  const chances=pool.map(p=>{
   const adaptation=side===ours?(tacticAffinity(p,minute<=45?plan:secondPlan)-75)/65:0
   return weights[pos(p)]*Math.exp((p.skills[attribute]-78)/26+(strength(p,matchRole(ids[side],p,minute))-78)/33+adaptation)
  })
  let cursor=Math.random()*sum(chances)
  return pool.find((p,i)=>(cursor-=chances[i])<0)||pool[0]
 }
 const shotWeights={DF:1,MF:4,FW:10}, passWeights={DF:3,MF:8,FW:5}
 function shot(minute,side,kind,text){
  const weights=/头球/.test(text)?{DF:4,MF:3,FW:7}:/任意球|远射/.test(text)?{DF:1,MF:6,FW:5}:shotWeights
  const attribute=/头球/.test(text)?5:/反击/.test(text)?0:1
  const actor=(selectPlayer(side,weights,minute,attribute)||lineup(side,minute)[0]).code
  const e={minute,side,kind,text,actor}
  if(kind==='save')e.keeper=lineup(1-side,minute).find(p=>p.pos==='GK')?.code
  if(kind==='goal'&&!/点球|任意球|补射/.test(text)&&(!/远射/.test(text)||Math.random()<.45)){
   const helper=selectPlayer(side,passWeights,minute,2,[actor])
   if(helper)e.assist=helper.code
  }
  events.push(e)
 }
 // Keep the exact score and the highlights shown during half time.
 const budgets=[half.slice(),score.map((n,i)=>n-half[i])]
 for(const [minute,caption] of s.scenes){
  const side=caption.startsWith(names[home]+' · ')?0:1
  const text=caption.split(' · ').slice(1).join(' · '),left=budgets[+(minute>45)]
  if(/黄牌|红牌|换人/.test(text))continue
  let kind=/扑出/.test(text)?'save':/越位|无效/.test(text)?'offside':/横梁|立柱|擦柱|偏出/.test(text)?'miss':'goal'
  if(kind==='goal'){
   if(left[side]<1)continue
   left[side]--
  }
  shot(minute,side,kind,text)
 }
 function nextMinute(period){
  const slots=Array.from({length:43},(_,i)=>2+45*period+i)
  for(const gap of [4,2,1]){
   const available=slots.filter(m=>events.every(e=>Math.abs(m-e.minute)>=gap))
   if(available.length)return pick(available)
  }
  return pick(slots)
 }
 for(let period=0;period<2;period++){
  for(let side=0;side<2;side++){
   for(let i=0;i<budgets[period][side];i++)shot(nextMinute(period),side,'goal','禁区内推射破门')
  }
 }
 // The first-half decisions and cards already shown in the dugout are authoritative.
 function book({code,minute,side}){
  const source=day.bookings.find(b=>b.code===code&&b.minute===minute);if(!source)return;
  bookings.push({...source})
  const text=source.red?(source.second?'两黄变一红，被罚下':'直接红牌，被罚下'):'领到黄牌'
  events.push({minute,side,actor:code,kind:source.red?'red':'card',text})
 }
 for(const b of day.bookings||[])book(b)
 bookings.sort((a,b)=>a.minute-b.minute)
 const misses=['近角抽射击中立柱','冲顶稍稍高出横梁','小角度推射滑门而过','禁区外凌空抽射偏出']
 const saves=['单刀被门将封堵','头球被门将托出横梁','低射被门将倒地扑出','弧线球被门将飞身化解']
 for(let period=0;period<2;period++){
  const count=events.filter(e=>+(e.minute>45)===period).length
  const additional=clamp(4-count,0,3)
  for(let i=0;i<additional;i++){
   const side=Math.random()<(s.chance[0]+.5)/(sum(s.chance)+1)?0:1
   const save=i===0||Math.random()<.32,list=save?saves:misses
   shot(nextMinute(period),side,save?'save':'miss',list.splice(roll(0,list.length-1),1)[0]||(save?'门前抢射被扑出':'推射偏出远角'))
  }
 }
 for(const sub of subs)events.push({minute:46,side:ours,kind:'sub',actor:sub.in,out:sub.out,text:'中场换人'})
 events.sort((a,b)=>a.minute-b.minute||Number(b.kind==='sub')-Number(a.kind==='sub'))
 const running=[0,0]
 for(const e of events)if(e.kind==='goal'){
  running[e.side]++
  e.score=running.slice()
 }
 // Include routine saves in the statistics, assigning each to the keeper on the pitch.
 const saveLog=events.filter(e=>e.kind==='save').map(e=>({minute:e.minute,code:e.keeper,side:1-e.side}))
 for(let side=0;side<2;side++){
  const routine=Math.round(xg[1-side]*1.25)+roll(0,2)
  for(let i=0;i<routine;i++){
   const available=Array.from({length:90},(_,i)=>i+1).filter(m=>!events.some(e=>e.minute===m)&&!saveLog.some(v=>v.minute===m))
   const minute=pick(available)||roll(1,90)
   saveLog.push({minute,side,code:lineup(side,minute).find(p=>p.pos==='GK')?.code})
  }
 }
 saveLog.sort((a,b)=>a.minute-b.minute)
 const control=clamp(50+[2,9,-9][plan]+[1,0,-3][adjust]+roll(-6,6)
  +Math.round((base[s.id]-base[ids[1-ours]])*.32),25,75)
 const stats=score.map((goals,side)=>{
  const own=events.filter(e=>e.side===side)
  const onTarget=goals+saveLog.filter(v=>v.side!==side).length
  const shots=Math.max(onTarget+own.filter(e=>e.kind==='miss').length,Math.round(4+xg[side]*5.4)+roll(-2,3))
  const possession=side===ours?control:100-control
  const passing=clamp(Math.round(82+(possession-50)*.38)+roll(-4,4),62,95)
  const cards=bookings.filter(b=>b.side===side&&(!b.red||b.second)).length,reds=bookings.filter(b=>b.side===side&&b.red).length
  return {possession,xg:xg[side],shots,onTarget,passing,corners:roll(1,4)+Math.floor(shots/5),fouls:roll(6,14)+cards,cards,reds}
 })
 for(let i=0;i<2;i++)stats[i].saves=stats[1-i].onTarget-score[1-i]
 const ratings=ids.flatMap((_,side)=>{
  const first=new Set(initialXI[side].map(p=>p.code)),last=new Set(finalXI[side].map(p=>p.code))
  return [...new Set([...first,...last])].map(code=>{
  const p=playerByCode(code),started=first.has(code),finished=last.has(code)
  const red=bookings.find(b=>b.code===code&&b.red);const minutes=red?Math.max(1,red.minute-(started?0:45)):45*(Number(started)+Number(finished))
  const goals=events.filter(e=>e.kind==='goal'&&e.actor===p.code).length
  const assists=events.filter(e=>e.assist===p.code).length
  const saves=saveLog.filter(v=>v.code===code).length,cards=bookings.filter(b=>b.code===code).length
  const whilePlaying=i=>events.filter(e=>e.kind==="goal"&&e.side===i&&(started?e.minute<=45||finished:e.minute>45)&&(!red||e.minute<red.minute)).length
  const against=whilePlaying(1-side),result=Math.sign(whilePlaying(side)-against)
  const defensiveMinutes=(started&&["DF","GK"].includes(rolePosition(matchRole(ids[side],p,45)))?Math.min(45,minutes):0)+(finished&&minutes>45&&["DF","GK"].includes(rolePosition(matchRole(ids[side],p,90)))?minutes-45:!started&&finished&&["DF","GK"].includes(rolePosition(matchRole(ids[side],p,90)))?minutes:0)
  const defense=against===0?.75*defensiveMinutes/90:-.22*against*defensiveMinutes/Math.max(1,minutes)
  const byRole={}
  const firstMinutes=started?Math.min(45,minutes):0,secondMinutes=Math.max(0,minutes-firstMinutes)
  if(firstMinutes){const role=matchRole(ids[side],p,45);byRole[role]=(byRole[role]||0)+firstMinutes}
  if(secondMinutes){const role=matchRole(ids[side],p,90);byRole[role]=(byRole[role]||0)+secondMinutes}
  const positions=Object.entries(byRole).map(([role,minutes])=>({role,minutes,familiarity:positionFamiliarity(p,role),ovr:positionRating(p,role),status:positionStatus(p,role)}))
  const posPenalty=sum(positions.map(x=>(100-x.familiarity)*x.minutes))/Math.max(1,minutes)*.018
  const matchFit=side===ours?((started?tacticAffinity(p,plan,matchRole(ids[side],p,45))-75:0)+(finished?tacticAffinity(p,secondPlan,matchRole(ids[side],p,90))-75:0))*.009:0
  const value=6.35+goals*1.18+assists*.76+saves*.23+defense+.32*result-cards*.18
   +matchFit-posPenalty+roll(-3,3)*.1
  return {code,side,goals,assists,saves,cards,red:!!red,started,minutes,positions,rating:Math.round(clamp(value,3,10)*10)/10}
  })
 })
 ratings.sort((a,b)=>b.rating-a.rating||b.goals-a.goals||b.assists-a.assists)
 return {ids,score,half,plan,adjust,stats,events,ratings,bookings,subs,saveLog,pts:me().pts,place:rank(),before:s.positions.at(-2)}
}

function reportPage(round){
 const index=viewedFixture??s.games.indexOf(match(round))
 const r=reportFor(index), live=s.step===3&&s.r===round
 const neutral=r?.simulated||r?.historical
 const proceed=viewedFixture!==null?btn('返回赛程'+ico('calendar'),'backToFixtures()','primary rpt-action'):btn((live?'处理赛后事件':'返回主帅中心')+ico('arrow'),'resumeCareer()','primary rpt-action')
 if(!r)return '<section class="box page"><h2>本场暂无详细战报</h2><p>可以在赛程中查看本轮比分。</p>'+proceed+'</section>'
 const {ids,score,half,plan,adjust,events,ratings}=r
 const us=neutral?0:ids.indexOf(s.id),them=1-us,delta=score[us]-score[them]
 const goals=events.filter(e=>e.kind==='goal')
 const sideClass=i=>i===us?'rpt-us':'rpt-them'
 const name=code=>matchPlayer(code)?.name||'球员'
 const profile=(code,content,cls='')=>'<button data-player="'+Number(code)+'" onclick="showMatchPlayer(+this.dataset.player)" class="rpt-person '+cls+'" title="查看球员资料">'+content+'</button>'
 const face=(code,n)=>matchPlayer(code)?playerFace(matchPlayer(code),n):''
 const archive=neutral?archiveSummary(r,profile,name):null
 const stats=archive?.stats||r.stats
 const heading='<div class="rpt-toolbar"><div><h2>赛后战报</h2><span>英超 · 第 '+round+' 轮</span></div>'+proceed+'</div>'
 const teamPanel=i=>'<div class="rpt-team">'+badge(ids[i],83)+'<strong>'+names[ids[i]]+'</strong></div>'
 const ground='<div class="rpt-ground">'+ico('pin',15)+grounds[ids[0]]+'　·　'+dateStr(s.games[index][0])+'</div>'
 const board='<div class="rpt-scoreboard">'+teamPanel(0)+'<div class="rpt-score"><small>全场结束</small><div>'+score[0]+'<span>:</span>'+score[1]+'</div><small>'+(half?'半场　'+half.join(' : '):'历史赛果')+'</small></div>'+teamPanel(1)+'</div>'
 const movement=r.before-r.place
 const result=neutral?'<div class="rpt-result arc-result">'+(r.historical?'FPL 逐场记录 · 评分及全场最佳由游戏评定':r.estimated?'旧档补算 · 保留原比分，球员明细为估算':'模拟战报 · '+(delta===0?'双方战平':names[ids[delta>0?0:1]]+' 取胜'))+'</div>':'<div class="rpt-result"><b>'+names[s.id]+' '+(delta>0?'胜':delta===0?'平':'负')+'</b><span>总分 '+r.pts+' <strong>（+'+(delta>0?3:delta===0?1:0)+'）</strong></span><span>第 '+r.place+' 名'+(movement?' <strong class="'+(movement>0?'good':'bad')+'">'+(movement>0?'↑':'↓')+Math.abs(movement)+'</strong>':'')+'</span></div>'
 const pitch=typeof stadiums!=='undefined'&&stadiums[ids[0]]?' style="--rpt-pitch:url('+stadiums[ids[0]]+')"':''
 const banner='<section class="box rpt-banner"'+pitch+'>'+ground+board+result+'</section>'
 const mvp=ratings[0],best=matchPlayer(mvp.code)
 const line=mvp.saves?mvp.saves+' 次扑救'+(!score[1-mvp.side]&&(mvp.minutes??90)===90?' · 零封':''):mvp.goals||mvp.assists?mvp.goals+' 球 · '+mvp.assists+' 助攻':({GK:'门将',DF:'后卫',MF:'中场',FW:'前锋'})[best?.pos]
 const star='<svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="m10 0 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg>'
 const potm='<section class="box rpt-mvp">'+profile(mvp.code,'<span class="rpt-starface">'+face(mvp.code,112)+'</span><span class="rpt-startext"><span>'+star+'全场最佳</span><b>'+name(mvp.code)+'</b><small>'+names[ids[mvp.side]]+' · '+line+'</small></span><strong>'+mvp.rating.toFixed(1)+'</strong>'+ico('right',16))+'</section>'
 const metrics=neutral?[['goals','进球'],['assists','助攻'],['saves','扑救'],['subs','替补登场'],['cards','黄牌'],['reds','红牌']]:[['possession','控球率','%'],['xg','预期进球'],['shots','射门'],['onTarget','射正'],['saves','扑救'],['passing','传球成功率','%'],['corners','角球'],['fouls','犯规'],['cards','黄牌'],['reds','红牌']]
 const statsPanel='<section class="box rpt-block rpt-stats"><div class="heading"><h3>'+ico('table')+'技术统计</h3><small>全场</small></div><div class="rpt-teamrow">'+ids.map((id,i)=>'<span class="'+sideClass(i)+'">'+badge(id,22)+names[id]+'</span>').join('')+'</div>'+metrics.map(([k,label,unit=''])=>{
  const a=stats[0][k]??0,b=stats[1][k]??0,total=a+b
  const num=n=>(k==='xg'?n.toFixed(2):n)+unit
  const bar=(n,i)=>'<i class="'+sideClass(i)+'" style="width:'+(total?n/total*100:0)+'%"></i>'
  return '<div class="rpt-metric"><div><b>'+num(a)+'</b>'+label+'<b>'+num(b)+'</b></div><div class="rpt-track">'+bar(a,0)+bar(b,1)+'</div></div>'
 }).join('')+'</section>'
 const caution='<span class="rpt-caution" role="img" aria-label="黄牌" title="黄牌"></span>'
 function eventRow(e){
  if(e.kind==='sub')return '<div class="rpt-event rpt-sub"><time>'+e.minute+'′</time>'+profile(e.actor,face(e.actor,42),'rpt-avatar')+'<div><div class="rpt-who"><b class="good">↑ 换上</b>'+profile(e.actor,name(e.actor))+'</div><small><b class="bad">↓ 换下</b>'+profile(e.out,name(e.out))+'</small></div>'+badge(ids[e.side],22)+'</div>'
  const assist=e.assist==null?'':'<small>助攻　'+profile(e.assist,face(e.assist,22)+name(e.assist))+'</small>'
  const marker=e.score?'<b class="rpt-tally">'+e.score.join(' : ')+'</b>':e.kind==='red'?'<span class="redFlag" title="红牌"></span>':e.kind==='card'?caution:''
  const keeper=e.keeper==null?'':'<small>扑救　'+profile(e.keeper,face(e.keeper,22)+name(e.keeper))+'</small>'
  return '<div class="rpt-event rpt-'+e.kind+'"><time>'+e.minute+'′</time>'+profile(e.actor,face(e.actor,42),'rpt-avatar')+'<div><div class="rpt-who">'+badge(ids[e.side],18)+profile(e.actor,name(e.actor))+'</div><span>'+e.text+'</span>'+assist+keeper+'</div>'+marker+'</div>'
 }
 const halfLabel=!half?'':'<div class="rpt-halftime"><span>半场　'+half.join(' : ')+'</span></div>'
 const filter=goals.length?'<button class="rpt-filter" aria-pressed="false" onclick="const on=this.closest(\'.rpt-feed\').classList.toggle(\'rpt-goals\');this.setAttribute(\'aria-pressed\',on);this.textContent=on?\'全部事件\':\'只看进球\'">只看进球</button>':''
 const timeline='<section class="box rpt-block rpt-feed'+(events.length>10?' rpt-dense':'')+'"><div class="heading"><h3>'+ico('flag')+'比赛进程</h3>'+filter+'</div>'+events.filter(e=>e.minute<=45).map(eventRow).join('')+halfLabel+events.filter(e=>e.minute>45).map(eventRow).join('')+'</section>'
 function managedReview(){
 const second=score.map((n,i)=>n-half[i]),swing=second[us]-second[them]
 let commentary='下半场'+(sum(second)===0?'双方均未破门。':names[s.id]+'打进 '+second[us]+' 球，丢 '+second[them]+' 球。')
 if(adjust===0&&second[us])commentary='加强进攻后，'+names[s.id]+'在下半场打进 '+second[us]+' 球。'
 if(adjust===2&&!second[them])commentary='收紧防线后，'+names[s.id]+'下半场没有丢球。'
 if(adjust===1&&swing>0)commentary='中场调整后，'+names[s.id]+'在下半场净胜 '+swing+' 球。'
 if(delta!==0){
  const winner=delta>0?us:them
  const winnerGoal=goals.filter(e=>e.side===winner&&e.score[winner]===e.score[1-winner]+1).at(-1)
  if(winnerGoal)commentary+='第 '+winnerGoal.minute+' 分钟，'+name(winnerGoal.actor)+'为'+names[ids[winner]]+'取得领先，此后比分再未被追平。'
 }else if(goals.length){
  const leveler=goals.at(-1)
  commentary+='第 '+leveler.minute+' 分钟，'+name(leveler.actor)+'为'+names[ids[leveler.side]]+'扳平比分。'
 }else commentary+='两队合计 '+(stats[0].onTarget+stats[1].onTarget)+' 次射正，全部被门将化解。'
 if(r.load)commentary+=' 开场战术适配度 '+r.load.fit+'，出场球员平均消耗 '+r.load.mean+' 点体能。'+name(r.load.drop.code)+'消耗最多，共 '+r.load.drop.amount+' 点。'
 return '<section class="box rpt-block rpt-review"><h3>'+ico('event')+'战术复盘</h3><div>'+plans[plan][0]+ico('arrow',17)+changes[adjust][0]+'</div><p>'+commentary+'</p></section>'
 }
 const tactics=neutral?'':managedReview()
 const other='<section class="box rpt-block rpt-others"><h3>'+ico('calendar')+'同轮其他赛果</h3><div>'+week(round).filter(m=>m[1]!==ids[0]&&m.length===5).map(m=>{const [,a,b,x,y]=m;return '<div><button onclick="fixtureReport('+s.games.indexOf(m)+')"><span>'+names[a]+badge(a,20)+'</span><b>'+x+' : '+y+'</b><span>'+badge(b,20)+names[b]+'</span></button></div>'}).join('')+'</div></section>'
 function gradeRow(p){
  const role=p.started===false?'替补':'首发'
  const duration=role+' · '+(p.minutes??90)+' 分钟'+(p.positions?.length?' · '+p.positions.map(x=>roleZH[x.role]+' '+x.minutes+'′').join(' / '):p.role?' · '+roleZH[p.role]:'')
  const figures=[p.own&&p.own+' 乌龙',p.goals&&p.goals+' 球',p.assists&&p.assists+' 助攻',p.saves&&p.saves+' 扑救'].filter(Boolean).join(' · ')
  const yellows=p.yellow??(r.bookings||[]).filter(b=>b.code===p.code&&(!b.red||b.second)).length
  const cards=caution.repeat(clamp(yellows,0,2))+(p.red?'<span class="redFlag" title="红牌"></span>':'')
  return profile(p.code,face(p.code,38)+'<span>'+name(p.code)+'<small>'+duration+'</small></span><small>'+cards+figures+'</small><b>'+p.rating.toFixed(1)+'</b>'+ico('right',14))
 }
 const grades='<details class="box rpt-grades"'+(neutral?' open':'')+'><summary>出场球员评分<span>点击球员查看档案</span></summary><div>'+ids.map((id,i)=>'<div><h3>'+badge(id,23)+names[id]+'</h3>'+ratings.filter(p=>p.side===i).map(gradeRow).join('')+'</div>').join('')+'</div></details>'
 return '<div class="rpt-page">'+heading+banner+'<div class="rpt-grid"><div class="rpt-sidebar">'+potm+statsPanel+tactics+'</div><div class="arc-flow">'+(archive?.card||'')+(r.historical?'':timeline)+'</div></div>'+grades+other+'<div class="lb-shortcuts">'+boardLinks()+'</div><div class="rpt-toolbar"><small>'+(r.historical?'出场数据来自 FPL，评分和全场最佳为游戏估算。':'比赛事件、技术统计和评分均为模拟结果。')+'</small>'+proceed+'</div></div>'
}

