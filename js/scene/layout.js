// The V1 counter measures 12.22 × 6.62. These are fixed world positions.
const dx=13.65, dz=9.8
export const anchors=[[0,0],[dx,0],[-dx,0],[-dx/2,dz],[dx/2,dz]]
export const accents=[0,0xc73e33,0x746f70,0xc88740,0x679452,0x986abb]
export function bounds(count) {
  const x=anchors.slice(0,count).map(p=>p[0]), z=count>3?dz:0
  const min=Math.min(...x),max=Math.max(...x)
  return {x:(min+max)/2,z:z/2,w:max-min+14.2,d:z+8.9}
}
