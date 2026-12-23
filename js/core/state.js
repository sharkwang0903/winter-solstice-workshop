import { levelKeys,catalog,value } from '../config/balance.js'

export function initialState(){
  const levels=Object.fromEntries(levelKeys.map(k=>[k,catalog[k].start]))
  const s={time:0,levels,money:0,revenue:0,paid:0,made:0,sold:0,owned:0,pool:[],desks:[],won:false}
  addDesk(s)
  return s
}
export function addDesk(s){
  const id=s.desks.length+1
  const desk={id,flavor:id,tray:[],pot:[],hand:[],arms:[],turn:0,
    made:0,sold:0,revenue:0,nextBatch:s.time+value(s,'speed')}
  s.desks.push(desk)
  connect(s,desk)
  return desk
}
// Keep a single clock and equipment table. Derived links never enter the save.
export function connect(s,d) {
  if(Object.getOwnPropertyDescriptor(d,'time')?.get)return
  Object.defineProperties(d,{
    levels:{configurable:true,get:()=>s.levels},
    time:{configurable:true,get:()=>s.time},
    wake:{configurable:true,writable:true,value:Infinity}
  })
}
