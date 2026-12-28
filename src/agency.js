// All contract terms, budgets, salaries and player preferences are generated game values.
const salaryPools=[225,290,100,225,88,85,132,175,51,200,105,165,96,92,45,72,82,95,57,170]
const roleTerms=['培养对象','轮换球员','常规首发','球队核心']
const money=n=>Math.round(n*10)/10
const agencyName=id=>names[id]||'海外俱乐部'
const fmt=n=>'£'+money(n)+'M'
const salary=n=>'£'+Math.round(n)+'K/周'
const leagueKeys=['英超','西甲','意甲','德甲','法甲']
const bigNames=/皇家马德里|巴塞罗那|拜仁|巴黎圣日耳曼|国际米兰|Real Madrid|Barcelona|Bayern Munich|Paris Saint-Germain|Internazionale/
const highNames=/马德里竞技|多特蒙德|勒沃库森|尤文|AC米兰|那不勒斯|马赛|里昂|罗马|莱比锡|Dortmund|Atletico Madrid|AC Milan|Juventus|Napoli|Leverkusen|Atlético Madrid/
const foreignClubs=[...new Set(europe.map(p=>p.club))].sort(),foreignPlayers=[]
const prestige=id=>id<20?base[id]:bigNames.test(names[id]+' '+english[id])?91:highNames.test(names[id]+' '+english[id])?84:76
for(const c of foreignClubs){names.push(c);english[names.length-1]=europe.find(x=>x.club===c).clubEn}
function importEuropean(raw){
 const club=names.indexOf(raw.club),age=raw.age||24,code=+raw.code
 const starts=Number(raw.starts)||0,g=Number(raw.goals)||0,a=Number(raw.assists)||0,apps=Number(raw.appearances)||starts
 const slot=starts>=9?4:starts>=5?12:17
 const role=nativeRole(raw)
 const {ovr,skills,fit}=assess({...raw,age,role})
 return {...raw,rosterRole:raw.role,foreign:true,code,club,ovr,age,role,fit,skills,name:raw.zh||raw.short||raw.en,pos:rolePosition(role),photo:photos[code],starts,goals:g,assists:a,appearances:apps,slot}
}
for(const raw of europe){
 const p=importEuropean(raw)
 if(!idMap.has(p.code)){foreignPlayers.push(p);idMap.set(p.code,p)}
}
const allPros=[...pool.flat(),...foreignPlayers]
function tierOf(p){
 if(p.ovr>=89||p.cost>=9||p.slot<11&&p.ovr>=prestige(p.club)+2||p.slot<11&&p.starts>=14&&p.ovr>=78)return 3
 if(p.slot<11||p.starts>=9||p.ovr>=84&&p.starts>=5)return 2
 return p.age<=23&&p.starts<=4?0:1
}
function estimate(p){
 let tier=tierOf(p),years=p.age>=33?1:p.age>30?1+p.code%2:tier===3?3+p.code%3:1+p.code%5
 let millions=Math.pow(Math.max(7,p.ovr-57)/23,3.35)*24
 let ageMod=p.age<=21?1.33:p.age<=25?1.18:p.age>=34?.24:p.age>=31?.55:p.age>=29?.8:1
 let value=money(clamp(millions*ageMod*(p.pos==='GK'?.70:p.pos==='FW'?1.11:.96)*(tier===3?1.22:1),1.2,175))
 let wage=Math.round(clamp(13*Math.pow(1.113,p.ovr-65)*(p.age<22?.62:1)*(tier===3?1.15:.94)*(prestige(p.club)>87?1.22:.95),6,450))
 return {tier,years,value,wage}
}
for(let p of allPros)p.terms=estimate(p)
function activeTerms(p){let base=p.terms,deal=s.contracts?.[p.code]||s.office.deals[p.code];return deal?{...base,...deal,value:base.value}:base}
function leaguePlace(id){return id<20?table().findIndex(t=>t.id===id)+1:0}
// Domestic rivals retain a premium even if the current table puts them far apart.
const rivalPairs=new Set(['0-11','1-19','3-13','3-19','4-19','7-15','9-11','9-16'])
function direct(a,b){
 if(a>=20||b>=20)return false
 if(rivalPairs.has(Math.min(a,b)+'-'+Math.max(a,b)))return true
 let x=leaguePlace(a),y=leaguePlace(b)
 return Math.abs(x-y)<=3||x<=4&&y<=4||x>=16&&y>=16||goal(a)===1&&goal(b)===1
}
function canRelease(p,id){
 if(id>=28)return true
 const row=s.rosters[id]
 if(!row||row.length<=16||!row.includes(p.code))return false
 if(p.pos==='GK'&&id===s.id&&!row.some(c=>c!==p.code&&playerByCode(c).pos==='GK'&&!s.office.deals[c]?.loan))return false
 return row.indexOf(p.code)>=11||row.slice(11).some(c=>(playerByCode(c).pos==="GK")===(row.indexOf(p.code)===0)&&(id!==s.id||!unavailable(playerByCode(c))))
}
function buyerOf(p){
 const bidders=initial.map(t=>t.id).filter(id=>id!==s.id)
 return bidders.sort((a,b)=>buyerScore(b,p)-buyerScore(a,p))[0]
}
function buyerScore(id,p){
 let need=p.ovr-Math.min(...matchSquad(id).filter(t=>t.pos===p.pos).map(t=>t.ovr),92)
 return Math.min(need,5)*4+(funds[id]-(s.office.ai[id]||0))*.09-(funds[id]-(s.office.ai[id]||0)<p.terms.value*.78?40:0)+(p.code*(id+1)%13)-(direct(s.id,id)?14:0)
}
function potential(p,mode,source,dest){
 const sell=mode==='sell',loan=mode==='loan',from=source??owner(p.code),to=dest??(sell?buyerOf(p):s.id)
 let {tier,years,value,wage}=activeTerms(p)
 const rival=direct(from,to),gap=prestige(to)-prestige(from),late=s.r===23
 let ambition=clamp((leaguePlace(to)<=6?5:leaguePlace(to)>=16?-8:0)+gap*1.45,-33,24)
 const existing=matchSquad(to).filter(q=>q.pos===p.pos)
 const opportunity=existing.length?clamp((p.ovr-sum(existing.map(x=>x.ovr))/existing.length)*1.8,-16,13):12
 let release=clamp(Math.round(83-tier*14-(years-2)*6-(rival?24:0)-(late&&tier>=2?10:0)+(loan?(tier===0?19:tier===1?4:-34):0)),2,96)
 let desire=clamp(Math.round(64-tier*8+ambition+opportunity+(years===1?7:0)+(loan&&tier<=1?8:0)-(rival?8:0)),3,96)
 const bidderFunds=Math.max(0,money(funds[to]-(s.office.ai[to]||0)))
 let hard=''
 if(!canRelease(p,from))hard='阵容缺少替代人选，俱乐部拒绝放行。'
 else if(loan&&tier>=2)hard='球员是固定首发，俱乐部不接受外租。'
 else if(loan&&years===1)hard='合约即将到期，母队只考虑出售。'
 else if(loan&&rival&&tier===0&&p.ovr>=76)hard='俱乐部不会把重点培养的年轻球员租给直接对手。'
 else if(loan&&opportunity<-12&&p.starts>=4)hard='球员担心新东家的同位置竞争太激烈，拒绝这次租借。'
 else if(!sell&&tier===3&&rival)hard='争夺同一目标，俱乐部拒绝把核心卖给直接竞争对手。'
 else if(!sell&&tier===3&&years>=3&&(prestige(from)>=86||late||gap<4))hard='球员仍在长期计划内，俱乐部明确标为非卖品。'
 else if(!sell&&tier>=2&&prestige(from)>=86&&leaguePlace(to)>=18&&gap<0)hard='球员希望参加欧战，暂时不愿加盟降级区内的球队。'
 else if(!sell&&gap<-11&&tier>=2)hard='球员希望留在更高水平的平台，本窗口不考虑加盟。'
 else if(!sell&&p.pos==='GK'&&tier>1&&opportunity<-7)hard='经纪人拒绝让现役主力门将担任替补。'
 else if(sell&&value>bidderFunds*1.3)hard='目前没有买家能承担这笔交易。'
 else if(sell&&desire<24)hard='球员不希望转投该队，拒绝离开。'
 if(loan&&from<20){
 let loans=s.transactions.filter(t=>t.mode==='loan'&&t.from<20&&t.to===to)
 if(loans.some(t=>t.from===from))hard='本队已有一名来自这家英格兰俱乐部的租将。'
 if(loans.length>=2)hard='英格兰俱乐部的两个同时租入名额已满。'
 }
 if(loan&&from>=28&&s.transactions.filter(t=>t.mode==='loan'&&t.from>=28).length>=6)hard='本局海外租借名额已满。'
 const mod=1+(years===1?-.26:(years-2)*.072)+(tier===3?.26:tier===2?.12:tier===0?.06:0)+(rival?.31:0)+(late?(tier>=2?.15:-.06):0)
 let ask=money(loan?Math.max(.4,value*(tier===0?.053:.095)*(rival?1.4:1)):value*mod)
 if(sell){ask=money(Math.min(bidderFunds,value*(.9+opportunity*.009+(rival?.1:0))));release=clamp(Math.round(62+opportunity-(ask>funds[to]?15:0)),15,93)}
 const needWage=Math.round(wage*(1.03+Math.max(0,55-desire)*.007+(tier>=2?.09:0)))
 const role=Math.min(3,Math.max(loan?1:0,tier+(opportunity>7&&tier<2?1:0)))
 return {from,to,loan,sell,bidderFunds,release,desire,tier,years,value,wage,role,ask,needWage,rival,hard}
}
const marketTerms=(p,mode)=>potential(p,mode)
const talkKey=(c,mode)=>mode+'-'+c
function negotiation(p,mode){
 let t=s.office.talks[talkKey(p.code,mode)]
 return t&&t.round===s.r?t:null
}
function availableDeals(){
 return allPros.map(p=>playerByCode(p.code)).filter(p=>owner(p.code)!==s.id&&!isLoan(p.code))
}
function initialiseTalk(p,mode){
 let existing=negotiation(p,mode)
 if(existing)return existing
 let q=marketTerms(p,mode)
 if(!winOpen()||q.hard)return null
 let n={mode,code:p.code,round:s.r,q,stage:'club',club:q.release,player:q.desire,turn:0,tries:0,fee:q.ask,wage:q.needWage,share:75,role:q.role,years:p.age>=31?2:4,bonus:0,chat:[]}
 initialiseLimits(n,s.office.talks[talkKey(p.code,mode)])
 s.office.talks[talkKey(p.code,mode)]=n
 n.chat.push([0,q.sell?'我们有意签下'+p.name+'，报价 '+fmt(n.counter)+'。你们的要价是多少？':q.loan?'可以讨论租至赛季末。我们希望他有稳定出场时间，并由你方承担大部分工资。':'我们对他的估价是 '+fmt(n.counter)+'。'+(q.rival?'你们是直接对手，必须补偿我们承担的风险。':'请给出具体报价。')])
 return n
}
function openTalk(code,mode){
 const p=playerByCode(code)
 if(!winOpen()||!p||mode==='sell'&&owner(code)!==s.id||mode!=='sell'&&(owner(code)===s.id||isLoan(code)))return
 let q=marketTerms(p,mode)
 if(q.hard){dialog('谈判受阻','<p>'+q.hard+'</p>');return}
 let t=initialiseTalk(p,mode)
 showTalk(t)
}
function pitchTalk(t,kind){
 initialiseLimits(t);let q=t.q
 if(!winOpen()||t.stage==='final'||t.stage==='closed')return
 if(t.stage==='club'&&!t.approach){
 let ok=kind===0?q.years<=2||q.tier<=1:q.rival||q.tier>=2
 t.chat.push([2,kind===0?'尽早敲定，给双方留足补强时间。':'我们尊重球员在队内的地位，愿意认真听取你们的条件。'],[0,ok?'这正好符合我们的计划，价格可以再商量。':'我们的立场没有变化，还是看报价吧。'])
 t.club=clamp(t.club+(ok?12:2));t.approach=kind+1;if(ok)improveFee(t,2)
 }else if(t.stage==='player'&&!t.pitch){
 t.pitch=kind+1
 const p=playerByCode(t.code),dest=t.q.to
 const ok=kind===0?p.fit===styleHint(dest):q.tier<=1||leaguePlace(dest)<=6
 t.player=clamp(t.player+(ok?14:3));if(ok)improveSalary(t,2)
 t.chat.push([2,kind===0?'你的特点很适合球队的'+plans[styleHint(dest)][0]+'。':'我们会围绕你的成长规划出场时间和赛季目标。'],[1,ok?'这正是我想听到的。谈谈具体安排吧。':'我更关心合同能不能兑现我的要求。'])
 }
 showTalk(t)
}
function canNegotiate(t){
 const p=playerByCode(t.code)
 return winOpen()&&t.round===s.r&&owner(p.code)===t.q.from&&canRelease(p,t.q.from)&&!potential(p,t.mode,t.q.from,t.q.to).hard&&(!t.q.sell||t.stage==='club'||money(funds[t.q.to]-(s.office.ai[t.q.to]||0))>=t.fee)
}
function closeTalk(t,msg){
 t.chat.push([t.stage==='club'?0:1,msg]);t.stage='closed'
 log('谈判暂停',playerByCode(t.code).name+' · '+msg)
}
function offerClub(t){clubBid(t)}
function weekly(t){return t.q.sell?-t.q.wage:t.q.loan?Math.ceil(t.q.wage*t.share/100):t.wage}
function paid(t){return money((t.q.sell?-money(t.fee*.8):t.fee)+t.bonus)}
function affordable(t){return s.cash>=paid(t)&&s.office.room>=weekly(t)}
function offerPlayer(t){playerBid(t)}
function completeTrade(t){
 if(!t||t.stage!=='final'||!canNegotiate(t)||!affordable(t))return dialog('交易无法完成','<p>预算、阵容或谈判资格已经变化。请回到市场重新评估。</p>')
 const p=playerByCode(t.code),q=t.q,{from,to}=q
 if(from<20){if(!movePlayer(p.code,from,to))return}
 else s.rosters[to].push(p.code)
 let impact=clamp((p.ovr-60)*.002,.012,.08),a=p.pos==='FW'?.9:p.pos==='MF'?.6:.16
 for(let [id,d] of [[from,-1],[to,1]])if(id<20){let tm=s.teams[id];tm.atk+=d*a*impact;tm.def+=d*(1-a)*impact}
 s.cash=money(s.cash-paid(t));s.office.room-=weekly(t)
 if(q.sell)s.office.ai[to]=money((s.office.ai[to]||0)+t.fee)
 if(!q.sell){
 s.state[p.code]??={fitness:startFitness(p),form:0};s.matchDay.today[p.code]=daily(p)
 s.office.deals[p.code]={tier:t.role,wage:weekly(t),value:q.value,years:q.loan?.5:t.years,loan:q.loan};if(!q.loan)s.contracts[p.code]={...s.office.deals[p.code]}
 }else {s.office.retained=money(s.office.retained+t.fee-money(t.fee*.8));delete s.contracts[p.code];delete s.office.deals[p.code]}
 s.transactions.unshift({code:p.code,from,to,cost:t.fee,mode:t.mode,r:s.r,impact,wage:weekly(t),bonus:t.bonus,net:paid(t),role:t.role,share:t.share,term:q.loan?.5:t.years})
 t.stage='signed'
 if(!q.loan&&from<20&&from!==s.id)replenish([{code:p.code,from,to,cost:t.fee,mode:t.mode}],s.id)
 log((q.sell?'出售':q.loan?'租入':'签下')+p.name,names[from]+' → '+names[to]+' · '+fmt(t.fee))
 modal.close();marketPage=0;render()
 dialog('交易完成','<div class="arrive">'+playerFace(p,88)+'<div><h2>'+p.name+'</h2><p>'+names[from]+' → '+names[to]+'</p></div></div><p>'+(q.sell?'董事会保留两成出售收入，剩余款项已回到预算。':'已加入球队。请安排出场时间，履行对球员的承诺。')+'</p><div class="actions">'+btn('回到市场','modal.close()')+btn('查看阵容','modal.close();nav(5)','primary')+'</div>')
}
function promiseCheck(){
 for(let tr of s.transactions){
 if(tr.to!==s.id||tr.role==null||tr.checked||s.r-tr.r<3)continue
 let reports=Object.entries(s.reports).filter(([n])=>+n>=tr.r)
 let mins=sum(reports.map(([,v])=>v.ratings.find(x=>x.code===tr.code)?.minutes||0))
 let p=playerByCode(tr.code),fail=mins<[0,75,180,225][tr.role]
 if(tr.role&&p){
 s.mood=clamp(s.mood+(fail?-4:2));s.state[p.code].form=clamp(s.state[p.code].form+(fail?-3:1),-6,6)
 let msg=p.name+' · '+roleTerms[tr.role]+'，近四轮出场 '+mins+' 分钟，'+(fail?'对机会不足感到失望，士气 −4':'认同你的安排，士气 +2')
 log('出场承诺回访',msg);s.tip+=' · '+msg
 }
 tr.checked=true
 }
}
