import * as T from 'three'
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js'
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js'

export const tau = Math.PI * 2
export const ivory = 0xfff2d9, jade = 0x449c8d, pine = 0x235758, brass = 0xe6aa50
export const red = 0xc73e33, wood = 0xa65731, cocoa = 0x613623
export const vec = (x,y,z) => new T.Vector3(x,y,z)
export const clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v))
export function smooth(t) {
  t = clamp(t)
  return t*t*(3-2*t)
}
const paints = new Map()
export function paint(color) {
  if (color?.isMaterial) return color
  if (!paints.has(color)) paints.set(color, new T.MeshStandardMaterial({
    color, roughness: color === brass ? .39 : .68, metalness: color === brass ? .27 : 0
  }))
  return paints.get(color)
}

export function group(parent,x=0,y=0,z=0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
export function mesh(parent,geometry,color,x=0,y=0,z=0) {
  const m = new T.Mesh(geometry,paint(color))
  parent.add(m)
  m.position.set(x,y,z)
  m.castShadow = m.receiveShadow = !m.material.transparent
  return m
}
export function box(p,c,x,y,z,w,h,d,r=0) {
  return mesh(p,r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d),c,x,y,z)
}
export function drum(p,c,x,y,z,r,h,bottom=r,n=32) {
  return mesh(p,new T.CylinderGeometry(r,bottom,h,n),c,x,y,z)
}
export function orb(p,c,x,y,z,r,h=r,d=r) {
  const o=mesh(p,new T.SphereGeometry(1,16,10),c,x,y,z)
  o.scale.set(r,h,d)
  return o
}
export function ring(p,c,x,y,z,r,t) {
  const m=mesh(p,new T.TorusGeometry(r,t,8,48),c,x,y,z)
  m.rotation.x=Math.PI/2
  return m
}
export function lathe(p,c,x,y,z,profile) {
  return mesh(p,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),64),c,x,y,z)
}
export function rod(p,c,a,b,r) {
  const m=drum(p,c,0,0,0,r,a.distanceTo(b),r,12)
  m.position.lerpVectors(a,b,.5)
  m.quaternion.setFromUnitVectors(vec(0,1,0),b.clone().sub(a).normalize())
  return m
}
export function texture(width,height,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  draw(canvas.getContext('2d'),width,height)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
const shadeMap=texture(128,128,ctx=>{
  const grad=ctx.createRadialGradient(64,64,1,64,64,64)
  for(const [x,a] of [[0,.94],[.48,.67],[.8,.16],[1,0]]) grad.addColorStop(x,'rgba(61,27,10,'+a+')')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,128,128)
})
export function shade(parent,x,y,z,w,d,opacity=.32) {
  const mat=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,opacity})
  mat.userData.local=true
  const shadow=mesh(parent,new T.PlaneGeometry(w,d),mat,x,y,z)
  shadow.rotation.x=-Math.PI/2
  return shadow
}

// Bake static parts in the parent frame. Joint groups stay independent.
const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68})
export function bake(parent) {
  // Only transforms below the bake root belong in the merged vertices.
  // A hidden or zero-scale ancestor must never require a world-space inverse.
  const local=new T.Matrix4(), parts=[], objects=[]
  parent.traverse(m=>{
    if(!m.isMesh || m.material.map || m.material.transparent || m.material.vertexColors ||
       !m.material.isMeshStandardMaterial || m.material.emissive.getHex()) return
    const g=m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.deleteAttribute('uv')
    local.identity()
    for(let node=m;node!==parent;node=node.parent){
      if(node.matrixAutoUpdate)node.updateMatrix()
      local.premultiply(node.matrix)
    }
    g.applyMatrix4(local)
    const rgb=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<rgb.length;i+=3) m.material.color.toArray(rgb,i)
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    parts.push(g)
    objects.push(m)
  })
  if(parts.length===0)return
  mesh(parent,mergeGeometries(parts),flat)
  for(const m of objects) {m.removeFromParent();m.geometry.dispose()}
  for(const p of parts)p.dispose()
}
export function disposeTree(root) {
  root.removeFromParent()
  root.traverse(o=>{
    o.geometry?.dispose()
    if(o.material?.userData.local){
      if(o.material.map!==shadeMap)o.material.map?.dispose()
      o.material.dispose()
    }
  })
}
