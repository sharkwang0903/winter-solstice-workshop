import { accents } from './layout.js'
import * as T from 'three'
import { box,group,drum,orb,lathe,ring,rod,mesh,vec,shade,bake,ivory,jade,pine,brass,red,wood,cocoa,tau } from './shapes.js'

export const trayX=-3.72, plateX=3.72, sideZ=1.23, potZ=.68
const steel=0x9ebcba, mint=0x93d5bb
const waterMat=new T.MeshStandardMaterial({color:0x9adee2,transparent:true,opacity:.64,depthWrite:false,roughness:.21})
const glow=new T.MeshBasicMaterial({color:0xffb033})
export const riceColors=[0xffadbb,0xfffbec,0xcac4bd,0xffc586,0xadd883,0xcca6ed]
function producer(p,level,flavor) {
  const g=group(p,trayX,0,-1.55)
  const w=2.02+level*.09
  shade(g,0,.012,0,3.7,2.6)
  box(g,pine,0,.18,0,w+.16,.35,1.57,.14)
  box(g,jade,0,.94,0,w,1.61,1.51,.24)
  box(g,ivory,0,1.69,0,w+.05,.34,1.56,.16)
  box(g,mint,0,1.06,.71,w-.18,1.03,.18,.09)
  box(g,pine,0,.81,.82,1.25+level*.09,.52,.06,.03)
  box(g,cocoa,0,.8,.86,1.1+level*.09,.41,.03)
  box(g,steel,0,.48,1.08,1.55,.12,.82,.05).rotation.x=.29
  for(const k of [-1,1]){
    box(g,ivory,k*.79,.54,1.09,.1,.22,.92,.045).rotation.x=.29
    drum(g,pine,k*w/2,1.05,0,.33,.11).rotation.z=Math.PI/2
    drum(g,brass,k*(w/2+.065),1.05,0,.22,.06).rotation.z=Math.PI/2
    orb(g,cocoa,k*.27,1.36,.82,.065,.086,.04)
    orb(g,0xff8d80,k*.48,1.28,.82,.105,.048,.04)
  }
  mesh(g,new T.TorusGeometry(.095,.019,7,16,Math.PI),cocoa,0,1.34,.84).rotation.z=Math.PI
  drum(g,brass,0,1.89,0,.49,.12)
  lathe(g,ivory,0,1.9,0,[[.4,0],[.82,.52],[.82,.6],[.75,.6],[.36,.07],[.4,0]])
  ring(g,jade,0,2.48,0,.8,.055)
  for(let i=0;i<14;i++){
    const a=i*2.4,r=Math.sqrt(i)*.154
    orb(g,riceColors[flavor===1?i%2:flavor],r*Math.cos(a),2.66-r*.34,r*Math.sin(a),.195)
  }
  for(let i=1;i<level;i++) box(g,brass,(i-level/2)*.28,1.69,.781,.17,.063,.035,.015)
}
function trays(p,workshop,topping,accent) {
  const g=group(p,trayX,0,sideZ)
  const w=2.74+workshop*.074, d=2.16+workshop*.077
  shade(g,0,.01,0,w*1.55,d*1.53)
  box(g,wood,0,.16,0,w,.25,d,.12)
  box(g,0xffe4b6,0,.29,0,w-.15,.11,d-.15,.05)
  for(const s of [-1,1]){
    box(g,0xe39556,0,.35,s*(d/2-.054),w,.25,.12,.06)
    box(g,0xe39556,s*(w/2-.055),.35,0,.12,.25,d,.06)
    box(g,accent,s*(w/2-.26),.35,d/2-.049,.115,.27,.136,.04)
  }
  const plate=group(p,plateX,0,sideZ)
  shade(plate,0,.016,0,3.88,3.3)
  const cloth=group(plate)
  cloth.rotation.y=-.19
  box(cloth,accent,0,.05,.02,2.67,.09,2.49,.044)
  for(const k of [-1,1])for(const x of [1.14,1.2])
    box(cloth,0xffb879,k*x,.099,.02,.021,.01,2.38)
  drum(plate,pine,0,.16,0,.74,.18)
  lathe(plate,ivory,0,0,0,[[0,.2],[.76,.2],[1,.26],[1.24,.39],[1.4,.6],[1.39,.65],[1.32,.65],[1.17,.49],[.93,.39],[.68,.36],[0,.36]])
  ring(plate,jade,0,.65,0,1.365,.05)
  ring(plate,brass,0,.62,0,1.285,.016)
  ring(plate,jade,0,.382,0,.824,.018)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    orb(plate,i%3===0?red:jade,Math.cos(a)*1.12,.492,Math.sin(a)*1.12,.05,.039,.05)
  }
  for(let i=0;i<topping-1;i++){
    const a=i*.28+3.85
    orb(plate,brass,1.28*Math.cos(a),.68,1.28*Math.sin(a),.09)
  }
}
function pot(p,r,h,level,heat,accent) {
  const g=group(p,0,0,potZ)
  shade(g,0,.013,0,r*3.2,r*2.87,.53)
  box(g,pine,0,.21,0,2*r+.32,.39,2*r+.32,.185)
  box(g,jade,0,.38,0,2*r+.26,.24,2*r+.26,.11)
  drum(g,cocoa,0,.54,0,r*.9,.12)
  ring(g,brass,0,.55,0,r*.9,.035)
  const fire=group(g,0,.65,0)
  ring(fire,glow,0,0,0,r*.75,.095)
  for(let i=0;i<18;i++){
    const a=i*tau/18
    orb(fire,glow,Math.sin(a)*.8*r,.02,Math.cos(a)*.8*r,.072,.08+.021*heat,.072)
  }
  drum(g,brass,0,.25,r+.19,.16,.12).rotation.x=Math.PI/2
  box(g,cocoa,0,.27,r+.26,.028,.113,.013)
  for(const k of [-1,1]){
    for(let i=0;i<3;i++)box(g,pine,k*(.47+i*.12),.26,r+.16,.054,.15,.016)
    box(g,cocoa,k*(r+.126),h-.21,0,.47,.19,.65,.09)
    box(g,brass,k*(r+.115),h-.22,0,.09,.199,.66,.04)
  }
  lathe(g,accent,0,0,0,[[0,.72],[r*.68,.72],[r*.83,.78],[r*.96,.97],[r,h-.12],[r,h],[r-.105,h],[r-.14,.99],[r*.7,.85],[0,.85]])
  lathe(g,ivory,0,0,0,[[0,.85],[r*.68,.85],[r-.16,.98],[r-.098,h],[r,h],[r,h+.03],[r-.11,h+.03],[r-.18,1],[0,.88]])
  ring(g,brass,0,h-.11,0,r,.025)
  ring(g,ivory,0,h+.01,0,r-.043,.069)
  for(let i=1;i<level;i++) ring(g,brass,0,h-.137-.041*i,0,r-.006,.012)
  // A small enamel plum blossom on the front of the pot.
  const motif=group(g,0,h-.377,r-.017)
  motif.rotation.x=-.125
  for(let i=0;i<5;i++){
    const a=i*tau/5
    orb(motif,ivory,.081*Math.cos(a),.081*Math.sin(a),0,.052,.052,.016)
  }
  orb(motif,brass,0,0,.012,.043,.043,.024)
  const water=mesh(g,new T.CircleGeometry(r-.11,64),waterMat,0,h-.118,0)
  water.rotation.x=-Math.PI/2
  water.renderOrder=1
  ring(g,0xc2f0e7,0,h-.112,0,r-.155,.022)
  return fire
}
export function buildStations(scene,levels) {
  const root=group(scene)
  const {workshop:w,capacity:l}=levels
  const r=1.21+l*.092, h=1.47+l*.069
  producer(root,levels.batch,levels.flavor)
  trays(root,w,levels.topping,accents[levels.flavor])
  const fire=pot(root,r,h,l,levels.heat,accents[levels.flavor])
  bake(root)
  const targets=[
    ['tray',trayX,sideZ,new T.BoxGeometry(2.85+w*.074,.95,2.3+w*.077)],
    ['pot',0,potZ,new T.CylinderGeometry(r+.13,r+.13,h+.18,32)],
    ['plate',plateX,sideZ,new T.CylinderGeometry(1.5,1.5,.91,32)]
  ].map(([name,x,z,geometry])=>{
    const proxy=mesh(root,geometry,ivory,x,geometry.parameters.height/2,z)
    proxy.visible=false
    proxy.name=name
    return proxy
  })
  return {root,r,h,targets,fire}
}
