import {catalog, levelKeys, value, traySize, spent, maxLevel, maxArms, slots, price, goal} from '../config/balance.js'
import {connect} from '../core/state.js'
import {freePot, heldRaw, unlocked, passedTrial} from '../core/statistics.js'
import {due} from '../core/arms.js'

export const saveKey='solstice.workshop.v2'
export const legacyKey='solstice.workshop.v1'
export const defaults=()=>({music:40,sound:60,musicMuted:false,soundMuted:false})
const int=(v,a=0,b=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=a&&v<=b
const check=condition=>{if(!condition)throw Error('存檔資料損壞或不完整')}
const bool=v=>typeof v==='boolean'


export function validate(s){
  check([s.time,s.made,s.sold,s.money,s.revenue,s.paid].every(n=>int(n)))
  for(const k of levelKeys)check(int(s.levels[k],catalog[k].start,maxLevel))
  check(Array.isArray(s.desks)&&s.desks.length===s.levels.desks)
  check(int(s.owned,0,maxArms(s)) && (s.owned || s.levels.cycle===1))
  check(s.paid===spent(s) && s.money+s.paid===s.revenue)
  check(bool(s.won)&&(!s.won||unlocked(s)))
  const ids=new Set(),arms=new Set()
  const countArm=id=>{
    check(int(id,1,s.owned)&&!arms.has(id))
    arms.add(id)
  }
  check(Array.isArray(s.pool))
  s.pool.forEach(countArm)
  for(const [index,d] of s.desks.entries()){
    check(d.id===index+1 && d.flavor===d.id)
    connect(s,d)
    check([d.made,d.sold,d.revenue].every(n=>int(n)))
    check(d.revenue>=d.sold*catalog.desks.values[d.id]*10 && d.revenue<=price(d)*d.sold)
    check([d.tray,d.pot,d.hand,d.arms].every(Array.isArray))
    check(d.arms.length<=slots && int(d.turn,0,Math.max(0,d.arms.length-1)))
    const k=value(d,'grip'), before=ids.size
    function ball(b,phase){
      check(b.deskId===d.id && b.flavor===d.flavor && !ids.has(b.id))
      check(int(b.id,1,s.made)&&int(b.born,0,s.time))
      ids.add(b.id)
      if(phase==='raw')check(b.ready===undefined && b.entered===undefined)
      else{
        check(int(b.entered,b.born,s.time)&&int(b.ready,b.entered+1))
        check(catalog.heat.values.slice(1,s.levels.heat+1).includes(b.ready-b.entered))
        if(phase==='cooked')check(b.ready<=s.time)
      }
    }
    check(d.hand.length<=k)
    d.tray.forEach(b=>ball(b,'raw'))
    d.hand.forEach(b=>ball(b,heldRaw(d)?'raw':'cooked'))
    d.pot.forEach(b=>ball(b,'pot'))
    for(const {id,input,removing,job:j} of d.arms){
      countArm(id)
      check(bool(input)&&bool(removing))
      if(j===null){check(!removing);continue}
      check(j.input===input && int(j.start,0,s.time))
      check(catalog.cycle.values.slice(1,s.levels.cycle+1).includes(j.period))
      check(Array.isArray(j.cargo)&&j.cargo.length<=k && due(j)>s.time)
      check(j.cargo.length || j.start+j.period/2<=s.time)
      for(const b of j.cargo){
        ball(b,input?'raw':'cooked')
        check((input?b.born:b.ready)<=j.start)
      }
    }
    check(ids.size-before+d.sold===d.made && freePot(d)>=0)
    const space=traySize(d)-d.tray.length-heldRaw(d)
    check(space>=0 && (space===0?d.nextBatch===null:int(d.nextBatch,s.time+1,s.time+catalog.speed.values[1])))
  }
  check(arms.size===s.owned && ids.size+s.sold===s.made)
  for(const k of ['made','sold','revenue'])check(s.desks.reduce((n,d)=>n+d[k],0)===s[k])
  return s
}
function validateResult(s,record){
  if(record==null)return
  check(unlocked(s) && Array.isArray(record.rows) && record.rows.length===s.desks.length)
  check(int(record.from,goal.warm) && record.until-record.from===goal.sample)
  check(int(record.time,0,s.time) && record.time===record.until && int(record.revenue,0,s.revenue))
  for(const [i,row] of record.rows.entries()){
    const d=s.desks[i]
    check(row.id===d.id && int(row.made,0,d.made) && int(row.sold,0,d.sold))
    check(int(row.revenue,0,d.revenue))
  }
  for(const k of ['made','sold'])check(record.rows.reduce((sum,r)=>sum+r[k],0)===record[k])
  check(record.passed===passedTrial(record) && (!record.passed||s.won))
}

export function snapshot(state,options,lastResult=null) {
  return JSON.stringify({schemaVersion:2,savedAt:Date.now(),state,options,lastResult})
}
export function decode(text) {
  const data=JSON.parse(text)
  if(data?.schemaVersion!==2)throw Error('不支援此版本的存檔')
  check(int(data.savedAt))
  const o=data.options
  for(const k of ['music','sound'])check(int(o[k],0,100)&&bool(o[k+'Muted']))
  validate(data.state)
  validateResult(data.state,data.lastResult)
  return data
}


export class Saves {
  locked=false
  savedAt=0
  failed=false
  previous=null
  legacy=false
  constructor(warn){this.warn=warn}
  problem(){
    if(!this.failed)this.warn('無法存檔，本次仍可繼續遊玩')
    this.failed=true
  }
  load(){
    try{
      this.previous=localStorage.getItem(saveKey)
      this.legacy=localStorage.getItem(legacyKey)!==null
    }catch{this.locked=true;this.problem();return}
    if(this.previous===null)return
    try{
      const data=decode(this.previous)
      this.savedAt=data.savedAt
      return data
    }catch(e){
      this.locked=true
      return {error:e.message.startsWith('不支援')?e.message:'存檔無法驗證'}
    }
  }
  // Optimistic check, not a cross-tab merge. Never write to the legacy key.
  changed(){
    if(localStorage.getItem(saveKey)===this.previous)return false
    if(!this.locked)this.warn('其他分頁已更新進度，本頁停止存檔')
    this.locked=true
    return true
  }
  save(state,options,lastResult){
    if(this.locked)return
    try{
      if(this.changed())return
      const data=snapshot(state,options,lastResult)
      localStorage.setItem(saveKey,data)
      this.previous=data
      this.savedAt=Date.now()
      this.failed=false
    }catch{this.problem()}
  }
  clear(){
    try{
      if(this.changed())return false
      localStorage.removeItem(saveKey)
      this.previous=null
      this.savedAt=0
      this.locked=false
    }catch{this.problem()}
    return true
  }
}
