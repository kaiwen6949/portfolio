// Effect fields: title, task, time, energy, social, optional fallback
const solo=['单人结算',1,0,0,0],rest=['恢复精力',0,-1,1,0]
const help=(name='合作学习')=>[name,1,0,-1,0,'other']
const invite=name=>[name,1,0,0,1,solo]
const study=['继续学习',1,0,-1,0]
const effects=[
[['先到先坐',2,-1,0,0],invite('邀请同学一起学习'),['等待空位',0,-1,0,0],help()],
[['专心学习',2,0,-1,0],['放松休息',0,-1,1,0],study,help()],
[['独自复习',2,0,-1,0],invite('向其他玩家请教'),study,help('帮助复习')],
[['优先使用资源',2,0,0,-1],invite('共享资源'),['寻找其他资源',1,-1,0,0],['共同维护',1,0,0,1,'other']],
[['坚持自己的意见',2,0,0,-2],['主动沟通',1,0,0,1],['双方协商',0,0,0,1,'other'],rest],
[['独自参加',2,0,-1,0],invite('邀请共同参加'),['继续参加',1,0,-1,0],['帮助完成活动',1,0,0,1,'other']],
[['继续排队',2,-1,0,0],['寻找其他办法',0,0,0,0,'move'],['相互帮助',1,-1,0,0,'other'],rest],
[['热门窗口',2,-1,0,0],['拼桌',0,0,1,1,['单人用餐',0,0,1,0]],rest,['分享食物',1,0,1,0,'other']],
[['独立完成',3,0,-2,0],['分工合作',2,0,-1,0,'other'],['承担剩余任务',2,0,-2,0],['重新分工',1,-1,0,0,'other']]
]
const tracks=['学习','社交','综合'],colors=['#ffbf62','#82dbff','#cdaaff','#a0ecaa']
let match=null,notice=''
const score=p=>p.r.reduce((a,b)=>a+b,0)+p.vis.length
const can=(p,e)=>p.r.every((v,i)=>v+e[i+1]>=0)
const nearby=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))===1
function initGame(types){
 const map=Array.from({length:9},(_,i)=>i)
 for(let i=8;i;i--){let j=Math.floor(Math.random()*(i+1));[map[i],map[j]]=[map[j],map[i]]}
 match={map,ps:types.map((type,id)=>({id,type,pos:4,vis:[],r:[0,3,3,3]})),round:0,log:[]}
 nextRound()
}
function nextRound(){
 let g=match;g.round++;g.busy=[];g.used=[];g.turn=0;g.ap=2;g.dice=g.ps.map(()=>[])
 function roll(ids){let a=[[],[],[],[],[],[]];for(let id of ids){let d=Math.floor(Math.random()*6);a[d].push(id);g.dice[id].push(d+1)}
 return a.reverse().flatMap(group=>group.length>1?roll(group):group)}
 g.seq=roll(g.ps.map(p=>p.id));g.log.unshift('第 '+g.round+' 轮 · 地点全部开放');notice=''
}
const actor=()=>match.ps[match.seq[match.turn]]
function endTurn(){
 let g=match;if(g.done||g.ask||g.jump)return
 notice='';if(++g.turn===g.ps.length){if(g.round===6){g.done=true;g.turn--;return}nextRound()}else g.ap=2
}
function enter(p,k){
 let n=match.map[k];p.pos=k
 if(Math.floor(n/3)===p.type&&!p.vis.includes(n)){p.vis.push(n);match.log.unshift('P'+(p.id+1)+' 发展分 +1 · '+names[n])}
}
function spend(cost){match.ap-=cost;if(!match.ap)endTurn()}
function walk(k){
 let g=match,p=actor();if(g.done||g.ask||!nearby(p.pos,k))return
 let cost=g.jump?2:1
 if(cost>g.ap)return
 if(g.jump){g.busy.push(p.pos);g.used.push(p.pos);g.jump=false}
 notice='';enter(p,k);g.log.unshift('P'+(p.id+1)+' → '+names[g.map[k]]);spend(cost)
}
function options(){let k=actor().pos,i=match.busy.includes(k)?2:0;return effects[match.map[k]].slice(i,i+2)}
function describe(e){return e.slice(1,5).map((v,i)=>v?['任务','时间','精力','人际'][i]+(v>0?'+':'')+v:'').filter(Boolean).join(' · ')}
function apply(e,q){
 let g=match,p=actor();g.ask=null
 if(!can(p,e)||q&&!can(q,e)){notice='替代行动资源不足，行动取消。保留行动力及原地点状态。';return}
 if(q)enter(q,p.pos)
 for(let x of q?[p,q]:[p])x.r=x.r.map((v,i)=>Math.min(i?5:Infinity,v+e[i+1]))
 notice='';g.log.unshift('P'+(p.id+1)+(q?' + P'+(q.id+1):'')+' · '+e[0]+'　'+describe(e))
 if(!g.busy.includes(p.pos))g.busy.push(p.pos);g.used.push(p.pos);spend(1)
}
function choose(i){
 let g=match,p=actor(),e=options()[i];if(g.done||g.ask||g.jump||g.used.includes(p.pos)||!can(p,e))return
 notice=''
 if(!e[5])return apply(e)
 if(e[5]==='move'){if(g.ap>=2)g.jump=true;return}
 let avail=g.ps.filter(q=>q!==p&&(!g.busy.includes(p.pos)||p.pos===q.pos)&&can(q,e)).map(q=>q.id)
 g.ask={e,avail,f:e[5]==='other'?options()[1-i]:e[5]}
 if(!avail.length)apply(g.ask.f)
}
function reply(yes){
 let a=match.ask;if(!a)return
 if(yes)return apply(a.e,match.ps[a.avail[0]])
 a.avail.shift();if(!a.avail.length)apply(a.f)
}
const guide=`<details><summary>玩法与判定说明　＋</summary><p>2–4 人共用屏幕，六轮后最高分获胜，同分并列。每轮自动掷六面骰，点数高者先行，同点者加掷。每人每轮两点行动力，可上下左右移动一格或在脚下行动，各花一点。可提前结束，余量不保留。</p><p>每项资源初始 3，上限 5。第一次进入所选方向的每个地点加 1 发展分。学习对应教室、手机、成绩，社交对应公共资源、冲突、随机事件，综合对应等待、食堂、小组作业。总分为任务分、发展分和三项资源之和。</p><p>每轮首次成功行动后地点转忙，每人每轮在同一地点只能主动执行一次。邀请由受邀者本人确认。开放时可跨格，忙碌时限同格。接受者免费到场，双方各自结算。无人同意则按卡面替代方案执行，无法支付则不扣点。每轮结束重置全部地点。</p><p>试玩版约定：起点不计分，受邀移动进入新地点计发展分，受邀不占主动行动次数。按玩家编号依次询问，首位接受即结算。“寻找其他办法”按地点行动 1 点加移动 1 点处理。</p></details>`
function setup(n=2){
 page.innerHTML=`<section class="game"><small>LOCAL PLAY　/　V2.5</small><h2>校园微观生存</h2><p>同屏轮流 · 选择发展方向</p><div class="actions">${[2,3,4].map(i=>'<button class="'+(i===n?'primary':'')+'" onclick="setup('+i+')">'+i+' 人</button>').join('')}</div><div class="picks">${Array.from({length:n},(_,i)=>'<label style="color:'+colors[i]+'">P'+(i+1)+'<select>'+tracks.map((x,j)=>'<option '+(i%3===j?'selected':'')+' value="'+j+'">'+x+'型</option>').join('')+'</select></label>').join('')}</div><button class="primary" onclick="initGame([...document.querySelectorAll(\'.picks select\')].map(x=>+x.value));paint()">随机布图并掷骰　→</button>　<a href="#campus">返回作品</a>${guide}</section>`
}
const badge=p=>'<b style="color:'+colors[p.id]+'">P'+(p.id+1)+'</b>'
function paint(){
 if(!match)return setup()
 let g=match,p=actor(),k=p.pos,b=g.busy.includes(k),a=g.ask
 let best=Math.max(...g.ps.map(score))
 let status=g.ps.map(q=>`<div class="stat ${p===q&&!g.done?'now':''}">${badge(q)} · ${tracks[q.type]}　<strong>${score(q)} 分</strong><br>时间 ${q.r[1]}　精力 ${q.r[2]}　人际 ${q.r[3]}<br>任务 ${q.r[0]}　发展 ${q.vis.length}</div>`).join('')
 let panel=''
 if(a)panel=`<h3>请 ${badge(g.ps[a.avail[0]])} 决定</h3>${badge(p)} 邀请你到${names[g.map[k]]}。<p>双方各自获得或消耗</p>${describe(a.e)}<div class="actions"><button class="primary" onclick="reply(true);paint()">接受</button><button onclick="reply(false);paint()">拒绝</button></div>`
 else if(g.jump)panel='<h3>选择相邻地点</h3>行动与移动共消耗 2 点。<br><button onclick="match.jump=false;paint()">返回</button>'
 else panel=`<button style="float:right" onclick="order=match.map.slice();showCard(${k})">看卡</button><small>${b?'忙碌':'开放'} · ${tracks[Math.floor(g.map[k]/3)]}</small><h3>${names[g.map[k]]}</h3>${g.used.includes(k)?'本轮已在这里行动。':options().map((e,i)=>{
 let mv=e[5]==='move',disabled=!can(p,e)||mv&&g.ap<2
 return `<button class="choice" onclick="choose(${i});paint()" ${disabled?'disabled':''}>${i?'B':'A'}　${e[0]} ${disabled?' · 点数不足':''}<br><span>${mv?'移动至相邻格 · 共用 2 行动力':(e[5]?'双方各 ':'')+describe(e)}${e[5]&&!mv?'<br>无人接受 → '+(e[5]==='other'?(i?'A':'B'):describe(e[5])):''}</span></button>`}).join('')}<p>${notice||'点亮的相邻格可移动，每格 1 点。'}</p><button onclick="endTurn();paint()">结束回合 →</button>`
 page.innerHTML=`<section class="game"><div class="bar"><a href="#campus">← 作品</a><small>ROUND　0${g.round} / 06</small><button onclick="if(confirm('放弃本局并重新选择人数？')){match=null;setup()}">重开</button></div>
 ${g.done?'<h2>'+g.ps.filter(q=>score(q)===best).map(badge).join('、')+' 获胜 · '+best+' 分</h2><p>总分 = 任务 + 发展 + 时间 + 精力 + 人际</p>':'<h3>'+badge(p)+' 行动　剩余 '+g.ap+' 点</h3><div class="roll">掷骰顺序　'+g.seq.map(i=>badge(g.ps[i])+' ('+g.dice[i].join('/')+')').join(' → ')+'</div>'}
 <div class="stats">${status}</div>${g.done?'':`<div class="playgrid"><div class="board">${g.map.map((n,i)=>`<button class="tile ${i===k?'here':''}" ${a||!nearby(k,i)?'disabled':''} style="background-image:linear-gradient(#080d14aa,#080d1455,#080d14ef),url(assets/${n}.webp)" onclick="walk(${i});paint()"><span>${g.busy.includes(i)?'忙':'开'} · ${tracks[Math.floor(n/3)]}</span><strong>${g.ps.filter(x=>x.pos===i).map(badge).join(' ')}</strong>${names[n]}</button>`).join('')}</div><aside>${panel}</aside></div>`}
 <details ${g.done?'open':''}><summary>行动记录 · ${g.log[0]}</summary>${g.log.slice(1).map(x=>'<div>'+x+'</div>').join('')}</details>${guide}</section>`
}
