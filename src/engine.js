const names='阿森纳 曼城 布莱顿 利物浦 利兹联 布伦特福德 阿斯顿维拉 纽卡斯尔 赫尔城 切尔西 伯恩茅斯 热刺 诺丁汉森林 埃弗顿 考文垂 桑德兰 富勒姆 水晶宫 伊普斯维奇 曼联 米德尔斯堡 狼队 西布朗 斯托克城 伯明翰 南安普敦 斯旺西 西汉姆联'.split(' ')
const codes='ARS MCI BHA LIV LEE BRE AVL NEW HUL CHE BOU TOT NFO EVE COV SUN FUL CRY IPS MUN MID WOL WBA STK BIR SOU SWA WHU'.split(' ')
const grounds='酋长球场 伊蒂哈德球场 美国运通球场 安菲尔德球场 埃兰路球场 社区球场 维拉公园球场 圣詹姆斯公园球场 MKM球场 斯坦福桥球场 活力球场 托特纳姆热刺球场 城市球场 希尔·迪金森球场 考文垂竞技场 光明球场 克拉文农场球场 塞尔赫斯特公园球场 波特曼路球场 老特拉福德球场'.split(' ')
const funds=[55,68,28,51,24,22,32,44,15,47,25,38,28,22,14,20,21,25,15,38]
const base=[93,93,81,89,76,77,84,84,70,86,78,83,77,76,69,74,75,77,69,83]
const clamp=(n,a=0,b=100)=>Math.min(b,Math.max(a,n)),pick=a=>a[Math.floor(Math.random()*a.length)],sum=a=>a.reduce((x,y)=>x+y,0),sign=x=>x>0?'+'+x:String(x)
const dateStr=n=>Math.floor(n/100)+'月'+n%100+'日'
const goal=i=>i<2?1:i<4?4:i<8||i===9?6:i<12?10:i<14?14:17
const objective=i=>({1:'夺冠',4:'争四',6:'冲击前六',10:'跻身前十',14:'稳居中游',17:'保级'})[goal(i)]
function empty(id){return {id,w:0,d:0,l:0,gf:0,ga:0,pts:0,gd:0,form:[],atk:0,def:0}}
function add(t,x,y){let k=x>y?'w':x<y?'l':'d';t[k]++;t.gf+=x;t.ga+=y;t.gd=t.gf-t.ga;t.pts+=k==='w'?3:k==='d'?1:0;t.form.push(k)}
function record(teams,[,a,b,x,y]){add(teams[a],x,y);add(teams[b],y,x)}
const sortTable=ts=>[...ts].sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||codes[a.id].localeCompare(codes[b.id]))
const initial=base.map((_,i)=>empty(i))
fixtures.slice(0,160).forEach(m=>record(initial,m))
for(let t of initial){
 let power=(base[t.id]-78)*.019
 t.attack=clamp(power+(t.gf/16-1.42)*.33,-.44,.53)
 t.block=clamp(power+(1.42-t.ga/16)*.35,-.43,.51)
}
let s
const me=()=>s.teams[s.id],table=()=>sortTable(s.teams),rank=()=>table().indexOf(me())+1
const week=r=>s.games.slice((r-1)*10,r*10),match=(r=s.r)=>week(r).find(m=>m[1]===s.id||m[2]===s.id),opp=()=>match()[1]===s.id?match()[2]:match()[1]
const winOpen=()=>s.step<2&&((s.r>=19&&s.r<=23)||(s.season>0&&s.r<=3))
const log=(title,msg)=>s.log.unshift({r:s.r,title,msg})
function start(id){
 s={id,teams:structuredClone(initial),games:structuredClone(fixtures),r:17,step:0,cash:funds[id],mood:clamp(70-id*2,35,75),energy:82,trust:55,log:[],signed:[],sold:[],hurt:0,used:[],event:0,bonus:0,tip:'',risk:0,news:[],prediction:null,positions:[id+1],postDeck:[],extra:0}
 setupSquad();prepare()
}
function prepare(){
 s.step=0;s.bonus=0;s.extra=0;s.risk=0;s.tip='';s.adjust=null;s.plan=null;s.score=null;s.scenes=[];s.chance=[0,0];s.half=null
 let options=pre.slice(0,-4).map((_,i)=>i).filter(i=>i&&!s.used.includes(i))
 if(!options.length){s.used=[];options=pre.slice(0,-4).map((_,i)=>i).slice(1)}
 s.event=(s.r===17&&!s.season)||s.r===1?0:pick(options)
 if(s.r===38)s.event=pre.length-1
 else if(s.r===23)s.event=pre.length-2
 else if(s.r===30)s.event=pre.length-3
 else if(s.r!==17&&Math.abs(rank()-table().indexOf(s.teams[opp()])-1)<=2&&!s.used.includes(pre.length-4))s.event=pre.length-4
 s.used.push(s.event)
 if(s.r===19||s.r===23){
 s.extra=money(funds[s.id]*(s.trust>=70?.105:s.trust>=55?.055:0))
 s.cash=money(s.cash+s.extra)
 if(s.extra)s.office.ledger.unshift('第 '+s.r+' 轮 · 董事会追加 '+fmt(s.extra))
 log('董事会预算审议','信任 '+s.trust+' · '+(s.extra?'追加 £'+s.extra+'M':'维持原预算'))
 }
 if(s.r===19||s.r===21||s.r===23){
 aiWindow()
 }
 if(s.matchDay?.round!==s.r)makeMatchDay();enforceEligibility();syncEnergy()
 dealStory('pre')
}
const pre=[
['接手后的第一次讲话','训练结束，球员们还坐在更衣室里。队长把位置让给你，所有人都在等你的第一句话。',[
 ['“忘掉积分榜，先把这场球赢下来。”','mood',9,'trust',-3],
 ['“从今天起，每个人都要加练。”','bonus',10,'energy',-7],
 ['“先休息半天，明天再谈战术。”','energy',9,'mood',-3]]],
['训练场上的火药味','一次凶狠的铲抢让两位主力顶起了牛。年轻球员都在看着你。',[['当场叫停，重申队规','trust',6,'mood',-4],['让队长私下劝和','mood',6,'bonus',-3],['安排对抗赛，把火气用在场上','bonus',8,'energy',-6]]],
['首发名单外泄','对手随队记者准确说出了你的首发十一人。助教连夜做了一套备用方案。',[['临时变阵，抢回主动权','bonus',9,'energy',-6],['信任原班人马','mood',5,'bonus',-3],['彻查泄密渠道','trust',6,'mood',-3]]],
['小将敲响办公室的门','预备队射手连续三场破门。他说，有十分钟时间就能证明自己。',[['给他首发机会','energy',7,'bonus',-4],['让他随一队合练','mood',5,'energy',-2],['专门设计一套双前锋战术','bonus',8,'energy',-5]]],
['队医的黄色警报','边路快马刚刚通过体测，但他的腿筋依然紧绷。队医把决定权交给你。',[['主动轮休','energy',8,'bonus',-5],['冒险让他出战','bonus',10,'risk',22],['请外部专家做恢复','energy',10,'cash',-1]]],
['大雨打乱备战','训练场积水严重，气象预报说比赛当天仍有雨。',[['练习长传和第二落点','bonus',7,'energy',-5],['改在室内做恢复','energy',7,'bonus',-2],['组织全队看录像','bonus',4,'mood',-2]]],
['球迷堵在训练基地外','一群远道而来的球迷举着横幅，希望得到主帅的公开承诺。',[['邀请代表进场观看训练','mood',7,'bonus',-3],['交给俱乐部公关部门','trust',5,'mood',-3],['承诺拿到三分','bonus',9,'pledge',1]]],
['定位球教练的新招','分析师发现对方防守角球时总会放空后点。他想占用最后一堂恢复课。',[['反复演练后点包抄','bonus',10,'energy',-7],['只给他十分钟','bonus',4,'energy',-2],['坚持恢复计划','energy',7,'mood',-2]]],
['经纪人的来电','替补中场不满出场时间，经纪人暗示他可能离开。',[['给一次轮换首发','mood',6,'bonus',-3],['坚持按训练表现选人','trust',6,'mood',-4],['安排专属训练师','bonus',7,'cash',-1]]],
['球探送来新情报','对方惯用的拖后中场可能缺席。助教提议抢攻，但队长担心体能。',[['开场就封锁中路','bonus',8,'energy',-5],['留力等待机会','energy',6,'bonus',-3],['听取老队员意见','mood',5,'trust',-2]]],
['队长的生日','明天就是比赛日，队员们想在酒店为队长办个小型派对。',[['全队参加，限时半小时','mood',8,'energy',-4],['把庆祝留到赛后','energy',6,'mood',-3],['用胜利当礼物','bonus',9,'pledge',1]]],
['临时的商业活动','赞助商想在最后一练前拍摄广告，愿意追加一笔引援资金。',[['安排全队参加','cash',4,'energy',-7],['只派几位主力露面','cash',2,'bonus',-3],['关闭训练场','bonus',5,'trust',-3]]],
['一场价值六分的比赛','下一位对手就在积分榜上与你相邻。助教圈出了双方的净胜球，提醒你这场球可能改变赛季走势。',[['让队长动员全队','mood',8,'trust',-3],['封闭集训，专攻对手弱点','bonus',12,'energy',-8],['避开舆论压力，安排轻量训练','energy',6,'bonus',-2]]],
['赛季冲刺前的长假','三周的联赛间歇即将结束。主席想安排一场商业活动，教练组更希望留下来打磨战术。',[['同意商业活动','trust',9,'energy',-5],['与预备队练习新阵型','bonus',10,'energy',-5],['允许队员提前回家','mood',8,'trust',-4]]],
['冬窗最后的电话','总监提醒你，开球前是本赛季最后的交易机会。赞助商愿意提供一笔资金，但要求主力参加额外拍摄。',[['同意拍摄，抢签最后一人','cash',6,'energy',-7],['谢绝邀请，专注比赛','bonus',6,'trust',-2],['让队长决定拍摄名单','cash',3,'mood',-2]]],
['最后九十分钟','最后一轮同时开球。分析师拿着收音机走进更衣室，想知道你是否需要随时听到其他球场的消息。',[['收起收音机，只看脚下','mood',8,'trust',-2],['把实时排名写在战术板上','bonus',12,'energy',-9],['只让助教掌握消息','bonus',5,'mood',-2]]]
]
const post=[
['发布厅的聚光灯','记者追问，今天的表现究竟是谁的责任？',[['把压力留给自己','mood',6,'trust',-3],['强调全队的执行力','trust',5,'mood',-3],['取消采访，提前恢复','energy',5,'trust',-3]]],
['被换下的老将','终场哨响后，一位老将径直离开球场，没有和你握手。',[['单独和他谈谈','mood',5,'trust',-2],['在更衣室重申纪律','trust',6,'mood',-4],['让他带队做恢复','energy',6,'mood',-3]]],
['客队通道的争议','慢镜头显示，一次关键判罚可能有误。记者的录音笔已经递到面前。',[['公开维护队员','mood',7,'trust',-4],['接受判罚，尽快离场','trust',5,'mood',-2],['留队研究争议片段','mood',5,'energy',-2]]],
['休息日的安排','助教想趁记忆还清晰时复盘比赛，理疗师却催着球员去冰浴。',[['全队立刻复盘','trust',5,'energy',-4],['明天放假一天','energy',8,'trust',-3],['让球员自己开会','mood',5,'energy',-2]]],
['董事会的晚餐邀请','俱乐部主席想见见今天出场的年轻球员。球队大巴已在门口等候。',[['带着小将一起赴约','trust',7,'energy',-4],['替球员婉拒','energy',5,'trust',-2],['安排全队聚餐','mood',7,'cash',-1]]],
['谢场时的歌声','看台上还有数百名球迷不肯离去，孩子们举着手写的标语。',[['带全队走向看台','mood',6,'energy',-3],['捐出训练装备','trust',5,'cash',-1],['简短致意后休整','energy',5,'mood',-2]]],
['三分到手之后','队员们在更衣室放声高歌，队长想从你这里讨一个额外的休息日。',[['批准假期','energy',8,'trust',-3],['照常训练，保持节奏','trust',6,'mood',-3],['兑现赢球奖金','mood',8,'cash',-1]]],
['沉默的大巴','离开球场时，失误的后卫一个人坐在最后一排。',[['坐到他身旁','mood',7,'trust',-3],['对全队提出更高要求','trust',6,'mood',-3],['取消晚间会议','energy',6,'trust',-2]]],
['平局过后','评论员认为你在最后十分钟过于保守，错过了带走三分的机会。',[['为球员的努力辩护','mood',6,'trust',-2],['承认还需要提高','trust',5,'mood',-2],['结束采访，尽早返程','energy',5,'trust',-3]]],
['终场哨响，赛季落幕','球员们带着家人绕场致意。俱乐部主席发来消息，问你打算如何总结这段执教经历。',[['感谢队员一路坚持','mood',10,'trust',-2],['主动递交详细的赛季报告','trust',8,'mood',-2],['邀请球迷代表参加总结会','mood',4,'trust',4]]]
]
const plans=[['高位压迫','4-3-3 · 抢断后快速攻门，身后空当较大',.23,.11,12],['控球推进','4-2-3-1 · 利用中场人数控制节奏',.02,-.04,7],['防守反击','5-4-1 · 压缩禁区空间，伺机打身后',-.17,-.22,4]]
const changes=[['双前锋强攻','加快传中，承担被反击的风险',.34,.24,8],['加强中场','保持阵型，提升中场覆盖范围',.03,-.04,4],['收紧防线','放慢节奏，优先保护禁区',-.32,-.29,1]]
const labels={mood:'士气',energy:'体力',trust:'信任',bonus:'临场',cash:'预算',risk:'伤停率',pledge:'不胜扣信任'}
function effect(k,v){return k==='pledge'?'不胜时信任 −8':labels[k]+' '+sign(v)+(k==='cash'?'M':k==='risk'?'%':'')}
function choose(i){
 let isPre=s.step===0,[title,,opts]=storyData()||(isPre?pre[s.event]:post[s.event]),opt=opts[i],effects=[]
 for(let j=1;j<opt.length;j+=2){
 let k=opt[j],v=opt[j+1],old=s[k]||0
 if(k==='energy')teamRest(v);else s[k]=['mood','trust'].includes(k)?clamp(old+v):old+v;effects.push(effect(k,s[k]-old))
 if(k==='cash')s.office.ledger.unshift('第 '+s.r+' 轮 · '+title+' '+(v>=0?'+':'−')+fmt(Math.abs(v)))
 }
 s.tip=opt[0]+'　'+effects.join(' · ');s.cash=money(s.cash);log(title,s.tip);afterStoryChoice(i)
 if(isPre)s.step=1
 else if(s.r===38){s.step=4;careerReview()}
 else {recoverLeague(s.r);s.r++;prepare()}
}
function poisson(rate){
 let p=Math.exp(-rate),k=0,u=Math.random()
 while(u>p&&k<9){u-=p;p*=rate/++k}
 return k
}
function rates(a,b){
 function power(t){
 let recent=sum(t.form.slice(-5).map(x=>x==='w'?1:x==='l'?-1:0))*.013
 if(t.id!==s.id){const xi=t.id===opp()?currentLineup(t.id):roundLineup(t.id);const ovr=sum(xi.map((p,i)=>positionRating(p,slotRoles[i])+(condition(p).fitness-90)*.115-Math.max(0,50-condition(p).fitness)*.14))/11;return recent+clamp((ovr-sum(pool[t.id].slice(0,11).map(p=>p.ovr))/11)*.014,-.17,.17)}
 return recent+(s.mood-55)*.0025+s.bonus*.011-(s.hurt?.095:0)
 }
 let d=power(a)-power(b)
 return [1.54*Math.exp(.76*(a.attack+a.atk-b.block-b.def+d)),1.27*Math.exp(.76*(b.attack+b.atk-a.block-a.def-d))]
}
function play(i){
 let first=s.step===1,m=match(),home=m[1]===s.id,ours=home?0:1,op=1-ours
 let plan=(first?plans:changes)[i],cost=playCost(first,i)
 if(first){if(!enforceEligibility()){dialog("阵容不完整","<p>可用球员不足，无法开球，请调整首发。</p>");return} freezeTeam();s.plan=i;s.score=[0,0];s.step=2;s.preFitness=matchSquad(s.id).map(p=>condition(p).fitness);s.preFit=affinity(s.id,i)}
 if(!first)s.adjust=i
 rollCards(first);let impact=battleEffect(first,i)
 let chances=rates(s.teams[m[1]],s.teams[m[2]])
 let edge=0
 if(!first){
 edge=pick([-.09,0,.09])+(s.clue===i&&i!==2?.13:0);if(s.clue===i&&i===2)chances[op]*=.86
 if(s.score[ours]>s.score[op]){chances[op]*=1.15;chances[ours]*=1.12}
 if(s.score[ours]<s.score[op])chances[op]*=.92
 }
 let boost=first?0:plans[s.plan][2]*.42
 chances[ours]*=1+plan[2]+boost+edge
 chances[op]*=1+plan[3]+(first?0:plans[s.plan][3]*.42)
 chances[ours]*=1+impact.att;chances[op]*=1-impact.def
 for(let j=0;j<2;j++){let reds=redExposure(j,first);chances[j]*=Math.pow(.76,reds);chances[1-j]*=Math.pow(1.23,reds)}
 let marks=[]
 for(let j=0;j<2;j++){
 let x=clamp(chances[j]*(first?.46:.54),.09,2.5);s.chance[j]+=x
 let goals=poisson(x);s.score[j]+=goals
 for(let g=0;g<goals;g++)marks.push([1+Math.floor(Math.random()*45)+(first?0:45),names[m[j+1]]+' · '+pick(['后点头球破门','禁区混战补射入网','反击单刀得手','禁区外远射破门','点球命中','倒三角回传推射得分','任意球直挂死角'])])
 }
 if(!marks.length)marks.push([pick([14,26,38,43])+(first?0:45),names[pick([m[1],m[2]])]+' · '+pick(['近距离射门被扑出','远射擦柱而出','头球击中横梁','越位在先，进球无效'])])
 s.scenes.push(...marks);s.scenes.sort((a,b)=>a[0]-b[0])
 let energyBefore=matchAverage();drainSquad(first,i,cost,impact.style)
 log(first?'赛前战术':'中场调整',plan[0]+' · 场上平均体力 '+energyBefore+' → '+s.energy)
 if(first){s.half=[...s.score];s.clue=Math.floor(Math.random()*3);s.halfMsg=['助教建议用双前锋抢点。','中场传球屡屡受阻，加强中场有望抢回控制权。','对手开始频繁起高球，收紧防线有助于限制对方。'][s.clue]+' 顺应场上形势可获得额外加成。';return}
 m.push(...s.score)
 for(let game of week(s.r)){
 if(game!==m)game.push(...rates(s.teams[game[1]],s.teams[game[2]]).map(poisson))
 record(s.teams,game)
 }
 let result=me().form.at(-1),win=result==='w',loss=result==='l'
 let delta=win?6:loss?-5:1,board=win?5:loss?-4:0
 if(s.pledge&&!win)board-=8
 s.pledge=0
 s.mood=clamp(s.mood+delta);s.trust=clamp(s.trust+board)
 const aiBefore=Object.fromEntries(s.teams.filter(t=>t.id!==s.id&&t.id!==opp()).map(t=>[t.id,roundLineup(t.id).map(p=>p.code)]));const inactiveBefore=new Set(Object.entries(s.discipline).filter(([,d])=>d.ban>0||d.injury>0).map(([code])=>+code));tickDiscipline();s.hurt=Math.max(0,s.hurt-1)
 let tired=matchSquad(s.id).filter(p=>condition(p).fitness<27).length
 let injury=!s.hurt&&Math.random()*100<s.risk+Math.max(0,34-s.energy)*.32+4+tired*.65
 if(injury&&s.r<38)s.hurt=Math.min(2,38-s.r)
 let rest=s.r<38?restDays(s.id,s.r):0
 s.tip='士气 '+sign(delta)+' · 信任 '+sign(board)+(rest?' · 距下轮 '+rest+' 天，推进后恢复体力':'')+(injury&&s.r<38?' · 主力拉伤，缺席 '+s.hurt+' 轮':'')
 log(names[m[1]]+' '+m[3]+' : '+m[4]+' '+names[m[2]],s.tip+' · 暂列第 '+rank()+' 名')
 s.positions.push(rank())
 s.reports[s.r]=buildReport()
 matchLoad(s.reports[s.r]);applyMatchEvolution(s.reports[s.r],aiBefore,inactiveBefore);promiseCheck()
 settleSquad(delta,rest,injury)
 s.step=3
 if(!s.postDeck.length)s.postDeck=[0,1,2,3,4,5]
 s.event=s.r===38?9:Math.random()<.28?(win?6:loss?7:8):s.postDeck.splice(Math.floor(Math.random()*s.postDeck.length),1)[0]
 dealStory("post")
}
function forecastSetup(){
 s.promoted=[20,21,pick([22,23,24,25])];s.summer=0
 s.prediction={champ:table()[0].id,drop:s.promoted[0],place:rank()};s.forecast=null
 log('赛季结束','第 '+rank()+' 名 · '+me().pts+' 分')
}
function forecast(){
 let ids=table().slice(0,17).map(t=>t.id).concat(s.promoted)
 let powers=ids.map(id=>{
 if(id>=20)return [-.2,-.21]
 let t=s.teams[id],ret=t.atk+t.def
 for(let tr of s.transactions)if(tr.mode==='loan')ret+=tr.from===id?tr.impact:tr.to===id?-tr.impact:0
 if(id===s.id)ret+=(s.signed.includes(7)?-.03:0)+(s.signed.includes(8)?-.03:0)+[0,.12,-.09][s.summer]
 let p=(base[id]-78)*.019+.16*t.gd/38+ret*.55
 return [p*.72+.28*t.attack,p*.72+.28*t.block]
 })
 let totals=ids.map(id=>({id,pts:0,win:0,top:0,down:0})),runs=300
 for(let k=0;k<runs;k++){
 let ts=ids.map(empty),luck=ids.map(()=>Math.random()*.24-.12)
 for(let a=0;a<20;a++)for(let b=0;b<20;b++)if(a!==b){
 let x=poisson(1.54*Math.exp(.78*(powers[a][0]-powers[b][1]+luck[a]-luck[b]))),y=poisson(1.27*Math.exp(.78*(powers[b][0]-powers[a][1]+luck[b]-luck[a])))
 add(ts[a],x,y);add(ts[b],y,x)
 }
 sortTable(ts).forEach((t,i)=>{let q=totals[ids.indexOf(t.id)];q.pts+=t.pts;q.win+=+(i===0);q.top+=+(i<4);q.down+=+(i>=17)})
 }
 s.forecast=totals.sort((a,b)=>b.pts-a.pts).map(t=>({...t,pts:(t.pts/runs).toFixed(1),win:Math.round(t.win/3),top:Math.round(t.top/3),down:Math.round(t.down/3)}))
}

