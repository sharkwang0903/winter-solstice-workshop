import { Simulation,initialState } from './core/simulation.js'
import { GameClock } from './services/clock.js'
import { catalog,level } from './config/balance.js'
import { createScene } from './scene/scene.js'
import { $,all,setupHUD,notify,showResult,goalDetails } from './ui/hud.js'
import { Saves,defaults,saveKey } from './services/storage.js'
import { Audio } from './services/audio.js'

const saves=new Saves(notify)
const stored=saves.load(), options=stored?.options??defaults()
const audio=new Audio(options)
const game=new Simulation(stored?.state,event)
game.lastResult=stored?.lastResult??null
const clock=new GameClock(game)
// focus = camera (0 for overview). active = the desk whose chopsticks and HUD we use.
const mode={watch:false,kind:'free',focus:game.s.desks.length===1?1:0,active:1,
  get inTrial(){return !!game.trial}}
let lastSave=game.s.time,pendingSave=false,result=null,nextHud=0,nextTour=0,syncTimer
const view=createScene($('canvas'),interact,()=>{
  if(mode.kind==='tour')watchMode('free')
})
const refresh=setupHUD(game,mode,action)
const narrow=matchMedia('(max-width:790px)')
const closePanel=()=>$('#game').classList.add('closed')
if(narrow.matches)closePanel()
narrow.addEventListener('change',()=>{if(narrow.matches)closePanel()})

function event(name,data,id){
  let sound=name
  if(name==='upgrade'){
    if(data==='desks')mode.focus=0
    if(data==='workshop')sound='workshop'
    notify(data==='arms'?(game.s.owned>2?'已購入 · 請在手臂配置分配':'已安裝於紅白桌'):
      catalog[data].name+' Lv.'+level(game.s,data))
  }
  if(name==='result'){
    result=data
    if(data.passed)sound='win'
  }
  if(['upgrade','config','result'].includes(name))pendingSave=true
  if(!document.hidden&&!clock.quiet){
    view.event(name,data,game.s.time,id)
    audio.effect(sound)
  }
}
function save(){
  saves.save(game.s,options,game.lastResult)
  lastSave=game.s.time
  pendingSave=false
  $('#saveStatus').textContent=saves.failed?'無法存檔，請檢查瀏覽器儲存權限':
    saves.locked?'原存檔受保護，本次不會儲存':'自動存檔 · '+new Date(saves.savedAt).toLocaleTimeString('zh-TW')
}

