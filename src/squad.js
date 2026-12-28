// Player attributes are scouting estimates calibrated against the first 16 league rounds.
const roleZH={GK:'门将',LB:'左后卫',CB:'中后卫',RB:'右后卫',DM:'后腰',CM:'中前卫',AM:'前腰',LW:'左边锋',RW:'右边锋',ST:'中锋',CF:'前锋'}
const posZH={GK:'门将',DF:'后卫',MF:'中场',FW:'前锋'}
const attrNames=['速度','射门','传球','盘带','防守','身体'],keeperNames=['扑救','手型','开球','反应','速度','站位']
const roles={
 GK:[2,0,-4,3,-32,0],LB:[6,-19,-3,0,-1,-2],RB:[6,-19,-3,0,-1,-2],CB:[-10,-37,-13,-18,4,5],
 DM:[-5,-13,0,-3,2,1],CM:[-4,-6,3,0,-7,-4],AM:[-2,-3,4,4,-28,-13],
 LW:[7,-3,-3,4,-42,-12],RW:[7,-3,-3,4,-42,-12],ST:[2,4,-13,-4,-47,1]}
const clockAge=birth=>{let b=String(birth);return b.includes('-')?2026-Number(b.slice(0,4))-(b.slice(5)>'12-25'):null}
function asPlayer(raw,club,slot){
 const {code,position}=raw
 const role=nativeRole(raw)
 const {ovr,skills,fit}=assess({...raw,role})
 const fee=clamp(Math.round(5+Math.pow((ovr-61)*.194,2)*2.05+Math.max(0,raw.cost*10-78)*.35),5,110)
 return {...raw,rosterRole:raw.role,role,skills,name:raw.zh,pos:rolePosition(role),club,slot,fit,ovr,fee,age:raw.age,photo:photos[code]}
}
const pool=roster.map((list,i)=>list.map((p,k)=>asPlayer(p,i,k)))
const idMap=new Map(pool.flat().map(x=>[x.code,x]))
const playerByCode=code=>careerPlayer(idMap.get(+code))
const players=id=>(s?.rosters?.[id]||pool[id].map(x=>x.code)).map(playerByCode)
const matchSquad=id=>players(id).slice(0,11)
const condition=p=>s?.state?.[p.code]||{fitness:93,form:0}
const canEdit=()=>s.step<2
function setupSquad(){
 if(s.rosters){s.practice??=[0,0,0];gameReady();return}
 s.practice=[0,0,0];s.rosters=pool.map(t=>t.map(p=>p.code));s.reports={};s.state={};s.transactions=[];s.outPlayer=null;s.adjust=null
 for(let p of players(s.id))s.state[p.code]={fitness:clamp(96-Math.round(p.minutes/125),80,99),form:clamp(Math.round(Number(p.form)-3),-3,5)}
 gameReady()
}
function strength(p,role=p.role){
 let c=condition(p)
 return clamp(positionRating(p,role)+c.form+(c.fitness-90)*.115-Math.max(0,50-c.fitness)*.14+(positionStatus(p,role)-72)*.18,1,99)
}
function tacticAffinity(p,plan,role=p.role){
 const [pace,shot,pass,dribble,def,physical]=p.skills
 let metrics=p.pos==='GK'?[physical,pass,dribble]:
 [pace*.38+physical*.33+dribble*.17+Math.max(shot,def)*.12,pass*.55+dribble*.3+physical*.15,(p.pos==='DF'||p.role==='DM'?def*.50+physical*.29+pace*.21:pace*.43+Math.max(pass,shot)*.37+physical*.2)]
 return clamp(Math.round(72+(metrics[plan]-p.ovr)*.84+(p.fit===plan?16:0)+(condition(p).fitness-82)*.17+condition(p).form-(100-positionFamiliarity(p,role))*.18),25,99)
}
// Initial familiarity is a game assumption. It gradually shifts with repeated use.
const trainingBase=[1,1,0,0,0,2,1,0,2,1,0,0,2,2,2,2,1,2,0,2]
function affinity(id,k){
 const xi=matchSquad(id)
 const training=(trainingBase[id]===k?7:0)+(id===s.id?s.practice[k]:0)
 return clamp(Math.round(sum(xi.map((p,i)=>tacticAffinity(p,k,slotRoles[i])))/11+training),25,99)
}
const teamOvr=id=>Math.round(sum(matchSquad(id).map((p,i)=>positionRating(p,slotRoles[i])))/11)
const styleHint=id=>[0,1,2].sort((a,b)=>affinity(id,b)-affinity(id,a))[0]
function battleEffect(first,i){
 const strategy=first?i:[0,s.plan,2][i]
 function one(player){
 const role=matchRole(s.id,player,first?45:90);const readiness=(strength(player,role)-player.ovr)*.014
 let fit=(tacticAffinity(player,strategy,role)-74)*.009
 if(!first)fit=fit*.72+(tacticAffinity(player,s.plan,role)-74)*.0025
 return readiness+fit
 }
 const team=activeSquad(s.id,first?45:90)
 let perf=sum(team.map(one))/11
 
 const prep=(trainingBase[s.id]===strategy?7:0)+s.practice[strategy]
 perf+=prep*.007
 // An aggressive press can disrupt a passing side, while a deep block can invite a sustained siege.
 const rival=trainingBase[opp()]
 if(strategy!==rival)perf+=((strategy+1)%3===rival?.032:-.023)
 let baseline=sum(pool[s.id].slice(0,11).map(p=>p.ovr))/11
 perf+=(teamOvr(s.id)-baseline)*.015
 return {att:clamp(perf*1.32,-.25,.24),def:clamp(perf*1.12,-.22,.19),style:strategy}
}
function settleSquad(delta,rest,injury){
 let team=players(s.id)
 s.practice=s.practice.map((v,k)=>clamp(v+(s.plan===k?2:-1),0,7))
 for(let [n,p] of team.entries()){
 let c=s.state[p.code]
 const mins=s.reports[s.r]?.ratings.find(r=>r.code===p.code)?.minutes||0
 if(mins>0){
 const rating=s.reports[s.r]?.ratings.find(r=>r.code===p.code)?.rating??6.5
 const signal=clamp((rating-6.5)*1.2,-2.5,2.5)*Math.min(1,mins/60)
 c.form=clamp(Math.round(c.form*.72+signal),-6,6)
 }else c.form=Math.trunc(c.form*.75)

 }
 restoreStarters();syncEnergy()
 if(!s.hurt)s.outPlayer=null
 if(injury&&s.hurt)injure()
}
function injure(){
 let team=players(s.id)
 let choices=team.slice(1,11).filter(p=>team.slice(11).some(b=>b.pos!=='GK'&&!unavailable(b)))
 if(!choices.some(p=>!unavailable(p))){s.hurt=0;return}
 let hurt=pick(choices.filter(p=>!unavailable(p)).sort((a,b)=>condition(a).fitness-condition(b).fitness).slice(0,5))
 let role=slotRoles[team.indexOf(hurt)];let rep=team.slice(11).filter(b=>b.pos!=='GK'&&!unavailable(b)).sort((a,b)=>strength(b,role)-strength(a,role))[0]
 let ids=s.rosters[s.id],x=ids.indexOf(hurt.code),y=ids.indexOf(rep.code)
 ;[ids[x],ids[y]]=[ids[y],ids[x]];s.outPlayer=hurt.code;discipline(hurt.code).injury=s.hurt
 log('伤停调整',hurt.name+' 伤缺 '+s.hurt+' 轮，'+rep.name+' 进入首发。')
}
function autoPick(){
 if(!canEdit())return
 enforceEligibility()
 const row=s.rosters[s.id],xi=chooseSlots(players(s.id).filter(p=>!unavailable(p)),row.slice(0,11),true);if(xi.every(Boolean)){const ids=xi.map(p=>p.code);s.rosters[s.id]=ids.concat(row.filter(c=>!ids.includes(c)))}
 render()
}
function owner(code){const id=s.rosters.findIndex(list=>list.includes(code));return id<0?playerByCode(code)?.club:id}
function movePlayer(code,from,to){
 const row=s.rosters[from],slot=row.indexOf(code),p=playerByCode(code)
 if(slot<0)return false
 if(slot<11){
 let replacement=row.slice(11).filter(x=>(playerByCode(x).pos==="GK")===(slot===0)&&(from!==s.id||!unavailable(playerByCode(x)))).sort((a,b)=>positionRating(playerByCode(b),slotRoles[slot])-positionRating(playerByCode(a),slotRoles[slot]))[0]
 if(!replacement)return false
 row[slot]=replacement;row[row.indexOf(replacement,11)]=code
 }
 row.splice(row.indexOf(code),1)
 s.rosters[to].push(code)
 return true
}
function aiWindow(){
 const outsiders=s.teams.map(t=>t.id).filter(id=>id!==s.id)
 for(let k=0;k<4;k++){
 let to=outsiders.splice(Math.floor(Math.random()*outsiders.length),1)[0]
 let remaining=funds[to]-(s.office.ai[to]||0)
 let shortlist=(k%2===0?pool.flat():foreignPlayers).map(p=>playerByCode(p.code))
 let deals=shortlist.filter(p=>owner(p.code)!==s.id&&owner(p.code)!==to&&(owner(p.code)>=28||s.rosters[owner(p.code)].indexOf(p.code)>=11)&&!isLoan(p.code)&&activeTerms(p).value<=remaining).map(p=>[p,potential(p,"buy",owner(p.code),to)]).filter(([p,q])=>!q.hard&&q.desire>=35&&q.release>=36&&q.ask<=remaining)
 if(!deals.length)continue
 const need=p=>p.ovr-Math.min(...matchSquad(to).filter(v=>v.pos===p.pos).map(v=>v.ovr),92)
 let [target,q]=pick(deals.sort(([a],[b])=>need(b)-need(a)).slice(0,8)),from=owner(target.code)
 if(from>=28)s.rosters[to].push(target.code)
 else if(!movePlayer(target.code,from,to))continue
 s.office.ai[to]=money((s.office.ai[to]||0)+q.ask);recordAIMove(target.code,from,to,q.ask)
 let pos=target.pos==="DF"?"def":"atk",value=q.ask*.0018
 s.teams[to][pos]+=value
 if(from<20)s.teams[from][pos]-=value*.4
 let starter=matchSquad(to).filter((p,i)=>(p.pos==="GK")===(target.pos==="GK")&&positionFamiliarity(target,slotRoles[i])>=65).sort((a,b)=>{const row=s.rosters[to];const gain=p=>positionRating(target,slotRoles[row.indexOf(p.code)])-positionRating(p,slotRoles[row.indexOf(p.code)]);return gain(b)-gain(a)})[0]
 if(starter&&positionRating(starter,slotRoles[s.rosters[to].indexOf(starter.code)])<=positionRating(target,slotRoles[s.rosters[to].indexOf(starter.code)])){
 let row=s.rosters[to],index=row.indexOf(starter.code)
 const targetIndex=row.indexOf(target.code);row[index]=target.code;row[targetIndex]=starter.code
 }
 s.news.unshift('第 '+s.r+' 轮 · '+names[to]+' 从'+names[from]+'签下'+target.name+' · £'+q.ask+'M');if(from<20)replenish([{code:target.code,from,to,cost:q.ask,mode:'buy'}],s.id)
 }
}
