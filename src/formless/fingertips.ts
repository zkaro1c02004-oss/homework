import {clamp,type Landmark} from './gestures';
export type Point=[number,number];
export type FlowImpulse={from:Point;to:Point;radius:number;velocity:Point;dt:number};
export type LiquidState={time:number;revision:number;impulses:FlowImpulse[]};
export type FingerPose='extended'|'folded'|'uncertain';
export const BRIDGE_MS=1100;
export const RELEASE_MS=140;
export function fingerPose(points:Landmark[],videoAspect=1):FingerPose{
 const vector=(a:number,b:number)=>[(points[b].x-points[a].x)*videoAspect,points[b].y-points[a].y,(points[b].z-points[a].z)*videoAspect];
 const a=vector(5,6),b=vector(6,8),full=vector(5,8),len=(v:number[])=>Math.hypot(...v);
 const cosine=a.reduce((sum,x,i)=>sum+x*b[i],0)/Math.max(len(a)*len(b),1e-7),reach=len(full)/Math.max(len(a),1e-5);
 if(cosine>.45&&reach>1.65)return 'extended';
 if((cosine<-.12&&reach<1.50)||(cosine<.35&&reach<1.15))return 'folded';
 return 'uncertain';
}
export function handRange(points:Landmark[],videoAspect=1):'near'|'good'|'far'{
 const dist=(a:number,b:number)=>Math.hypot((points[a].x-points[b].x)*videoAspect,points[a].y-points[b].y);
 const size=Math.max(dist(5,17),dist(0,9)*.9);
 return size<.095?'far':size>.34?'near':'good';
}
export type DetectedHand={points:Landmark[];label:string};
export class HandSlots{
 private slots:{anchor:Point;seen:number;label:string}[]=[];
 reset(){this.slots=[];}
 assign(hands:DetectedHand[],now:number):number[]{
  if(!hands.length)return [];
  const cost=(hand:DetectedHand,slot:number)=>{
   const memory=this.slots[slot];if(!memory||now-memory.seen>BRIDGE_MS)return .50+slot*.001;
   const palm=hand.points[9];return Math.hypot(palm.x-memory.anchor[0],palm.y-memory.anchor[1])+(hand.label===memory.label?0:.025);
  };
  const chosen=hands.length<2?[cost(hands[0],0)<=cost(hands[0],1)?0:1]:cost(hands[0],0)+cost(hands[1],1)<=cost(hands[0],1)+cost(hands[1],0)?[0,1]:[1,0];
  hands.forEach((hand,i)=>{const palm=hand.points[9];this.slots[chosen[i]]={anchor:[palm.x,palm.y],seen:now,label:hand.label};});return chosen;
 }
}
export class FingertipSource{
 emitting=false;lastSeen=-Infinity;
 private candidate:FingerPose='uncertain';private candidateAt=0;private candidateCount=0;
 private point:Point|null=null;private output:Point|null=null;private observedAt=0;private drawnAt=0;
 private velocity:Point=[0,0];private pointer=false;
 reset(){this.emitting=false;this.candidate='uncertain';this.candidateCount=0;this.point=null;this.output=null;this.lastSeen=-Infinity;this.velocity=[0,0];this.drawnAt=0;}
 expire(now:number){if(now-this.lastSeen>BRIDGE_MS){this.reset();return true;}return false;}
 update(position:Point,pose:FingerPose|boolean,now:number,_radius:number,immediate=false,capturedAt=now){
  if(!immediate)this.expire(now);
  this.pointer=immediate;this.lastSeen=now;
  const state:FingerPose=typeof pose==='boolean'?(pose?'extended':'folded'):pose,wasEmitting=this.emitting;
  if(immediate)this.emitting=state==='extended';
  else{
   if(state!==this.candidate){this.candidate=state;this.candidateAt=now;this.candidateCount=1;}else this.candidateCount++;
   if(state==='extended'&&this.candidateCount>=2&&now-this.candidateAt>=40)this.emitting=true;
   if(state==='folded'&&this.candidateCount>=2&&now-this.candidateAt>=RELEASE_MS)this.emitting=false;
  }
  const sampleTime=Math.min(now,capturedAt),dt=Math.max(.001,(sampleTime-this.observedAt)/1000);
  let target:Point=[clamp(position[0],0,1),clamp(position[1],0,1)];
  if(this.point&&sampleTime>this.observedAt){
   const speed=Math.hypot(target[0]-this.point[0],target[1]-this.point[1])/dt;
   const alpha=1-Math.exp(-dt/(.018/(1+speed*10)));
   target=[this.point[0]+(target[0]-this.point[0])*alpha,this.point[1]+(target[1]-this.point[1])*alpha];
   const vx=clamp((target[0]-this.point[0])/dt,-1.4,1.4),vy=clamp((target[1]-this.point[1])/dt,-1.4,1.4);
   this.velocity=[this.velocity[0]*.25+vx*.75,this.velocity[1]*.25+vy*.75];
  }
  if(!wasEmitting||!this.emitting){this.output=null;this.drawnAt=0;if(!this.emitting)this.velocity=[0,0];}
  this.point=target;this.observedAt=sampleTime;
  // Receiving a tracking result only changes the target. It never paints the
  // complete distance between observations into the fluid in a single frame.
  return {position:target,emitting:this.emitting};
 }
 advance(now:number,radius:number,aspect=1){
  if(!this.point)return null;
  const dt=this.drawnAt?clamp((now-this.drawnAt)/1000,.001,1/30):1/60;this.drawnAt=now;
  const from:Point=this.output?[...this.output]:[...this.point];
  let target:Point=[...this.point];
  if(this.emitting&&!this.pointer&&this.output){
   const lead=clamp((now-this.observedAt)/1000,0,.08);
   const dx=this.velocity[0]*lead,dy=this.velocity[1]*lead;
   const scale=Math.min(1,.04/Math.max(Math.hypot(dx*aspect,dy),1e-6));
   target=[clamp(target[0]+dx*scale,0,1),clamp(target[1]+dy*scale,0,1)];
  }
  const dx=target[0]-from[0],dy=target[1]-from[1],distance=Math.hypot(dx*aspect,dy);
  const motion=Math.hypot(this.velocity[0]*aspect,this.velocity[1]);
  const speed=Math.min(3.6,Math.max(.45,motion*1.35+distance*7));
  const maxStep=Math.min(speed*dt,radius*.65);
  const alpha=Math.min(1-Math.exp(-dt/.012),maxStep/Math.max(distance,1e-6));
  const to:Point=this.output?[from[0]+dx*alpha,from[1]+dy*alpha]:[...this.point];
  this.output=[...to];
  const fresh=this.pointer||now-this.lastSeen<=260;
  const velocity:Point=[clamp((to[0]-from[0])/dt,-1.4,1.4),clamp((to[1]-from[1])/dt,-1.4,1.4)];
  const impulse:FlowImpulse|null=this.emitting&&fresh?{from,to:[...to],radius:radius*(.9+Math.min(Math.hypot(...velocity),1.5)*.14),velocity,dt}:null;
  return {position:to,emitting:this.emitting,impulse};
 }
}
