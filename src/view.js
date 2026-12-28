const $=id=>document.getElementById(id),root=$('root'),modal=$('modal')
let page=0,focusRound=17,saved=true,filterMine=true
const icons={
home:'M3 10 12 3l9 7v10H3Z M9 20v-7h6v7',calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
table:'M3 20h18M5 16v-6h3v6m3 0V4h3v12m3 0v-4h3v4',swap:'M3 7h17l-4-4M21 17H4l4 4',book:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3M3 7h3m-3 5h3m-3 5h3',
save:'M7 18H5a4 4 0 0 1 0-8 7 7 0 0 1 13-1 4.6 4.6 0 0 1 1 9m-10-3 3 3 5-6',gear:'M10 3h4l1 2 2 1 2-.4 2 3.3-1.5 2v2l1.5 2-2 3.4-2-.5-2 1-1 2.2h-4l-1-2.2-2-1-2 .5L3 15l1.5-2v-2L3 9l2-3.4 2 .4 2-1z M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
right:'M9 5l7 7-7 7',arrow:'M4 12h16m-6-6 6 6-6 6',pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
flag:'M5 22V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0',bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',people:'M14 21v-2a6 5 0 0 0-12 0v2M8 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7M15 5a3 3 0 1 1 0 6m2 4q5 0 5 6',
shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 11l3 3 5-5',wallet:'M20 7H4V5l14-2v4M4 7v13h16V7m0 5h-6v4h6',close:'M6 6l12 12M6 18 18 6',event:'M5 5h14v16H5zM9 3h6v4H9zM9 11h6m-6 4h4',play:'M6 4v16l13-8z'}
const ico=(i,n=18)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'
const brand='<svg width="35" height="40" viewBox="0 0 36 40"><path fill="var(--club)" d="M1 3 18 0l17 3v16Q35 31 18 40 1 31 1 19Z"/><path fill="var(--clubInk)" d="m7 9 22-3-2 6-8 1-5 16-5-4 4-11-6 1zm15 7 5-1-4 12-6 5z"/></svg>'
const team=i=>'<span class="team">'+badge(i)+names[i]+'</span>',btn=(text,action,cls='btn',dis=false)=>'<button class="'+cls+'" onclick="'+action+'" '+(dis?'disabled':'')+'>'+text+'</button>'
const form=t=>'<span class="form">'+t.form.slice(-5).map(f=>'<i class="'+f+'">'+({w:'胜',d:'平',l:'负'})[f]+'</i>').join('')+'</span>'
function save(){try{localStorage.setItem(slotKey(s.saveSlot??s.id),JSON.stringify(s));localStorage.setItem('last-played-v3',s.saveSlot??s.id);saved=true}catch{saved=false}}
function nav(p,category='table'){
 viewedFixture=reportOrigin=null
 if(p===2){if(page!==2||category==='table')boardClub=-1;boardKey=category;boardPage=0}
 page=p;viewRound=s.r;focusRound=s.r;render();window.scrollTo(0,0)
}
function dialog(title,html){
 modal.innerHTML='<div class="heading"><h2>'+title+'</h2>'+btn(ico('close',22),'modal.close()','icon')+'</div>'+html
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function render(){
 if(page===-1||!s)return clubs()
 syncEnergy()
 save()
 if(document.body.dataset.active!==String(s.id)||!document.documentElement.style.getPropertyValue('--home').startsWith('url')){applyTheme(s.id);document.body.dataset.active=s.id}
 const tabs=['主帅中心','赛程','联赛榜单','转会市场','执教日志','球队阵容']
 $('bar').innerHTML='<div class="wrap"><button class="logo" onclick="clubs()" title="更换球队">'+brand+'英超主帅</button><nav>'+[0,5,1,2,3,4].map(i=>btn(ico(['home','calendar','table','swap','book','people'][i])+tabs[i]+(i===3&&winOpen()?'<em></em>':''),'nav('+i+')',(page===i||page===6&&i===1)?'active':'')).join('')+'</nav><div class="tools">'+btn(ico('save',18)+(saved?'已保存':'未保存'),'settings()','link saveLink')+'<button class="icon" aria-label="设置" title="设置" onclick="settings()">'+ico('gear',22)+'</button></div></div>'
 root.innerHTML=[office,schedule,league,transfers,journal,sqPage,()=>reportPage(viewRound)][page]()
}
function situation(){
 let pos=rank(),pts=me().pts,t=table()
 if(pos>17)return '第 '+pos+' 名 · '+pts+' 分，距安全区 '+(t[16].pts-pts)+' 分'
 if(pos===1)return pts+' 分领跑，领先第二名 '+(pts-t[1].pts)+' 分'
 if(pos>=14||goal(s.id)===17)return '第 '+pos+' 名 · '+pts+' 分，高出降级区 '+(pts-t[17].pts)+' 分'
 let g=pos<=4?1:pos<=6?4:6
 return '第 '+pos+' 名 · '+pts+' 分，距离第 '+g+' 名 '+(t[g-1].pts-pts)+' 分'
}
function hero(){
 let st=s.step,m=match(),a=m[1],b=m[2],club=names[s.id],left=39-s.r-(st===3)
 let title=st===0?titleFor(s.id):st===1?'赛前部署':st===2?'中场休息':({w:'拿下三分',d:'握手言和',l:'遗憾落败'})[me().form.at(-1)]
 let line=st===0?situation()+'。'+(left>1?'还剩 '+left+' 轮。':'最后一战。'):st===1?club+'将在'+grounds[a]+'迎战'+names[opp()]+'。':names[a]+'　'+s.score.join(' : ')+'　'+names[b]
 return '<section class="hero scene'+st+'">'+lineupBanner()+'<div class="kicker"><strong>英超 第 '+s.r+' 轮</strong> '+seasonLabel()+' 赛季</div><h1 class="'+(title.length>6?'sm':'')+'">'+title+'</h1><p>'+line+'</p>'+ btn(ico('swap',16)+'更换球队','clubs()','glass')+'</section>'
}
function nextMatch(){
 let [dt,a,b]=match()
 let side=id=>'<div class="side">'+badge(id,70)+'<strong>'+names[id]+'</strong>'+form(s.teams[id])+'</div>'
 return '<section class="box next"><div class="heading"><h3>'+ico('calendar')+(s.step<2?'下一场比赛':s.step===2?'半场比分':'全场比分')+'</h3>'+btn(dateStr(dt)+' '+ico('right',14),'nav(1)','link')+'</div><div class="versus">'+side(a)+'<b>'+(s.score?s.score.join(' : '):'VS')+'</b>'+side(b)+'</div><div class="location">'+ico('pin',15)+grounds[a]+'　·　'+(a===s.id?'主场':'客场')+'</div></section>'
}
function status(){
 return '<section class="box status"><div class="heading"><h3>'+ico('people')+'球队状态</h3><span>'+team(s.id)+'</span></div>'+[['球队士气','mood','flag','#ffb44a'],['场上体力','energy','bolt','#37ce99'],['董事会信任','trust','shield','#6ca7ff']].map(([label,k,ic,col])=>'<div class="meter">'+ico(ic,17)+label+'<div><i style="width:'+s[k]+'%;background:'+col+'"></i></div><b>'+s[k]+'</b></div>').join('')+'<button class="funds" onclick="nav(3)">'+ico('wallet',18)+'转会预算 <b>£'+s.cash+'M</b>'+ico('right',15)+'</button></section>'
}
function mini(){
 let t=table(),start=clamp(rank()-3,0,15)
 return '<section class="box mini"><div class="heading"><h3>'+ico('table')+(start===15?'保级形势':'积分形势')+'</h3>'+btn('积分榜'+ico('right',14),'nav(2)','link')+'</div>'+t.slice(start,start+5).map((x,i)=>'<div class="row '+(x===me()?'mine':'')+'"><b>'+ (start+i+1)+'</b>'+team(x.id)+'<span>'+x.pts+' 分</span></div>').join('')+'<div class="lb-shortcuts">'+boardLinks()+'</div></section>'
}
function action(i){
 let st=s.step
 if(st===0||st===3)choose(i);else play(i)
 if(st===2&&s.step===3)return openReport(s.r)
 render()
 if(st===3){window.scrollTo(0,0);if(s.r===19)dialog('冬季转会窗已开启','<p>从现在到第 23 轮开球前，你可以用 £'+s.cash+'M 补强阵容。转会费和周薪可以重新分配，买入与租借都需要双方同意。</p><div class="actions">'+btn('稍后再说','modal.close()')+btn('查看球员 '+ico('arrow'),'modal.close();nav(3)','primary')+'</div>')}
 else if(innerWidth<850)document.querySelector('.decision').scrollIntoView({block:'start'})
}
function decision(){
 let st=s.step,m=match(),last=st===3,story=st===0||last,t=s.teams[opp()]
 let [title,desc,choices]=storyData()||(st===0?pre[s.event]:last?post[s.event]:st===1?['如何对付'+names[t.id]+'？','对手近五轮打进 '+recent(t.id)[0]+' 球，丢 '+recent(t.id)[1]+' 球。'+(t.form.at(-1)==='w'?'他们刚刚赢下一场比赛。':'他们上轮未能赢球。'),plans]:['下半场怎么踢？',s.halfMsg,changes])
 if(st===1)desc+=' 对手习惯'+plans[trainingBase[t.id]][0]+'，我方推荐'+plans[styleHint(s.id)][0]+'。'
 let top='<div class="steps">'+['赛前事件','战术布置','中场调整','赛后事件'].map((x,i)=>'<span class="'+(i===st?'current':i<st?'done':'')+'"><i>'+(i<st?'✓':i+1)+'</i>'+x+'</span>').join('<hr>')+'</div>'
 let notes=''
 if(st===0&&s.r===17&&!s.season)desc=clubIntro[s.id]
 if(st===0&&s.r===38)desc=situation()+'。'+desc
 if(st===0&&s.r===30)desc=desc.replace('三周的','漫长的')
 if(winOpen()&&s.extra)notes+='<small>董事会根据信任度追加 £'+s.extra+'M，已计入预算。</small>'
 if(winOpen())notes+=btn(ico('swap')+(s.r<=3?'夏窗开放中 · 查看转会市场':s.r===23?'冬窗即将关闭，开球前完成交易':'冬窗开放中 · 查看转会市场')+ico('right',14),'nav(3)','notice')
 if(s.hurt&&!last)notes+='<small>伤病影响 · '+(playerByCode(s.outPlayer)?.name||'主力')+'还将缺席 '+s.hurt+' 轮</small>'
 if(last&&s.reports[s.r])notes+=btn(ico('book')+'查看全场战报 '+ico('right',15),'openReport('+s.r+')','notice')
 else if(s.score)notes+='<div class="report"><b>'+names[m[1]]+'　'+s.score.join(' : ')+'　'+names[m[2]]+'</b>　模拟预期进球 '+s.chance.map(v=>v.toFixed(2)).join(' / ')+s.scenes.map(x=>'<div><strong>'+x[0]+'′</strong> '+x[1]+'</div>').join('')+(last?btn('本轮全部赛果 '+ico('right',14),'roundResults()','link'):'')+'</div>'
 if(st===1||st===2)notes+=squadButton()
 if(st===1||last)notes+='<small>'+s.tip+'</small>'
 return '<section class="box decision">'+top+'<div class="inner">'+notes+storyRibbon()+'<h2>'+title+'</h2><p>'+desc+'</p><div class="choices">'+choices.map((o,i)=>{
 let cost=o.indexOf('cash'),disabled=story&&cost>0&&o[cost+1]+s.cash<0
 let details=story?[1,3].map(k=>'<span class="'+((o[k+1]<0||['risk','pledge'].includes(o[k]))?'bad':'good')+'">'+effect(o[k],o[k+1])+'</span>').join(''):(st===1?'<span class="fit-text">适配 '+affinity(s.id,i)+'</span>':'')+'<span class="bad">预计体力 −'+playCost(st===1,i)+'</span>'
 return btn('<i>'+'ABC'[i]+'</i><div>'+o[0]+(!story?'<small>'+o[1]+'</small>':'')+'</div><aside>'+(disabled?'预算不足':details)+'</aside>'+ico('right',17),'action('+i+')','choice',disabled)
 }).join('')+'</div></div></section>'
}
function recent(id){let rows=s.games.filter(m=>m.length===5&&(m[1]===id||m[2]===id)).slice(-5);return [3,4].map(j=>sum(rows.map(m=>m[1]===id?m[j]:m[7-j])))}
function office(){
 if(s.step===4)return ending()
 return '<div class="dashboard">'+hero()+nextMatch()+decision()+'<div class="rail">'+status()+quickSquad()+mini()+'</div></div>'
}
function panel(title,sub,content){
 return '<section class="box page"><div class="heading"><h2>'+title+'</h2>'+btn('返回主帅中心','nav(0)')+'</div><p>'+sub+'</p>'+content+'</section>'
}
function gamesHTML(rows){
 return '<div class="games">'+rows.map(([r,m])=>{
  const done=m.length===5, index=s.games.indexOf(m)
  const go=done?'fixtureReport('+index+')':'filterMine=false;focusRound='+r+';modal.close();navRound()'
  return '<button class="'+([m[1],m[2]].includes(s.id)?'involved':'')+'" onclick="'+go+'"><small>第 '+r+' 轮 · '+dateStr(m[0])+(done?' · <b>战报</b>':'')+'</small>'+team(m[1])+'<b>'+(done?m[3]+' : '+m[4]:'VS')+'</b>'+team(m[2])+'</button>'
 }).join('')+'</div>'
}
function navRound(){page=1;render();window.scrollTo(0,0)}
function roundResults(){dialog('第 '+s.r+' 轮战报',gamesHTML(week(s.r).map(m=>[s.r,m])))}
function schedule(){
 let rows=filterMine?Array.from({length:38},(_,i)=>[i+1,match(i+1)]).sort(([x],[y])=>((x-s.r+38)%38)-((y-s.r+38)%38)):week(focusRound).map(m=>[focusRound,m])
 return panel('赛程中心','英国当地日期 · '+(s.season?'本赛季为游戏模拟。':'前 16 轮为历史赛果，第 17 轮起为游戏模拟。')+'点击已完赛场次查看战报、全场最佳和球员评分。','<div class="actions">'+btn(names[s.id],'filterMine=true;render()',filterMine?'primary':'btn')+btn('全联赛','filterMine=false;render()',filterMine?'btn':'primary')+(!filterMine?'<select aria-label="选择轮次" onchange="focusRound=+this.value;render()">'+Array.from({length:38},(_,i)=>'<option '+(focusRound===i+1?'selected':'')+' value="'+(i+1)+'">第 '+(i+1)+' 轮</option>').join('')+'</select>':'')+'</div>'+gamesHTML(rows))
}
function leagueTable(){
 return '<section class="box lb-standings"><small>蓝线为前四，红线为降级区。点击队名查看球员。</small><div class="scroll"><table><thead><tr>'+['排名','球队','场次','胜','平','负','进球','失球','净胜','积分','近五场'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+table().map((t,i)=>'<tr class="'+(t===me()?'mine':'')+'">'+[i+1,btn(team(t.id),'inspectClub('+t.id+')','teamBtn'),t.form.length,t.w,t.d,t.l,t.gf,t.ga,sign(t.gd),'<b>'+t.pts+'</b>',form(t)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></section>'
}
function trend(){
 let arr=s.positions
 if(arr.length<2)return ''
 let points=arr.map((r,i)=>(10+i*580/(arr.length-1))+','+(8+(r-1)*5))
 return '<div class="trend"><div class="heading"><strong>联赛排名走势</strong><small>最高第 '+Math.min(...arr)+' 名</small></div><svg viewBox="0 0 600 114" width="100%" role="img" aria-label="各轮排名变化"><rect x="0" y="90.5" width="600" height="23" fill="#ff35441c"/><path stroke="#ef495680" stroke-dasharray="4 4" d="M0 90.5h600"/><path stroke="#39434f" d="M0 26H600M0 58H600"/><polyline fill="none" stroke="#f3f5fa" stroke-width="2.5" stroke-linejoin="round" points="'+points.join(' ')+'"/>'+points.map((x,i)=>'<circle cx="'+x.split(',')[0]+'" cy="'+x.split(',')[1]+'" r="3.5" fill="'+(arr[i]>17?'#fa4652':'#3bd09e')+'"><title>第 '+((s.season?0:16)+i)+' 轮 · 第 '+arr[i]+' 名</title></circle>').join('')+'</svg><div class="heading"><small>接手时第 '+arr[0]+' 名</small><small>红色区域为降级区</small><small>第 '+me().form.length+' 轮 · 第 '+rank()+' 名</small></div></div>'
}
function journal(){
 return panel('执教日志',names[s.id]+' · 本赛季已完成 '+(me().form.length-(s.season?0:16))+' 场比赛。',trend()+s.log.map(e=>'<article class="entry"><small>第 '+e.r+' 轮</small><strong>'+e.title+'</strong><p>'+e.msg+'</p></article>').join('')||'<p>做出第一个决定后，记录将保存在这里。</p>')
}
function select(ids,val,action){
 return '<select onchange="'+action+'">'+ids.map(i=>'<option value="'+i+'" '+(val===i?'selected':'')+'>'+names[i]+'</option>').join('')+'</select>'
}
function alter(){
 let ids=table().slice(0,17).map(t=>t.id).concat(s.promoted)
 if(!ids.includes(s.prediction.champ))s.prediction.champ=ids[0]
 if(!ids.includes(s.prediction.drop))s.prediction.drop=ids[19]
 s.forecast=null;render()
}
function runPrediction(){
 if(s.prediction.champ===s.prediction.drop)return dialog('请检查预测','<p>同一队不能既夺冠又降级。</p>')
 forecast();render();$('forecast').scrollIntoView()
}
function oldEnding(){
 let t=table(),your=me(),ids=t.slice(0,17).map(x=>x.id).concat(s.promoted),p=s.prediction,down=rank()>17
 let results=your.form.slice(16),history=['w','d','l'].map(f=>results.filter(x=>x===f).length)
 let intro='<section class="hero scene0">'+lineupBanner()+'<div class="kicker"><strong>赛季收官</strong> 2026/27</div><h1 class="sm">'+names[s.id]+(down?'降级':rank()===1?'夺冠！':rank()<=goal(s.id)?'达成目标':'未达目标')+'</h1><p>第 '+rank()+' 名 · '+your.pts+' 分　接手后 '+history[0]+' 胜 '+history[1]+' 平 '+history[2]+' 负</p>'+btn('查看最终积分榜','nav(2)','glass')+'</section>'
 let f=s.forecast
 return intro+'<section class="box page"><h2>赛季回顾</h2><p>董事会信任 '+s.trust+' · 球队士气 '+s.mood+'。'+(s.trust>=70?'主席愿意围绕你的想法继续建队。':s.trust>=40?'董事会要求你提交下赛季的建队计划。':'董事会将讨论教练组的去留。')+(s.mood>=70?' 队长代表全队在发布会上力挺你。':s.mood<40?' 队员们对训练安排仍有异议。':'')+'</p>'+trend()+'<h2>预测 2027/28 赛季</h2><p>本季冠军为'+names[t[0].id]+'，'+t.slice(17).map(x=>names[x.id]).join('、')+'降级。先选出三支假想升班马，再写下你的预测。模拟会参考本季表现、转会与阵容波动。</p><div class="fields">'+s.promoted.map((v,j)=>'<label>升班马 '+(j+1)+select([20,21,22,23,24,25,26,27].filter(i=>!s.promoted.includes(i)||v===i),v,'s.promoted['+j+']=+this.value;alter()')+'</label>').join('')+(down?'':'<label>本队夏窗策略<select onchange="s.summer=+this.value;alter()">'+['维持阵容','重金引援','出售主力'].map((x,i)=>'<option value="'+i+'" '+(i===s.summer?'selected':'')+'>'+x+'</option>').join('')+'</select></label>')+'<label>冠军预测'+select(ids,p.champ,'s.prediction.champ=+this.value;alter()')+'</label><label>降级热门'+select(ids,p.drop,'s.prediction.drop=+this.value;alter()')+'</label></div><div class="actions">'+btn('模拟 300 个赛季','runPrediction()','primary')+btn('重新执教','clubs()')+'</div><div id="forecast">'+(f?'<h3>下赛季模拟结果</h3><p>'+names[p.champ]+'夺冠概率约 '+f.find(x=>x.id===p.champ).win+'%，'+names[p.drop]+'降级概率约 '+f.find(x=>x.id===p.drop).down+'%。按平均积分排序，仅供游戏参考。</p><div class="scroll"><table><thead><tr><th>#</th><th>球队</th><th>均分</th><th>夺冠</th><th>前四</th><th>降级</th></tr></thead><tbody>'+f.map((x,i)=>'<tr class="'+(x.id===s.id?'mine':'')+'"><td>'+(i+1)+'</td><td>'+team(x.id)+'</td><td>'+x.pts+'</td><td>'+x.win+'%</td><td>'+x.top+'%</td><td>'+x.down+'%</td></tr>').join('')+'</tbody></table></div>':'')+'</div></section>'
}
function settings(){dialog('生涯设置','<p>'+names[s.id]+' · 第 '+s.r+' 轮 · '+(saved?'进度自动保存在此浏览器中。':'当前浏览器无法保存，请勿刷新。')+'</p><div class="actions">'+btn('玩法与数据','info()')+btn('导出存档','exportSave()')+btn('读取存档',"$('file').click()")+btn('更换球队','clubs()','primary')+'</div><input id="file" type="file" accept=".json" hidden onchange="importSave(this.files[0])">')}
function exportSave(){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));link.download='主帅存档-'+codes[s.id]+'-'+s.r+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function valid(v){
 return v&&Array.isArray(v.positions)&&v.games?.length===380&&v.teams?.length===20&&Number.isInteger(v.id)&&v.id>=0&&v.id<20&&Number.isInteger(v.r)&&v.r>=(v.season?1:17)&&v.r<=38&&Number.isInteger(v.step)&&v.step>=0&&v.step<=4&&!/[<>&]/.test(JSON.stringify(v))&&!JSON.stringify(v).includes(String.fromCharCode(92,34))&&(!v.rosters||(v.rosters.length===20&&v.rosters.every(row=>row.length>=11&&row.every(id=>idMap.has(id)))&&new Set(v.rosters.flat()).size===v.rosters.flat().length&&[320,400].includes(v.rosters.flat().filter(c=>c<10000000).length)))&&Object.values(v).every(x=>typeof x!=='string'||!/[\u0022\u0027]/.test(x))&&v.promoted?.every?.(x=>Number.isInteger(x)&&x>=20&&x<=27)!==false
}
async function importSave(file){
 if(!file)return
 let old=s
 try{
 let v=JSON.parse(await file.text());if(!valid(v))throw Error()
 if(!confirm('使用这份存档替换'+names[v.id]+'的进度？'))return
 s=v;setupSquad();nav(0);modal.close()
 }catch{ s=old;if(s)nav(0);else clubs();dialog('读取失败','<p>请选择由本游戏导出的 JSON 存档。</p>') }
}
function info(){dialog('玩法与数据','<h3>生涯目标</h3><p>'+(s&&page!==-1?names[s.id]+'的目标是'+objective(s.id)+'，联赛排名前 '+goal(s.id)+' 名即达标。':'从 20 队中自由选择，每队独立存档。')+'点击任一选项立即推进。士气、体能和本场临场加成影响进球机会，伤停会削弱实力。第 19、23 轮赛前，信任达到 55 或 70，按初始预算比例追加资金。信任也影响赛季评价。体力用 0–100 表示比赛余力。上场位置、节奏、年龄和出场分钟决定消耗，赛后按各队赛程间隔恢复。未登场的替补不消耗比赛体力。恢复趋势参考 <a href="https://europepmc.org/article/MED/23046224" target="_blank" rel="noopener">足球赛后恢复研究</a>，具体数值为游戏模拟。其他 9 场在你完赛时一同结算。</p><h3>谈判与还价</h3><p>每个阶段有三次提交机会，沟通和场外消息不占次数。对方在同一窗口做出的让步会保留。点击采用还价可直接填入对方的最新条件。低价试探太多次可能导致对方结束谈判。</p><h3>数据截至 2026 年 12 月 25 日</h3><p>按积分、净胜球、进球排序，完全相同按球队代码排序。赛程以英国当地日期为准，后续改期不会自动更新。前 16 轮赛果来自 <a href="https://eplnews.com/premier-league-results/" target="_blank" rel="noopener">EPLNews</a>，对照 <a href="https://www.plstandings.com/table/2026-27/matchweek-16" target="_blank" rel="noopener">PLStandings</a>。<a href="https://www.premierleague.com/en/news/4675097/all-380-fixtures-2026-27" target="_blank" rel="noopener">英超赛程</a> · <a href="https://www.premierleague.com/en/news/4508636/january-2027-transfer-window-all-you-need-to-know/" target="_blank" rel="noopener">冬窗日期</a> · <a href="https://www.skysports.com/championship-table" target="_blank" rel="noopener">英冠参考</a></p><p>以进失球、近期表现、主场及游戏实力估值计算进球期望，按泊松分布抽取比分。资金、转会、事件及战报均为模拟。前 16 轮球员表现、头像和队徽来自 <a href="https://fantasy.premierleague.com/" target="_blank" rel="noopener">英超官方 FPL</a>。英超每队 20 人，首发与位置为游戏编排。其他四大联赛覆盖 76 家俱乐部的 605 名精选球员，参考 <a href="https://www.espn.com/soccer/" target="_blank" rel="noopener">ESPN</a> 球队资料。薪资、合同年限、身价和交易意愿均为模拟。六维采用统一位置权重，依据 FPL、ESPN、五大联赛历史技术统计及 Transfermarkt 历史身价等数据估算；缺失项使用位置平均和小样本修正。基础评分不会因球队、首发位置、球星名单或编号而改变。近期表现、体能和当日状态分别影响本场能力。比赛中首发适配和状态影响机会与体能消耗。下季采用虚拟双循环赛程，预测仅供娱乐。</p><h3>换人与租借</h3><p>赛前可调整 11 名首发和最多 9 名替补。常规比赛有 5 个换人名额，比赛中的 3 次换人机会不含中场休息。本游戏只开放中场换人，不模拟额外脑震荡替补。英格兰俱乐部租将最多同时 2 人，同一母队最多 1 人，面对母队时需回避。规则参考 <a href="https://www.premierleague.com/en/news/2555680" target="_blank" rel="noopener">英超换人规则</a> 和 <a href="https://www.premierleague.com/en/news/464747" target="_blank" rel="noopener">租借规则</a>。</p>'+credits())}



