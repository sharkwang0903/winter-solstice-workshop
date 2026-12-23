import { icon } from './icons.js'
import { keys,catalog,offer,value,price,traySize,goal,traySizes,maxLevel,maxArms,armLimits,flavors,slots,level } from '../config/balance.js'
import { cooked,heldRaw,limits,blocked,pending } from '../core/statistics.js'

export const $=selector=>document.querySelector(selector)
export const all=selector=>[...document.querySelectorAll(selector)]
const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:1})
export const num=n=>format.format(n)
export const cash=n=>'$'+num(n/10)
export const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60]
  .map(v=>String(v).padStart(2,'0')).join(':')
const set=(node,text)=>{if(node.textContent!==String(text))node.textContent=text}
let noticeTimer
export function notify(text){
  const node=$('#notice')
  set(node,text)
  node.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>{node.hidden=true},1800)
}

const tones=['','#ed998e','#969995','#d89e5c','#86b363','#aa83c6']
const dot=id=>'<i class="dot" style="--tone:'+tones[id]+'"></i>'
const table=(head,body)=>'<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+
  '</tr></thead><tbody>'+body+'</tbody></table>'
const row=(name,...values)=>'<tr><td>'+name+'</td>'+values.map(n=>'<td>'+n+'</td>').join('')+'</tr>'

function effect(k,l){
  const def=catalog[k], n=Math.min(l+1,maxLevel), last=l===n
  if(k==='arms')return l>=armLimits.at(-1)?'全店已滿':'購買第 '+(l+1)+' 支'
  if(k==='desks')return last?'五桌已開放':'新增'+flavors[n]+'桌 · $'+def.values[n]+'/顆'
  if(k==='workshop')return last?def.labels[l]:'×'+(def.values[n]/100)+' · '+traySizes[n]+' 格 · '+armLimits[n]+' 臂'
  const show=x=>def.values[x]/(def.unit==='秒'?1000:1)
  const prefix=k==='topping'?def.labels[n]+' ':''
  return prefix+(last?'':show(l)+' → ')+show(n)+' '+def.unit
}

function diagnosis(game){
  const s=game.s, stats=game.stats
  const rows=s.desks.map((d,i)=>{
    const w=game.windows[i], rates=limits(d)
    const limit=Math.min(...rates)
    const station=['製造','下鍋','烹煮','出餐'][rates.indexOf(limit)]
    return row(dot(d.id)+flavors[d.id],num(w.made),num(w.sold),cash(w.revenue),station+' '+num(limit))
  })
  const total=row('全店',num(stats.made),num(stats.sold),cash(stats.revenue),'')
  const html=table(['近 60 秒','製造','售出','營業額','瓶頸上限/分'],rows.join('')+total)+
    '<p>累計製造 '+num(s.made)+' 顆 · 已花費 '+cash(s.paid)+'</p>'
  if($('#metrics').innerHTML!==html)$('#metrics').innerHTML=html
  $('#goal').disabled=!!game.trial
  set($('#goal'),s.won?'已通關 · 再次驗收':s.levels.workshop<goal.level||s.desks.length<goal.level?'查看遊戲目標':'自動化驗收')
}

function armPanel(game){
  const s=game.s, removing=pending(s)
  const summary='擁有 '+s.owned+'/'+maxArms(s)+' 支 <span>已配置 '+(s.owned-s.pool.length-removing)+'</span>'+
    '<b>待分配 '+s.pool.length+'</b>'+(removing?'<span>撤回中 '+removing+'</span>':'')
  if($('#inventory').innerHTML!==summary)$('#inventory').innerHTML=summary
  const container=$('#armRows')
  if(container.children.length!==s.desks.length){
    container.innerHTML=s.desks.map(d=>{
      const controls=['下鍋','出餐'].map((label,i)=>{
        const name=flavors[d.id]+label
        return '<div class="adjust" data-desk="'+d.id+'" data-role="'+i+'">'+label+
          '<button aria-label="撤回'+name+'" data-dir="-1">−</button><b></b>'+
          '<button aria-label="增加'+name+'" data-dir="1">＋</button></div>'
      })
      return '<div class="armRow"><strong>'+dot(d.id)+flavors[d.id]+'</strong>'+controls.join('')+'<small></small></div>'
    }).join('')
  }
  s.desks.forEach((d,i)=>{
    const line=container.children[i]
    const full=d.arms.length>=slots
    for(const group of line.querySelectorAll('.adjust')){
      const n=d.arms.filter(a=>!a.removing && a.input===(group.dataset.role==='0')).length
      set(group.querySelector('b'),n)
      const [minus,plus]=group.querySelectorAll('button')
      minus.disabled=!!game.trial||!n
      plus.disabled=!!game.trial||full||!s.pool.length
    }
    set(line.querySelector('small'),d.arms.length+'/'+slots)
    line.title=d.arms.some(a=>a.removing)?'手臂撤回中':''
  })
  $('#distribute').disabled=!!game.trial||!s.pool.length
}

