import * as T from 'three'
import { armLimits } from '../config/balance.js'
import { group,box,orb,drum,ring,bake,vec,clamp,smooth,shade } from './shapes.js'
import { trayX,plateX,sideZ,potZ } from './stations.js'

const shell=0xfffcf2, joint=0xb9caca, dark=0x4e6666
const roles=[0xddba8d,0x83b5aa]
const L1=1.9, L2=1.99, tool=.44

function hinge(parent,r) {
  drum(parent,joint,0,0,0,r,.32).rotation.z=Math.PI/2
  for(const k of [-1,1]){
    drum(parent,shell,.17*k,0,0,r*.86,.055).rotation.z=Math.PI/2
    drum(parent,dark,.204*k,0,0,r*.36,.018).rotation.z=Math.PI/2
  }
}
function build(parent) {
  const base=group(parent)
  shade(base,0,.02,0,1.04,1.05)
  drum(base,dark,0,.08,0,.363,.16)
  drum(base,shell,0,.25,0,.285,.24,.35)
  bake(base)
  const bands=roles.map(color=>ring(base,color,0,.165,0,.335,.051))
  const yaw=group(base,0,.38)
  drum(yaw,joint,0,.027,0,.241,.11)
  box(yaw,shell,0,.21,0,.37,.36,.39,.1)
  bake(yaw)
  const shoulder=group(yaw,0,.34)
  hinge(shoulder,.246)
  box(shoulder,shell,0,0,L1*.5,.33,.36,L1-.07,.136)
  bake(shoulder)
  const elbow=group(shoulder,0,0,L1)
  hinge(elbow,.232)
  box(elbow,shell,0,0,L2*.5,.285,.29,L2-.07,.115)
  box(elbow,joint,0,0,L2*.77,.302,.298,.068,.026)
  bake(elbow)
  const wrist=group(elbow,0,0,L2)
  orb(wrist,joint,0,0,0,.174)
  drum(wrist,shell,0,-.125,0,.176,.19,.145)
  bake(wrist)
  const lights=roles.map(color=>ring(wrist,color,0,-.125,0,.162,.026))
  const fingers=[-1,1].map(k=>{
    const finger=group(wrist,0,-.214)
    box(finger,shell,0,-.117,0,.084,.26,.135,.04)
    box(finger,dark,-k*.027,-.23,0,.117,.08,.128,.029)
    bake(finger)
    return finger
  })
  return {base,bands,lights,yaw,shoulder,elbow,wrist,fingers,tip:group(wrist,0,-tool),pose:null}
}

