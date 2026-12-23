import {buildTable,buildHall} from './workshop.js'
import {anchors,bounds} from './layout.js'
import {RobotBatch,Robots} from './robot-arm.js'
import * as T from 'three'
import { group,shade,disposeTree,vec,smooth } from './shapes.js'
import { mountCamera } from './camera.js'
import { buildStations } from './stations.js'
import { Animation } from './animation.js'
import {flavors} from '../config/balance.js'

// Reuse two double-edged rims. The dark edge stays legible on a pale counter.
function makeHighlight(scene){
  const root=group(scene)
  root.rotation.x=-Math.PI/2
  function rectangle(path,r){
    const a=r-.15
    path.moveTo(-a,-r)
    path.lineTo(a,-r); path.quadraticCurveTo(r,-r,r,-a)
    path.lineTo(r,a); path.quadraticCurveTo(r,r,a,r)
    path.lineTo(-a,r); path.quadraticCurveTo(-r,r,-r,a)
    path.lineTo(-r,-a); path.quadraticCurveTo(-r,-r,-a,-r)
    return path
  }
  const round=group(root),tray=group(root)
  for(const [width,color] of [[.065,0x237364],[.035,0xffdf78]]){
    const material=new T.MeshBasicMaterial({color,side:T.DoubleSide})
    const frame=rectangle(new T.Shape(),1+width)
    frame.holes.push(rectangle(new T.Path(),1-width))
    const a=new T.Mesh(new T.ShapeGeometry(frame),material)
    const b=new T.Mesh(new T.RingGeometry(1-width,1+width,72),material)
    a.position.z=b.position.z=.065-width
    tray.add(a)
    round.add(b)
  }
  return {root,show(target,station){
    const isTray=target.name==='tray',isPot=target.name==='pot'
    root.visible=true
    tray.visible=isTray
    round.visible=!isTray
    target.getWorldPosition(root.position)
    root.position.y=isTray?.52:isPot?station.h+.09:.73
    const {width,depth}=target.geometry.parameters
    const r=isPot?station.r:1.42
    root.scale.set(isTray?width/2:r,isTray?depth/2:r,1)
  }}
}

