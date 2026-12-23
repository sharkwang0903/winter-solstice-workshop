// One monotonic session clock for rAF, timers, focus changes and input.
// The persisted game time is the only baseline when a new document loads.
export class GameClock {
  constructor(game,now=()=>performance.now()){
    this.game=game
    this.now=now
    this.reset()
  }
  reset(){
    this.last=this.now()
    this.debt=0
    this.paused=false
    this.quiet=false
  }
  sync(hidden=false,flush=false){
    if(this.paused)return true
    const stamp=Math.max(this.last,this.now())
    this.debt+=stamp-this.last
    this.last=stamp
    this.quiet=hidden || this.debt>400
    // Yield between chunks of long suspensions. On pagehide, finish before saving.
    const start=this.now()
    while(this.debt>=1){
      const step=Math.min(30000,Math.floor(this.debt))
      this.game.advance(step)
      this.debt-=step
      if(!flush && this.now()-start>12)break
    }
    this.quiet=false
    return this.debt<1
  }
  pause(){
    this.sync(false,true)
    this.paused=true
  }
  resume(){
    if(this.paused)this.last=this.now()
    this.paused=false
  }
}
