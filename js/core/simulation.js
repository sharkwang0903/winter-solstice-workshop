import { keys, value, offer, price, traySize } from '../config/balance.js'
import { initialState, addDesk, connect } from './state.js'
import { WindowStats, heldRaw, freePot, newTrial, result } from './statistics.js'
import { takeCooked, drop, attach, detach, withdraw, assign, due } from './arms.js'
export { initialState }

const space=d=>traySize(d)-d.tray.length-heldRaw(d)
// Cache the next real event per desk, so a frame with no event only inspects five times.
function schedule(d){
  let wake=d.nextBatch??Infinity
  for(const a of d.arms)if(a.job)wake=Math.min(wake,due(a.job))
  for(const b of d.pot)if(b.ready>d.time && b.ready<wake)wake=b.ready
  d.wake=wake
}
function dispatch(d){
  assign(d)
  if(!space(d))d.nextBatch=null
  else if(d.nextBatch===null)d.nextBatch=d.time+value(d,'speed')
  schedule(d)
}

export class Simulation {
  stats=new WindowStats()
  windows=[]
  trial=null
  lastResult=null
  constructor(s=initialState(),emit=()=>{}){
    this.s=s
    this.emit=emit
    for(const d of s.desks){
      connect(s,d)
      schedule(d)
      this.windows.push(new WindowStats())
    }
  }
  record(d,made,sold,revenue=0){
    const s=this.s
    for(const target of [s,d]){
      target.made+=made
      target.sold+=sold
      target.revenue+=revenue
    }
    s.money+=revenue
    this.stats.record(s.time,made,sold,revenue)
    this.windows[d.id-1].record(s.time,made,sold,revenue)
    const t=this.trial
    if(t && s.time>=t.from && s.time<t.until){
      t.made+=made
      t.sold+=sold
      const row=t.rows[d.id-1]
      row.made+=made
      row.sold+=sold
      row.revenue+=revenue
    }
  }
  sell(d,items){
    const amount=price(d)*items.length
    this.record(d,0,items.length,amount)
    this.emit('sale',{items,amount},d.id)
  }
  produce(d){
    const n=Math.min(space(d),value(d,'batch'))
    for(let i=0;i<n;i++){
      d.tray.push({id:this.s.made+i+1,deskId:d.id,flavor:d.flavor,tint:(d.made+i+1)%2,born:d.time})
    }
    d.nextBatch=null
    if(n)this.record(d,n,0)
  }
  step(d){
    if(d.nextBatch===d.time)this.produce(d)
    // Finish every due task on the original desk before dispatching the next ones.
    for(let i=0;i<d.arms.length;i++){
      const a=d.arms[i], j=a.job
      if(!j || due(j)!==d.time)continue
      if(!j.cargo.length){
        a.job=null
        if(a.removing){
          detach(this.s,d,a)
          i--
          this.emit('config')
        }
        continue
      }
      const batch=j.cargo
      j.cargo=[]
      if(j.input){drop(d,batch);this.emit('water',batch,d.id)}
      else this.sell(d,batch)
    }
    dispatch(d)
  }
  // Integer milliseconds, half-open trial [from, until). Desk IDs break ties.
  advance(ms){
    const s=this.s, end=s.time+ms
    if(!Number.isSafeInteger(end)||ms<0)throw new RangeError('整數毫秒')
    while(s.time<end){
      let next=this.trial?.until??Infinity
      for(const d of s.desks)if(d.wake<next)next=d.wake
      if(next>end){s.time=end;break}
      s.time=next
      if(this.trial?.until===next){
        this.lastResult=result(s,this.trial)
        this.trial=null
        this.emit('result',this.lastResult)
      }
      for(const d of s.desks)if(d.wake===next){
        this.step(d)
        this.windows[d.id-1].expire(next)
      }
      this.stats.expire(next)
    }
    this.stats.expire(end)
    for(const w of this.windows)w.expire(end)
  }
  act(id,station){
    if(this.trial)return '驗收進行中'
    const s=this.s.desks[id-1]
    if(!s || s.id!==id)return '請先選擇工作台'
    const k=value(s,'grip')
    let items, picking=!s.hand.length
    if(picking){
      if(station==='tray'){
        if(!s.tray.length)return '等待製圓'
        items=s.tray.splice(0,k)
      }else if(station==='pot'){
        items=takeCooked(s,k)
        if(!items.length)return s.pot.length?'還在煮喔':'鍋裡沒有湯圓'
      }else return '先撈起熟湯圓'
      s.hand=items
    }else if(heldRaw(s)){
      if(station==='tray'){
        items=s.hand.splice(0)
        s.tray.push(...items)
        s.tray.sort((a,b)=>a.id-b.id)
      }else if(station==='pot'){
        if(!freePot(s))return '鍋已滿'
        items=s.hand.splice(0,freePot(s))
        drop(s,items)
        this.emit('water',items,id)
      }else return '生湯圓要先下鍋'
    }else{
      if(station!=='plate')return '請放到販售盤'
      items=s.hand.splice(0)
      this.sell(s,items)
    }
    this.emit('manual',{station,picking,items:[...items]},id)
    dispatch(s)
    return ''
  }
  buy(key){
    const s=this.s
    if(this.trial || !keys.includes(key))return false
    const {canBuy,cost}=offer(s,key)
    if(!canBuy)return false
    s.money-=cost
    s.paid+=cost
    if(key==='arms'){
      s.pool.push(++s.owned)
      if(s.owned<=2)attach(s,s.desks[0],s.owned===1)
    }else{
      s.levels[key]++
      if(key==='desks'){
        addDesk(s)
        this.windows.push(new WindowStats())
      }
    }
    for(const d of s.desks)dispatch(d)
    this.emit('upgrade',key)
    return true
  }
  configure(id,input,change){
    const d=this.s.desks[id-1]
    if(this.trial || !d || d.id!==id || ![1,-1].includes(change))return false
    if(!(change===1?attach:withdraw)(this.s,d,input))return false
    dispatch(d)
    this.emit('config')
    return true
  }
  distribute(){
    if(this.trial)return
    const s=this.s
    while(s.pool.length){
      const desk=s.desks.reduce((a,b)=>a.arms.length<=b.arms.length?a:b)
      const n=desk.arms.filter(a=>a.input).length
      if(!this.configure(desk.id,n*2<=desk.arms.length,1))break
    }
  }
  start(){
    if(this.trial)return false
    this.trial=newTrial(this.s)
    return !!this.trial
  }
  cancel(){this.trial=null}
}
