// 價目表以元輸入，內部帳款使用整數角。物理時間單位為毫秒。
function item(name,icon,unit,values,prices,labels) {
  return {name,icon,unit,values,prices,labels,start:values[0]===null?1:0}
}
export const armBands=[[1,120],[2,500],[4,900],[6,2500],[10,10000],
  [15,24000],[20,50000],[25,90000],[30,145000]]
export const armLimits=[2,4,8,14,22,30]
export const slots=6
export const maxLevel=5
export const goal={level:5,warm:15000,sample:60000,minimum:7500,each:1000}
export const traySizes=[15,30,60,110,170,220]
export const flavors=['','經典紅白','芝麻','花生','抹茶','紫芋流心']
export const catalog={
  batch: item('湯圓製造機','factory','顆',[null,1,2,5,11,24],[0,0,40,500,12000,100000]),
  speed: item('製造加速','timer','秒',[null,1500,1200,1000,850,700],[0,0,75,700,15000,120000]),
  grip: item('夾取數量','sticks','顆',[null,1,2,3,6,10],[0,0,20,300,4000,75000]),
  capacity: item('鍋具容量','pot','顆',[null,10,20,35,60,100],[0,0,90,800,14000,100000]),
  heat: item('火力升級','flame','秒',[null,5000,4300,3500,2800,2200],[0,0,120,1000,20000,150000]),
  arms:{name:'機械手臂',icon:'arm',prices:[0,...Array.from({length:armLimits.at(-1)},
    (_,i)=>armBands.find(([end])=>end>i)[1])]},
  cycle: item('手臂加速','bolt','秒',[null,1700,1400,1150,950,900],[0,0,180,1400,25000,140000]),
  desks: item('工作台擴建','balls','元',[null,5,8,12,16,20],[0,0,600,18000,130000,550000],flavors),
  topping: item('配料升級','leaf','元',[null,0,1,2,3,5],[0,0,90,750,12000,100000],
    ['','無配料','黑糖','桂花','紅豆','珍寶綜合']),
  workshop: item('工坊建設','shop','%',[100,100,120,150,175,200],[0,1000,10000,100000,500000,1000000],
    ['街邊小攤','冬至小舖','人氣甜品店','職人湯圓坊','精品甜品店','傳奇湯圓坊'])
}
export const keys=Object.keys(catalog)
export const levelKeys=keys.filter(k=>k!=='arms')
export const value=(s,k)=>catalog[k].values[s.levels[k]]
export const traySize=s=>traySizes[s.levels.workshop]
export const maxArms=s=>Math.min(slots*s.levels.desks,armLimits[s.levels.workshop])
export const price=(s,flavor=s.id)=>Math.round(
  (catalog.desks.values[flavor]+value(s,'topping'))*value(s,'workshop')/10)
export const level=(s,k)=>k==='arms'?s.owned:s.levels[k]
export const spent=s=>keys.reduce((sum,k)=>sum+catalog[k].prices.slice(0,level(s,k)+1)
  .reduce((a,b)=>a+b,0)*10,0)

export function offer(s,k) {
  const cost=catalog[k].prices[level(s,k)+1]*10
  if(!cost)return {reason:'MAX',canBuy:false}
  const locks=[]
  if(k==='cycle'&&!s.owned)locks.push('需機械手臂')
  if(k==='arms'){
    if(s.owned>=armLimits[s.levels.workshop])locks.push('升工坊')
    if(s.owned>=slots*s.levels.desks)locks.push('增工作台')
  }
  return {cost,reason:locks.join('＋'),canBuy:!locks.length && s.money>=cost}
}
