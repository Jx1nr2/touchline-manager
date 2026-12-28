// Standing requests survive a rejected bid and a reopened negotiation within the same window.
function initialiseLimits(t,prior=null){
 const q=t.q
 if(t.limits)return
 t.limits=true
 t.counter=q.sell?Math.min(q.bidderFunds,Math.max(q.ask,t.counter||0)):Math.min(q.ask,t.counter||q.ask)
 t.wageAsk=q.needWage;t.shareAsk=75;t.compAsk=money(Math.max(.3,q.wage*.015))
 t.incidents={}
 if(prior&&prior.q.from===q.from&&prior.q.to===q.to&&(prior.round<=3)===(t.round<=3)&&prior.stage!=='signed'){
  t.counter=q.sell?Math.min(q.bidderFunds,Math.max(t.counter,prior.counter||0)):Math.min(t.counter,prior.counter||q.ask)
  t.wageAsk=Math.min(t.wageAsk,prior.wageAsk??t.wageAsk)
  t.shareAsk=Math.min(t.shareAsk,prior.shareAsk??75)
  t.compAsk=Math.min(t.compAsk,prior.compAsk??t.compAsk)
  t.incidents={...prior.incidents}
 }
 if(prior){t.fee=t.counter;t.wage=t.wageAsk;t.share=t.shareAsk}
 if(t.stage==='club'&&!q.sell)t.fee=Math.min(t.fee,t.counter)
 if(t.stage==='player'&&!q.loan&&!q.sell)t.wage=Math.min(t.wage,t.wageAsk)
}
function improveFee(t,percent){
 const q=t.q,change=Math.max(.1,money(q.ask*percent/100))
 if(q.sell){
  t.counter=Math.max(t.counter,money(Math.min(q.bidderFunds,q.ask*1.16,t.counter+change)))
  t.fee=Math.max(t.fee,t.counter)
 }else{
  t.counter=Math.min(t.counter,money(Math.max(.1,q.ask*(q.rival?.90:.79),t.counter-change)))
  t.fee=Math.min(t.fee,t.counter)
 }
}
function improveSalary(t,percent){
 if(t.q.sell){t.compAsk=money(Math.max(0,t.compAsk-Math.max(.1,t.compAsk*percent/15)));return}
 if(t.q.loan)return
 t.wageAsk=Math.min(t.wageAsk,Math.max(Math.ceil(t.q.needWage*.83),t.wageAsk-Math.max(1,Math.round(t.q.needWage*percent/100))))
 t.wage=Math.min(t.wage,t.wageAsk)
}
function clubBid(t){
 if(t.stage!=='club')return
 if(!canNegotiate(t))return dialog('谈判条件变化','<p>谈判资格或对方的阵容已经改变，请返回转会市场查看。</p>')
 initialiseLimits(t)
 const q=t.q
 if(q.sell)t.fee=Math.max(t.counter,t.fee)
 else t.fee=Math.min(t.counter,t.fee)
 if(!q.sell&&s.cash<t.fee)return
 if(!(t.fee>0))return
 t.turn++
 const ratio=q.sell?t.counter/t.fee:t.fee/t.counter
 const shareOK=!q.loan||t.share>=t.shareAsk
 const margin=clamp((t.club-45)*.0011,0,.042)
 t.chat.push([2,(q.sell?'要价 ':q.loan?'租借费 ':'转会费 ')+fmt(t.fee)+(q.loan?'，承担 '+t.share+'% 工资。':'。')])
 if(shareOK&&ratio>=1-margin-.0001&&(!q.sell||t.fee<=q.bidderFunds)){
  t.club=100;t.stage='player';t.counter=t.fee
  if(q.loan)t.shareAsk=t.share
  t.chat.push([0,'俱乐部同意这份条件，接下来需要球员本人点头。'],[1,q.sell?'我想了解转会对我的发展有什么好处。':q.loan?'我不想继续坐板凳，希望能得到'+roleTerms[q.role]+'的机会。':'我希望担任'+roleTerms[q.role]+'，周薪期望为 '+salary(t.wageAsk)+'。'])
  if(q.sell){t.role=q.role;t.wage=q.needWage;t.years=3}
 }else if(ratio<.54||t.turn>=3){
  t.club=0;closeTalk(t,'双方分歧太大，本轮谈判到此为止。')
 }else{
  improveFee(t,ratio>=.85?4:2)
  if(q.loan&&!shareOK)t.shareAsk=Math.max(50,t.shareAsk-5)
  t.chat.push([0,(q.sell?'买方当前可以支付 ':'目前我们可以接受 ')+fmt(t.counter)+(q.loan?'，由你方承担 '+t.shareAsk+'% 工资。':'。')])
 }
 showTalk(t)
}
function playerMood(t){
 initialiseLimits(t)
 const q=t.q,age=playerByCode(t.code).age
 const shortfall=t.role<q.role,wrongTerm=!q.loan&&!q.sell&&t.years<(age<28?3:age>=31?2:1)
 const payRatio=t.wage/t.wageAsk
 const mood=t.player+(t.role-q.role)*16+(q.loan||q.sell?0:(payRatio-1)*110)+(wrongTerm?-22:0)+Math.min(26,t.bonus*1000/(q.wage*.72))
 return {shortfall,wrongTerm,payRatio,mood}
}
function playerBid(t){
 if(t.stage!=='player')return
 if(!canNegotiate(t))return dialog('条件已变化','<p>对方预算或阵容情况已变化，请在下一轮重新联系。</p>')
 initialiseLimits(t)
 const q=t.q
 if(!q.sell&&!q.loan)t.wage=Math.min(t.wage,t.wageAsk)
 if(!affordable(t))return
 t.tries++
 const {shortfall,wrongTerm,payRatio,mood}=playerMood(t)
 t.chat.push([2,q.sell?'买家承诺'+roleTerms[q.role]+'，离队奖金 '+fmt(t.bonus)+'。':roleTerms[t.role]+(q.loan?'，租期至赛季末。':' · '+t.years+' 年 · '+salary(t.wage)+' · 签字费 '+fmt(t.bonus))])
 const consent=q.sell?mood>=46||t.bonus>=t.compAsk:q.loan?mood>=39:payRatio>=1&&mood>=28||payRatio>=.93&&mood>=58
 if(!shortfall&&!wrongTerm&&consent){
  if(!q.sell&&!q.loan)t.wageAsk=t.wage
  t.player=100;t.stage='final'
  t.chat.push([1,'这些条件对我很合适，可以准备签字了。'])
 }else if(t.tries>=3){t.player=0;closeTalk(t,'我决定暂时留队。下轮再联系吧。')}
 else{
  improveSalary(t,payRatio>=.85?4:2)
  const msg=shortfall?'我至少需要'+roleTerms[q.role]+'的地位。':wrongTerm?'我希望合同至少有 '+(playerByCode(t.code).age<28?3:2)+' 年。':q.sell?'离队补偿可以让到 '+fmt(t.compAsk)+'。':q.loan||payRatio>=1&&mood<28?'我还在犹豫，希望你能说说出场规划。':'待遇方面我愿意再让一步。'
  t.chat.push([1,msg+(!q.sell&&!q.loan?'目前周薪要求 '+salary(t.wageAsk)+'。':'')])
 }
 showTalk(t)
}
const incidents={
 buy:[
 ['替代者已经谈妥','对方总监希望赶在下一次训练前确定阵容。','配合注册时间','让球探分享替补名单'],
 ['报价被当地电台曝光','记者正在训练场外追问细节。','双方同步澄清','请队长帮忙保密'],
 ['青训教练来电','母队很在意自己培养的球员能否继续成长。','分享个人训练安排','邀请教练旁听训练'],
 ['体检档期重合','两家俱乐部同一天安排了体检。','协调共用体检中心','派队医到客场'],
 ['告别赛的门票','球迷会希望他先向主场看台告别。','给告别活动留时间','安排两地球迷连线'],
 ['董事会临时审价','财务主管要求解释你们的估值。','出示同位置成交案例','安排两位总监面谈']
 ],
 loan:[
 ['母队索要成长报告','对方青训部门担心失去跟踪。','开放训练记录','安排每月教练连线'],
 ['比赛录像归属','对方分析师需要完整的无球镜头。','共享录像剪辑','开放指定训练日'],
 ['返队时间冲突','母队希望球员赶上季前集训。','协助安排行程','协调两队体能计划'],
 ['租将的住宿','短租房源临时取消，母队有些顾虑。','提供球员公寓','找同乡队友接应'],
 ['母队担心过度使用','对方要求说明密集赛程的安排。','提交恢复方案','安排队医沟通'],
 ['工资明细待确认','两边财务对报销流程有不同意见。','统一月结日期','提供统一工资清单']
 ],
 sell:[
 ['买家刚卖掉主力','对方急需填补阵容空缺。','要求释放追加预算','让球员参加视频会议'],
 ['第二家球会问价','买方总监询问谈判进展。','要求改进报价','优先安排单独会面'],
 ['球衣销量报告','买家想了解球员的市场号召力。','分享商业报告','邀请球迷代表交流'],
 ['报名名单即将提交','新教练不想错过注册时间。','争取加快付款','协调优先办理手续']
 ],
 player:[
 ['家属考察新城市','球员担心家人难以适应新环境。','协调安家服务','安排家属实地看房'],
 ['球衣号码冲突','心仪号码已有主人。','提供备选号码','请队长当面沟通'],
 ['经纪团队换人','新经纪人要重新核对合同。','逐条确认权益','安排私下会面'],
 ['国家队考察','球员希望保持比赛节奏。','展示训练负荷管理','安排与位置教练对话'],
 ['离开老队友','他想把告别的机会留到最后。','安排告别仪式','邀请旧队友录制短片'],
 ['语言障碍','球员担心没有听懂战术的时间。','提供随队翻译','安排同语种队友陪练'],
 ['位置竞争','经纪人希望了解球队内部竞争机制。','提供考核标准','解释轮换安排'],
 ['商业活动撞期','球员的赞助活动与集训安排重叠。','协调拍摄日期','联系赞助商共同排期']
 ]}
