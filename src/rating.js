// One scale for every league. Player identifiers only join records; neither club nor roster slot is a feature.
// Weights are percentages in display order. A goalkeeper has six separate attributes.
const positionModel={
 GK:[[26,19,9,26,1,19],[1,0,-6,2,-34,0]],
 CB:[[10,0,9,4,54,23],[-9,-40,-14,-15,4,4]],
 FB:[[20,3,17,13,32,15],[5,-25,-2,0,1,0]],
 DM:[[8,4,24,12,33,19],[-6,-14,2,-2,1,3]],
 CM:[[9,11,31,23,14,12],[-4,-6,4,2,-6,-3]],
 AM:[[10,17,32,31,3,7],[0,-2,2,3,-31,-10]],
 WG:[[21,21,16,34,1,7],[5,-1,-4,3,-45,-11]],
 ST:[[15,43,9,16,1,16],[0,4,-12,-2,-45,1]]
}
const roleGroup=role=>['LB','RB'].includes(role)?'FB':['LW','RW'].includes(role)?'WG':role==='CF'?'ST':positionModel[role]?role:'CM'
const positionWeights=role=>positionModel[roleGroup(role)][0]
const overall=(role,skills)=>Math.round(sum(positionWeights(role).map((w,i)=>w*skills[i]))/100)
function abilityNote(p){
 const d=evidence[p.code]||{n:0,history:0},w=positionWeights(p.role),labels=p.role==='GK'?keeperNames:attrNames
 const top=w.map((v,i)=>[v,labels[i]]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(([v,k])=>k+' '+v+'%').join('、')
 const sample=d.n?'另有过去 '+d.n+' 个赛季的联赛记录，共 '+d.history.toLocaleString('zh-CN')+' 分钟。':'没有匹配到往季联赛记录，估计的不确定性较高。'
 const ref=[d.extra?'传球、防守等专项统计':'',d.value?'历史身价':'',d.caps?'国家队出场':''].filter(Boolean)
 return roleZH[p.role]+'侧重'+top+'。本季使用'+(p.foreign?' ESPN 的出场与首发记录估算分钟':'英超实战分钟')+'，'+sample+(ref.length?'另参考'+ref.join('、')+'。':'')+'小样本按位置平均水平修正，速度等缺少实测数据的项目为估算。'
}
// Baseline for established players. Correct for the resale premium on youngsters and the discount on veterans.
// Missing data gets a conservative neutral prior. Previous seasons protect players returning from injury.
function careerLevel(age,group,d){
 const senior=Math.max(0,age-28),youth=Math.max(0,24-age)
 const historyShare=clamp(.16+.045*senior,.16,.43)
 const current=Number(d.value)||0, peak=Math.min(Math.max(current,Number(d.peak)||0),current*1.65+2)
 const money=current?current*(1-historyShare)+peak*historyShare:0
 const positionFactor={GK:1.65,CB:1.14,FB:1.10,DM:1.04,CM:1,AM:.95,WG:.92,ST:.93}[group]
 const adjusted=money*positionFactor*clamp(1-youth*.085,.5,1)
 const level=money?64+4.18*Math.log1p(adjusted):69.5-.65*youth
 const experience=4*Math.sqrt(clamp(d.exposure/6150,0,1))
 const intl=1.75*clamp((d.caps||0)/65,0,1)
 return level+experience+intl-Math.max(0,age-(group==='GK'?35:32))*.54
}
function assess(raw){
 const d=evidence[raw.code]||{exposure:0},role=raw.role,age=Number(raw.age)||24,k=roleGroup(role),e=d.extra||{}
 const level=careerLevel(age,k,d),offset=positionModel[k][1]
 const h=d.height||({CB:188,GK:190,ST:185}[k]||180)
 const body=clamp((h-182)/6,-2,2)
 const speedAge=clamp((26-age)*.7,-7,3)
 const pace=speedAge-(Math.max(0,age-30)*.65)
 const z=(x,mu,scale,n,prior=900)=>x==null||!n?0:clamp((x-mu)/scale,-2.3,2.3)*n/(n+prior)
 const detail=(key,mu,sd,prior=760)=>z(e[key],mu,sd,e.min,prior)
 let mods
 if(k==='GK'){
  const shots=d.saveShots??(d.preventMin||0)/22
  const aggregate=z(d.save,.70,.047,shots,55), historical=detail('savePct',70,6)
  const saved=d.save==null?historical:aggregate*.85+historical*.15
  const stopping=z(d.prevent,0,.13,d.preventMin,1500), historicalStop=detail('psxgDiff90',0,.14)
  const stop=d.prevent==null?historicalStop:stopping*.85+historicalStop*.15
  const cross=detail('crossStopPct',6,2.5),sweep=detail('opa90',1,.62)
  mods=[2*saved+stop,1.3*cross+saved+(h-190)*.23,detail('passPct',72,8)*4+sweep*2,1.4*stop+1.2*saved,
   pace*1.6+sweep*7,1.9*stop+Math.min(2,(age-27)*.35)+sweep]
 }else{
  // Smoothed per-90 contributions, relative to the demands of each role.
  const [goal,assist,passes,tk,intercept,dribbles,progress,aerial]={
   CB:[.045,.026,88,1.35,1.15,.25,.85,63],FB:[.045,.115,81,2,1.1,.91,2.4,52],
   DM:[.065,.088,87,2.3,1.3,.73,1.35,54],CM:[.12,.145,84,1.9,1,1,2,49],
   AM:[.23,.21,81,1.35,.68,1.45,2.7,42],WG:[.29,.20,78,1.2,.53,1.9,4.1,38],
   ST:[.44,.13,73,.7,.32,.91,1.7,47]
  }[k]
  const finishing=z(d.g,goal,goal*.46+.045,d.exposure,1400)
  const creating=z(d.a,assist,assist*.54+.045,d.exposure,1400)
  const chances=z(d.cre,assist*100+5,11,d.creMin)
  const accurate=detail('passPct',passes,5.6)
  const delivery=detail('kp90',assist*5.8+.38,.72)
  const progression=detail('prgP90',k==='ST'?1.55:k==='WG'?3.7:5,2.4)
  const carrying=detail('prgC90',progress,progress*.5+.4)
  const takeOn=detail('drib90',dribbles,.5+.25*dribbles)
  const control=detail('dribPct',k==='CB'?62:47,14,1350)
  const tackles=z(d.tkl,tk,1,d.tklMin)+.75*detail('tackles90',tk,1)
  const recover=z(d.rec,k==='ST'?2.4:4.6,1.65,d.tklMin)+detail('rec90',4.5,1.7)*.45
  const defending=z(d.cbi,k==='CB'?7:k==='FB'?4:k==='DM'?3.2:1.8,2.4,d.tklMin)
   +detail('int90',intercept,.55)+detail('blocks90',1.07,.68)*.5
  const air=detail('aerialPct',aerial,13,1050)
  const aim=detail('sotPct',36,13,1400)
  mods=[
   pace+clamp(carrying*.8+takeOn*.35,-1.8,1.8)-body*1.2,
   finishing*4.1+aim*1.15+detail('xg90',goal,goal*.5+.07)*.65,
   creating*2.2+chances*1.65+accurate*1.5+delivery*1.35+progression*1.7,
   takeOn*2.65+control*1.7+carrying*.9+accurate*.55-body*1.1,
   defending*1.65+tackles*1.65+recover*1.1+air*.8,
   body*3+air*2.6+recover*.88+Math.min(0,age-23)*.6
  ]
 }
 const skills=offset.map((v,i)=>{const x=level+v+mods[i];return clamp(Math.round(x>92?92+(x-92)*.42:x),20,97)})
 const ovr=overall(role,skills)
 const [paceVal,shoot,pass,drib,def,power]=skills
 const styles=k==='GK'?[drib*.7+pass*.3,pass*.8+skills[1]*.2+4,power*.5+skills[0]*.5]:
  [paceVal*.44+power*.26+drib*.15+Math.max(shoot,def)*.15,pass*.67+drib*.33,
   k==='CB'||k==='DM'||k==='FB'?def*.55+power*.28+paceVal*.17:paceVal*.38+shoot*.4+drib*.22]
 const fit=styles.indexOf(Math.max(...styles))
 return {ovr,skills,fit}
}
