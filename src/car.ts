import * as T from 'three'
import {mat,lit,mesh,box,cyl,rod,surface,PI,batch,label} from './mesh'
import specs from './cars.json'
export const paint=['#c63222','#e3e6e5','#274c74','#54555a','#ccb48a']
export function model(id:number,finish:number){
 const data=specs[id], [length,width,h]=data.dimensions,L=length/2,w=width/2,b=data.wheelbase/2,r=data.estimate.radius+.008
 const root=new T.Group(),body=new T.Group(),inside=new T.Group(),wheels:T.Group[]=[]
 root.add(body,inside)
 const enamel=mat(paint[finish],.21,.45),glass=mat('#121e29',.245,.54),black=mat('#10151b',.45),rubber=mat('#121315',.94),chrome=mat('#bbc2cb',.23,.83),seat=mat('#252730'),rim=mat('#353942',.29,.68),head=lit('#f7ffff'),rear=lit('#d21c1c'),blink=[lit('#57220c'),lit('#57220c')],rev=lit('#888888')
 const front=-L+.1,back=L-.08
 // Section loft. Lower sill follows the cut-outs over each tyre.
 const stations=[-L,front,-b-r-.05,-b,-b+r+.05,.05,b-r-.05,b,b+r+.05,back,L]
 for(const p of [-b,b])for(let j=0;j<=16;j++)stations.push(p+(r+.038)*Math.cos(j*PI/16))
 function belt(z:number){return (id?.93:.87)+z*.046-.16*Math.pow(Math.max(0,(-z-b+.1)/(L-b+.1)),2)}
 surface(body,enamel,stations.sort((a,b)=>a-b).map(z=>{
 const u=w*(1-.087*Math.pow(z/L,8)),d=Math.abs(Math.abs(z)-b),base=d<r+.041?r+Math.sqrt(Math.max(0,(r+.041)**2-d*d)):.155,t=belt(z)
 const side=[[u*.94,base,z],[u,Math.max(.34,base),z],[u*.993,t-.105,z],[u*.97,t-.035,z],[u*.88,t+.008,z]]
 return [...side,[0,t+.05,z],...side.slice().reverse().map(([x,y,z])=>[-x,y,z])]
 }))
 box(body,black,0,.245,0,width*.83,.16,length-.16)
 const cab=id?[-1.16,-.42,.96,1.81]:[-1.30,-.38,.6,1.79]
 const sections=cab.map((z,i)=>{const top=i===1||i===2,y=top?h-.035:belt(z)+.025,x=top?w*.74:w*.9;return [[-x,y,z],[0,y+.035,z],[x,y,z]]})
 surface(body,glass,sections);surface(body,enamel,[sections[1],sections[2]].map(row=>row.map(([x,y,z])=>[x,y+.009,z])))
 for(const k of [-1,1]){
 const row=sections.map(s=>s[k<0?0:2])
 const bottom=(z:number)=>[k*w*.924,belt(z)-.018,z]
 surface(body,glass,[row,row.map(p=>bottom(p[2]))])
 for(let j=1;j<4;j++){
 rod(body,enamel,row[j-1],row[j],j===3?.067:.036)
 rod(body,chrome,bottom(cab[j-1]),bottom(cab[j]),.018)
 }
 rod(body,black,bottom(.25),[k*w*.749,h-.033,.25],.052)
 for(const z of [-b+.42,.24,b-.33]){
 rod(body,black,[w*k*.996,.25,z],[w*k,belt(z)-.09,z],.006)
 if(z>0)box(body,chrome,k*w,belt(z)-.15,z-.167,.033,.034,.173)
 }
 box(body,black,k*w*.978,.169,0,.046,.06,2*b-2*r)
 box(body,black,k*w,.955,-.79,.23,.043,.085)
 const mir=mesh(body,new T.SphereGeometry(1,14,8),enamel,k*(w+.094),.99,-.78);mir.scale.set(.129,.071,.102)
 box(body,chrome,k*(w+.097),.994,-.71,.17,.085,.017)
 for(const end of [-1,1]){
 const pivot=new T.Group(),wheel=new T.Group();pivot.add(wheel);root.add(pivot);wheels.push(pivot)
 pivot.position.set(k*data.track[end>0?1:0]/2,r,b*end)
 const tw=id?.185:.235
 const tyre=cyl(wheel,rubber,0,0,0,r,tw,r,32);tyre.rotation.z=PI/2
 for(const [size,m,x] of [[.75,chrome,.502],[.7,black,.51],[.55,rim,.525],[.18,chrome,.57]] as const)cyl(wheel,m,k*tw*x,0,0,r*size,.012,r*size,32).rotation.z=PI/2
 for(let j=0;j<10;j++){let a=j*PI/5;box(wheel,j%2?rim:chrome,k*tw*.55,r*.414*Math.cos(a),r*.414*Math.sin(a),.025,r*.6,.029).rotation.x=a+.18}
 batch(wheel)
 }
 const lamp=k*w*.59
 box(body,black,lamp,belt(-L)-.062,-L-.008,.54,.154,.085).rotation.z=k*.12
 for(let i=0;i<4;i++)box(body,head,lamp+i*k*.075-k*.095,belt(-L)-.057+i*.009,-L-.06,.062,.051,.014)
 rod(body,head,[k*.295,.601,-L-.04],[k*.776,.65,-L-.066],.012)
 box(body,blink[k>0?1:0],k*.70,.636,-L-.056,.069,.026,.021)
 box(body,black,k*.608,.315,-L+.002,.295,.183,.068)
 box(body,chrome,k*.608,.303,-L-.034,.23,.018,.012)
 const t=belt(L)
 const outline=id?[[.37,t-.09],[.70,t-.07],[.725,t+.14],[.69,t+.24]]:[[.32,t-.135],[.691,t-.135],[.755,t+.022],[.51,t+.044]]
 for(let i=1;i<outline.length;i++)rod(body,rear,[k*outline[i-1][0],outline[i-1][1],L+.015],[k*outline[i][0],outline[i][1],L+.015],.039)
 box(body,blink[k>0?1:0],k*.6,t-.056,L+.017,.167,.04,.021)
 box(body,rev,k*.41,t-.056,L+.016,.111,.037,.023)
 box(body,black,k*.622,.355,L,.226,.157,.049)
 box(body,rear,k*.628,.385,L+.03,.16,.022,.018)
 cyl(body,chrome,k*.56,.18,L-.028,.05,.16).rotation.x=PI/2
 box(inside,seat,k*.379,.46,.28,.51,.18,.59)
 box(inside,seat,k*.379,.756,.547,.499,.663,.15).rotation.x=.15
 box(inside,seat,k*.379,1.119,.61,.26,.228,.125)
 }
 for(const e of [-1,1]){
 let z=e*L
 box(body,enamel,0,(belt(z)+.18)/2,z-.05*e,width*.88,belt(z)-.155,.101)
 box(body,black,0,.211,z,width*.85,.105,.022)
 const plate=mesh(body,new T.PlaneGeometry(.462,.109),label(id?'KB  2215':'PD  1705','#fff','#0b0c10',300,70),0,e>0?.64:.416,z+e*.081)
 if(e<0)plate.rotation.y=PI
 }
 box(body,enamel,0,.463,-L+.017,1.57,.47,.105)
 box(body,black,0,.52,-L-.018,.817,.343,.057)
 for(let j=0;j<7;j++)box(body,rim,0,.365+j*.047,-L-.05,.81,.011,.012)
 box(body,chrome,0,.693,-L-.045,.925,.053,.04)
 box(body,black,0,.285,-L-.013,.858,.118,.054)
 box(body,enamel,0,belt(L)+.058,L-.033,1.51,.05,.133)
 if(id)box(body,enamel,0,h-.033,1.02,1.405,.064,.232)
 batch(body)
 box(inside,black,0,.738,-.696,1.666,.346,.482)
 box(inside,chrome,0,.77,-.45,1.58,.021,.023)
 box(inside,black,0,.51,-.065,.26,.39,.64)
 box(inside,rim,0,.733,-.12,.058,.15,.067)
 box(inside,glass,0,.765,-.417,.326,.187,.043)
 for(const k of [-1,1]){
 rod(inside,black,[k*.832,.822,-1.099],[k*.677,h,-.305],.043)
 box(inside,black,k*.802,.66,.035,.098,.456,1.569)
 for(let j=0;j<5;j++)box(inside,rim,k*.665,.794+j*.013,-.446,.162,.007,.025)
 }
 batch(inside)
 const steering=new T.Group();inside.add(steering);steering.position.set(.384,.813,-.277)
 mesh(steering,new T.TorusGeometry(.169,.017,8,40),black)
 box(steering,black,0,0,0,.325,.058,.044);box(steering,rim,0,-.073,0,.045,.159,.027)
 cyl(steering,black,0,0,.025,.068,.05).rotation.x=PI/2
 const shadow=mesh(root,new T.PlaneGeometry(width+.15,length+.09),new T.MeshBasicMaterial({transparent:true,opacity:.57,color:0x080708}),0,.018,0);shadow.rotation.x=-PI/2
 return {root,body,inside,wheels,steering,head,rear,rev,blink}
}