function meeting(t){
 if(!['club','player'].includes(t.stage))return ''
 const key=t.stage==='club'?t.mode:'player'
 let e=t.incidents[key]
 if(e===undefined){
  const history=s.office.visits??={},seen=history[key]??=[]
  if(seen.length>=incidents[key].length)seen.length=0
  const choices=incidents[key].map((_,i)=>i).filter(i=>!seen.includes(i))
  if(Math.random()<(t.stage==='club'?.82:.72)){
   e=t.incidents[key]={id:pick(choices),cut:pick([2,3,4]),boost:pick([8,10,12])};seen.push(e.id)
  }else e=t.incidents[key]=null
 }
 if(!e||e.done)return ''
 const [title,msg,a,b]=incidents[key][e.id]
 const reward=key==='player'?(t.q.loan?'意愿 +6':t.q.sell?'降低补偿':'争取降薪'):t.q.sell?'争取加价':t.q.loan?'减少分摊':'争取降价'
 return '<section class="turning"><b>场外消息 · '+title+'</b><small>'+msg+'</small><div>'+btn(a+' · '+reward,'takeMeeting(0)')+btn(b+' · 意愿 +'+e.boost,'takeMeeting(1)')+'</div></section>'
}
function takeMeeting(action){
 const t=activeTalk,key=t.stage==='club'?t.mode:'player',e=t.incidents[key]
 if(!e||e.done||!['club','player'].includes(t.stage))return
 e.done=true
 const [title,,a,b]=incidents[key][e.id]
 let result=''
 if(action===1||key==='player'&&t.q.loan){
  let who=t.stage==='club'?'club':'player',added=Math.min(100-t[who],action?e.boost:6)
  t[who]+=added;result='意愿 +'+added
 }else if(key==='player'){
  improveSalary(t,e.cut)
  result=t.q.sell?'补偿要求 '+fmt(t.compAsk):'周薪要求 '+salary(t.wageAsk)
 }else if(t.q.loan){
  t.shareAsk=Math.max(50,t.shareAsk-10);t.share=Math.min(t.share,t.shareAsk);result='工资分摊 '+t.shareAsk+'%'
 }else{
  improveFee(t,e.cut);result='最新报价 '+fmt(t.counter)
 }
 t.chat.push([2,action?b:a],[key==='player'?1:0,title+' · '+result])
 log('谈判插曲',playerByCode(t.code).name+' · '+title+' · '+result)
 showTalk(t)
}
