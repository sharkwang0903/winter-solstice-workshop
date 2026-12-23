import * as T from 'three'
import { box,group,drum,orb,lathe,ring,rod,mesh,vec,shade,bake,texture,ivory,jade,pine,brass,red,wood,cocoa,tau } from './shapes.js'

const honey=0xda8744, green=0x30796b, peach=0xffb77d
function print(parent,label,x,y,z,w,h,ink,vertical=false) {
  const map=texture(768,256,(ctx,W,H)=>{
    ctx.fillStyle=ink
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    const size=Math.min(209,730/label.length)
    ctx.font='900 '+size+'px "Microsoft JhengHei",sans-serif'
    ctx.fillText(label,W/2,H/2+8)
  })
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  mat.userData.local=true
  const m=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z)
  if(vertical)m.rotation.x=-Math.PI/2
}

function countertop(root,w) {
  const palette=[wood,0x944128,0xe8b179,0x367c72,0x175554,0x458d7d]
  const fascia=palette[w]
  const edge=w<2?cocoa:w<4?pine:brass
  const board=w<2?0xeeb16e:w===2?0xffecd1:w===3?0xd69659:0xffefdb
  for(const k of [-1,1])for(const j of [-1,1]){
    box(root,edge,k*5.22,-1.12,j*2.55,.72,.52,.69,.12)
    box(root,brass,k*5.22,-1.3,j*2.55,.735,.075,.701,.032)
  }
  box(root,edge,0,-.97,0,11.8,.22,6.22,.105)
  box(root,fascia,0,-.61,0,11.76,.75,6.2,.22)
  for(const k of [-1,1]){
    for(const j of [1.48,4.18]){
      box(root,edge,k*j,-.632,3.095,2.59,.567,.091,.045)
      box(root,fascia,k*j,-.627,3.143,2.49,.491,.077,.037)
      box(root,brass,k*j,-.606,3.21,.53,.104,.103,.047)
    }
    box(root,edge,k*5.67,-.59,3.063,.144,.689,.133,.061)
    box(root,brass,k*5.67,-.55,3.135,.117,.133,.03,.015)
  }
  box(root,edge,0,-.234,0,12.12,.158,6.56,.074)
  box(root,board,0,-.123,0,12.22,.246,6.62,.12)
  if(w===0 || w===1 || w===3){
    const grain=texture(1536,832,(c,W,H)=>{
      let seed=38
      const rand=()=>((seed=seed*16807%2147483647)/2147483647)
      c.fillStyle=w===3?'#eab377':'#f7c58c'
      c.fillRect(0,0,W,H)
      for(let i=0;i<8;i++){
        c.fillStyle='rgba(156,74,21,'+(.045+rand()*.07)+')'
        c.fillRect(0,i*104,W,104)
        c.fillStyle='#cf9158'
        c.fillRect(0,i*104,W,2)
      }
      for(let i=0;i<1100;i++){
        const x=rand()*W,y=rand()*H
        c.beginPath()
        c.moveTo(x,y)
        c.bezierCurveTo(x+107,y-6,x+80,y+4,x+rand()*510,y+rand()*9-4)
        c.lineWidth=1+rand()*2
        c.strokeStyle=i%2?'#99501014':'#ffedbc32'
        c.stroke()
      }
    })
    const mat=new T.MeshStandardMaterial({map:grain,roughness:.78})
    mat.userData.local=true
    mesh(root,new T.PlaneGeometry(11.989,6.39),mat,0,.003,0).rotation.x=-Math.PI/2
  }else if(w===2){
    for(let i=-5;i<=5;i++)box(root,0xdebfa1,i,.004,0,.022,.004,6.33)
    for(let i=-2;i<=2;i++)box(root,0xdebfa1,0,.004,i,11.96,.004,.022)
  }else{
    for(const k of [-1,1]){
      box(root,brass,0,.004,k*3.054,11.62,.007,.032)
      box(root,brass,k*5.8,.004,0,.032,.007,6.138)
      for(let i=0;i<4;i++)box(root,brass,k*(5.23+i*.15),-.58,3.22,.067,.407,.094,.03)
    }
  }
}
function lamp(parent,x,y,z,festive) {
  rod(parent,cocoa,vec(x,y,z),vec(x,y+.68,z),.033)
  const c=festive?0xed4934:0xffcb70
  orb(parent,c,x,y,z,.343,.456,.343)
  for(let i=-3;i<=3;i++)ring(parent,festive?red:0xed9e48,x,y+i*.11,z,.343*Math.sqrt(1-(i*.11/.46)**2),.013)
  for(const k of [-1,1])drum(parent,k>0?cocoa:brass,x,y+k*.45,z,.179,.1)
  drum(parent,red,x,y-.64,z,.047,.256,.074,8)
  orb(parent,brass,x,y-.57,z,.078)
}
function blossom(parent,x,y,z,color,r) {
  for(let i=0;i<5;i++){
    const a=tau*i/5
    orb(parent,color,x+r*.61*Math.sin(a),y+r*.61*Math.cos(a),z,r*.394,r*.394,r*.2)
  }
  orb(parent,brass,x,y,z+.02,r*.24)
}
function festival(parent,w) {
  const height=3.62+(w>0?.28:0)+(w>=3?.22:0)
  const beam=w>=3?pine:wood
  for(const k of [-1,1]){
    box(parent,beam,5.32*k,height/2,-2.77,.239,height,.255,.047)
    box(parent,cocoa,5.32*k,.29,-2.77,.384,.58,.393,.047)
    box(parent,brass,5.32*k,.558,-2.77,.397,.067,.409)
    rod(parent,beam,vec(5.32*k,height-.9,-2.77),vec(4.47*k,height,-2.77),.101)
    lamp(parent,4.79*k,height-.718,-2.31,w>=1)
  }
  box(parent,beam,0,height,-2.66,11.67,.28,.43,.102)
  box(parent,brass,0,height-.156,-2.57,11.36,.077,.304,.034)
  for(const k of [-1,1])box(parent,brass,5.71*k,height,-2.66,.104,.295,.443,.046)
  const curtain=w<2?red:w<4?green:pine
  const size=w===0?1.28:1.44
  for(let i=-2;i<=2;i++){
    const x=i*(size+.045),y=height-.702
    box(parent,curtain,x,y,-2.46,size,1.06,.104,.05)
    box(parent,brass,x,y-.437,-2.401,size-.033,.024,.013)
    if((!w && i===0)||Math.abs(i)===2 || (w>0 && i!==0)){
      blossom(parent,x,y+.038,-2.397,ivory,.254)
      for(const k of [-1,1])orb(parent,brass,x+k*.418,y+.056,-2.397,.037)
    }else{
      drum(parent,ivory,x,y+.034,-2.394,.388,.037,undefined,48).rotation.x=Math.PI/2
      print(parent,['冬','圓','至'][i+1],x,y+.04,-2.365,1.586,.531,'#b53025')
    }
  }
  if(w>=1){
    box(parent,brass,0,height+.122,-2.34,3.63,.896,.247,.096)
    box(parent,w>=4?ivory:cocoa,0,height+.122,-2.219,3.48,.758,.131,.065)
    print(parent,'冬至製圓所',0,height+.12,-2.144,2.96,.876,w>=4?'#15574d':'#ffedb6')
  }
  if(w>=2){
    for(const k of [-1,1]){
      box(parent,ivory,3.56*k,1.37,-2.985,3.31,2.663,.092,.044)
      for(let i=0;i<6;i++)box(parent,beam,(2.06+.61*i)*k,1.396,-2.899,.079,2.623,.075)
      for(let i=0;i<3;i++)box(parent,beam,3.55*k,.46+.92*i,-2.896,3.179,.074,.074)
      box(parent,beam,k*3.61,1.016,-2.666,3.18,.143,.578,.067)
    }
  }
  if(w>=3){
    box(parent,pine,0,height+.22,-2.767,11.95,.251,1.147,.124)
    for(let i=-18;i<=18;i++){
      const tile=drum(parent,i%2?green:jade,i*.316,height+.345,-2.8,.144,1.164)
      tile.rotation.x=1.413
    }
    if(w>=4)for(const k of [-1,1]){
      lamp(parent,3.986*k,height-.608,-2.1,true)
      box(parent,brass,4.04*k,height+.37,-2.23,3.74,.099,.104,.049)
    }
    if(w===5){
      box(parent,ivory,0,height+.53,-2.92,11.92,.171,.83,.079)
      for(const k of [-1,1]){
        orb(parent,brass,k*5.728,height+.69,-2.887,.218)
        blossom(parent,k*1.997,height+.204,-2.052,red,.324)
        for(let j=0;j<7;j++)orb(parent,brass,k*(2.514+j*.397),height+.089,-2.122,.065)
      }
    }
  }
}
function teaSet(parent,w) {
  const c=w>=4?pine:0xe3a05f
  const g=group(parent,3.795,0,-1.478)
  shade(g,0,.014,0,3.43,2.16)
  box(g,c,0,.13,0,2.367,.24,1.345,.107)
  for(let i=0;i<3;i++){
    const x=(i-1)*.728,h=[.754,1.007,.626][i]
    drum(g,ivory,x,.226+h*.5,0,.315,h,.282)
    drum(g,brass,x,.234+h,0,.31,.069)
    drum(g,i===1?red:jade,x,.31+h,0,.33,.118)
    orb(g,brass,x,.398+h,0,.081)
    drum(g,i===1?red:jade,x,.215+h*.5,.303,.13,.024).rotation.x=Math.PI/2
    blossom(g,x,.215+h*.5,.323,ivory,.089)
  }
  const plant=group(parent,5.28,0,-.572)
  shade(plant,0,.01,0,1.17,.975)
  drum(plant,jade,0,.285,0,.323,.569,.217)
  ring(plant,brass,0,.533,0,.324,.036)
  drum(plant,cocoa,0,.565,0,.288,.02)
  for(let i=0;i<10;i++){
    const a=tau*i/10,x=.355*Math.sin(a),z=.355*Math.cos(a)
    const leaf=orb(plant,i%2?green:0x84b568,x,.83,z,.138,.396,.136)
    leaf.quaternion.setFromUnitVectors(vec(0,1,0),vec(x,.29,z).normalize())
  }
  for(let i=0;i<5;i++)orb(plant,red,.173*Math.sin(i*2.4),1+i*.061,.174*Math.cos(i*2.4),.106)
  if(w>=3){
    box(g,green,0,.6,-1.081,1.72,1.12,.51,.09)
    box(g,brass,0,1.07,-1.081,1.8,.06,.56,.029)
    for(let i=0;i<3;i++)drum(g,ivory,i*.492-.54,1.242,-1.081,.196,.347)
    for(let i=0;i<3;i++)drum(g,brass,i*.492-.54,1.427,-1.081,.211,.081)
  }
}

