import { value, goal } from '../config/balance.js'

export const inputs=s=>s.arms.filter(a=>a.input).length
export const reserved=s=>s.arms.reduce((n,a)=>n+(a.job?.input?a.job.cargo.length:0),0)
export const freePot=s=>value(s,'capacity')-s.pot.length-reserved(s)
export const cooked=s=>s.pot.filter(b=>b.ready<=s.time).length
export const heldRaw=s=>s.hand[0]?.ready===undefined?s.hand.length:0
export function limits(s) {
  const speed=value(s,'grip')*60000/value(s,'cycle'), n=inputs(s)
  return [
    value(s,'batch')*60000/value(s,'speed'), n*speed,
    value(s,'capacity')*60000/value(s,'heat'), (s.arms.length-n)*speed
  ]
}
export class WindowStats {
  events=[]
  made=0
  sold=0
  revenue=0
  record(at,made,sold,revenue){
    this.events.push({at,made,sold,revenue})
    this.made+=made
    this.sold+=sold
    this.revenue+=revenue
  }
  expire(now){
    while(this.events[0]?.at<=now-60000){
      const e=this.events.shift()
      this.made-=e.made
      this.sold-=e.sold
      this.revenue-=e.revenue
    }
  }
}

export const unlocked=s=>s.levels.workshop===goal.level && s.desks.length===goal.level
export const pending=s=>s.desks.reduce((sum,d)=>sum+d.arms.filter(a=>a.removing).length,0)
export function blocked(s){
  if(!unlocked(s))return '工坊 Lv.5 且五桌解鎖'
  const held=s.desks.find(d=>d.hand.length)
  if(held)return '請先放下第 '+held.id+' 桌的湯圓'
  return pending(s)?'等待手臂復位':''
}
export function newTrial(s) {
  if(blocked(s))return null
  const from=s.time+goal.warm
  return {from,until:from+goal.sample,made:0,sold:0,
    rows:s.desks.map(d=>({id:d.id,made:0,sold:0,revenue:0}))}
}
export const qualifies=(row,n)=>row.made>=n && row.sold>=n
export const passedTrial=test=>qualifies(test,goal.minimum) && test.rows.every(row=>qualifies(row,goal.each))
export function result(s,test){
  const passed=passedTrial(test)
  if(passed)s.won=true
  return {...test,passed,time:s.time,revenue:s.revenue}
}
