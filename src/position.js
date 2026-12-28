// Position familiarity is separate from core football ability and from a day's random form.
// Main positions and preferred foot are matched from the local player biography dataset;
// secondary positions are scouting estimates from role proximity, foot and player attributes.
const slotRoles=["GK","LB","CB","CB","RB","DM","CM","AM","LW","ST","RW"]
const positionRoles=["GK","LB","CB","RB","DM","CM","AM","LW","ST","RW"]
const rolePosition=role=>role==="GK"?"GK":["LB","CB","RB"].includes(role)?"DF":["DM","CM","AM"].includes(role)?"MF":"FW"
const bioRole={"Goalkeeper":"GK","Left-Back":"LB","Centre-Back":"CB","Right-Back":"RB","Defensive Midfield":"DM","Central Midfield":"CM","Attacking Midfield":"AM","Left Winger":"LW","Right Winger":"RW","Centre-Forward":"ST","Left Midfield":"LW","Right Midfield":"RW","Second Striker":"ST"}
function nativeRole(raw){
 const fallback=positionRoles.includes(raw.role)?raw.role:({GK:"GK",DF:"CB",MF:"CM",FW:"ST"})[raw.position]||"CM"
 const found=bioRole[positionMeta[raw.code]?.subPosition]
 return found&&(found==="GK")===(fallback==="GK")?found:fallback
}
// Explicit plausible secondary roles for well-known versatile profiles. They are game estimates,
// not a claim of verified position-by-position match counts.
const versatileExamples=[
 [/Declan Rice/i,{DM:96,CB:78}],[/Bukayo Saka/i,{LW:88,LB:73}],[/Joško Gvardiol|Josko Gvardiol/i,{LB:96}],
 [/Kylian Mbapp/i,{LW:96,RW:79}],[/Federico Valverde/i,{RM:88,RW:85,DM:89,RB:82}],
 [/Joshua Kimmich/i,{RB:95,CM:94}],[/Trent Alexander-Arnold/i,{CM:85,DM:84}],
 [/Myles Lewis-Skelly/i,{DM:85,CM:83}],[/Joe Gomez/i,{LB:84,RB:93}],
 [/Ferdi Kad[iı]oğlu|Ferdi Kadıoğlu/i,{RB:93,CM:78}],[/Aaron Hickey/i,{LB:94}],
 [/Cody Gakpo/i,{ST:90,RW:78}],[/Omar Marmoush/i,{LW:91,AM:79}],[/Marcus Rashford/i,{ST:89,RW:78}],
 [/Matheus Santos Carneiro da Cunha|Matheus Cunha/i,{AM:92,LW:87}],
 [/Morgan Rogers/i,{LW:92,CM:76}],[/Archie Gray/i,{RB:90,CB:80,CM:87}],
 [/Rico Lewis/i,{DM:87,CM:81}],[/Nordi Mukiele/i,{CB:92}],[/Keane Lewis-Potter/i,{LB:87}],
 [/Mohamed Salah/i,{ST:78,LW:70}],[/Martin [ØO]degaard/i,{CM:83,RW:65}],
 [/Bruno Fernandes/i,{CM:91,DM:73,RW:71}],[/Bernardo Silva/i,{CM:94,AM:92,RW:94,LW:78}],
 [/Phil Foden/i,{RW:91,LW:90,AM:96,CM:82}],[/Kai Havertz/i,{AM:95,CM:83,RW:76}],
 [/Jude Bellingham/i,{CM:95,DM:80,ST:78}],[/Jamal Musiala/i,{LW:92,CM:82,RW:80}],
 [/Pedri/i,{CM:96,AM:94,DM:79}],[/Raphinha/i,{LW:95,RW:95,AM:78}],
 [/João Cancelo|Joao Cancelo/i,{LB:96,RB:96,DM:77}],[/David Alaba/i,{LB:92,DM:85,CB:96}],
 [/Antoine Griezmann/i,{AM:95,RW:85,LW:81}],[/Lionel Messi/i,{RW:96,AM:95,ST:92}],
 [/Lamine Yamal/i,{LW:77,AM:76}],[/Rodrygo/i,{LW:94,ST:86,RW:94}],
 [/Vinícius Júnior|Vinicius Junior/i,{ST:82,RW:74}]
]
const nearby={
 LB:{CB:66,RB:69,DM:56,CM:42,LW:62,RW:32,AM:35,ST:20},
 RB:{CB:66,LB:69,DM:56,CM:42,RW:62,LW:32,AM:35,ST:20},
 CB:{LB:63,RB:63,DM:68,CM:40,AM:23,LW:18,RW:18,ST:24},
 DM:{CB:69,LB:56,RB:56,CM:82,AM:60,LW:34,RW:34,ST:25},
 CM:{DM:77,AM:79,LB:47,RB:47,CB:44,LW:53,RW:53,ST:36},
 AM:{CM:80,DM:50,LW:72,RW:72,ST:68,LB:29,RB:29,CB:22},
 LW:{RW:76,AM:71,ST:65,CM:51,DM:29,LB:54,RB:25,CB:18},
 RW:{LW:76,AM:71,ST:65,CM:51,DM:29,RB:54,LB:25,CB:18},
 ST:{LW:58,RW:58,AM:67,CM:39,DM:23,LB:20,RB:20,CB:23}
}
const positionBaseCache=new Map()
function basePositions(p){
 if(positionBaseCache.has(p.code))return positionBaseCache.get(p.code)
 const raw=idMap.get(p.code)||p,main=raw.role,foot=positionMeta[p.code]?.foot||"",out={}
 for(const role of positionRoles){
  if(role===main){out[role]=100;continue}
  if(role==="GK"||main==="GK"){out[role]=0;continue}
  const target=overall(role,raw.skills),gap=target-raw.ovr
  let score=(nearby[main]?.[role]||24)+clamp(gap*.40,-14,9)
  // Side-specific familiarity: foot is especially important in the defensive lanes.
  if(role==="LB"||role==="RB"){
   const wanted=role==="LB"?"left":"right"
   score+=foot==="both"?7:foot===wanted?5:foot? -10:0
  }else if(role==="LW"||role==="RW"){
   score+=foot==="both"?7:0
   if(main==="ST"&&raw.skills[0]<raw.ovr-4)score-=9
  }
  // Previous roster slot is weaker evidence than a documented primary position.
  // Only use it when structurally plausible; do not blindly call every alternative a specialty.
  if(raw.rosterRole===role&&score>=48)score=Math.max(score,74)
  out[role]=clamp(Math.round(score),12,88)
 }
 for(const [re,alternates] of versatileExamples)if(re.test(raw.en||""))for(const [role,value] of Object.entries(alternates))if(positionRoles.includes(role)&&role!=="GK"&&main!=="GK"&&role!==main)out[role]=Math.max(out[role],value)
 positionBaseCache.set(p.code,out);return out
}
function positionRecord(p,role){return s?.positionTraining?.[p.code]?.[role]||null}
function positionFamiliarity(p,role=p.role){
 const base=basePositions(p)[role]??0
 if(!base||base===100)return base
 const r=positionRecord(p,role),mins=r?.minutes||0
 const speed=p.age<=23?1.22:p.age>=32?.78:1
 // 900 minutes is meaningful, but mastering an unfamiliar role takes many seasons.
 return Math.round(clamp(base+(98-base)*(1-Math.exp(-mins*speed/2200)),base,98))
}
function positionRating(p,role=p.role){
 if(role===p.role)return p.ovr
 const familiarity=positionFamiliarity(p,role)
 if(familiarity===0)return 1
 const technical=overall(role,p.skills)*.66+p.ovr*.34
 const rating=technical-(100-familiarity)*.21
 return clamp(Math.round(Math.min(rating,familiarity<84?p.ovr-(84-familiarity)*.13:99)),1,99)
}
function positionStatus(p,role=p.role){
 const f=positionFamiliarity(p,role),r=positionRecord(p,role)
 return Math.round(clamp(todayOf(p)-(100-f)*.21+(r?.form||0),1,100))
}
function selectedRole(p){const i=s?.rosters?.[s.id]?.indexOf(p.code)??-1;return i>=0&&i<11?slotRoles[i]:p.role}
function positionTone(v){return v>=90?"natural":v>=75?"good":v>=55?"okay":v>0?"poor":"none"}
function positionTraining(p,role,minutes,rating){
 if(!minutes||!role||!basePositions(p)[role])return
 s.positionTraining??={}
 const byRole=s.positionTraining[p.code]??={},r=byRole[role]??={minutes:0,apps:0,form:0}
 r.minutes+=minutes;r.apps++
 // Local recent form is modest; greater familiarity itself permanently improves position status.
 const signal=clamp((rating-6.5)*.8,-2,2)*Math.min(1,minutes/60)
 r.form=Math.round(clamp(r.form*.80+signal,-4,4)*10)/10
}
function roleDeltaHTML(p,role){
 return roleZH[role]+' · 总评 <b>'+positionRating(p,role)+'</b>'
}
function positionMapHTML(p){
 const rows=[["LW","ST","RW"],["AM"],["CM"],["DM"],["LB","CB","RB"],["GK"]]
 const meta=positionMeta[p.code],natural=basePositions(p)
 const cell=role=>{
  const f=positionFamiliarity(p,role),r=positionRecord(p,role),tone=positionTone(f)
  return '<div class="posZone '+tone+(role===p.role?' mainZone':'')+'" title="'+roleZH[role]+'：熟练度 '+f+'，培养 '+(r?.apps||0)+' 场 / '+(r?.minutes||0)+' 分钟"><strong>'+roleZH[role]+'</strong><b>'+(f?positionRating(p,role):'—')+'</b><small>熟练 '+f+(r?.minutes?' · '+r.apps+'场':'')+'</small></div>'
 }
 const proficient=positionRoles.filter(r=>positionFamiliarity(p,r)>=75).sort((a,b)=>positionFamiliarity(p,b)-positionFamiliarity(p,a))
 return '<section class="position-panel"><div class="heading"><h3>擅长位置热区</h3><small>位置综合 / 熟练度</small></div><p>主位置 <b>'+roleZH[p.role]+'</b>　'+(meta?.foot?'惯用脚 '+({left:'左脚',right:'右脚',both:'双脚'})[meta.foot]:'惯用脚未知')+'　·　'+proficient.length+' 个熟练位置</p><div class="posPitch">'+rows.map(row=>'<div>'+row.map(cell).join('')+'</div>').join('')+'</div><div class="posLegend"><span class="natural">90–100 擅长</span><span class="good">75–89 熟练</span><span class="okay">55–74 可培养</span><span class="poor">1–54 不擅长</span></div><small class="ability-hint">'+(meta?.subPosition?'主位置与惯用脚参考球员资料；非主位置熟练度为结合属性、位置关系和已知多面手特点的游戏估算。':'未匹配到详细球员资料，初始位置和热区为保守估计。')+'　上场分钟累计到实际位置，换位不重复计入。</small></section>'
}
// Match roster assignment maximizes slot suitability using scarcity-aware greedy selection,
// with deterministic tie-breaking and a small continuity preference for existing starters.
function chooseSlots(list,preferred=[],useCondition=false){
 const chosen=Array(11).fill(null),used=new Set()
 const viable=(p,i)=>!used.has(p.code)&&(p.pos==="GK")===(slotRoles[i]==="GK")
 const value=(p,i)=>(useCondition?strength(p,slotRoles[i]):positionRating(p,slotRoles[i]))+(preferred[i]===p.code?1.2:0)
 const ranked=slotRoles.map((_,i)=>list.filter(p=>(p.pos==="GK")===(slotRoles[i]==="GK")).map(p=>({p,v:value(p,i)})).sort((a,b)=>b.v-a.v||a.p.code-b.p.code))
 const pending=Array.from({length:11},(_,i)=>i)
 while(pending.length){
  let best=null
  for(const i of pending){
   const choices=ranked[i].filter(x=>!used.has(x.p.code)),options=choices.map(x=>x.p)
   const gap=options.length?choices[0].v-(choices[1]?.v||0):-Infinity
   if(!best||gap>best.gap)best={i,options,gap}
  }
  pending.splice(pending.indexOf(best.i),1)
  if(best.options.length){chosen[best.i]=best.options[0];used.add(best.options[0].code)}
 }
 return chosen
}

