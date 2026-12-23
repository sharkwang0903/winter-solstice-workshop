import { value, slots } from '../config/balance.js'
import { freePot } from './statistics.js'

// ready 是個體的遊戲時刻。後下鍋的湯圓可能因升級先熟。
export function takeCooked(s,limit) {
  const batch=s.pot.filter(b=>b.ready<=s.time)
    .sort((a,b)=>a.ready-b.ready || a.id-b.id).slice(0,limit)
  if(batch.length){
    const claimed=new Set(batch)
    s.pot=s.pot.filter(b=>!claimed.has(b))
  }
  return batch
}
export function drop(s,batch) {
  for(const b of batch) {
    b.entered=s.time
    b.ready=s.time+value(s,'heat')
    s.pot.push(b)
  }
}
export function attach(s,d,input){
  if(!s.pool.length || d.arms.length>=slots || typeof input!=='boolean')return false
  d.arms.push({id:s.pool.shift(),input,removing:false,job:null})
  return true
}
export function detach(s,d,a){
  d.arms.splice(d.arms.indexOf(a),1)
  d.turn%=d.arms.length||1
  s.pool.push(a.id)
}
export function withdraw(s,d,input){
  const matches=d.arms.filter(a=>a.input===input&&!a.removing)
  const a=matches.find(a=>!a.job)??matches.at(-1)
  if(!a)return false
  if(a.job)a.removing=true
  else detach(s,d,a)
  return true
}
export function assign(s) {
  const n=s.arms.length, first=s.turn, k=value(s,'grip')
  for(let i=0;i<n;i++){
    const index=(i+first)%n, a=s.arms[index]
    if(a.job||a.removing)continue
    const cargo=a.input ? s.tray.splice(0,Math.min(k,freePot(s))) : takeCooked(s,k)
    if(!cargo.length)continue
    // 唯一的預留來源是下鍋任務中尚未放下的貨物，不另存易失步的計數。
    a.job={input:a.input,start:s.time,period:value(s,'cycle'),cargo}
    s.turn=(index+1)%n
  }
}
export const due=j=>j.start+j.period*(j.cargo.length ? .5 : 1)
