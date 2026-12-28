let marketPage=0,chosenLeague='',query='',targetsOnly=false,activeTalk=null
const clubLabel=id=>id<20?team(id):'<span class="overseas">'+names[id]+'</span>'
const selectedMode=()=>marketTab==='loan'?'租入':marketTab==='sell'?'出售':'买入'
function watch(code){
 const list=s.office.watch,i=list.indexOf(code)
 if(i===-1)list.push(code);else list.splice(i,1)
 render()
}
function termsLine(p){
 let t=activeTerms(p)
 return '<small>'+roleTerms[t.tier]+' · '+(t.loan?'租至季末':'合同剩 '+t.years+' 年')+' · '+salary(t.wage)+'</small>'
}
function willingness(label,amount){
 let value=Math.round(amount)
 return '<div class="will"><span>'+label+'</span><div><i style="width:'+value+'%;background:'+(value<32?'#f57679':value<65?'#f6ba63':'#4cd9a4')+'"></i></div><b>'+value+'</b></div>'
}
function willPanel(q,t){
 let noPlayer=/^球员希望|^球员担心|^球员不希望|^经纪人/.test(q.hard)
 return '<div class="willGroup">'+willingness(q.sell?'买家意愿':'放人意愿',q.hard&&!noPlayer?0:t?.club??q.release)+willingness('球员意愿',noPlayer?0:t?.player??q.desire)+'</div>'
}
function budgetModal(){
 const room=s.office.room,units=Math.floor(room/25),more=Math.floor(s.cash/1.3)
 dialog('调整冬窗预算','<p>按 52 周折算。每调整 £1.3M 转会费，对应 £25K 周薪空间。已承诺的工资不能挪用。</p><div class="financeBox"><div id="recalc"></div><input type="range" aria-label="转会与薪资预算" id="budgetSlider" min="'+(-units)+'" max="'+more+'" value="0" oninput="budgetChange()"><div class="heading"><small>更多转会费</small><small>更多周薪</small></div></div><div class="actions">'+btn('取消','modal.close()')+btn('确认分配','budgetChange(true)','primary')+'</div>')
 budgetChange()
}
function budgetChange(apply=false){
 const units=+$('budgetSlider').value,cash=money(s.cash-1.3*units),room=s.office.room+units*25
 if(!Number.isInteger(units)||cash<0||room<0)return
 $('recalc').innerHTML='<b>'+fmt(cash)+' 转会费</b><b>'+salary(room)+'</b>'
 if(apply){
 s.cash=cash;s.office.room=room;modal.close()
 if(units)s.office.ledger.unshift('第 '+s.r+' 轮 · 重新分配后可用 '+fmt(cash)+'，周薪 '+salary(room))
 log('重新分配预算',fmt(cash)+' · 可用周薪 '+salary(room));render()
 }
}
function resetMarket(){marketPage=0;chosenLeague='';targetsOnly=false;query='';positionFilter='ALL';marketSort='fit';activeTalk=null}
function marketChange(type,val){
 if(type==='mode'){marketTab=val;resetMarket()}
 if(type==='league')chosenLeague=val
 if(type==='pos')positionFilter=val
 if(type==='sort')marketSort=val
 if(type==='watch')targetsOnly=!targetsOnly
 marketPage=0;render()
}
function marketSearch(text){
 marketPage=0;query=text
 $('resultArea').innerHTML=showTargets()
}
function marketJump(n){marketPage=n;$('resultArea').innerHTML=showTargets();$('resultArea').scrollIntoView({block:'start'})}
function showTargets(){
 const mode=marketTab,sell=mode==='sell',recommended=styleHint(s.id)
 const normal=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 let list=sell?players(s.id).filter(p=>!isLoan(p.code)&&!unavailable(p)&&!s.transactions.some(t=>t.code===p.code)):availableDeals()
 const wanted=normal(query.trim())
 list=list.filter(p=>(!targetsOnly||s.office.watch.includes(p.code))&&(!chosenLeague||chosenLeague===(p.league||'英超'))&&(positionFilter==='ALL'||(positionFilter===p.pos||positionRoles.includes(positionFilter)&&positionFamiliarity(p,positionFilter)>=75))&&(!wanted||normal([p.name,p.en,p.short,names[owner(p.code)],english[owner(p.code)]].join(' ')).includes(wanted)))
 let rows=list.map(p=>{
 const q=marketTerms(p,mode),t=negotiation(p,mode)
 const previous=s.office.talks[talkKey(p.code,mode)]
 if(previous&&winOpen()&&previous.counter&&previous.q.from===q.from&&previous.q.to===q.to&&(previous.round<=3)===(s.r<=3)){
  q.ask=q.sell?Math.min(q.bidderFunds,Math.max(q.ask,previous.counter)):Math.min(q.ask,previous.counter)
 }
 let rank=(p.photo?2.5:0)+tacticAffinity(p,recommended)*.16+p.ovr+Math.min(q.desire,q.release)*.18+(q.ask<=s.cash&&q.wage<=s.office.room||sell?15:0)+(t&&t.stage!=='closed'?70:0)-(q.hard?65:0)
 return {p,q,t,order:marketSort==='price'?-q.ask:marketSort==='ovr'?p.ovr:marketSort==='willing'?q.hard?-1:Math.min(q.release,q.desire):rank}
 }).sort((a,b)=>b.order-a.order||b.p.ovr-a.p.ovr)
 const count=rows.length,last=Math.max(0,Math.ceil(count/12)-1)
 marketPage=clamp(marketPage,0,last)
 const html=rows.slice(marketPage*12,(marketPage+1)*12).map(({p,q,t})=>{
 const marked=s.office.watch.includes(p.code),arg=p.code+",'"+mode+"'"
 let lbl=q.hard?'查看原因':t?.stage==='closed'?'谈判暂停':!winOpen()?'查看条件':t?'继续谈判':'发起谈判'
 let club=q.sell?q.to:q.from,tag=q.hard?'暂不接受':q.rival?'直接对手':q.years===1?'合同年':q.loan?'租至季末':q.ask>q.value*1.18?'溢价 '+Math.round((q.ask/q.value-1)*100)+'%':roleTerms[q.tier]
 return '<article class="prospect"><div class="heading"><small>'+(q.sell?'意向买家':p.league||'英超')+' · '+names[club]+'</small>'+btn(marked?'★':'☆','watch('+p.code+')','starBtn '+(marked?'lit':'')).replace('<button','<button aria-label="关注球员"')+'</div>'+btn(playerFace(p,61)+'<span><b>'+p.name+'</b><small>'+p.age+' 岁 · '+roleZH[p.role]+' · '+roleTerms[q.tier]+'</small></span><strong>'+p.ovr+'</strong>','showPlayer('+p.code+')','candidate')+'<div class="termRow"><small>剩 '+q.years+' 年 · '+salary(q.wage)+'</small><em>'+tag+'</em></div>'+willPanel(q,t)+'<div class="bidline"><div><small>'+(t?.counter?'谈判报价':q.loan?'参考租费':q.sell?'预估出价':'参考要价')+'</small><b>'+fmt(t?.counter??q.ask)+'</b></div>'+btn(lbl,'marketDetail('+arg+')',winOpen()&&!q.hard&&t?.stage!=='closed'?'primary':'btn')+'</div></article>'
 }).join('')
 const pager='<div class="pager">'+btn('上一页','marketJump('+(marketPage-1)+')','link',marketPage===0)+'<span>'+(marketPage+1)+' / '+(last+1)+'</span>'+btn('下一页','marketJump('+(marketPage+1)+')','link',marketPage===last)+'</div>'
 return '<div class="heading resultCount"><small>'+count+' 名球员 · 身价、薪资及合同均为模拟</small>'+pager+'</div><div class="market market4">'+(html||'<p>没有符合条件的球员。</p>')+'</div>'+(count>12?pager:'')
}
function transfers(){
 const open=winOpen(),mode=marketTab,sell=mode==='sell'
 const choice=(key,terms,val,title)=>'<select aria-label="'+title+'" onchange="marketChange(\''+key+'\',this.value)">'+terms.map(([v,t])=>'<option value="'+v+'" '+(val===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'
 const modes=['buy','loan','sell']
 const actions='<div class="tabs">'+modes.map((k,i)=>btn(['买入','租借','出售'][i],"marketChange('mode','"+k+"')",mode===k?'on':'')).join('')+btn('★ 关注 '+s.office.watch.length,"marketChange('watch')",targetsOnly?'on':'')+'</div>'
 const selectors=(sell?'':choice('league',[['','五大联赛'],...leagueKeys.map(n=>[n,n])],chosenLeague,'选择联赛'))+choice('pos',[['ALL','全部位置'],...Object.entries(posZH),...positionRoles.filter(r=>r!=='GK').map(r=>[r,roleZH[r]])],positionFilter,'球员位置')+choice('sort',[['fit','综合推荐'],['ovr','能力优先'],['price','价格升序'],['willing','意愿优先']],marketSort,'排序')
 const terms='<div class="marketTop box"><div><small>'+(open?(s.r<=3?'夏窗开放':'冬窗开放'):s.r<19?'第 19 轮开启冬窗':'冬窗已关闭')+'　·　游戏转会窗</small><h2>转会中心</h2></div><div><small>可用转会费</small><b>'+fmt(s.cash)+'</b></div><div><small>剩余周薪空间</small><b>'+salary(s.office.room)+'</b></div>'+btn(ico('swap',16)+'分配预算','budgetModal()','glass',!winOpen())+'</div>'
 const rows=s.transactions.map(t=>names[t.from]+' → '+names[t.to]+' · '+playerByCode(t.code).name+' · '+fmt(t.cost)+(t.mode==='loan'?' 租借':'')+(t.wage!=null?' · 周薪变化 '+sign(-t.wage)+'K · 转会余额变化 '+sign(money(-t.net))+'M':''))
 const journal='<details class="box dealsLog"><summary>交易与资金明细　·　'+rows.length+' 笔交易</summary><p>'+(s.legacyBudget?'继承旧档余额 ':'初始预算 ')+fmt(s.office.opening)+'，初始周薪余量 '+salary(salaryPools[s.id])+'。出售收入的 80% 可再投资，签字费从转会预算扣除。薪资按每周千英镑计算，金额均为游戏设定。</p><h3>本队收支</h3><p>'+([...rows,...s.office.ledger].join('<br>')||'暂无收支。')+'</p>'+(s.news.length?'<h3>其他俱乐部动态</h3><p>'+s.news.join('<br>')+'</p>':'')+'</details>'
 return terms+journal+'<section class="box page scout"><div class="heading">'+actions+btn('返回主帅中心','nav(0)','link')+'</div><div class="scoutFilters"><input type="search" class="searchPeople" aria-label="搜索球员或球队" placeholder="搜索球员、俱乐部或英文名" value="'+query.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')+'" oninput="marketSearch(this.value)">'+selectors+'</div><div id="resultArea">'+showTargets()+'</div></section>'
}
function dealHeader(p,q,t){
 const name=q.sell?q.to:q.from
 return '<div class="agentHeader">'+playerFace(p,74)+'<div><h3>'+p.name+'</h3><small>'+names[name]+' · '+roleZH[p.role]+' · '+p.age+' 岁</small>'+termsLine(p)+'</div><b>'+p.ovr+'</b></div>'+willPanel(q,t)
}
function marketDetail(code,mode){
 let p=playerByCode(code),q=marketTerms(p,mode),t=negotiation(p,mode)
 if(t&&!q.hard&&winOpen())return showTalk(t)
 if(winOpen()&&!q.hard)return openTalk(code,mode)
 dialog('球探报告',dealHeader(p,q,t)+'<p>估值 '+fmt(q.value)+' · '+(q.loan?'参考租费 ':'参考报价 ')+fmt(q.ask)+'</p><p>'+(q.hard||'当前不在交易期。第 19 至 23 轮赛前可以展开谈判。')+'</p><div class="actions">'+btn('查看档案','showPlayer('+code+')')+btn('返回市场','modal.close()','primary')+'</div>')
}
function slider(field,title,min,max,step,val,fmtVal){
 return '<label class="offerLine"><span>'+title+'<b id="field-'+field+'">'+fmtVal(val)+'</b></span><input aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'" oninput="offerEdit(\''+field+'\',this.value)" onchange="save()"></label>'
}
function offerEdit(k,val){
 let t=activeTalk
 t[k]=Number(val)
 let b=$('field-'+k)
 if(b)b.textContent=({wage:salary,share:n=>n+'%',years:n=>n+' 年',role:n=>roleTerms[n]})[k]?.(t[k])??fmt(t[k])
 updateBalance(t)
}
function updateBalance(t){
 if(t.stage==='club'||t.stage==='player'){
 const x=modal.querySelectorAll('.will')[t.stage==='club'?0:1],q=t.q
 const forecast=t.stage==='club'?t.club+60*((q.sell?t.counter/t.fee:t.fee/t.counter)-1)+(q.loan?(t.share-t.shareAsk)*.45:0):
 playerMood(t).mood
 const level=clamp(Math.round(forecast),0,99)
 x.querySelector('b').textContent=level
 x.querySelector('i').style.cssText='width:'+level+'%;background:'+(level<32?'#f57679':level<65?'#f6ba63':'#4cd9a4')
 }
 const cost=t.stage==='club'&&!t.q.sell?t.fee:paid(t)
 const room=t.stage==='club'?s.office.room:s.office.room-weekly(t)
 const cash=money(s.cash-cost)
 $('balance').innerHTML='<span class="'+(cash<0?'bad':'')+'">成交后转会费 '+fmt(cash)+'</span><span class="'+(room<0?'bad':'')+'">'+(t.stage==='club'?'现有':'剩余')+'周薪 '+salary(room)+'</span>'
 if($('sendOffer'))$('sendOffer').disabled=cash<0||room<0
 if($('shortage'))$('shortage').textContent=room<0||cash<0?'预算不足。可返回市场重新分配，当前轮次内保留谈判进度。':''
}
function showTalk(t){
 activeTalk=t;initialiseLimits(t)
 const p=playerByCode(t.code),q=t.q,club=t.stage==='club',ended=t.stage==='closed',final=t.stage==='final'
 const clubName=names[q.sell?q.to:q.from]
 const head=dealHeader(p,q,t)
 const subtitle=club?'01　俱乐部谈判':final?'03　签署合同':ended?'本轮谈判结束':'02　个人条款'
 let lines=t.chat.slice(-3).map(([i,msg])=>'<div class="line who'+i+'"><b>'+[clubName+'总监',p.name,'你'][i]+'</b><span>'+msg+'</span></div>').join('')
 let fields='',buttons=''
 if(club){
 if(!t.approach)fields+='<div class="talkPrompts">'+btn('争取快速成交','pitchTalk(activeTalk,0)','btn')+btn('认可球员价值','pitchTalk(activeTalk,1)','btn')+'</div>'
 fields+=slider('fee',q.sell?'开价':q.loan?'租借费':'转会费',q.sell?t.counter:.1,q.sell?Math.ceil(q.ask*1.65+2):t.counter,.1,t.fee,fmt)
 if(q.loan)fields+=slider('share','我方承担周薪',10,100,5,t.share,n=>n+'%')
 if(t.turn||t.counter!==t.fee)fields+=btn('采用还价 '+fmt(t.counter)+(q.loan?' · 分摊 '+t.shareAsk+'%':''),'activeTalk.fee=activeTalk.counter;activeTalk.share=activeTalk.shareAsk;showTalk(activeTalk)','link')
 }else if(!ended&&!final){
 if(!t.pitch)fields+='<div class="talkPrompts">'+btn('讨论战术定位','pitchTalk(activeTalk,0)','btn')+btn('说明出场规划','pitchTalk(activeTalk,1)','btn')+'</div>'
 if(!q.sell)fields+=slider('role','承诺地位',0,3,1,t.role,n=>roleTerms[n])
 if(!q.sell&&!q.loan)fields+=slider('wage','合同周薪',5,t.wageAsk,1,t.wage,salary)+slider('years','合同期限',1,5,1,t.years,n=>n+' 年')
 if(!q.sell&&!q.loan&&t.tries)fields+=btn('采用周薪 '+salary(t.wageAsk),'activeTalk.wage=activeTalk.wageAsk;showTalk(activeTalk)','link')
 if(!q.loan)fields+=slider('bonus',q.sell?'离队补偿':'签字费',0,Math.max(3,Math.ceil(q.wage*.045)),.1,t.bonus,fmt)
 else fields+='<small>原合同薪资不变，我方承担 '+t.share+'% · '+salary(weekly(t))+'。租借至本季结束。</small>'
 }
 const concession=club?(q.sell?'买方当前出价 ':'对方当前要价 ')+fmt(t.counter)+(q.loan?' · 分摊 '+t.shareAsk+'%':''):!ended&&!final&&!q.loan&&!q.sell?'当前周薪要求 '+salary(t.wageAsk):''
 const summary='<div class="dealSummary">估值 '+fmt(q.value)+'　'+(q.sell?'买家出价 ':q.loan?'参考租费 ':'原要价 ')+fmt(q.ask)+(q.rival?' · 直接竞争对手溢价':'')+(q.years===1?' · 合同年':'')+(concession?'<strong>'+concession+'</strong>':'')+'</div>'
 if(final)fields+='<p class="dealReadout">'+(q.sell?'出售收入的 80% 返还预算，扣除补偿后收回 '+fmt(-paid(t)):(q.loan?'租至赛季结束':'合同 '+t.years+' 年')+' · '+roleTerms[t.role]+' · '+salary(weekly(t))+'<br>费用 '+fmt(t.fee)+' · 签字费 '+fmt(t.bonus)+'。前四轮承诺出场至少 '+[0,75,180,225][t.role]+' 分钟。')+'</p>'
 if(!ended)buttons=btn(final?'确认成交':club?'提交报价 · '+(t.turn+1)+'/3':'提交条款 · '+(t.tries+1)+'/3',final?'completeTrade(activeTalk)':club?'offerClub(activeTalk)':'offerPlayer(activeTalk)','primary').replace('<button','<button id="sendOffer"')
 dialog(subtitle,head+summary+'<div class="chatLines">'+lines+'</div>'+meeting(t)+fields+(ended?'':'<div id="balance"></div><small id="shortage" class="bad"></small>')+'<div class="actions">'+btn('返回市场','modal.close()')+buttons+'</div>')
 if(!ended)updateBalance(t)
 save()
}
modal.addEventListener('close',()=>{if(!modal.open&&activeTalk){activeTalk=null;if(page===3)render()}})

