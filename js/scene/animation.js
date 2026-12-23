import * as T from 'three'
import { group,orb,rod,vec,bake,brass,cocoa,red,smooth,clamp,tau } from './shapes.js'
import { plateX,trayX,sideZ,potZ,riceColors } from './stations.js'
import { value,traySize } from '../config/balance.js'

const colors=riceColors.map(c=>new T.Color(c))
const sprinkles=[0,0,0x7a3e1f,0xffc32d,0xa9322b,0xe99333].map(c=>new T.Color(c))
const white=new T.Color(0xffffff)
const flavor=b=>colors[b.flavor===1?b.tint:b.flavor]
const golden=2.39996323
const dot=new T.Object3D()
class Beads {
  constructor(parent,limit,material,segments=14){
    this.full=new T.SphereGeometry(1,segments,10)
    this.low=new T.SphereGeometry(1,8,6)
    this.mesh=new T.InstancedMesh(this.full,material,limit)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled=false
    this.mesh.count=0
    parent.add(this.mesh)
  }
  start(far){
    this.mesh.geometry=far?this.low:this.full
    this.mesh.count=0
  }
  put(x,y,z,r,c,height=.953){
    const mesh=this.mesh
    if(mesh.count>=mesh.instanceMatrix.count||r<=0)return
    dot.position.set(x,y,z)
    dot.scale.set(r,r*height,r)
    dot.updateMatrix()
    mesh.setMatrixAt(mesh.count,dot.matrix)
    mesh.setColorAt(mesh.count++,c)
  }
  end(){
    this.mesh.instanceMatrix.needsUpdate=true
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true
  }
}

function pair(parent){
  const root=group(parent),sticks=[]
  for(const k of [-1,1]){
    const stick=group(root)
    rod(stick,cocoa,vec(),vec(0,1.93,0),.045)
    rod(stick,red,vec(0,1.42,0),vec(0,1.99,0),.061)
    for(const h of [1.47,1.57,1.89])rod(stick,brass,vec(0,h,0),vec(0,h+.043,0),.064)
    orb(stick,brass,0,2,0,.061)
    bake(stick)
    stick.rotation.z=-.53-.05*k
    sticks.push(stick)
  }
  return {root,sticks}
}
function anchors(name,h) {
  if(name==='tray')return vec(trayX,.57,sideZ)
  if(name==='plate')return vec(plateX,.59,sideZ)
  return vec(0,h,potZ+.14)
}

