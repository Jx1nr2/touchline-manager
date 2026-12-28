const palette='ff4353 7dccff 549eff f83951 ffe350 ff4d56 9bdafa f4f4f4 ffb341 5189ff ff4659 f5f7ff ff4751 5083fc 89d2ff ff4354 f2f3f8 5594ff 5193ff fc4351'.split(' ')
const deep='ca0729 3c9cd8 1353ac b70629 254897 c8052e 771746 4c515a ca7000 0845bc a10829 18295e b3001b 0c38a8 3985bc ba0f2d 4b505b 173ab3 123893 bb0821'.split(' ')
const picks=[10,9,5,7,9,9,6,8,9,7,9,7,7,0,7,5,0,5,7,7]
const titleFor=id=>names[id]+({1:'争冠战',4:'争四战',6:'欧战之争',10:'冲击前十',14:'稳居中游',17:'保级战'})[goal(id)]
const english='Arsenal|Manchester City|Brighton & Hove Albion|Liverpool|Leeds United|Brentford|Aston Villa|Newcastle United|Hull City|Chelsea|Bournemouth|Tottenham Hotspur|Nottingham Forest|Everton|Coventry City|Sunderland|Fulham|Crystal Palace|Ipswich Town|Manchester United'.split('|')
const clubIntro=[
 '六分优势让你握有主动权。更衣室里，队长问你，接下来该守住领先，还是继续把差距拉大？',
 '落后榜首六分。球员们在战术板上圈出了主场对阿森纳的日期，你提醒他们，追分要从今天开始。',
 '联赛最少的失球让球队站上第三。队员们很兴奋，教练组却担心多线作战的消耗。',
 '第四名并不稳固，身后的利兹联只差两分。队长希望你给接下来的硬仗定个基调。',
 '球队只落后第四名两分。赛季前无人看好他们，现在，大家想知道你准备走多远。',
 '净胜球让球队暂居第六，身后两队与你同分。更衣室里，大家在讨论如何把平局变成胜利。',
 '刚刚客场战胜切尔西，球队与第六名同分。教练组想知道你准备如何延续势头。',
 '最近五轮四场胜利，队员们都盯着欧战席位。训练结束，你决定和全队聊聊。',
 '作为升班马，你们离第六名只差一分。队长想知道，球队能否把目标再往上提一提。',
 '球队十六轮已有七场失利，距离前六却只差两分。球员们都在等你的第一句话。',
 '球队离前六只差两分，但净胜球仍为零。要从中游突围，你需要让全队相信你的计划。',
 '连续两轮失利，球队跌至第十二。前十就在眼前，你想先从哪件事做起？',
 '上轮拿下埃弗顿后，球队已经五轮不败。面对垫底的曼联，助教提醒大家别轻敌。',
 '球队近五轮未尝胜绩。面对追赶的升班马，队员们比平时沉默了许多。',
 '净胜球已跌至负十七。积分榜下游差距很小，队长希望你能稳住更衣室。',
 '上轮补时扳平，球队把降级区甩在身后两分。队员们希望这是一段反弹的开始。',
 '你们只领先降级区一分。队员们还没从上轮三球失利中走出来，队长把位置让给你。',
 '上轮补时被追平，球队仍在降级区。下一场要面对领头羊阿森纳，你会怎么鼓舞全队？',
 '四连败后，球队与安全区仍只差一分。现在每一场比赛都可能改变排名。',
 '上轮客场 2 比 3 惜败阿森纳，近五轮输了四场。更衣室里一片沉默，队长把位置让给你。']
