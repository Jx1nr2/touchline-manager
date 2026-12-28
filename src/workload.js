// Fitness is an in-game reserve, not a measured percentage of physical capacity.
// Every player has one persistent record; a transfer never erases the current workload.
function startFitness(p,fresh=false){
 const mins=p.minutes??((p.starts||0)*78+Math.max(0,(p.appearances||0)-(p.starts||0))*20)
 const load=fresh?0:Math.min(1,mins/1380)
 return clamp(Math.round(98-load*(p.pos==='GK'?3:8)-Math.max(0,p.age-30)*.32+(p.skills[5]-75)*.08),82,100)
}
function fitnessSetup(fresh=false){
 const migrate=!s.fitnessVersion
 for(const raw of allPros){
  const p=playerByCode(raw.code),c=s.state[p.code]??={fitness:startFitness(p,fresh),form:0}
  if(fresh||!Number.isFinite(c.fitness))Object.assign(c,{fitness:startFitness(p,fresh),form:0})
  if(migrate&&s.step===0&&!Object.keys(s.reports).length&&!s.season)c.fitness=startFitness(p)
 }
 if(migrate&&s.step===2&&s.matchDay?.initial.length===11){
  const d=s.matchDay
  d.initial.forEach((code,i)=>{s.state[code].fitness=d.before[code]??s.preFitness?.[i]??s.state[code].fitness})
  d.opponent??=roundLineup(opp()).map(p=>p.code)
  drainSquad(true,0,0,s.plan)
 }
 s.fitnessVersion=1
 syncEnergy()
}
function matchAverage(){
 const list=matchSquad(s.id).filter(p=>p.pos!=='GK'&&(s.step!==2||!sentOff(p.code)))
 return Math.round(sum(list.map(p=>condition(p).fitness))/Math.max(1,list.length))
}
function syncEnergy(){s.energy=matchAverage()}
function teamRest(delta){
 for(const p of players(s.id)){const c=s.state[p.code];c.fitness=clamp(c.fitness+delta,3,100)}
 syncEnergy()
}
function workload(p,role,style,minutes,second=false){
 if(minutes<=0)return 0
 const baseLoad={GK:8,CB:23,LB:29,RB:29,DM:28,CM:30,AM:28,LW:29,RW:29,ST:26}[role]||27
 const intensity=role==='GK'?1:style===0?1.18:style===2?(['CB','DM'].includes(role)?1.02:.93):1
 const age=clamp((p.age-28)*.008,-.025,.095)
 const endurance=clamp((p.skills[5]-75)*.0035,-.055,.07)
 const stretch=role==='GK'?0:(100-positionFamiliarity(p,role))*.0015
 const rhythm=second?.94:1
 const fatigue=condition(p).fitness<55?.94:1
 return Math.max(1,Math.round(baseLoad*intensity*(1+age-endurance+stretch)*rhythm*fatigue*minutes/45))
}
function spendFitness(p,role,style,minutes,second=false){
 const c=s.state[p.code]
 c.fitness=clamp(c.fitness-workload(p,role,style,minutes,second),3,100)
}
function playCost(first,i){
 const style=first?i:[0,s.plan,2][i]
 const list=matchSquad(s.id).filter(p=>p.pos!=='GK'&&(first||!sentOff(p.code)))
 return Math.round(sum(list.map(p=>Math.min(condition(p).fitness-3,workload(p,selectedRole(p),style,45,!first))))/Math.max(1,list.length))
}
function drainSquad(first,i,cost,style){
 const d=s.matchDay
 for(const id of [s.id,opp()]){
  const xi=first&&id===s.id?d.initial.map(playerByCode):currentLineup(id)
  xi.forEach((p,idx)=>{
   const red=d.bookings.find(b=>b.red&&b.code===p.code)
   const mins=clamp((red?.minute??90)-(first?0:45),0,45)
   spendFitness(p,slotRoles[idx],id===s.id?style:trainingBase[id],mins,!first)
  })
 }
 syncEnergy()
}
function gameDate(date){return Date.UTC(date>700?2026:2027,Math.floor(date/100)-1,date%100)}
function restDays(id,r){
 const date=n=>week(n).find(m=>m[1]===id||m[2]===id)?.[0]
 return clamp(Math.round((gameDate(date(r+1))-gameDate(date(r)))/86400000)||3,1,21)
}
function recoverFitness(p,days){
 const c=s.state[p.code],age=clamp((p.age-27)*.009,-.045,.1)
 const recovery=(1-Math.exp(-days*.44))*(1-age*.6)
 const cap=clamp(Math.round(98-Math.max(0,p.age-31)*.3),94,98)
 c.fitness=clamp(c.fitness+Math.max(0,Math.round((cap-c.fitness)*recovery)),3,100)
}
function recoverLeague(round){
 const days=s.teams.map(t=>restDays(t.id,round))
 const local=new Set()
 s.rosters.forEach((row,id)=>row.forEach(c=>{recoverFitness(playerByCode(c),days[id]);local.add(c)}))
 for(const p of foreignPlayers)if(!local.has(p.code))recoverFitness(playerByCode(p.code),days[s.id])
 syncEnergy()
}
function fitnessText(p){
 const v=condition(p).fitness
 return '<span class="fitnessNum '+(v<45?'tired':v<65?'low':'')+'">体力 '+v+'</span>'
}
