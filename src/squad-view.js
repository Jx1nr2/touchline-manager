function radar(values,labels){
 let polar=(i,r)=>[155+Math.sin(i*Math.PI/3)*r,124-Math.cos(i*Math.PI/3)*r]
 const point=(i,r)=>polar(i,r).map(v=>v.toFixed(1)).join(',')
 const line=(r,vals=values)=>vals.map((v,i)=>point(i,typeof r==='number'?r:.86*v)).join(' ')
 let bg=[17,34,51,68,86].map(r=>'<polygon fill="none" stroke="#394352" points="'+line(r)+'"/>').join('')
 let axes=values.map((v,i)=>{
 let [x,y]=polar(i,111)
 return '<path d="M155 124L'+point(i,86)+'" stroke="#394352"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#d4dce6" font-size="12">'+labels[i]+' <tspan font-weight="bold" fill="var(--club)">'+v+'</tspan></text>'
 }).join('')
 return '<svg class="spider" viewBox="0 0 310 248" aria-label="六维能力图" role="img">'+bg+axes+'<polygon points="'+line()+'" fill="var(--club)" fill-opacity=".24" stroke="var(--club)" stroke-width="2"/>'+values.map((v,i)=>{let [x,y]=polar(i,v*.86);return '<circle cx="'+x+'" cy="'+y+'" r="3" fill="var(--club)"/>'}).join('')+'</svg>'
}
function fitBars(scores){
 return '<div class="fitlist">'+scores.map((n,i)=>'<div><span>'+plans[i][0]+'</span><section><i style="width:'+n+'%"></i></section><b>'+n+'</b></div>').join('')+'</div>'
}
function showPlayer(code){
 const p=playerByCode(code),id=owner(p.code),own=id===s.id
 const ratings=Object.values(s.reports).map(m=>m.ratings.find(x=>x.code===p.code)).filter(Boolean)
 const stats=Object.fromEntries(['goals','assists','saves'].map(key=>[key,sum(ratings.map(r=>r[key]))]))
 const facts=p.pos==='GK'?'零封 '+p.cleanSheets+' 场 · 扑救 '+p.saves+' 次':p.goals+' 球 · '+p.assists+' 助攻 · '+p.tackles+' 次抢断'
 const englishName=p.en&&p.en!==p.name?'<small>'+p.en+'</small>':''
 const profile='<div class="profile" style="--d:#'+(deep[id]||deep[s.id])+'">'+playerFace(p,112)+'<div><small>'+clubLabel(id)+'</small><h2>'+cardIcon(p.code)+p.name+'</h2>'+englishName+'<span>'+(roleZH[p.role]||posZH[p.pos])+' · '+p.age+' 岁</span></div><b>'+p.ovr+'<small>基础综合</small></b></div>'
 let status=!own?'<p>当前'+fitnessText(p)+(id>=20?' · 按模拟赛程估算':'')+'</p>':''
 if(own){
  const c=condition(p),role=selectedRole(p),day=positionStatus(p,role),estimate=clamp(Math.round(strength(p,role)),1,99)
  const availability=unavailable(p)
  const cell=(label,value,tone='')=>'<div><small>'+label+'</small><strong class="'+tone+'">'+value+'</strong></div>'
  const changes=cell('近期状态',sign(c.form),c.form>0?'good':c.form<0?'bad':'')
   +cell('当日状态',day,day>=83?'good':day<63?'bad':'')
   +cell('体力',c.fitness,c.fitness<55?'bad':'')
   +cell(roleZH[role]+'预计',estimate,'ability-current')
  const hint=availability?'<b class="bad">'+availability+' · </b>':''
  status='<div class="ability-state">'+changes+'</div><small class="ability-hint">'+hint+'当前'+roleDeltaHTML(p,role)+' · 预计能力已计入体力和当日状态。</small>'
 }
 const note=String(abilityNote(p)).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const guide='<details class="ability-note"><summary>评分依据</summary><p>'+note+'</p><p>基础综合按位置加权计算六项能力。'+(own?'当日状态和体能满分 100，本场预计能力最高 99。':'')+'</p></details>'
 const panel='<div class="skills"><div>'+radar(p.skills,p.pos==='GK'?keeperNames:attrNames)+'</div><div><h3>战术适配</h3>'+fitBars(plans.map((_,i)=>tacticAffinity(p,i)))+guide+'</div></div>'
 const record=p.foreign?'<b>'+p.league+'</b>　出场 '+p.appearances+' 次 · 首发 '+p.starts+' 次 · '+p.goals+' 球 · '+p.assists+' 助攻':'<b>2026/27 前 16 轮</b>　出场 '+p.minutes+' 分钟 · '+facts
 const career=ratings.length?'<p><b>本季主帅战报</b>　'+ratings.length+' 场 · '+(p.pos==='GK'?stats.saves+' 次扑救':stats.goals+' 球 · '+stats.assists+' 助')+' · 均分 '+(sum(ratings.map(x=>x.rating))/ratings.length).toFixed(1)+'</p>':''
 const inBoard=page===6||page===2&&boardKey!=='table'
 const details='<div class="record">'+(inBoard?'':leagueProfile(p))+termsLine(p)+'<p>'+record+'</p>'+career+growthHTML(p)+'</div>'
 const mapLink=btn('查看位置分布','showRoleMap('+p.code+')','link')
 dialog('球员档案','<div class="ability-profile">'+profile+(inBoard?leagueProfile(p):'')+status+(own&&s.step<=2&&!inBoard?'<details class="fullProfile"><summary>查看六维、战术与生涯资料</summary>'+panel+mapLink+details+'</details>'+swapOptions(p):positionMapHTML(p)+panel+details)+'</div>')
}
function showRoleMap(code){
 const p=playerByCode(code)
 dialog(p.name+' · 位置分布',positionMapHTML(p)+'<div class="actions">'+btn('返回球员档案','showPlayer('+code+')','primary')+'</div>')
}
function fieldCell(p){
 const slot=s.rosters[s.id].indexOf(p.code),role=slotRoles[slot],slotRole=roleZH[role];
 if(s.step===2&&sentOff(p.code))return '<div class="footballer dismissed"><span class="redFlag"></span><strong>'+p.name+'</strong><small>已被罚下 · 空位</small></div>';
 return btn('<span>'+playerFace(p,68)+'<b class="posOvr">'+positionRating(p,role)+'</b></span><strong>'+cardIcon(p.code)+p.name+'</strong><small>'+slotRole+' · '+fitnessText(p)+'</small>'+dayValue(p,role),'showPlayer('+p.code+')','footballer')
}
function sqPage(){
 const list=players(s.id),field=list.slice(0,11)
 const means=attrNames.map((_,i)=>Math.round(sum(field.slice(1).map(p=>p.skills[i]))/10))
 const pitch='<div class="pitch"><svg viewBox="0 0 640 560" preserveAspectRatio="none" aria-hidden="true"><g stroke="white" stroke-width="2" fill="none"><path d="M2 2H638V558H2zM2 280H638M147 2v104h346V2M147 558V454h346V558M235 2v45h170V2M235 558v-45h170v45"/><circle cx="320" cy="280" r="66"/><circle cx="320" cy="280" r="4" fill="white"/><path d="M269 106q51 56 102 0M269 454q51-56 102 0"/></g></svg>'+[[8,9,10],[5,7,6],[1,2,3,4],[0]].map(row=>'<div>'+row.map(i=>fieldCell(list[i])).join('')+'</div>').join('')+'</div>'
 const reserves=reservesHTML(list)
 return '<div class="sq-top heading"><h2>'+team(s.id)+' · 阵容</h2><div>'+btn(ico('swap',16)+'自动轮换','autoPick()','btn',!canEdit())+btn(s.step===2?'返回中场调整':'返回主帅中心','nav(0)','primary')+'</div></div>'+subsInfo()+'<div class="squadGrid"><div><section class="box field">'+pitch+'</section>'+reserves+'</div><div><section class="box teamRadar"><div class="heading"><h3>首发能力</h3><b>综合 '+teamOvr(s.id)+'</b></div>'+radar(means,attrNames)+'<small>六维图为首发外场球员均值</small></section><section class="box advice"><h3>'+ico('flag')+'推荐 · '+plans[styleHint(s.id)][0]+'</h3>'+fitBars(plans.map((_,i)=>affinity(s.id,i)))+'<p>球员换位后，总评会按新位置重新计算。体力过低会影响临场发挥。</p></section></div></div>'
}
function quickSquad(){
 const star=[...matchSquad(s.id)].sort((a,b)=>b.ovr-a.ovr).slice(0,3)
 return '<section class="box squadQuick"><div class="heading"><h3>'+ico('people')+'首发阵容</h3>'+btn('调整阵容'+ico('right',14),'nav(5)','link')+'</div><div>'+star.map(p=>btn(playerFace(p,51)+p.name,'showPlayer('+p.code+')')).join('')+'</div><small>推荐战术 · '+plans[styleHint(s.id)][0]+'</small></section>'
}
function inspectClub(id){
 if(id===s.id){nav(5);return}
 let list=players(id)
 dialog(names[id]+' · 球队名单','<div class="heading"><b>首发综合 '+teamOvr(id)+'</b><small>'+plans[styleHint(id)][0]+' · '+grounds[id]+'</small></div><div class="opponents">'+list.map((p,i)=>btn(playerFace(p,45)+'<span>'+p.name+'<small>'+(i>=11?'替补':'首发')+' · '+roleZH[p.role]+' · '+fitnessText(p)+'</small></span><b>'+p.ovr+'</b>','showPlayer('+p.code+')','reserve')).join('')+'</div>')
}
