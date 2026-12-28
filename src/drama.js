// Stories contain only text, options and player IDs. Saving and returning never rerolls an offer.
function storyData(){
 const x=s.story
 return x&&x.round===s.r&&x.phase===(s.step===0?'pre':s.step===3?'post':null)?x.data:null
}
function storyRibbon(){
 if(!storyData())return ''
 const x=s.story,who=x.actor&&playerByCode(x.actor)
 const portrait=who?'<button class="story-who" onclick="showPlayer('+Number(who.code)+')">'+playerFace(who,31)+'<span>'+who.name+'</span>'+ico('right',13)+'</button>':''
 const trail=x.origin?'第 '+x.origin+' 轮后续':x.due?'第 '+x.due+' 轮跟进':''
 return '<div class="story-ribbon"><span>'+x.tag+'</span>'+portrait+(trail?'<span class="story-trail">'+trail+'</span>':'')+'</div>'
}
function afterStoryChoice(i){
 if(!storyData())return
 const x=s.story
 if(x.due){
  s.plot.pending.push({id:x.id,round:x.round,phase:x.nextPhase,due:x.due,choice:i,actor:x.actor,op:x.op,place:x.place})
  log('后续安排','第 '+x.due+' 轮'+(x.nextPhase==='pre'?'赛前':'赛后')+'跟进「'+x.data[0]+'」')
 }
 s.story=null
}
function dealStory(phase){
 const stamp=s.r+'-'+phase
 if(s.storyStamp===stamp)return
 s.storyStamp=stamp
 s.story=null
 const before=phase==='pre'
 if(s.r===38||before&&[1,17,23,30].includes(s.r))return
 const plot=s.plot??={seen:[],pending:[]}
 const pending=plot.pending.findIndex(x=>x.phase===phase&&x.due<=s.r)
 if(pending!==-1){
  const prev=plot.pending.splice(pending,1)[0]
  const next=storyFollowup(prev)
  if(next){
   s.story={phase,round:s.r,id:prev.id+'-follow',actor:prev.actor,origin:prev.round,tag:next[0],data:next.slice(1)}
   return
  }
 }
 // Keep the original deck in rotation, with each card appearing at most once per career.
 const relevant=i=>before||i!==1||s.reports?.[s.r]?.subs?.some(x=>playerByCode(x.out)?.age>=29)
 const original=(before?pre:post)[s.event],fresh=original&&relevant(s.event)&&!s.log.some(row=>row.title===original[0])
 const candidates=[]
 function add(id,weight,tag,actor,title,description,choices,follow){
  if(plot.seen.includes(id))return
  const x={id,weight,tag,phase,round:s.r,op:opp(),place:rank(),actor:actor?.code||null,data:[title,description,choices]}
  if(follow){
   let [nextPhase,delay]=follow,due=s.r+delay
   while(due<38&&((nextPhase==='pre'&&[23,30].includes(due))||plot.pending.some(p=>p.phase===nextPhase&&p.due===due)))due++
   if(due>37||plot.pending.length>=2)return
   Object.assign(x,{due,nextPhase})
  }
  candidates.push(x)
 }
 moreSituations(add,before)
 if(before)storyBefore(add)
 else storyAfter(add)
 if(!candidates.length){
  if(!fresh){
   const list=before?pre:post,limit=before?list.length-4:6
   const unused=Array.from({length:limit},(_,i)=>i).filter(i=>relevant(i)&&(i||!before)&&!s.log.some(row=>row.title===list[i][0]))
   if(unused.length)s.event=pick(unused)
  }
  return
 }
 const priority=Math.max(...candidates.map(x=>x.weight))
 if(fresh&&Math.random()<(priority>=7?0:priority>=4?.12:.32))return
 const finalists=candidates.filter(c=>c.weight>=priority-1)
 s.story=pick(finalists)
 plot.seen.push(s.story.id)
}
function storyBefore(add){
 const pos=rank(),us=me(),rival=opp(),them=names[rival],home=match()[1]===s.id
 const list=table(),other=list.indexOf(s.teams[rival])+1,xi=matchSquad(s.id),visitors=matchSquad(rival)
 const spare=players(s.id).slice(11).filter(p=>p.code!==s.outPlayer&&p.pos!=='GK'&&xi.some(t=>t.pos===p.pos)&&!(typeof unavailable==='function'&&unavailable(p)))
 const form=us.form.slice(-3).join(''),namesake=names[s.id]
 const derby=[[0,11,'北伦敦'],[1,19,'曼彻斯特'],[3,13,'默西塞德'],[7,15,'泰恩威尔'],[9,16,'西伦敦'],[5,16,'西伦敦']].find(([a,b])=>(a===s.id&&b===rival)||(a===rival&&b===s.id))
 const best=xs=>[...xs].sort((a,b)=>b.ovr-a.ovr)[0]
 const opponent=best(visitors.filter(p=>p.pos==='FW'))||best(visitors)
 const midfielder=best(xi.filter(p=>p.pos==='MF'))||best(xi)
 const starter=best(xi.filter(p=>p.pos==='FW'))||best(xi)
 const fatigue=[...xi].sort((a,b)=>condition(a).fitness-condition(b).fitness)[0]
 const focus=[...xi].sort((a,b)=>(s.matchDay?.today?.[b.code]??0)-(s.matchDay?.today?.[a.code]??0))[0]
 const loan=s.transactions?.find(tr=>tr.to===s.id&&tr.r<s.r&&s.r-tr.r<=3&&players(s.id).some(p=>p.code===tr.code))
 const reunion=s.transactions?.find(tr=>tr.to===s.id&&tr.from===rival&&tr.r<s.r&&players(s.id).some(p=>p.code===tr.code))
 const days=n=>Date.UTC(n>800?2026:2027,Math.floor(n/100)-1,n%100)/86400000
 const gap=days(match()[0])-days(match(s.r-1)[0])
 if(derby)add('derby',10,'德比赛前',midfielder,derby[2]+'德比的袖标',
  '对阵'+them+'前，'+midfielder.name+'提议让全队在通道里就听见看台的歌声。助教却担心，情绪太早上来会坏了开局。',
  [['让队长把大家带到看台前','mood',8,'energy',-3],['拉上帘子，演练前十分钟','bonus',8,'mood',-3],['向球迷承诺拿下德比','bonus',11,'pledge',1]])
 if(pos<=4&&other<=4)add('top',9,'榜首集团',opponent,'这场比赛要冒多大风险？',
  '第 '+pos+' 名迎战第 '+other+' 名。对方锋线上的'+opponent.name+'擅长'+plans[opponent.fit][0]+'，助教想为他单独准备一场录像课。',
  [['模拟他的惯用跑位','bonus',9,'energy',-5],['让后卫自行分配盯人任务','mood',5,'bonus',-2],['取消加练，完整保留恢复时间','energy',7,'trust',-2]])
 if(pos>=15&&other>=15)add('safety',9,'保级对话',null,'赛前会上的两张积分榜',
  '你和'+them+'相差 '+Math.abs(us.pts-s.teams[rival].pts)+' 分。助教分别算了赢球和输球后的积分，想把两张表贴在门上。',
  [['只贴赢球后的积分','mood',7,'trust',-3],['关上门，练最后十分钟抢分','bonus',10,'energy',-6],['不看积分，给主力减量','energy',7,'bonus',-3]])
 if(s.r>=32&&pos<=2&&list[0].pts-list[1].pts<=5)add('race',8,'争冠冲刺',null,'冠军奖杯的拍摄邀请',
  names[list[0].id]+'与'+names[list[1].id]+'只差 '+(list[0].pts-list[1].pts)+' 分。转播方想提前录一段夺冠感言，并承诺封存到赛季结束。',
  [['主帅单独录制','trust',6,'mood',-3],['拒绝采访，专注训练','bonus',6,'trust',-3],['改录一段给球迷的感谢视频','mood',7,'energy',-3]])
 if(s.r>=31&&pos>=3&&pos<=8&&Math.abs(list[3].pts-us.pts)<=5)add('four',7,'前四之争',null,'四强席位的算盘',
  '第四名目前有 '+list[3].pts+' 分，你手里有 '+us.pts+' 分。董事们想知道，是否要提前准备下赛季双线作战的训练方案。',
  [['派助教去做准备','trust',7,'bonus',-3],['集中人手研究'+them,'bonus',8,'energy',-4],['让球员休整，周一再谈','energy',6,'trust',-3]])
 if(reunion){
  const p=playerByCode(reunion.code)
  add('reunion',10,'重逢旧主',p,'两件熟悉的球衣',
   p.name+'曾效力于'+them+'。'+(reunion.mode==='loan'?'根据租借协议，本轮他必须回避母队。':'对方球迷在看台上打出了欢迎他的横幅。')+'他希望在赛后和老队友见一面。',
   [['同意，让他代表全队致意','mood',7,'trust',-2],['让队长安排简短会面','trust',5,'mood',-2],['希望他专注于本队备战','bonus',6,'mood',-3]],['pre',1])
 }else if(loan){
  const p=playerByCode(loan.code)
  add('arrival',8,'冬窗新援',p,'新队友第一课',
   p.name+'从'+names[loan.from]+'来到'+namesake+'后，还在记队内的跑位口令。队长建议专门给他练一堂课。',
   [['派骨干陪他练习','mood',7,'energy',-4],['先按原有体系训练','bonus',6,'mood',-2],['拨款请专职分析师跟队','trust',6,'cash',-1]],['post',1])
 }
 if(gap<=4)add('schedule',7,'密集赛程',fatigue,'恢复课只剩一堂',
  '距离上轮只有 '+gap+' 天，'+fatigue.name+'的体能为 '+condition(fatigue).fitness+'。几位球员训练前围在按摩床边，问今天还练不练折返跑。',
  [['整队减量，留力比赛','energy',9,'bonus',-4],['缩短训练，只练攻防转换','bonus',5,'energy',-3],['加开理疗室到深夜','energy',7,'cash',-1]])
 if(s.hurt&&s.outPlayer){
  const p=playerByCode(s.outPlayer)
  add('physio',7,'队医办公室',p,'伤员席旁的战术板',
   p.name+'还要缺席 '+s.hurt+' 轮。他想坐在场边，帮接替自己的队友记录跑位。',
   [['让他加入教练席','mood',7,'trust',-2],['留在基地按时做康复','trust',5,'mood',-2],['安排远程录像连线','bonus',6,'cash',-1]])
 }
 if(spare.length&&s.r>=20){
  const eager=best(spare.filter(p=>!Object.values(s.reports||{}).slice(-2).some(r=>r.ratings?.some(x=>x.code===p.code))))
  if(eager)add('chance',5,'更衣室',eager,'给我一场首发',
   eager.name+'在最近两场战报里都没有出场记录。他想在这两轮内首发一次。你仍可在阵容页决定最终人选。',
   [['答应给他一次首发','mood',7,'trust',-2],['要求他先赢下训练对抗','bonus',6,'energy',-4],['明确当前的替补定位','trust',5,'mood',-3]],['post',1])
 }
 if(condition(fatigue).fitness<=55)add('overload',5,'体能预警',fatigue,'跑不满全场怎么办？',
  fatigue.name+'在最后一组折返跑里明显降速。体能教练请你把全队的训练强度也一起调低。',
  [['取消最后一组练习','energy',7,'bonus',-3],['按原强度完成训练','bonus',8,'risk',16],['安排分组理疗','energy',6,'cash',-1]])
 if(form==='www'||form==='lll')add('streak',6,'更衣室',null,form==='www'?'没人愿意打破的习惯':'三场败仗之后',
  form==='www'?'三连胜后，有人坚持必须坐同一辆大巴、穿同一套赛前训练服。后勤主管拿着新安排等你签字。':'三连败让球队在开场阶段变得格外谨慎。队长想让每人写下一个今天敢做的动作。',
  [['照顾更衣室的愿望','mood',8,'trust',-3],['按教练组的节奏走','trust',6,'mood',-3],['加一场短对抗找感觉','bonus',8,'energy',-5]])
 if(s.trust<40)add('audit',6,'董事会',null,'主席坐进了会议室',
  '董事会信任降到 '+s.trust+'。主席说，接下来的两场比赛至少拿到四分，才有理由让你继续主导引援。',
  [['把四分写进公开目标','bonus',8,'mood',-3],['争取只在内部考核','trust',5,'bonus',-3],['拒绝明确分数，保护更衣室','mood',7,'trust',-4]],['post',1])
 if((s.matchDay?.today?.[focus.code]??0)>=88)add('spark',5,'赛前热身',focus,'射门练习后的掌声',
  focus.name+'今天状态达到 '+s.matchDay.today[focus.code]+'。教练组想让他提前带队演练一次关键球战术。',
  [['让他带着队友演练','bonus',8,'energy',-4],['收起皮球，保存体能','energy',6,'bonus',-3],['把训练片段放上大屏','mood',6,'trust',-2]])
 if(s.mood<46)add('openMic',5,'更衣室',midfielder,'一张没署名的纸条',
  '纸条上写着“我们能不能自己开一次会？”'+midfielder.name+'说，球员们觉得战术会里能开口的人太少。',
  [['把会议室交给球员','mood',9,'bonus',-4],['按位置分组讨论','bonus',6,'energy',-3],['邀请运动心理师跟队','mood',7,'cash',-1]],['pre',2])
 if(s.r>=19&&s.r<=22&&s.cash<=12)add('budget',5,'转会快讯',null,'球探的最后一张机票',
  '转会预算只剩 £'+s.cash+'M。球探愿意暂缓这次出差，把钱留给最后的谈判。',
  [['改看录像，节省费用','cash',1,'trust',-2],['照常考察，支持球探组','trust',6,'cash',-1],['安排球探留下来研究对手','bonus',5,'trust',-2]])
 if(home)add('noise',3,'主场看台',null,'给看台留出三分钟',
  grounds[s.id]+'的球迷准备展开一幅巨型横幅，想让球员提早出场。你打算怎样安排最后三分钟？',
  [['提前结束战术会','mood',6,'bonus',-3],['保持原来的流程','trust',4,'mood',-2],['安排替补先向看台致意','mood',5,'energy',-2]],['post',1])
 else add('travel',3,'客场之旅',null,'末班车赶不上了',
  '球迷会来信说，从'+grounds[rival]+'返程的末班车太早。有人可能在比赛结束前就得离开。',
  [['俱乐部补贴返程大巴','mood',7,'cash',-1],['让队长录一段感谢视频','mood',4,'energy',-2],['专注于比赛，承诺全取三分','bonus',9,'pledge',1]],['pre',1])
 add('tutor',3,'青训基地',starter,'师徒配对的邀请',
  '一名青年队前锋总在抢点时启动过早。他请'+starter.name+'在本周抽空陪练，自己提前画了三张跑位图。',
  [['让两人多练半小时','mood',6,'energy',-3],['邀请青年队来旁听分析课','trust',5,'bonus',-2],['申请增设青训教练岗位','trust',7,'cash',-1]],['pre',2])
 add('mark',3,'对手观察',opponent,'两条不同的盯人路线',
  '分析师把'+opponent.name+'的跑位画在白板上。'+them+'一旦抢到球，他可能是第一个接应点。',
  [['安排专人跟防','bonus',7,'energy',-4],['相信原有站位','energy',5,'bonus',-2],['让球员自己讨论换防','mood',5,'trust',-2]])
 add('keeper',3,'门将训练',xi[0],'门将手套上的号码',
  xi[0].name+'把对手常用的点球落点编成数字写在手套上。他问你，还要不要为定位球专门留一堂课。',
  [['安排全队练习二点球','bonus',7,'energy',-4],['给门将组单独请陪练','bonus',6,'cash',-1],['信任他的判断','mood',5,'trust',-2]],['post',1])
}
function storyAfter(add){
 const r=s.reports?.[s.r]
 if(!r?.ratings?.length||!r.stats||!r.events)return
 const h=r.ids.indexOf(s.id),v=1-h,ours=r.score[h],theirs=r.score[v],w=ours-theirs,pos=rank()
 const stats=r.stats[h],against=r.stats[v],club=names[opp()],best=r.ratings.find(a=>a.side===h)
 const actor=playerByCode(best.code),goals=r.events.filter(e=>e.kind==='goal'),last=goals.at(-1)
 const card=r.events.find(e=>e.kind==='card'&&e.side===h),saved=stats.saves
 const goalsBy=r.ratings.find(p=>p.side===h&&p.goals>=2)
 if(s.r===37){
  const m=match(38),next=names[m[1]===s.id?m[2]:m[1]]
  add('lastWeek',7,'收官前夜',null,'还剩最后一个对手',
   '与'+club+'的比赛结束后，球员通道里的赛程表上只剩下'+next+'。队长提议，把最后一堂训练课向球迷开放。',
   [['开放半小时，邀请小球迷入场','mood',8,'energy',-3],['保留封闭训练时间','trust',6,'mood',-2],['安排球迷代表送来一封信','energy',4,'trust',-1]])
 }
 if(s.r>=34)add('album',3,'赛季影集',actor,'留给球迷的一页',
  '俱乐部正在收集本赛季最难忘的瞬间。'+actor.name+'拿着今晚的比赛用球，问你最想留下什么。',
  [['把球送给客场远征的球迷','mood',5,'trust',-2],['带回基地做青训展品','trust',5,'mood',-2],['为它录一段语音日记','mood',6,'energy',-3]])
 if(s.r>=32)add('junior',3,'赛季冲刺',null,'青年队主帅来借人',
  '青年队的收官战临近，青年队主帅想借一位分析师整理录像。你的团队刚刚拿到对阵'+club+'的全场资料。',
  [['让分析师帮忙两天','trust',6,'energy',-2],['找人临时支援青年队','mood',6,'cash',-1],['先保证一队的休息时间','energy',6,'trust',-3]])
 if(s.r>=30&&h===0)add('lights',3,'主场通道',null,'关灯前的十分钟',
  grounds[s.id]+'即将熄灯，几位看台志愿者还在整理围巾和旗帜。他们想请一队留张纪念照。',
  [['带全队去看台合影','mood',6,'energy',-3],['由教练组出面致谢','trust',5,'energy',-2],['留下签名球衣，早点回去','energy',4,'trust',-1]])
 if(s.r>=30&&h===1)add('train',3,'客场返程',null,'车厢里的投影仪',
  '离开'+grounds[r.ids[0]]+'后，列车上有一节空车厢。助教已经调出比赛录像，但有几名首发刚刚睡着。',
  [['只邀请醒着的队员参加','mood',5,'energy',-2],['关闭投影仪，全队补觉','energy',7,'trust',-3],['教练组先筛选片段','trust',4,'energy',-2]])
 const superSub=r.ratings.find(p=>p.side===h&&p.started===false&&p.goals+p.assists>0)
 const removed=r.ratings.find(p=>p.side===h&&p.started&&p.minutes===45&&p.rating>=7)
 if(superSub){
  const p=playerByCode(superSub.code)
  add('subgoal',8,'换人复盘',p,'四十五分钟的答卷',
   p.name+'中场才得到机会，却交出 '+superSub.goals+' 球 '+superSub.assists+' 助攻。媒体想知道，这次表现是否足以换来首发。',
   [['表扬他上场后的执行力','mood',6,'trust',-2],['强调首发还要看训练','trust',6,'mood',-2],['请他给青年队讲讲准备过程','trust',5,'energy',-2]])
 }else if(removed){
  const p=playerByCode(removed.code)
  add('suboff',6,'更衣室',p,'只踢了上半场',
   p.name+'上半场评分 '+removed.rating.toFixed(1)+'，却在中场被换下。散场后，他留下来问这次调整是否和自己的表现有关。',
   [['陪他重看上半场录像','mood',6,'energy',-2],['公开解释换人思路','trust',5,'mood',-3],['约好明天再聊，今晚先休息','energy',5,'trust',-2]])
 }
 if(last&&last.minute>=85&&Math.abs(w)<=1&&w*(last.side===h?1:-1)>=0){
  const good=last.side===h,p=playerByCode(last.actor)
  add('late',9,'终场时刻',p,'第 '+last.minute+' 分钟的转折',
   p.name+'在最后时刻'+(w===0?'扳平比分。':'打进制胜球。')+(good?'球迷已经在唱他的名字，记者想知道这次跑位是谁设计的。':'助教反复回放丢球前的十秒钟。你要在更衣室说些什么？'),
   good?[['把功劳给进球球员','mood',7,'trust',-2],['表扬整套战术部署','trust',5,'mood',-2],['让他带着全队谢场','mood',8,'energy',-4]]:
   [['把责任揽到自己身上','mood',7,'trust',-4],['立刻复盘最后一次防守','trust',6,'energy',-4],['让大家先回去休息','energy',6,'mood',-2]])
 }
 if(goalsBy){
  const p=playerByCode(goalsBy.code)
  add('scorer',7,'赛后采访',p,goalsBy.goals>=3?'比赛用球带回家':'两个进球，一段采访',
   p.name+'本场攻入 '+goalsBy.goals+' 球。电视台希望他留下接受专访，球队大巴的司机已经发来第三条消息。',
   [['全队等他，分享高光时刻','mood',7,'energy',-4],['只做简短采访','energy',5,'mood',-2],['安排单独返程，完成专访','trust',6,'cash',-1]],['pre',2])
 }
 if((r.before>17&&pos<=17)||(r.before<=17&&pos>17))add('redline',9,'积分榜',null,pos<=17?'终于跨过红线':'落入降级区',
  '本轮排名从第 '+r.before+' 变为第 '+pos+'。'+(pos<=17?'球员们想在返程前拍一张合影。':'队长问，明早要不要提前一个小时集合。'),
  [['安排全队谈话','mood',6,'energy',-3],['关掉手机，正常休息','energy',6,'trust',-2],['向董事会提交保级计划','trust',6,'mood',-3]])
 if(r.before!==pos&&(pos===1||r.before===1))add('lead',9,'积分榜',null,pos===1?'榜首换成了你的队名':'榜首易主',
  names[table()[0].id]+'以 '+table()[0].pts+' 分领跑。记者问你，今晚会不会把积分榜截图发到全队群里。',
  [['让队员记住今天','mood',7,'trust',-2],['只谈下一场比赛','trust',5,'mood',-2],['结束群访，提前休整','energy',5,'trust',-2]])
 if(r.half[h]<r.half[v]&&w>0||r.half[h]>r.half[v]&&w<0)add('turn',8,'战术复盘',null,w>0?'逆转之后':'到手的三分飞了',
  '从半场 '+r.half[h]+' 比 '+r.half[v]+' 到终场 '+ours+' 比 '+theirs+'，记者把焦点放在你中场选择的“'+changes[r.adjust][0]+'”上。',
  [['展示教练组的判断过程','trust',6,'energy',-3],['把话筒交给队长','mood',6,'trust',-2],['提前离开，保留战术细节','energy',5,'trust',-2]])
 if(saved>=5&&theirs<=1){
  const keeper=playerByCode(r.ratings.find(p=>p.side===h&&p.saves===saved)?.code)
  if(keeper)add('wall',6,'门将组',keeper,'一双忙碌的手套',
   keeper.name+'面对'+club+'完成 '+saved+' 次扑救。门将教练认为防线让对方起脚太轻松，想召集后卫开个短会。',
   [['让门将讲讲自己的视角','mood',6,'energy',-3],['严肃复盘站位问题','trust',6,'mood',-3],['让防线先休息','energy',6,'trust',-3]])
 }
 if(stats.xg-ours>1||stats.shots>=13&&ours===0)add('finish',6,'射门分析',null,'机会都去哪了？',
  '本场 '+stats.shots+' 脚射门，预期进球 '+stats.xg.toFixed(2)+'，实际打进 '+ours+' 球。前锋组想加练，但康复师反对。',
  [['只练十分钟单刀','trust',5,'energy',-4],['先让前锋回家放松','energy',7,'trust',-3],['请分析师剪辑好机会','mood',6,'cash',-1]],['post',2])
 if(stats.possession>=57&&w<=0)add('sterile',6,'战术复盘',null,'控球没能带来胜利',
  '控球率 '+stats.possession+'%，射正 '+stats.onTarget+' 次。中场和前锋争了十分钟，究竟是传慢了还是跑早了？',
  [['让两组人交换位置看录像','mood',7,'energy',-4],['由教练组统一安排','trust',5,'mood',-3],['暂停讨论，各自冷静','energy',5,'trust',-2]])
 if(stats.cards>=3||card)add('cards',5,'纪律会议',card&&playerByCode(card.actor),'哨声之后的争论',
  '本场全队领到 '+stats.cards+' 张黄牌。队长想跟裁判聊聊执法尺度，领队担心时间拖得太久。',
  [['陪队长去问清楚','mood',6,'energy',-3],['要求球员减少争辩','trust',5,'mood',-2],['让大家按时离开','energy',5,'trust',-3]])
 if(against.corners>=7)add('corners',4,'定位球',null,'角旗区的笔记',
  club+'获得了 '+against.corners+' 个角球。分析师将每次落点画成一张图，想在今晚发给队员。',
  [['让防守组一起过一遍','trust',5,'energy',-3],['请队长筛出关键片段','mood',4,'energy',-2],['留到明天再看','energy',5,'trust',-2]])
 if(w>0&&r.before>r.ids[v]+5)add('upset',5,'地方头条',actor,'赛后头版留给谁？',
  '击败'+club+'后，本地报纸为球队留出整版。队内评分最高的'+actor.name+'想邀请后勤人员一起入镜。',
  [['为全队拍一张大合照','mood',7,'energy',-3],['安排他和青训球员合影','trust',5,'energy',-2],['改日再约，先回基地','energy',6,'trust',-3]])
 if(s.plan===0)add('load',4,'训练监测',null,'高压打法的代价',
  '球队用高位压迫开场。'+(r.load?'首发球员本场平均消耗 '+r.load.mean+' 点体能。':'体能组整理了全队跑动记录。')+'康复教练想占用明天的战术课。',
  [['让出整节课','energy',7,'trust',-3],['只安排一组拉伸','energy',4,'mood',-1],['追加理疗预算','energy',8,'cash',-1]])
 if(w===0)add('stalemate',4,'发布会',null,'一分够不够？',
  '跟'+club+'战成 '+ours+' 比 '+theirs+' 后，主持人请你用一句话给今天的比赛定调。',
  [['“这分是全队拼回来的。”','mood',6,'trust',-2],['“我们本可以争取更多。”','trust',5,'mood',-2],['“今晚先休息。”','energy',6,'trust',-2]])
 if(w<0)add('low',4,'更衣室',actor,'衣柜前的战术板',
  '球队输给了'+club+'。'+actor.name+'仍拿着笔，在白板上把最后一次配合画了一遍又一遍。',
  [['坐下来陪他再看一遍','mood',6,'energy',-3],['召集助教做总结','trust',5,'energy',-2],['先让他去休息','energy',6,'mood',-2]])
 if(w>0)add('replay',4,'俱乐部频道',actor,'胜利之夜的镜头',
  '俱乐部想用更衣室录像剪一条庆祝短片。'+actor.name+'担心画面里拍到了白板上的跑位。',
  [['请队员挑选公开片段','mood',5,'energy',-2],['只公布教练组访谈','trust',5,'mood',-2],['取消拍摄，提前休整','energy',6,'trust',-3]])
 add('radio',3,'电台连线',actor,'电台最后一通电话',
  '一位小球迷问，'+actor.name+'拿到 '+best.rating.toFixed(1)+' 的队内最高评分，明天还要和别人一样训练吗？',
  [['“表现好也要坚持训练。”','trust',5,'mood',-2],['“他可以带全队做游戏。”','mood',5,'energy',-2],['“今晚大家都该早点睡。”','energy',5,'trust',-2]])
 add('clip',3,'视频分析',null,'球迷拍到的另一个角度',
  '一段从看台顶层拍摄的短片把两队距离拍得一清二楚。教练组想把它和转播画面对照研究。',
  [['邀请拍摄者来基地交流','mood',6,'energy',-3],['让教练组写报告','trust',5,'energy',-2],['把复盘留到下次训练','energy',5,'trust',-2]])
}
function storyFollowup(x){
 const who=playerByCode(x.actor),name=who?.name||'队员',still=who&&players(s.id).some(t=>t.code===who.code)
 const last=Math.min(x.round+1,s.r-(s.step===0?1:0))
 const rounds=[s.reports?.[x.round],last>x.round?s.reports?.[last]:null].filter(Boolean)
 const pts=sum(me().form.slice(x.round-1,last).map(f=>f==='w'?3:f==='d'?1:0))
 const appear=rounds.filter(t=>t.ratings?.some(q=>q.code===x.actor&&q.side===t.ids.indexOf(s.id)&&q.started!==false))
 const goals=sum(appear.map(t=>t.ratings.find(q=>q.code===x.actor).goals))
 const decision=list=>list[x.choice]
 const clinic=[['腾出训练时间分享心得','mood',6,'energy',-3],['按教练组计划做专项练习','bonus',7,'energy',-4],['留一堂课恢复','energy',6,'bonus',-3]]
 const publicTalk=[['请队长代表球员发言','mood',6,'trust',-3],['向董事会提交详细说明','trust',6,'energy',-3],['结束会谈，让全队先休整','energy',6,'trust',-3]]
 switch(x.id){
 case 'chance':{
  if(!still)return ['转会回访','来自新东家的短信',name+'离队后发来短信，感谢你当时愿意听他谈出场时间。记者想知道你如何看待这次分手。',publicTalk]
  const start=decision(['你答应过给他首发。','你要求他先赢下训练对抗。','你明确告诉过他，现阶段只能当替补。'])
  if(appear.length)return ['首发之约','名字出现在首发名单上',start+name+'在约定的两轮里首发 '+appear.length+' 次，打进 '+goals+' 球。现在他想知道，自己能否继续参与竞争。',
   [['在更衣室肯定他的努力','mood',7,'trust',-2],['坚持逐场选人','trust',6,'mood',-2],['安排单独复盘','mood',5,'energy',-2]]]
  return ['首发之约',x.choice===0?'没能兑现的承诺':'两轮之后仍在等待',start+name+'两轮都没有进入首发名单。他把训练记录摊在了你面前。',
   [['向他解释选人依据','mood',4,'energy',-3],['承认沟通不足，承担责任','mood',x.choice===0?6:5,'trust',x.choice===0?-6:-3],['请队长宣布竞争规则','trust',4,'mood',-4]]]
 }
 case 'reunion':return ['重逢回信','旧球衣上的签名',decision(['队员们和老朋友见了面。','队长把会面安排在球员通道。','两队没能聊上几句。'])+names[x.op]+'寄来一件全队签名的球衣，感谢'+name+'过去的付出。你打算怎么做？',
  [['请他给队友讲讲那段经历','mood',6,'energy',-3],['回赠一件本队签名球衣','trust',5,'mood',-1],['把礼物交给他，继续训练','bonus',5,'energy',-3]]]
 case 'arrival':return ['新援回访','战术口令听懂了吗？',decision(['骨干球员陪他练过跑位。','你选择了照常训练。','分析师为他剪了专属录像。'])+name+'两轮里首发 '+appear.length+' 次。'+(appear.length?'他想把笔记分享给队友。':'他想旁听一次教练会议，争取更多机会。'),
  [['请他把笔记拿到会议室','mood',6,'energy',-2],['为他安排一对一辅导','trust',6,'cash',-1],['交给队内老将照应','energy',5,'trust',-2]]]
 case 'audit':{
  const passed=pts>=4
  return ['董事会回访',passed?'两轮考核过关':'四分目标落空',decision(['你曾公开答应拿四分。','你让考核留在内部。','你没有公开承诺分数。'])+'两轮拿到 '+pts+' 分，主席请你回办公室谈下一步。',passed?
  [['申请一笔青训补助','cash',2,'trust',-2],['让全队分享考核成果','mood',7,'trust',2],['提交下一阶段计划','trust',9,'energy',-3]]:
  [['承担考核责任','mood',6,'trust',x.choice===0?-7:-4],['增加集体训练','trust',5,'energy',-5],['为教练组争取时间','energy',5,'trust',-4]]]
 }
 case 'openMic':return ['球员会议','第二张纸条',decision(['球员自己开会后','各位置分组讨论后','心理师来访后'])+'，这次的纸条上有十一人签名。大家想把五分钟自由发言留在每次战术会的开头。',clinic]
 case 'noise':return ['看台回信','横幅背后的故事',decision(['你让球员提前到场。','你让仪式照常进行。','你派替补提前致意。'])+'球迷会寄来了对阵'+names[x.op]+'时的照片，问能否请球队在横幅上签名拍卖。',
  [['全队签名，收益交给社区','mood',7,'energy',-3],['俱乐部配捐','trust',7,'cash',-1],['交给青训代表代办','energy',5,'trust',-2]]]
 case 'travel':return ['客场回信','从'+grounds[x.op]+'寄出的照片',decision(['你补贴了球迷返程车费。','队长的感谢视频在球迷群里传开了。',pts===3?'球队兑现了全取三分的诺言。':'球队没能兑现赢球的承诺。'])+'客队看台的照片到了，队长问你要不要把它挂在球员通道里。',
  [['请球迷代表来揭幕','mood',7,'energy',-3],['赛前会上放映照片','bonus',5,'trust',-2],['请俱乐部代为回信','energy',4,'mood',-1]]]
 case 'tutor':return ['青训回访','跑位图上的第四条线',decision(['陪练过后','参加分析课后','新教练到岗后'])+'，青年队前锋在训练赛中抢点破门。他把第四张跑位图送到一队，希望得到下一次指导。',clinic]
 case 'keeper':{
  const r=rounds[0],count=r?.stats?.[r.ids.indexOf(s.id)]?.saves
  return ['门将组回访','手套送到了青训营',decision(['练过二点球之后，','单独陪练之后，','按自己的节奏备战后，'])+'球队在对阵'+names[x.op]+'时完成 '+(count??0)+' 次扑救。门将组想把标着落点的手套留给青年队。',
   [['让门将现场做示范','mood',6,'energy',-3],['整理视频给青年队','trust',6,'cash',-1],['交给青训主管安排','energy',5,'trust',-2]]]
 }
 case 'scorer':return ['球员回访','那段采访还在热播',decision(['全队陪他等到采访结束。','简短采访里最有趣的一句话被反复转发。','单独返程为采访留够了时间。'])+'电视台想邀请'+name+'讲讲对阵'+names[x.op]+'时的跑位。'+(still?'你打算如何安排？':'节目组想要当时的训练片段。'),
  [['教练组参与录制','trust',6,'energy',-3],['保留战术细节，闭门研究','bonus',7,'mood',-2],['改为与球迷线上交流','mood',6,'bonus',-2]]]
 case 'finish':{
  const now=match(),goals=now[1]===s.id?now[3]:now[4]
  return ['前锋组回访',goals?'射门练习的答卷':'球门还差几厘米',decision(['加练单刀后','给前锋放假后','剪辑机会集锦后'])+'，球队本轮打进 '+goals+' 球。队长把今天的射门图和上次对阵'+names[x.op]+'的摆在了一起。',publicTalk]
 }
 }
}
