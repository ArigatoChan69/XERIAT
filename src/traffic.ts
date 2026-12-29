import * as T from 'three'
const mat=(color:string)=>new T.MeshLambertMaterial({color})
import {lit,box,cyl,PI,batch,dispose} from './mesh'
import {Frame} from './route'
import type {Drive} from './wasm/xeriat'
function vehicle(i:number){
 const g=new T.Group(),dark=mat('#17212b'),metal=mat(['#a59985','#98291d','#cecbc2','#315378','#f2bd49','#568481'][i%6]),r=lit('#f23824'),w=lit('#fff9d6')
 const bike=i%5===0,truck=i%5===2,bus=i%7===4
 if(bike){
 box(g,metal,0,.53,0,.32,.35,1.68)
 box(g,dark,0,1,.12,.42,.68,.32).rotation.x=-.15
 cyl(g,metal,0,1.52,.02,.17,.312,.17,8)
 box(g,w,0,.86,-.8,.24,.14,.1);box(g,r,0,.73,.82,.141,.107,.07)
 }else{
 const l=truck||bus?9:4.28,x=truck||bus?1.14:.86
 box(g,metal,0,.72,0,2*x,.82,l)
 box(g,dark,0,1.33,.19,2*x-.2,.49,l*.59)
 box(g,metal,0,1.606,.19,2*x-.18,.119,l*.61)
 if(truck||bus){
 box(g,metal,0,1.96,0,2*x,2,l)
 box(g,dark,0,2.15,-4.51,2.11,.93,.06)
 if(truck)box(g,mat('#d1cec2'),0,2.07,.91,2.37,2.9,7.31)
 else box(g,dark,0,2.15,0,2.31,.91,8.7)
 }
 for(const k of [-1,1]){
 box(g,r,k*(x-.234),.866,l/2,.34,.165,.07)
 box(g,w,k*(x-.234),.866,-l/2,.34,.165,.07)
 }
 }
 for(const e of [-1,1])cyl(g,dark,0,.31,e*(bike?.67:truck||bus?3:1.389),.324,bike?.156:truck||bus?2.31:1.78,.324,10).rotation.z=PI/2
 return batch(g)
}
export class Traffic{
 cars:{g:T.Group,s:number,lane:number,v:number,pace:number,cool:number}[]=[]
 constructor(scene:T.Scene,count:number,start:number,scale:number){
 for(let i=0;i<count;i++){
 const g=vehicle(i);scene.add(g)
 const pace=12+(i*11%17)
 this.cars.push({g,s:start+(i*39+(i===0?-14:19))*scale,lane:i%2,v:pace,pace,cool:0})
 }
 }
 clear(){this.cars.forEach(a=>dispose(a.g))}
 update(f:Frame,s:number,drive:Drive,dt:number,wet:number,highway:boolean,active:boolean){
 const {scale,range}=f
 for(const [i,a] of this.cars.entries()){
 const dir=a.lane?-1:1,delta=(a.s-s)/scale
 const lateral=a.lane?(highway?7.53:4):i%5===0?-1.42:0
 if(delta< -120||delta>range+110){
 a.s=s+(dir<0||delta< -120?range-30-i*6:-92+i*2)*scale
 }
 let gap=Infinity
 for(const b of this.cars){const d=(b.s-a.s)*dir/scale;if(b.lane===a.lane&&d>0)gap=Math.min(gap,d)}
 if(active&&!a.lane&&delta<0&&Math.abs(drive.offset-lateral)<1.4)gap=Math.min(gap,-delta)
 const p=f.at(a.s,lateral)
 const target=Math.min(a.pace*(highway?1.25:.86)*(1-.33*wet),Math.sqrt(3.7/(.0001+Math.abs(p.curve))),Math.max(0,(gap-7)/1.38))
 a.v+=Math.max(-6*dt,Math.min(2*dt,target-a.v))
 a.s+=a.v*dir*dt*scale;a.cool-=dt
 a.g.visible=delta> -110&&delta<range-12&&a.s<f.road.route.length
 a.g.position.set(p.x,p.y+.04,p.z);a.g.rotation.set(dir*p.grade,-p.a+(dir<0?PI:0),0,'YXZ')
 if(active&&a.cool<0&&Math.abs(delta)<(i%5===2||i%7===4?6:3.4)&&Math.abs(drive.offset-lateral)<(i%5===0?1.05:1.67)){
 drive.hits++;drive.v*=.18;a.cool=4
 }
 }
 }
}
