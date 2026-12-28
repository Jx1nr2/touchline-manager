// Conditional stories join the same non-repeating deck as the original decisions.
function moreSituations(add,before){
 const team=matchSquad(s.id),out=team.slice(1),other=names[opp()],home=match()[1]===s.id
 const tired=out.slice().sort((a,b)=>condition(a).fitness-condition(b).fitness)[0]
 const senior=team.slice().sort((a,b)=>b.age-a.age)[0],junior=out.slice().sort((a,b)=>a.age-b.age)[0]
 const fresh=out.slice().sort((a,b)=>condition(b).fitness-condition(a).fitness)[0]
 const newFit=s.transactions.find(t=>t.to===s.id&&s.r-t.r<4)
 const offer=(id,active,weight,tag,p,title,text,...choices)=>{
  if(active)add('extra-'+id,weight,tag,p,title,text,choices)
 }
 if(before){
  offer('bridge',!home,5,'客场出行',senior,'封桥前的最后一班车','去往'+other+'的路上临时封桥。提前出发得取消上午的训练，绕路则要在车上多坐两个小时。',
   ['取消训练，提前出发','energy',6,'bonus',-3],['绕路，保留最后一练','bonus',6,'energy',-5],['临时包车分批抵达','mood',6,'cash',-1])
  offer('water',home,4,'场地管理',team[6],'草皮比昨天更快','洒水系统多开了十分钟。'+team[6].name+'说贴地传球很顺，门将却担心回传停不住。',
   ['加练快速地面传递','bonus',7,'energy',-4],['重点练回传和接应','trust',4,'bonus',2],['交给球员自己适应','mood',5,'trust',-2])
  offer('battery',condition(tired).fitness<80,7,'赛程压力',tired,'最后一组冲刺','体力只剩 '+condition(tired).fitness+' 的'+tired.name+'申请停止最后一组冲刺。几名主力也在等你的决定。',
   ['全队改做低强度恢复','energy',9,'bonus',-5],['按原计划冲刺','bonus',8,'risk',10],['把大课拆成个人训练','energy',6,'cash',-1])
  offer('translator',newFit,6,'新援磨合',newFit&&playerByCode(newFit.code),'同一个手势，两种跑法','新援和边后卫对同一个手势的理解完全相反，队友建议把暗号全部换掉。',
   ['全队重练手势','bonus',8,'energy',-5],['让队友一对一帮忙','mood',6,'bonus',-2],['临时减少复杂配合','energy',5,'trust',-3])
  offer('line',true,3,'教练组',team[3],'边线上的卷尺','录像组发现'+other+'守界外球时总会漏掉禁区角。助教带来了一套长掷界外球战术。',
   ['专练后点包抄','bonus',7,'energy',-5],['只留一套快速短传','bonus',3,'mood',2],['让球员自己设计','mood',6,'trust',-3])
  offer('kit',!home,4,'装备间',junior,'行李转盘停了','客场球鞋迟迟没到，'+junior.name+'已穿上备用鞋试跑。装备主管说还能赶上热身。',
   ['用备用鞋完整热身','energy',-3,'bonus',6],['等原装球鞋，缩短热身','energy',3,'risk',6],['向当地俱乐部借场地试鞋','cash',-1,'mood',6])
  offer('captain',senior.age>=30,4,'更衣室',senior,'队长递来一张空白名单',senior.name+'希望由年轻球员带领今天的赛前会议。他担心总由老将发言，其他人会越来越沉默。',
   ['让年轻队员主持','mood',7,'trust',-3],['保留老将发言','trust',5,'mood',-2],['两人分讲攻防','bonus',4,'energy',-2])
  offer('contract',winOpen(),6,'冬夏转会窗',null,'球探席的陌生面孔','今天来了三家俱乐部的球探。经纪人纷纷打听首发名单，连队长也收到了消息。',
   ['封闭训练，推迟联系','bonus',5,'trust',3],['允许经纪人到场','mood',5,'bonus',-3],['由总监统一处理','trust',6,'mood',-2])
  offer('young',junior.age<=22,5,'年轻球员',junior,'第一次面对老偶像',junior.name+'把对方球星的海报当作手机壁纸。助教担心他太想在偶像面前表现。',
   ['单独交代简单任务','bonus',5,'trust',2],['请他在队内讲讲偶像的弱点','mood',7,'energy',-3],['让队长接管沟通','energy',4,'bonus',-2])
  offer('echo',home,4,'主场看台',team[0],'球门后的鼓点','助威团准备全场擂鼓，'+team[0].name+'担心后卫听不清出击口令。',
   ['加练手势指挥','bonus',6,'energy',-4],['请球迷按信号助威','trust',5,'mood',-2],['让队长带全队呼应','mood',7,'risk',3])
  offer('counter',rank()>=15,6,'保级形势',null,'提前结束的另一场比赛','分析师带来一张实时安全线预测图。几名球员围着平板讨论拿一分够不够。',
   ['关掉预测，只谈取胜','bonus',8,'trust',-4],['逐条解释保级条件','trust',5,'mood',-2],['请队长安抚情绪','mood',6,'bonus',-2])
  offer('travelcup',rank()<=6,6,'欧战席位',fresh,'庆祝活动的预订单','市场部打听能否提前预订赛季庆典场地。'+fresh.name+'听说这件事后，担心队友提前松懈。',
   ['拒绝提前筹备','trust',5,'mood',-3],['把庆典当作训练动力','bonus',7,'energy',-4],['只在更衣室内部讨论','mood',5,'bonus',1])
  offer('fog',true,3,'天气变化',team[0],'高球消失在雾里','赛前试场时连续两次高球直到落地前才看清。门将组建议统一处理方式。',
   ['用短传组织进攻','bonus',4,'mood',2],['补练二点球','bonus',8,'energy',-5],['保留体力等待开赛','energy',6,'bonus',-4])
  offer('huddle',s.mood<=56,6,'队内气氛',null,'餐桌被分成两半','球队晚餐时，常规主力和替补分坐两张桌子，开饭十分钟还没有人说话。',
   ['重新抽签排座位','mood',8,'trust',-4],['请每桌各推一位代表','trust',5,'mood',2],['缩短晚餐，提早休息','energy',5,'mood',-2])
  offer('screen',true,3,'视频分析',team[5],'剪错的定位球录像','投影幕上放出了'+other+'上赛季的角球套路。分析师刚发现对手已经换过教练。',
   ['重做录像，压缩热身','bonus',7,'risk',6],['听球员回忆交手经验','mood',6,'trust',-2],['直接采用区域防守','energy',3,'bonus',1])
  offer('midweek',s.r>1&&restDays(s.id,s.r-1)<=3,7,'一周双赛',tired,'两场比赛之间的半天假','队医把额外恢复安排在原定的商业拍摄时间，赞助商愿意给出加急补贴。',
   ['取消拍摄，全队恢复','energy',8,'trust',-3],['只录制更衣室短片','cash',1,'energy',-2],['全员参加拍摄','cash',3,'energy',-7])
  return
 }
 const r=s.reports[s.r],side=r.ids.indexOf(s.id),us=r.score[side],them=r.score[1-side],stats=r.stats[side]
 const g=r.events.filter(e=>e.kind==='goal'&&e.side===side),superSub=r.subs?.find(x=>g.some(e=>e.actor===x.in))
 const work=r.ratings.filter(x=>x.side===side).sort((a,b)=>condition(playerByCode(a.code)).fitness-condition(playerByCode(b.code)).fitness)
 const low=playerByCode(work[0].code)
 offer('ice',condition(low).fitness<32,6,'更衣室',low,'理疗室只剩一张床',low.name+'赛后体力只有 '+condition(low).fitness+'，另两名队友也排在门外。理疗师建议另开一个恢复点。',
  ['增派理疗人员','cash',-1,'energy',10],['按出场时间排队','trust',5,'mood',-3],['全队一起做放松训练','energy',5,'mood',2])
 offer('late',g.some(e=>e.minute>=85),7,'绝境时刻',null,'伤停补时的录音','替补席的麦克风录下了最后阶段进球前的讨论。转播方希望获准播出。',
  ['只公开庆祝片段','mood',7,'trust',1],['保留全部战术细节','trust',6,'mood',-2],['同意制作特别节目','cash',2,'energy',-4])
 offer('super',superSub,8,'替补奇兵',superSub&&playerByCode(superSub.in),'被撕掉的首发名单','替补进球功臣把赛前的首发名单揉成一团，笑着说下一场应该轮到自己了。',
  ['让全队为他鼓掌','mood',8,'trust',-2],['强调轮换标准','trust',6,'mood',-2],['邀请他复盘进球','mood',4,'energy',-1])
 offer('ten',r.bookings.some(b=>b.red&&b.side===side),8,'少打一人',null,'十个人的跑动账单','赛后体能组发现，少打一人期间中场多承担了大量补位。队长要求取消下次晨练。',
  ['改为恢复日','energy',9,'trust',-4],['按原计划训练','trust',6,'energy',-4],['把训练改成小组看录像','mood',5,'energy',3])
 offer('one',us===0&&stats.shots>=10,7,'锋线压力',null,'空白的射手榜','球队完成 '+stats.shots+' 脚射门却没进球。前锋们想留下来罚完一整筐球。',
  ['限制在十分钟内','trust',4,'energy',-2],['叫停加练，明天再说','energy',7,'mood',-3],['陪他们练到最后','mood',8,'energy',-6])
 offer('zero',them===0,5,'零封奖金',null,'零封手套归谁','门将教练想把这场零封的比赛用球送给防线，球童们则希望拿它做慈善拍卖。',
  ['交给后防全体签名','mood',6,'trust',2],['现场拍卖，俱乐部配捐','trust',8,'cash',-1],['交给青训门将','trust',4,'mood',3])
 offer('bus',!home,4,'归途',null,'最后一列返程车','球队大巴错过了原定的接驳时间。司机说回基地要再等一个小时，附近还有空房。',
  ['就地住一晚','energy',8,'cash',-1],['连夜返程','trust',5,'energy',-4],['让家属就近接人','mood',5,'trust',-2])
 offer('kids',home,4,'社区活动',null,'球场灯还没关','一群第一次来主场的小球迷在出口等签名。新闻官提醒你，恢复课马上开始。',
  ['轮流过去签名','mood',5,'energy',-2],['由教练组代劳','energy',4,'trust',2],['邀请孩子参加开放日','trust',7,'cash',-1])
 offer('keeper',stats.saves>=5,7,'门将之夜',null,'门线上的五秒钟','门将教练挑出了本场 '+stats.saves+' 次扑救中最精彩的一段。赞助商想单独给守门员拍广告。',
  ['安排个人短访','cash',1,'energy',-2],['把镜头留给整条防线','mood',7,'trust',1],['推掉采访专注休养','energy',6,'trust',-2])
 offer('chalk',r.half[side]<r.half[1-side]&&us>=them,7,'中场调整',null,'战术板上的红笔印','中场休息时画下的跑位在下半场奏效了。助教希望带走这块战术板留作纪念。',
  ['请全队签名','mood',8,'trust',1],['交给青训课堂展示','trust',7,'energy',-2],['只拍照片，尽早休息','energy',6,'mood',1])
 offer('lost',r.half[side]>r.half[1-side]&&us<=them,7,'丢掉领先',null,'没有关掉的计时器','领先优势消失后，队长坐在替补席上反复看最后一段录像。',
  ['和队长一起复盘','trust',6,'energy',-3],['先送球员回家休息','energy',7,'trust',-2],['公开承担临场责任','mood',8,'trust',-4])
 offer('swap',r.subs?.length===5,5,'五次调整',null,'替补席空了五个位子','五个换人名额全部用完。体能组想比较首发与替补在最后十五分钟的跑动。',
  ['保留数据给教练组','trust',5,'mood',-1],['让球员自由查阅','mood',6,'trust',-2],['请分析公司制作报告','trust',7,'cash',-1])
 offer('empty',true,3,'赛后工作',null,'无人认领的分析平板','清洁员在客队通道捡到一台有比赛录像的平板。设备主管认出那是俱乐部的公用机。',
  ['补做设备交接登记','trust',6,'energy',-2],['免于追责，开会提醒','mood',5,'trust',-2],['添置带定位的保护套','trust',7,'cash',-1])
 offer('shirt',true,3,'球衣交换',null,'被留下的签名球衣',other+'的一件签名球衣还挂在门把手上。球员们提议把它当作队内奖励。',
  ['奖励本场跑动最多的球员','mood',6,'trust',-1],['送给远征球迷','trust',5,'mood',1],['办一次公益抽奖','mood',8,'cash',-1])
 offer('draw',us===them,5,'赛后发布会',null,'平局的两个版本','一名记者认为你们错失了两分，另一名认为抢到了一分。队员们正看着直播。',
  ['公开表扬球队韧性','mood',7,'trust',-2],['承认进攻安排需要改进','trust',6,'mood',-2],['结束采访，提前放假','energy',5,'trust',-1])
 offer('corner',stats.corners>=6,5,'定位球复盘',null,'六个角球之后','本场拿到 '+stats.corners+' 个角球。助教和主罚球员对下一次训练的重点意见相反。',
  ['让双方实地演示','trust',5,'energy',-4],['请队长主持讨论','mood',5,'trust',2],['把讨论留到下一堂课','energy',5,'mood',-1])
}