// Every wake-up consumes the same monotonic interval, even after tab suspension.
function sync(){
  const ready=clock.sync(document.hidden)
  $('#sync').hidden=ready
  if(!ready){
    if(!syncTimer)syncTimer=setTimeout(()=>{syncTimer=null;sync()},0)
    return false
  }
  if(pendingSave||game.s.time-lastSave>=10000)save()
  if(result&&!document.hidden){
    if(mode.watch)toggleWatch(false)
    clock.paused=true
    showResult(result)
    result=null
  }
  return !clock.paused
}
function action(fn){
  if(mode.watch || !sync())return
  fn()
  if(pendingSave)save()
  refresh()
}
function operate(id,station){
  if(mode.watch||game.trial||view.moving||view.focus!==mode.focus)return
  if((mode.focus&&mode.focus!==id)||!game.s.desks[id-1])return
  action(()=>{
    mode.active=id
    if(station){
      const message=game.act(id,station)
      if(message)notify(message)
    }
  })
}
function interact(hit){operate(hit.id,hit.action)}
function choose(id){
  mode.kind='free'
  mode.focus=id
  if(id&&!mode.watch)mode.active=id
  refresh()
}
function watchMode(kind){
  mode.kind=kind
  if(kind==='fixed')mode.focus=0
  if(kind==='tour'){
    mode.focus=1
    nextTour=game.s.time+8650
  }
  refresh()
}
function toggleWatch(on){
  if(!on&&mode.focus)mode.active=mode.focus
  mode.watch=on
  $('#game').classList.toggle('watch',on)
  watchMode('free')
}
function settings(goal=false){
  if(!sync())return
  const cancelled=!!game.trial
  clock.pause()
  game.cancel()
  save()
  goalDetails(game)
  $('#target').open=goal
  $('#how').open=false
  if(cancelled)$('#saveStatus').textContent+=' · 已取消驗收'
  $('#menu').showModal()
}
function begin(){
  if(!game.start())return
  for(const d of all('dialog[open]'))d.close()
  $('#diagnosis').hidden=$('#manager').hidden=true
  clock.resume()
  refresh()
}
$('#desks').onclick=e=>{
  const button=e.target.closest('button')
  if(button)choose(+button.dataset.id)
}
$('#labels').onclick=e=>{
  const label=e.target.closest('button[data-id]')
  if(label&&!mode.focus)operate(Number(label.dataset.id))
}
$('#look').onchange=e=>choose(+e.target.value)
$('#kind').onchange=e=>watchMode(e.target.value)
$('#collapse').onclick=closePanel
$('#expand').onclick=()=>{
  $('#diagnosis').hidden=$('#manager').hidden=true
  $('#game').classList.remove('closed')
}
for(const [trigger,panel,other] of [['line','diagnosis','manager'],['manage','manager','diagnosis']]){
  $('#'+trigger).onclick=()=>{
    $('#'+other).hidden=true
    $('#'+panel).hidden=!$('#'+panel).hidden
    refresh()
  }
}
$('#home').onclick=()=>view.reset()
$('#watch').onclick=()=>toggleWatch(true)
$('#back').onclick=()=>toggleWatch(false)
$('#settings').onclick=()=>settings()
$('#goal').onclick=()=>settings(true)
$('#start').onclick=$('#retry').onclick=begin
$('#cancel').onclick=()=>action(()=>game.cancel())
for(const btn of all('[data-close]'))btn.onclick=()=>{
  const node=$('#'+btn.dataset.close)
  if(node instanceof HTMLDialogElement)node.close()
  else node.hidden=true
}
for(const dialog of all('dialog'))dialog.addEventListener('close',()=>{
  if(!$('dialog[open]'))clock.resume()
})
$('#restart').onclick=$('#replace').onclick=()=>$('#confirm').showModal()
$('#erase').onclick=()=>{
  if(!saves.clear()){
    $('#confirm').close()
    $('#saveStatus').textContent='其他分頁已保存進度，請重載後再操作。'
    return
  }
  Object.assign(game,new Simulation(initialState(),event))
  clock.reset()
  result=null
  view.clear()
  mode.focus=mode.active=1
  $('#manager').hidden=$('#diagnosis').hidden=$('#notice').hidden=true
  for(const d of all('dialog[open]'))d.close()
  save()
  refresh()
}
if(stored?.error){
  $('#error p').textContent=stored.error+'。暫時遊玩會保留原資料，本次不存檔。重新開始將清除原本的 V2.0 進度。'
  $('#error').showModal()
  clock.paused=true
}else if(!stored&&saves.legacy){
  $('#legacy').showModal()
  clock.paused=true
}

for(const [key,label] of [['music','背景音樂'],['sound','操作音效']]){
  const line=document.createElement('label')
  line.innerHTML=label+'<input type="range" min="0" max="100" aria-label="'+label+'音量"><output></output><input type="checkbox" aria-label="'+label+'靜音">靜音'
  const [volume,mute]=line.querySelectorAll('input')
  const output=line.querySelector('output')
  volume.value=options[key]
  mute.checked=options[key+'Muted']
  output.value=volume.value+'%'
  volume.oninput=mute.onchange=()=>{
    options[key]=Number(volume.value)
    options[key+'Muted']=mute.checked
    output.value=volume.value+'%'
    audio.mix()
    save()
  }
  $('#audio').append(line)
}
for(const name of ['pointerdown','keydown'])document.addEventListener(name,()=>audio.unlock(),{passive:true})
document.addEventListener('keydown',e=>{
  if(e.repeat||$('dialog[open]'))return
  if(e.key==='Escape'){
    if(mode.watch)toggleWatch(false)
    else if(!$('#manager').hidden)$('#manager').hidden=true
    else if(!$('#diagnosis').hidden)$('#diagnosis').hidden=true
    else if(narrow.matches)closePanel()
  }
  if(e.key==='Home')view.reset()
})
window.addEventListener('storage',e=>{
  if(e.key===saveKey&&!saves.locked){
    saves.locked=true
    notify('其他分頁已更新進度，本頁停止存檔')
  }
})
document.addEventListener('visibilitychange',()=>{
  sync()
  if(document.hidden)save()
  audio.visibility()
})
window.addEventListener('focus',()=>sync())
window.addEventListener('pageshow',()=>sync())
window.addEventListener('pagehide',()=>{
  clock.sync(true,true)
  save()
})
setInterval(()=>{if(document.hidden)sync()},1000)

function frame(now){
  if(!document.hidden){
    const ready=sync()
    if(ready&&mode.kind==='tour'&&game.s.desks.length>1&&game.s.time>=nextTour){
      mode.focus=mode.focus%game.s.desks.length+1
      nextTour=game.s.time+8650
    }
    if(now>=nextHud){refresh();nextHud=now+120}
    view.draw(game.s,mode)
  }
  requestAnimationFrame(frame)
}
refresh()
requestAnimationFrame(frame)
