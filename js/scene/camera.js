import * as T from 'three'
import {OrbitControls} from '../../vendor/OrbitControls.js'
import {vec,smooth,clamp} from './shapes.js'
import {anchors,bounds} from './layout.js'

export function mountCamera(renderer,interact,hover,onControl){
  const canvas=renderer.domElement, area=canvas.parentElement
  const camera=new T.OrthographicCamera(-8,8,5,-5,.1,170)
  const controls=new OrbitControls(camera,canvas)
  controls.minPolarAngle=.22
  controls.maxPolarAngle=1.31
  controls.minZoom=.62
  controls.maxZoom=2.8
  controls.rotateSpeed=.7
  controls.zoomSpeed=.8
  controls.addEventListener('start',onControl)
  let aspect=1, count=1, tier=0, focus=1, height=11, motion=null
  const pose=()=>{
    const wide=!focus&&count>1
    const b=bounds(count)
    const [x,z]=wide?[b.x,b.z]:anchors[(focus||1)-1]
    const target=vec(x,wide?.79:(tier>=3?1.43:.96),z)
    const offset=(wide?vec(4.6,42,48):vec(3.8,14,20)).normalize().multiplyScalar(64)
    const size=wide ? Math.max((b.w+b.d*.11+1.95)/aspect,b.d*.72+b.w*.067+7)
      :Math.max(tier>=3?11.5:10.55,14.35/aspect)
    return {target,offset,size}
  }
  function project(){
    camera.left=-(camera.right=height*aspect/2)
    camera.bottom=-(camera.top=height/2)
    camera.updateProjectionMatrix()
  }
  function go(id,duration=720){
    focus=id
    const to=pose()
    const from={target:controls.target.clone(),size:height/camera.zoom,
      offset:camera.position.clone().sub(controls.target)}
    camera.zoom=1
    if(duration){
      const start=new T.Spherical().setFromVector3(from.offset)
      const end=new T.Spherical().setFromVector3(to.offset)
      const delta=end.theta-start.theta
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
      motion={from,to,start,end,turn,at:performance.now(),duration}
    }else{
      motion=null
      controls.target.copy(to.target)
      camera.position.copy(to.target).add(to.offset)
      height=to.size
      project()
      controls.update()
    }
    hover()
  }
  go(1,0)
  function resize(){
    const w=area.clientWidth||1,h=area.clientHeight||1
    aspect=w/h
    renderer.setSize(w,h,false)
    if(motion)motion.to=pose()
    else height=pose().size
    project()
  }
  new ResizeObserver(resize).observe(area)
  resize()
  const ray=new T.Raycaster(), mouse=new T.Vector2()
  let proxies=[], down=null
  // OrbitControls can move even on a short drag inside the tap tolerance.
  controls.addEventListener('change',()=>{down=null;hover()})
  function pick(e) {
    const rect=canvas.getBoundingClientRect()
    mouse.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    ray.setFromCamera(mouse,camera)
    if(motion)return
    return ray.intersectObjects(proxies,false)[0]?.object.userData.hit
  }
  canvas.addEventListener('pointerdown',e=>{
    const hit=!motion&&e.isPrimary&&e.button===0?pick(e):null
    down=hit?{x:e.clientX,y:e.clientY,id:e.pointerId,hit}:null
    hover()
  })
  canvas.addEventListener('pointermove',e=>{
    if(down && Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down=null
    if(!e.buttons && e.pointerType==='mouse')hover(pick(e))
  })
  canvas.addEventListener('pointerup',e=>{
    if(down && down.id===e.pointerId && Math.hypot(e.clientX-down.x,e.clientY-down.y)<=6){
      const hit=pick(e)
      if(hit===down.hit)interact(hit)
    }
    down=null
  })
  canvas.addEventListener('pointerleave',()=>hover())
  canvas.addEventListener('pointercancel',()=>{down=null})
  canvas.addEventListener('wheel',()=>{down=null;hover()},{passive:true})
  function update(fixed){
    if(motion){
      const {from,to,at,duration,start,end,turn}=motion
      const t=clamp((performance.now()-at)/duration), f=smooth(t)
      controls.target.lerpVectors(from.target,to.target,f)
      camera.position.setFromSphericalCoords(64,start.phi+(end.phi-start.phi)*f,start.theta+turn*f)
        .add(controls.target)
      height=from.size+(to.size-from.size)*f
      if(from.target.distanceTo(to.target)>10)height+=4*Math.sin(f*Math.PI)
      project()
      if(t===1)motion=null
    }else{
      const center=pose().target, limit=focus?vec(4,2,3):vec(12,4,9)
      const t=controls.target
      const offset=t.clone().sub(t.clone().clamp(center.clone().sub(limit),center.add(limit)))
      t.sub(offset)
      camera.position.sub(offset)
    }
    controls.enabled=!fixed&&!motion
    controls.update()
    camera.updateMatrixWorld()
  }
  return {camera,update,go,reset:()=>go(focus,0),targets:list=>{down=null;proxies=list},
    get moving(){return !!motion},
    get progress(){return motion?clamp((performance.now()-motion.at)/motion.duration):1},
    fit(n,level,id){count=n;tier=level;go(id,0)}}
}