export function buildTable(parent,level) {
  const root=group(parent), detail=group(root)
  countertop(root,level)
  bake(root)
  teaSet(detail,level)
  bake(detail)
  return {root,detail}
}

// A single festival facade and foundation serve the whole workshop.
export function buildHall(scene,level,count,bounds) {
  const {x,z,w,d}=bounds
  const root=group(scene,x,0,z)
  const deck=group(root)
  if(count>1){
    const apron=level>=3?pine:wood
    box(deck,apron,0,-1.83,0,w,.76,d,.36)
    box(deck,brass,0,-1.6,0,w+.025,.09,d+.025,.043)
    box(deck,level>=3?0xc8ddd0:0xffdab1,0,-1.48,0,w-.15,.19,d-.15,.094)
    for(let k of [-1,1]){
      box(deck,brass,0,-1.38,k*(d/2-.37),w-.76,.02,.05)
      box(deck,brass,k*(w/2-.37),-1.38,0,.05,.02,d-.76)
    }
    if(count>3){
      for(const sign of [-1,1]){
        const x=sign*(w/2-2.92)
        box(deck,apron,x,-1.18,4.9,3.8,.41,1.57,.18)
        for(let i=-2;i<=2;i++){
          const px=x+i*.682
          orb(deck,i%2?green:jade,px,-.7,4.9,.63,.5,.6)
          blossom(deck,px,-.45,5.3,i%2?red:ivory,.26)
        }
      }
    }
    bake(deck)
  }
  shade(deck,.33,count>1?-2.23:-1.41,.21,w*1.33,d*1.43,.4)
  const back=group(root,0,0,-z-(count>1?.8:0))
  festival(back,level)
  bake(back)
  if(count>1)back.scale.set(1.24,1.12,1)
  const fades=[]
  if(count>1)deck.traverse(m=>{
    if(!m.isMesh)return
    if(!m.material.userData.local){
      m.material=m.material.clone()
      m.material.userData.local=true
    }
    m.material.transparent=true
    fades.push([m.material,m.material.opacity])
  })
  // The same facade frames the active counter as the rest of the hall recedes.
  function frame(point,blend){
    if(count===1)return
    const [px,pz]=point
    deck.visible=blend<1
    for(const [mat,opacity] of fades)mat.opacity=opacity*(1-blend)
    const close=blend>.5
    const sy=Math.abs(1-2*blend)
    back.position.set(close?px-x:0,sy-1,close?pz-z:-z-.8)
    back.scale.set(close?1:1.24,Math.max(.001,sy)*(close?1:1.12),1)
  }
  return {root,back,frame}
}