// Links point along local +Z. In the yaw plane, pitch up is a negative X rotation.
// Elbow-up solution. The wrist counter-rotates to keep both fingers vertical.
function solve(arm,point,open) {
  const x=point.x-arm.base.position.x, z=point.z-arm.base.position.z
  const y=point.y+tool-.72, planar=Math.hypot(x,z)
  const length=clamp(Math.hypot(planar,y),Math.abs(L1-L2)+.001,L1+L2-.001)
  const a=Math.atan2(y,planar)+Math.acos(clamp((L1*L1+length*length-L2*L2)/(2*L1*length),-1,1))
  const b=Math.acos(clamp((length*length-L1*L1-L2*L2)/(2*L1*L2),-1,1))
  arm.yaw.rotation.y=Math.atan2(x,z)
  arm.shoulder.rotation.x=-a
  arm.elbow.rotation.x=b
  arm.wrist.rotation.x=a-b
  arm.fingers.forEach((f,i)=>{
    f.position.x=(i?1:-1)*(.113+.069*open)
    f.rotation.z=(i?1:-1)*(.27*open-.09)
  })
}
const slots=[[1.57,-1.52],[2.32,-1.12],[.81,-1.66],[2.1,-2.22],[1.15,-2.4],[.06,-1.66]]
// All moving joints keep their local Group hierarchy. One draw per part
// across all desks, using the world matrices of those independent skeletons.
export class RobotBatch {
  constructor(scene){
    const model=this.model=build(new T.Group())
    this.parts=[]
    model.base.traverse(o=>{
      if(!o.isMesh)return
      o.userData.part=this.parts.length
      const batch=new T.InstancedMesh(o.geometry,o.material,armLimits.at(-1))
      batch.castShadow=o.castShadow
      batch.receiveShadow=o.receiveShadow
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.frustumCulled=false
      this.parts.push(batch)
      scene.add(batch)
    })
    for(const [name,value] of Object.entries(model)){
      if(Array.isArray(value))value.forEach((o,i)=>o.name=name+i)
      else if(value)value.name=name
    }
  }
  create(parent){
    const base=this.model.base.clone()
    parent.add(base)
    base.visible=false
    const arm={base,pose:null,meshes:[]}
    base.traverse(o=>{
      if(o.isMesh)arm.meshes.push(o)
      if(o.name)arm[o.name]=o
    })
    for(const key of ['bands','lights','fingers'])arm[key]=[arm[key+0],arm[key+1]]
    return arm
  }
  begin(){for(const part of this.parts)part.count=0}
  submit(arm){
    arm.base.updateWorldMatrix(true,true)
    for(const m of arm.meshes)if(m.visible){
      const part=this.parts[m.userData.part]
      part.setMatrixAt(part.count++,m.matrixWorld)
    }
  }
  end(){for(const part of this.parts)part.instanceMatrix.needsUpdate=true}
}
export class Robots {
  arms=[]
  constructor(parent,batch){this.parent=parent;this.batch=batch}
  update(s,stations,show) {
    while(this.arms.length>s.arms.length)this.arms.pop().base.removeFromParent()
    const used=[0,0]
    s.arms.forEach((state,i)=>{
      const arm=this.arms[i]??(this.arms[i]=this.batch?this.batch.create(this.parent):build(this.parent))
      const job=state.job, input=job?.input??state.input
      const side=Number(input), k=input?-1:1, n=used[side]++
      arm.bands.forEach((band,j)=>band.visible=arm.lights[j].visible=side===j)
      const [x,z]=slots[n]
      const pivot=vec(x*k,0,z)
      const lane=[0,.62,-.48,.46,-.09,-.58][n]
      const outer=vec((input?trayX:plateX)-k*(.68-lane),.64,sideZ-.28+lane*.29-(n>=3?.64:0))
      const inner=vec(k*(.5*stations.r+lane*.8),stations.h+.02,potZ-.12+lane*.55-(n>=3?.62:0))
      const src=input?outer:inner, dst=input?inner:outer
      const t=job?clamp((s.time-job.start)/job.period):0
      const carry=smooth((t-.089)/.36)-smooth((t-.56)/.354)
      // Limit only the lift arc. Both pickup and release points stay reachable.
      const reach=Math.hypot(outer.x-pivot.x,outer.z-pivot.z)
      const maxLift=.72-tool+Math.sqrt(Math.max(0,(L1+L2-.03)**2-reach**2))
      const high=Math.min(maxLift,stations.h+.58+.17*(n%3)+(n>=3?.31:0))
      const point=src.clone().lerp(dst,carry)
      const lift=smooth((t-.048)/.155)-smooth((t-.358)/.142)
        +smooth((t-.504)/.137)-smooth((t-.8)/.16)
      point.y+=(high-point.y)*lift
      const open=1-smooth(t/.065)+smooth((t-.477)/.066)
      if(!job && n>=3)point.y+=.42+.18*(n-3)
      if(!arm.pose)arm.base.position.copy(pivot)
      // Slot transitions reuse the existing base, even when a task changes mid-cycle.
      const diff=arm.base.position.distanceTo(pivot)
      if(diff>.002){
        const f=1-Math.exp(-(s.time-(arm.pose?.at??s.time))/68)
        arm.base.position.lerp(pivot,f)
        if(arm.pose)point.lerp(arm.pose.point,1-f)
      }else arm.base.position.copy(pivot)
      arm.pose={point,at:s.time}
      solve(arm,point,open)
      this.batch?.submit(arm)
      if(job?.cargo.length){
        const tip=this.parent.worldToLocal(arm.tip.getWorldPosition(vec()))
        // An empty tray can be claimed on the same tick as a new batch.
        if(input && job.cargo[0].born===job.start){
          const slide=smooth(t/.093)
          tip.lerp(vec(trayX,.79,-.64),1-slide)
        }
        show(job.cargo,tip,.126)
      }
    })
  }
}