export function setupHUD(game,mode,action){
  for(const el of all('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
  const rows=keys.map(k=>{
    const line=document.createElement('div')
    line.className='row'
    const def=catalog[k]
    line.innerHTML='<i>'+icon(def.icon)+'</i><div><b>'+def.name+'</b><small></small><span></span></div><button class="jade" id="buy-'+k+'"></button>'
    const button=line.querySelector('button')
    button.onclick=()=>action(()=>game.buy(k))
    $('#upgrades').append(line)
    return {button,k,label:line.querySelector('small'),desc:line.querySelector('span')}
  })
  $('#armRows').onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const {desk,role}=button.parentElement.dataset
    action(()=>game.configure(+desk,role==='0',+button.dataset.dir))
  }
  $('#distribute').onclick=()=>action(()=>game.distribute())
  let deskCount=0
  return ()=>{
    const s=game.s, l=s.levels, test=game.trial, d=s.desks[mode.active-1]
    const n=s.desks.length
    if(deskCount!==n){
      deskCount=n
      const names=['全覽',...flavors.slice(1,n+1)]
      $('#desks').innerHTML=names.map((name,i)=>'<button data-id="'+i+'">'+(i?dot(i):'')+name+'</button>').join('')
      $('#desks').hidden=n===1
      $('#look').innerHTML=names.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
      $('#labels').innerHTML=s.desks.map(t=>
        '<button data-id="'+t.id+'">'+dot(t.id)+flavors[t.id]+'</button>').join('')
    }
    for(const b of $('#desks').children)b.classList.toggle('active',+b.dataset.id===mode.focus)
    $('#look').value=mode.focus
    $('#look').hidden=mode.kind!=='free'||n===1
    $('#kind').value=mode.kind
    for(const label of $('#labels').children){
      label.setAttribute('aria-pressed',String(+label.dataset.id===mode.active))
      label.disabled=!!test
    }
    set($('#activeDesk'),!mode.focus&&d?flavors[d.id]:'')
    $('#status').hidden=$('#hand').hidden=!d
    const fields={level:'Lv.'+l.workshop,workshop:catalog.workshop.labels[l.workshop],time:clock(s.time),
      money:cash(s.money),revenue:cash(s.revenue),sold:num(s.sold),recent:num(game.stats.sold)}
    if(d){
      fields.tray=d.tray.length+'/'+traySize(d)
      fields.pot=d.pot.length+'/'+value(d,'capacity')
      fields.ready=cooked(d)
      set($('#hand b'),d.hand.length?(heldRaw(d)?'生':'熟')+'湯圓 × '+d.hand.length:'空手')
      $('#status').title=flavors[d.id]+' · 每顆 '+cash(price(d))
    }
    for(const [id,text] of Object.entries(fields))set($('#'+id),text)
    $('#manage').hidden=!s.owned
    set($('#manage b'),s.pool.length?'待分配 '+s.pool.length:s.owned+'/'+maxArms(s))
    if(!$('#manager').hidden)armPanel(game)
    let count=0
    for(const {button,k,label,desc} of rows){
      const {cost,reason,canBuy}=offer(s,k)
      if(canBuy)count++
      const lv=level(s,k)
      set(label,k==='arms'?lv+'/'+maxArms(s)+' 支':'Lv.'+lv)
      set(desc,effect(k,lv)+(k==='arms'&&reason&&cost?' · '+cash(cost):''))
      set(button,reason||cash(cost))
      button.title=cost?cash(cost)+(k==='workshop'?' · '+catalog.workshop.labels[lv+1]:''):'已滿級'
      button.disabled=!canBuy||!!test
      button.classList.toggle('locked',!!reason)
      button.classList.toggle('max',reason==='MAX')
    }
    set($('#afford'),count||'')
    const guide=d&&!s.sold&&!test&&d.made&&s.time<180000
    set($('#guide'),!guide?'':d.hand.length?heldRaw(d)?'點鍋子，放入生湯圓':'點右方販售盤，賣出湯圓':
      fields.ready?'湯圓熟了，點鍋子撈起':d.pot.length?'煮熟後湯圓會浮起來':'點左方生產盤，夾起湯圓')
    $('#trial').hidden=!test
    if(test)set($('#trial span'),s.time<test.from?'暖機 '+Math.ceil((test.from-s.time)/1000)+' 秒':
      Math.ceil((test.until-s.time)/1000)+' 秒 · 製造 '+num(test.made)+' · 售出 '+num(test.sold))
    if(!$('#diagnosis').hidden)diagnosis(game)
  }
}
export function goalDetails(game){
  const s=game.s, last=game.lastResult, reason=blocked(s)
  set($('#progress'),s.won?'已通關':'工坊 Lv.'+s.levels.workshop+' · '+s.desks.length+' 桌')
  set($('#criteria'),'傳奇湯圓坊與五桌全部開放後，空手開始驗收。暖機 '+goal.warm/1000+' 秒，接著 '+goal.sample/1000+
    ' 秒內，全店製造、售出各至少 '+num(goal.minimum)+' 顆，每桌兩項也各需 '+num(goal.each)+' 顆。期間暫停手動操作、升級和調派。')
  set($('#previous'),last?'上次製造 '+num(last.made)+' 顆，售出 '+num(last.sold)+' 顆。':'')
  $('#start').disabled=!!reason
  set($('#start'),reason||'開始自動化驗收')
}
export function showResult(data){
  set($('#result h2'),data.passed?'五味團圓 · 驗收通過':'驗收未達標')
  const score=(label,r,n,cls='')=>'<tr class="'+cls+'"><td>'+label+'</td>'+
    [r.made,r.sold].map(x=>'<td class="'+(x<n?'fail':'')+'">'+num(x)+'</td>').join('')+'</tr>'
  const rows=data.rows.map(r=>score(dot(r.id)+flavors[r.id],r,goal.each)).join('')
  $('#score').innerHTML=table(['正式 60 秒','製造','售出'],rows+score('全店',data,goal.minimum,'total'))+
    '<p>每桌各需 '+num(goal.each)+' 顆，全店各需 '+num(goal.minimum)+' 顆。</p>'+
    '<div>經營時間<b>'+clock(data.time)+'</b></div><div>累計營業額<b>'+cash(data.revenue)+'</b></div>'
  $('#result').showModal()
}