// A fixed-size tapered ribbon drifts above the water. No particle allocation per frame.
function wisp(parent,offset){
  const geometry=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array(2*21*3),3)
  geometry.setAttribute('position',positions)
  const indices=[]
  for(let j=0;j<40;j+=2)indices.push(j,j+1,j+2,j+1,j+3,j+2)
  geometry.setIndex(indices)
  const material=new T.MeshBasicMaterial({color:0xfffef4,side:T.DoubleSide,transparent:true,depthWrite:false})
  const strip=new T.Mesh(geometry,material)
  strip.renderOrder=4
  strip.frustumCulled=false
  parent.add(strip)
  return (s,h)=>{
    const phase=s.time*.0025+offset*3
    const height=.76+.12*Math.sin(phase)+s.levels.heat*.037
    strip.position.set(offset*.55,h+.08,potZ-.31+.15*Math.sin(offset*6))
    material.opacity=.38+.17*Math.sin(phase*.65)
    for(let i=0;i<=20;i++){
      const f=i/20, x=.092*Math.sin(f*7-phase), w=.039*Math.sin(f*Math.PI)
      positions.setXYZ(i*2,x-w,f*height,.064*Math.cos(phase+f*6))
      positions.setXYZ(i*2+1,x+w,f*height,.064*Math.cos(phase+f*6))
    }
    positions.needsUpdate=true
  }
}
export class Animation {
  sales=[]
  manual=null
  constructor(scene){
    this.balls=new Beads(scene,512,new T.MeshStandardMaterial({roughness:.42}))
    this.balls.mesh.castShadow=this.balls.mesh.receiveShadow=true
    this.vapor=new Beads(scene,42,new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false}),9)
    this.vapor.mesh.renderOrder=3
    this.sticks=pair(scene)
    this.wisps=[-1,0,1].map(n=>wisp(scene,n))
    this.at=vec(-.89,.096,2.75)
  }
  cluster=(items,p,r)=>{
    items.forEach((b,i)=>{
      const d=Math.sqrt(i)*r*.96
      this.balls.put(p.x+Math.sin(i*golden)*d,p.y+Math.floor(i/5)*r,p.z+Math.cos(i*golden)*d,r,flavor(b))
    })
  }
  event(name,data,time){
    if(name==='sale'){
      if(this.sales.length>=8)this.sales.shift()
      this.sales.push({...data,time})
    }
    if(name==='manual'){
      this.manual={...data,time,from:this.at.clone()}
      if(data.station==='plate')this.sales.at(-1).time+=201
    }
  }
  chopsticks(s,h){
    const {root,sticks}=this.sticks
    const a=this.manual
    const t=a?clamp((s.time-a.time)/424):1
    const rest=vec(-.89,.096,2.75)
    const hold=vec(s.hand[0]?.ready?1.73:-1.73,h+.82,1.68)
    const end=s.hand.length?hold:rest
    this.at.copy(end)
    let angle=s.hand.length?1:0, open=1
    if(t<1){
      const goal=anchors(a.station,h)
      const u=smooth(t/.49), v=smooth((t-.49)/.51)
      this.at.copy(a.from).lerp(goal,u).lerp(end,v)
      this.at.y+=Math.sin(Math.PI*(t<.49?u:v))*.58
      open=a.picking?1-smooth((t-.34)/.18):smooth((t-.41)/.21)
      angle=a.picking?u:1-v*(s.hand.length?0:1)
      if(!a.picking && t<.48)this.cluster(a.items,this.at,.139)
    }else if(s.hand.length)open=0
    root.position.copy(this.at)
    root.rotation.z=-(1-angle)*1.03
    root.rotation.x=-.28*angle
    sticks.forEach((stick,i)=>{
      stick.position.x=angle*(i?1:-1)*(.129+open*.068)
      stick.position.z=(1-angle)*(i?1:-1)*.095
    })
    if(s.hand.length && (!a?.picking || t>.36))this.cluster(s.hand,this.at,.148)
  }
  containers(s,{h,r}) {
    const transfer=this.manual
    const carried=transfer&&!transfer.picking&&s.time-transfer.time<201?transfer.items:null
    const w=s.levels.workshop, size=traySize(s)
    const cols=Math.ceil(Math.sqrt(size*1.32)),rows=Math.ceil(size/cols)
    const dx=(2.49+w*.074)/cols,dz=(1.93+w*.077)/rows
    const radius=Math.min(dx,dz)*.481
    s.tray.forEach((b,i)=>{
      if(carried?.includes(b))return
      const col=(Math.floor(cols/2)+(i%cols))%cols
      const x=trayX+(col-(cols-1)/2)*dx,z=sideZ+(Math.floor(i/cols)-(rows-1)/2)*dz
      const t=smooth((s.time-b.born)/415)
      this.balls.put(trayX+(x-trayX)*t,.81+t*(.345+radius-.81)+.094*Math.sin(Math.PI*t),
        -.64+(z+.64)*t,radius,flavor(b))
    })
    const cap=value(s,'capacity'), br=(r-.14)*.78/Math.sqrt(cap)
    s.pot.forEach((b,i)=>{
      if(carried?.includes(b))return
      const d=Math.sqrt(i/Math.max(cap-1,1))*(r-br-.157)
      const a=i*golden
      const v=1-(b.ready-s.time)/(b.ready-b.entered)
      const top=h-.11
      const end=b.ready<=s.time?top+br*.41+Math.sin(s.time*.004+b.id)*.034:
        top-br-.13+smooth((v-.64)/.36)*.118
      const y=end+(1-smooth((s.time-b.entered)/326))*(top+.21-end)
      this.balls.put(Math.sin(a)*d,y,potZ+Math.cos(a)*d,br,flavor(b))
    })
    this.sales=this.sales.filter(a=>s.time-a.time<829)
    for(const [j,sale] of this.sales.entries()){
      if(sale.time>s.time)continue
      const t=(s.time-sale.time)/829, scale=1-smooth((t-.62)/.38)
      sale.items.forEach((b,i)=>{
        const a=(i+j*3)*golden, d=Math.sqrt(i)*.268
        const x=plateX+Math.sin(a)*d, z=sideZ+Math.cos(a)*d
        const y=.584+.19*(1-smooth(t/.3))+.102*j
        this.balls.put(x,y,z,.195*scale,flavor(b))
        if(s.levels.topping>1)for(let k=-1;k<=1;k++)
          this.balls.put(x+.071*k,y+.18*scale,z+.054*Math.sin(k*2+i),.037*scale,sprinkles[s.levels.topping])
      })
    }
  }
  steam(s,{h,r,fire}) {
    const heat=s.levels.heat
    fire.scale.y=1+.14*Math.sin(s.time*(.009+heat*.001))
    fire.rotation.y=s.time*.00027*heat
    for(const update of this.wisps)update(s,h)
    for(let i=0;i<13+heat*2;i++){
      const t=(s.time*(.00055+.000074*heat)+i*.372)%1
      const d=(r-.19)*(.42+(i%4)*.162)
      this.vapor.put(Math.sin(i*golden)*d,h-.21+.15*t,potZ+Math.cos(i*golden)*d,
        .025+.044*Math.sin(t*Math.PI),white)
    }
    for(let i=0;i<7+heat;i++){
      const t=(s.time*.00045+i*.377)%1
      this.vapor.put(Math.sin(i*4.5)*.593+.149*Math.sin(7*t+i),h+.153+t*1.28,
        potZ+Math.cos(i*4.5)*.51,.115*Math.sin(Math.PI*t),white,1.52)
    }
  }
  update(s,stations,robots,far) {
    this.balls.start(far)
    this.balls.mesh.castShadow=!far
    this.vapor.start(far)
    this.vapor.mesh.visible=!far
    this.containers(s,stations)
    if(!far)this.steam(s,stations)
    this.chopsticks(s,stations.h)
    robots.update(s,stations,this.cluster)
    this.balls.end()
    this.vapor.end()
  }
}