let chooserCategory=0,viewRound=0,marketTab='buy',positionFilter='ALL',marketSort='fit'
const slotKey=id=>'touchline-cn-27-v3-'+id
function savedClub(id){
 try{
 const raw=localStorage.getItem(slotKey(id))
 if(raw){const game=JSON.parse(raw);if(valid(game))return game}
 const old=JSON.parse(localStorage.getItem('touchline-cn-27-v2'))
 if(valid(old)&&old.id===id&&old.log.length)return old
 }catch{}
 return null
}
function applyTheme(id){
 const style=document.documentElement.style
 style.setProperty('--club',id==null?'#73edc9':'#'+palette[id])
 style.setProperty('--clubInk',id==null||[1,4,6,7,8,11,14,16].includes(id)?'#071421':'#fff')
 style.setProperty('--deep',id==null?'#154b50':'#'+deep[id])
 style.setProperty('--home',id==null?'none':'url("'+stadiums[id]+'")')
}
function badge(id,size=24){
 return '<img class="badge" src="'+logos[id]+'" width="'+size+'" height="'+size+'" alt="'+names[id]+'队徽">'
}
function playerFace(p,size=46){
 if(!p.photo)return '<span class="initials" style="width:'+size+'px;height:'+size+'px;font-size:'+Math.max(9,Math.round(size*.31))+'px">'+p.en.split(" ").map(x=>x[0]).slice(0,2).join("")+"</span>"
 return '<img class="face" width="'+size+'" height="'+size+'" src="'+p.photo+'" alt="'+p.name+'">'
}
function clubs(){
 modal.close();page=-1;applyTheme(null)
 const slots=initial.map(t=>savedClub(t.id)),count=slots.filter(Boolean).length
 const filters=['全部','争冠','争四','欧战','中游','保级']
 const cat=id=>goal(id)===1?1:goal(id)===4?2:goal(id)===6?3:goal(id)===17?5:4
 $('bar').innerHTML='<div class="wrap entrance"><div class="logo">'+brand+'英超主帅</div><div class="tools">'+btn(ico('book')+'读取存档','loadFile()','link')+btn(ico('gear',21),'info()','icon')+'</div></div>'
 let tiles=initial.filter(t=>!chooserCategory||(chooserCategory===6?slots[t.id]:cat(t.id)===chooserCategory)).map(t=>{
 const id=t.id,last=slots[id]
 return '<button class="tile" style="--t:#'+palette[id]+';--d:#'+deep[id]+';--stad:url('+stadiums[id]+')" onclick="contract('+id+')"><span class="tiletop"><b>'+String(id+1).padStart(2,'0')+'</b><small>'+(last?'已存 · '+names[last.id]+' '+(2026+(last.season||0))+' / 第 '+last.r+' 轮':t.pts+' 分')+'</small></span>'+badge(id,66)+'<strong>'+names[id]+'</strong><span class="mission">'+objective(id)+'</span></button>'
 }).join('')
 root.innerHTML='<div class="start"><div class="intro"><div><small>2026/27　 ·　英超第 17 轮</small><h1>选择你的俱乐部</h1></div><p>从圣诞赛程接手，还剩 22 轮。</p></div><div class="tabs">'+filters.concat(count?['我的存档 · '+count]:[]).map((x,i)=>btn(x,'chooserCategory='+i+';clubs()',chooserCategory===i?'on':'')).join('')+'</div><div class="tiles">'+tiles+'</div></div>'
 window.scrollTo(0,0)
}
function loadFile(){
 const el=document.createElement('input');el.type='file';el.accept='.json';el.onchange=()=>importSave(el.files[0]);el.click()
}
function contract(id){
 const t=initial[id],old=savedClub(id),p=pool[id][picks[id]]
 let body='<div class="contract" style="--club:#'+palette[id]+';--deep:#'+deep[id]+';--home:url('+stadiums[id]+')"><div class="preview">'+playerFace(p,178)+'<div>'+badge(id,62)+'<h2>'+titleFor(id)+'</h2><small>'+grounds[id]+'</small></div></div><div class="facts"><span>联赛排名<b>'+ (id+1)+'</b></span><span>积分<b>'+t.pts+'</b></span><span>净胜球<b>'+sign(t.gd)+'</b></span><span>预算<b>£'+funds[id]+'M</b></span></div><p>'+clubIntro[id]+'</p></div>'
 let actions=old?btn('重新开局','confirmStart('+id+')')+btn('继续 '+names[old.id]+' 生涯 · 第 '+old.r+' 轮 '+ico('arrow'),'enterClub('+id+',true)','primary'):btn('返回选队','modal.close()')+btn('开始执教 '+ico('arrow'),'enterClub('+id+',false)','primary')
 dialog(english[id],body+'<div class="actions">'+actions+'</div>')
}
function confirmStart(id){
 dialog('重新执教'+names[id],'<p>这会替换'+names[id]+'的存档。其他俱乐部的生涯不会受到影响。</p><div class="actions">'+btn('取消','contract('+id+')')+btn('新开生涯','enterClub('+id+',false)','primary')+'</div>')
}
function enterClub(id,load){
 modal.close()
 if(!load)start(id)
 else{s=savedClub(id);s.saveSlot??=id;setupSquad()}
 marketTab='buy';resetMarket();positionFilter='ALL';filterMine=true;chooserCategory=0
 nav(s.step===3&&s.reports[s.r]?6:0)
}
function resumeCareer(){nav(0)}
function openReport(round){
 viewedFixture=reportOrigin=null
 modal.close();page=6;viewRound=round;render();window.scrollTo(0,0)
}
function lineupBanner(){
 const xi=matchSquad(s.id),chosen=playerByCode(pool[s.id][picks[s.id]].code),star=xi.some(p=>p.code===chosen.code)?chosen:[...xi].sort((a,b)=>b.ovr-a.ovr)[0]
 let st=s.step,other=st===0?star:st===1?xi[7]:st===2?xi[0]:playerByCode(s.reports[s.r]?.ratings?.find(p=>p.side===(match()[1]===s.id?0:1))?.code)||star
 return '<div class="poster">'+badge(s.id,220)+playerFace(other,222)+'</div>'
}
