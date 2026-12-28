function credits(){
 return '<details class="credits"><summary>球员、球队与球场图片来源</summary><p>英超球员头像及队徽来自 Premier League。其他四大联赛的球员头像来自 <a href="https://www.fichajes.com/" target="_blank" rel="noopener">Fichajes</a> 和 <a href="https://www.sofascore.com/" target="_blank" rel="noopener">Sofascore</a>。球场照片为跨年份资料图，埃弗顿主场使用建设期间的外景。下列图片按标注的原许可使用。</p>'+artCredits.map((c,i)=>'<p><a href="'+c.badgeSource+'" target="_blank" rel="noopener">'+names[i]+'队徽</a>'+(c.hero?'　<a href="'+(c.original||c.sourcePage)+'" target="_blank" rel="noopener">'+c.credit+'</a>'+(c.license?'　<a href="'+c.license+'" target="_blank" rel="noopener">许可</a>':''):'')+'</p>').join('')+'</details>'
}
let existing
try{
 const id=localStorage.getItem('last-played-v3')
 if(id!==null)existing=savedClub(+id)
}catch{}
if(existing){
 s=existing;setupSquad();nav(s.step===3&&s.reports[s.r]?6:0)
}else clubs()