export function createScene(canvas,interact,onControl) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  const gl=renderer.getContext()
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const low=debug && /SwiftShader|llvmpipe|Basic Render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.65))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xfff6e6,0xffd3b0,1.75))
  const key=new T.DirectionalLight(0xffeed7,2.06)
  key.position.set(-15,33,15)
  key.castShadow=true
  key.shadow.mapSize.setScalar(low?512:1024)
  Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:28})
  key.shadow.bias=-.00027
  key.shadow.normalBias=.026
  scene.add(key)
  const rim=new T.DirectionalLight(0xfffdff,1.03)
  rim.position.set(3,5,-5)
  scene.add(rim)
  const floor=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShadowMaterial({opacity:.116,color:0x622412}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(floor,key.target)
  const batch=new RobotBatch(scene)
  const tables=[]
  function makeTable(index){
    const [x,z]=anchors[index]
    const root=group(scene,x,0,z)
    shade(root,0,-1.383,0,15,9,.31)
    return {root,animation:new Animation(root),robots:new Robots(group(root),batch)}
  }
  let kind='free',center=0,blend=0,fromBlend=0
  let hall,stage=-1,count=0,focus=1,signature='',hovered,locked=false
  const highlight=makeHighlight(scene)
  function hover(hit){
    hovered=locked?undefined:hit
    canvas.style.cursor=hovered?'pointer':'grab'
    const name=({tray:'生產盤',pot:'烹煮鍋',plate:'販售盤'})[hovered?.action]
    canvas.title=name?flavors[hovered.id]+' · '+name:''
  }
  const view=mountCamera(renderer,interact,hover,onControl)
  function targets(){
    hover()
    const visible=focus?[tables[focus-1]]:tables.slice(0,count)
    view.targets(visible.flatMap(t=>t.station.targets))
  }
  function rebuild(s,id){
    const l=s.levels,n=s.desks.length,b=bounds(n)
    const env=n!==count || stage!==l.workshop
    const sig=[l.capacity,l.batch,l.workshop,l.topping,l.heat].join()
    if(env){
      if(hall)disposeTree(hall.root)
      hall=buildHall(scene,l.workshop,n,b)
      const radius=n===1?8:b.w*.65
      key.shadow.mapSize.setScalar(low?512:1024)
      Object.assign(key.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:90})
      key.shadow.camera.updateProjectionMatrix()
      key.target.position.set(b.x,0,b.z)
      key.position.copy(key.target.position).add(vec(-15,33,15))
      floor.position.y=n===1?-1.411:-2.24
    }
    for(let i=0;i<n;i++){
      const t=tables[i]??(tables[i]=makeTable(i))
      if(!t.decor || t.stage!==l.workshop){
        if(t.decor)disposeTree(t.decor.root)
        t.decor=buildTable(t.root,l.workshop)
        t.stage=l.workshop
      }
      if(!t.station || t.signature!==sig){
        if(t.station)disposeTree(t.station.root)
        t.station=buildStations(t.root,{...l,flavor:i+1})
        for(const proxy of t.station.targets)proxy.userData.hit={id:i+1,action:proxy.name}
        t.signature=sig
      }
    }
    signature=sig
    if(env){
      count=n
      stage=l.workshop
      view.fit(n,stage,id)
      focus=id
      blend=focus?1:0
      center=id
    }
    targets()
  }
  function draw(s,mode){
    const l=s.levels
    const disabled=mode.watch||mode.inTrial
    if(locked!==disabled){locked=disabled;hover()}
    if(count!==s.desks.length || signature!==[l.capacity,l.batch,l.workshop,l.topping,l.heat].join())rebuild(s,mode.focus)
    if(focus===mode.focus&&kind!==mode.kind&&mode.kind!=='free')view.reset()
    kind=mode.kind
    if(focus!==mode.focus){
      fromBlend=blend
      focus=mode.focus
      targets()
      view.go(focus,mode.kind==='tour'?1650:720)
    }
    view.update(mode.kind==='fixed')
    const dir=view.camera.getWorldDirection(vec())
    const t=view.progress
    const entry=focus?smooth((t-.51)/.49):0
    const exit=fromBlend*(1-smooth(t/.49))
    blend=Math.max(entry,exit)
    if(entry>0)center=focus
    hall.frame(anchors[(center||1)-1],blend)
    floor.position.y=count===1?-1.411:-2.24+.829*blend
    hall.back.visible=dir.z<-.18
    highlight.root.visible=false
    batch.begin()
    for(const [i,t] of tables.entries()){
      const d=s.desks[i]
      const scale=count===1||center===d?.id?1:1-blend
      t.root.visible=!!d && scale>.001
      // A settled hidden desk keeps an invertible, neutral transform.
      const displayScale=t.root.visible?scale:1
      t.root.scale.setScalar(displayScale)
      t.root.position.y=-1.38*(1-displayScale)
      if(!t.root.visible)continue
      t.decor.detail.visible=dir.z<.36
      const far=count>1 && blend<.7
      t.animation.update(d,t.station,t.robots,far)
      const action=hovered?.action
      if(hovered?.id===d.id && action && !view.moving){
        const target=t.station.targets.find(m=>m.name===action)
        highlight.show(target,t.station)
      }
    }
    const labels=document.querySelector('#labels')
    labels.hidden=!!focus||view.moving||mode.watch
    if(!labels.hidden){
      const w=canvas.clientWidth,h=canvas.clientHeight
      for(const [i,node] of Array.from(labels.children).entries()){
        const [x,z]=anchors[i]
        const p=vec(x,-.81,z+3.59).project(view.camera)
        node.style.transform='translate('+Math.round((1+p.x)*w/2)+'px,'+
          Math.round(canvas.parentElement.offsetTop+(1-p.y)*h/2)+'px) translate(-50%,-20%)'
      }
    }
    batch.end()
    renderer.render(scene,view.camera)
  }
  return {draw,reset:view.reset,get focus(){return focus},get moving(){return view.moving},
    event(name,data,time,id){
      const t=tables[id-1]
      if(t?.root.visible)t.animation.event(name,data,time)
    },
    clear(){
      for(const t of tables){t.animation.sales=[];t.animation.manual=null}
      count=0
    }}
}
