// 原創五聲音階樂句。分開的總線避免調整音樂時影響操作提示。
const melody=[76,79,81,0,79,76,74,0,72,74,76,0,69,0,67,0,
  72,76,79,0,81,84,81,0,79,76,74,72,74,0,0,0]
const bass=[48,55,53,52,48,53,55,50]
const notes={
  manual:[82],water:[61,68],sale:[83,88],upgrade:[72,76,79],
  workshop:[67,72,76,79,84],win:[60,67,72,76,79,81,84,88,91]
}
export class Audio {
  last={}
  voices=0
  constructor(options){this.options=options}
  unlock(){
    try{
      if(!this.ctx){
        const ctx=this.ctx=new AudioContext()
        for(const k of ['music','sound']){
          this[k]=ctx.createGain()
          this[k].connect(ctx.destination)
        }
        this.mix()
        this.beat=0
        this.next=ctx.currentTime
        this.interval=setInterval(()=>this.playMusic(),105)
      }
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
    }catch{ /* 允許不支援 Web Audio 的瀏覽器繼續經營。 */ }
  }
  mix(){
    for(const k of ['music','sound']){
      if(!this[k])continue
      const gain=this[k].gain
      const level=this.options[k+'Muted']?0:this.options[k]/100
      gain.cancelScheduledValues(this.ctx.currentTime)
      // An idle bus may have no rendering connections to advance a scheduled ramp.
      if(!level || !this.voices)gain.value=level
      else gain.setTargetAtTime(level,this.ctx.currentTime,.02)
    }
  }
  tone(bus,midi,when,length,volume,shape='sine',bend=1){
    if(this.voices>=24 || !this[bus] || !this.options[bus] || this.options[bus+'Muted'])return
    const ctx=this.ctx, osc=ctx.createOscillator(), amp=ctx.createGain()
    const hz=440*2**((midi-69)/12)
    osc.type=shape
    osc.frequency.setValueAtTime(hz,when)
    osc.frequency.exponentialRampToValueAtTime(hz*bend,when+length)
    amp.gain.setValueAtTime(.0001,when)
    amp.gain.exponentialRampToValueAtTime(volume,when+.012)
    amp.gain.exponentialRampToValueAtTime(.0001,when+length)
    osc.connect(amp).connect(this[bus])
    this.voices++
    osc.onended=()=>{this.voices--;osc.disconnect();amp.disconnect()}
    osc.start(when)
    osc.stop(when+length+.01)
  }
  playMusic(){
    if(this.ctx.state!=='running'||document.hidden)return
    const now=this.ctx.currentTime
    if(this.next<now)this.next=now
    if(this.next>now+.2)return
    const m=melody[this.beat]
    if(m){
      this.tone('music',m,this.next,1.34,.095)
      this.tone('music',m+12,this.next,.51,.023)
    }
    if(this.beat%4===0){
      const low=bass[this.beat/4]
      this.tone('music',low,this.next,2.47,.123)
      this.tone('music',low+7,this.next+.48,1.63,.07)
    }
    this.next+=.44
    this.beat=(this.beat+1)%melody.length
  }
  effect(key) {
    if(!this.ctx || !notes[key] || document.hidden)return
    const t=this.ctx.currentTime
    const soft=['water','manual','sale'].includes(key)
    if(soft && (t-this.last[key]<(key==='manual'?.13:.32)||t<this.quietUntil ||this.voices>13))return
    if(!soft)this.quietUntil=t+.51
    this.last[key]=t
    notes[key].forEach((n,i)=>{
      if(key==='manual')this.tone('sound',n,t,.061,.065,'triangle',.54)
      else if(key==='water')this.tone('sound',n,t+i*.074,.121,.071,'sine',1.57)
      else this.tone('sound',n,t+i*(soft?.061:.138),soft?.29:.785,soft?.047:.103)
    })
  }
  visibility(){
    if(!this.ctx)return
    if(document.hidden)this.ctx.suspend().catch(()=>{})
    else this.unlock()
  }
}
