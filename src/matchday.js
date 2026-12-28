// A matchday is rolled once. The starting XI and the named bench freeze at kick-off.
function gameReady(){
 evolutionReady()
 if(!s.version4){
  s.legacyBudget=s.rosters.flat().length===320
  let ids=new Set(s.rosters.flat())
  pool.forEach((list,id)=>{for(const p of list)if(!ids.has(p.code))s.rosters[id].push(p.code)})
  s.version4=true
 }
 s.office??={room:salaryPools[s.id],talks:{},watch:[],deals:{},ledger:[],ai:{},retained:0}
 s.office.opening??=s.legacyBudget?s.cash:funds[s.id]
 for(const p of players(s.id))s.state[p.code]??={fitness:clamp(96-Math.round((p.minutes||0)/125),80,99),form:clamp(Math.round(Number(p.form||3)-3),-3,5)}
 if(!s.matchDay||s.matchDay.round!==s.r){
  makeMatchDay()
  if(s.step===2){freezeTeam();if(s.preFitness)s.matchDay.initial.forEach((c,i)=>s.matchDay.before[c]=s.preFitness[i]);halfCards()}
 }
 fitnessSetup()
 leagueStatsReady()
}
function daily(p){
 return clamp(Math.round(72+(s.mood-55)*.08+(Math.random()-.5)*44),25,99)
}
function makeMatchDay(){
 const today={}
 for(const p of players(s.id))today[p.code]=daily(p)
 s.matchDay={round:s.r,today,initial:[],bench:[],subs:[],bookings:[],before:{}}
 if(s.step<2)enforceEligibility()
}
function todayOf(p){return s.matchDay?.today?.[p.code]??72}
function unavailable(p){
 if(p.code===s.outPlayer&&s.hurt)return '伤停 '+s.hurt+' 轮'
 const d=s.discipline?.[p.code];if(d?.injury>0)return "伤停 "+d.injury+" 轮";if(d?.ban>0)return "停赛 "+d.ban+" 轮"
 if(s.transactions.some(t=>t.mode==='loan'&&t.code===p.code&&t.from===opp()))return '回避母队'
 return ''
}
function enforceEligibility(){
 const row=s.rosters[s.id]
 if(s.step>=2)return true
 for(let i=0;i<11;i++){
 let p=playerByCode(row[i]);if(!unavailable(p))continue
 let options=players(s.id).slice(11).filter(q=>!unavailable(q)&&(q.pos==='GK')===(p.pos==='GK')).sort((a,b)=>strength(b,slotRoles[i])-strength(a,slotRoles[i]))
 if(options.length){let j=row.indexOf(options[0].code);[row[i],row[j]]=[row[j],row[i]]}
 }
 return row.slice(0,11).every(c=>!unavailable(playerByCode(c)))
}
function benchCodes(){
 return s.step<2?players(s.id).slice(11).filter(p=>!unavailable(p)).slice(0,9).map(p=>p.code):s.matchDay.bench
}
function freezeTeam(){
 let d=s.matchDay;d.opponent=roundLineup(opp()).map(p=>p.code)
 d.initial=s.rosters[s.id].slice(0,11)
 d.bench=players(s.id).slice(11).filter(p=>!unavailable(p)).slice(0,9).map(p=>p.code)
 for(let p of players(s.id))d.before[p.code]=condition(p).fitness
}
function legacyHalfCards(){
 const d=s.matchDay,ours=match()[1]===s.id?0:1
 const give=(p,side)=>{if(!d.bookings.some(b=>b.code===p.code))d.bookings.push({code:p.code,side,minute:pick([8,12,16,19,23,26,31,38,41,44])})}
 if(s.clue===0)give(matchSquad(opp())[1],1-ours)
 for(let t of [s.id,opp()]){
 const side=t===s.id?ours:1-ours
 const list=matchSquad(t).slice(1,9)
 if(Math.random()<(side===ours&&s.plan===0?.79:.57))give(pick(list),side)
 if(Math.random()<.19)give(pick(list),side)
 }
 d.bookings.sort((a,b)=>a.minute-b.minute)
}
function halfCards(){if(!s.matchDay.bookings.length)rollCards(true)}
function wasOff(code){return s.matchDay.subs.some(x=>x.out===code)}
function cardIcon(code){if(s.step!==2)return "";return sentOff(code)?'<i class="redFlag" title="红牌罚下"></i>':s.matchDay.bookings.some(b=>b.code===code)?'<i class="yellowFlag" title="已领黄牌"></i>':""}
function switchAllowed(a,b){
 let row=s.rosters[s.id],x=row.indexOf(a),y=row.indexOf(b),p=playerByCode(a),q=playerByCode(b)
 if(x<0||x>=11||y<0||x===y||!p||!q||unavailable(q)||s.step>2)return false
 if(y<11)return (s.step<2||!sentOff(a)&&!sentOff(b))&&!unavailable(p)&&(p.pos==="GK")===(q.pos==="GK")
 if(s.step<2)return (p.pos==="GK")===(q.pos==="GK")
 let d=s.matchDay
 return !sentOff(a)&&d.initial.includes(a)&&d.bench.includes(b)&&d.subs.length<5&&!wasOff(b)&&(p.pos==='GK')===(q.pos==='GK')
}
function switchPlayers(a,b){
 if(!switchAllowed(a,b))return
 let row=s.rosters[s.id],x=row.indexOf(a),y=row.indexOf(b)
 if(s.step===2&&y>=11)duringHalf(a,b)
 ;[row[x],row[y]]=[row[y],row[x]];syncEnergy()
}
function duringHalf(a,b){
 s.matchDay.subs.push({out:a,in:b})
 log('中场换人',playerByCode(a).name+' 下场，'+playerByCode(b).name+' 登场 · 已换 '+s.matchDay.subs.length+'/5 人')
}
function benchTweak(a,b){
 let row=s.rosters[s.id],x=row.indexOf(a),y=row.indexOf(b)
 if(!canEdit()||x<11||y<11||!benchCodes().includes(a)||benchCodes().includes(b)||unavailable(playerByCode(b)))return
 ;[row[x],row[y]]=[row[y],row[x]]
 modal.close();render()
}
function matchLoad(report){
 const d=s.matchDay,all=[...new Set([...d.initial,...s.rosters[s.id].slice(0,11)])]
 const drops=all.map(code=>({code,amount:(d.before[code]??s.state[code].fitness)-s.state[code].fitness})).sort((a,b)=>b.amount-a.amount)
 report.load={drop:drops[0],mean:Math.round(sum(drops.map(x=>x.amount))/all.length),fit:s.preFit??affinity(s.id,s.plan)}
 report.condition=Object.fromEntries(all.map(c=>[c,d.today[c]]))
 s.preFitness=null
}
function restoreStarters(){
 const row=s.rosters[s.id]
 const initial=s.matchDay.initial;if(initial.length===11){const rest=row.filter(c=>!initial.includes(c));s.rosters[s.id]=initial.concat(rest)}
}
function dayValue(p,role=p.role){
 const v=positionStatus(p,role)
 return '<span class="dayValue '+(v>=83?'good':v<63?'bad':'')+'">状态 '+v+'</span>'
}
function squadButton(){
 const d=s.matchDay,half=s.step===2
 let cards=half?d.bookings.filter(b=>d.initial.includes(b.code)).map(b=>cardIcon(b.code)+playerByCode(b.code).name+' '+b.minute+'′').join('　'):''
 const risky=matchSquad(s.id).filter((p,i)=>positionStatus(p,slotRoles[i])<63).map(p=>p.name)
 return '<div class="dayAction"><div><b>'+(half?'中场休息 · 已换 '+d.subs.length+' / 5 人':'赛前名单 · 首发 11 人，替补 '+benchCodes().length+' 人')+'</b><small>'+(cards||(risky.length?risky.slice(0,3).join('、')+' 状态偏低':half?'中场可一次换多人，换下后不得再上场。':'调整首发不消耗换人名额。'))+'</small></div>'+btn(ico('swap',17)+(half?'中场换人':'调整首发'),'nav(5)','btn')+'</div>'
}
function swapOptions(p){
 if(owner(p.code)!==s.id||s.step>2)return ''
 const list=players(s.id),starter=list.indexOf(p)<11,half=s.step===2,d=s.matchDay
 if(unavailable(p))return '<p>'+unavailable(p)+'，本轮无法出场。</p>'
 if(half&&wasOff(p.code))return '<p>已换下，本场不能重新登场。</p>'
 if(half&&sentOff(p.code))return "<p>已被罚下，本场不能换人或换位。</p>"
 if(half&&!starter&&!d.bench.includes(p.code))return '<p>未列入本场替补名单。</p>'
 
 let dest=q=>starter?slotRoles[list.indexOf(p)]:slotRoles[list.indexOf(q)]
 let opts=list.filter(q=>starter?switchAllowed(p.code,q.code):switchAllowed(q.code,p.code)).sort((a,b)=>starter?strength(b,dest(b))-strength(a,dest(a)):strength(p,dest(b))-strength(p,dest(a)))
 const reserve=!starter&&!half&&!benchCodes().includes(p.code)
 const action=reserve?'替补名单已满，选择要移出的球员':half?'本场剩余 '+(5-d.subs.length)+' 个换人名额 · 场上换位不扣名额':starter?'选择场上换位或替补（可跨具体位置）':'选择希望出场的位置'
 function entry(q,bench){
 let fn=bench?'benchTweak('+q.code+','+p.code+')':'switchPlayers('+(starter?p.code+','+q.code:q.code+','+p.code)+');modal.close();render()'
 const onPitch=list.indexOf(q)<11,moving=starter?q:p,role=bench?q.role:dest(q)
 let overview=bench?roleZH[q.role]+' · 总评 '+q.ovr:roleDeltaHTML(moving,role)
 const swap=!bench&&starter&&onPitch
 const detail=bench?'移出替补席':swap?p.name+' → '+roleDeltaHTML(p,slotRoles[list.indexOf(q)]):starter?'替补登场':'换下 '+q.name
 return btn(playerFace(q,36)+'<span><b>'+cardIcon(q.code)+q.name+'</b>　'+fitnessText(q)+'<small>'+overview+'</small><small>'+detail+(bench||swap?'':' · '+dayValue(moving,role))+'</small></span>'+ico('swap',15),fn)
 }
 const group=(label,rows)=>rows.length?'<b>'+label+'</b>'+rows.map(q=>entry(q,false)).join(''):''
 const choices=starter?group(half?'替补登场 · 剩余 '+(5-d.subs.length)+' 个名额':'替换首发',opts.filter(q=>list.indexOf(q)>=11))+group('场上换位 · 不消耗换人名额',opts.filter(q=>list.indexOf(q)<11)):group(reserve?'或直接替换首发':action,opts)
 return '<div class="swaps">'+(reserve?'<b>'+action+'</b>'+benchCodes().map(c=>entry(playerByCode(c),true)).join(''):'')+(choices||'<small>暂无可替换人选</small>')+'</div>'
}
function reservesHTML(list){
 const d=s.matchDay,half=s.step===2
 const bench=benchCodes().filter(c=>s.rosters[s.id].indexOf(c)>=11&&!unavailable(playerByCode(c)))
 let grouped=[['替补席',bench.filter(c=>!unavailable(playerByCode(c))).map(playerByCode)],['已换下',half?list.filter(p=>wasOff(p.code)):[]],['未入选与伤停',list.slice(11).filter(p=>!bench.includes(p.code)&&(!half||!wasOff(p.code)))]]
 if(s.step>2)grouped=[['其余球员',list.slice(11)]]
 return grouped.filter(([,ps])=>ps.length).map(([title,ps])=>'<section class="box reserves"><h3>'+title+' · '+ps.length+'</h3><div>'+ps.map(p=>btn(playerFace(p,45)+'<span>'+cardIcon(p.code)+p.name+'<small>'+roleZH[p.role]+' · '+(unavailable(p)||fitnessText(p)+' · '+dayValue(p))+'</small></span><b>'+p.ovr+'</b>'+ico('right',15),'showPlayer('+p.code+')','reserve')).join('')+'</div></section>').join('')
}
function subsInfo(){
 const d=s.matchDay
 return '<div class="dayAction"><div><b>'+(s.step===2?'中场换人 · 已用 '+d.subs.length+' / 5 人':s.step<2?'赛前调整 · '+benchCodes().length+' / 9 名替补':'本轮已结束')+'</b><small>'+(s.step===2?'点场上球员可互换位置或选择替补；换位不占名额，红牌罚下者不能换人，换下者不能再上场。':s.step<2?'点击球员可跨位置轮换首发或互换位置，不扣换人名额。换位后总评会随位置调整。':'下一轮赛前可调整阵容。')+'</small></div></div>'
}
