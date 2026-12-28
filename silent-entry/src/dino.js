// The raptor and the big one. The look is made in lab/bake.mjs, the previews in lab/. Loads the sculpted skin, paints the hide, and moves the whole body from a handful of wishes.
// Nothing here is played back. Feet are planted in the world and stay there, the body is carried over them, the head holds still while the neck works, the tail trails.
import * as T from '../vendor/three.module.js';
import { patch } from './gfx.js';
import { envelope } from './creature.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const NOISE=`vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 cells(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),o=h33(i+g)*.72+.14,r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h31(i+g+7.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
`;
// Scales: pebbles between bigger plates, finer on the face and hands, stretched along the body
const HIDE=(rex)=>`float hideId,hideEdge;float hide(vec3 p,float far){if(far<.01){hideId=.5;hideEdge=.8;return 0.;}float N=${rex?'112.':'250.'},hd=smoothstep(${rex?'.98,1.12':'.62,.74'},p.z)*step(${rex?'1.2':'1.4'},p.y);float wq=n3(p*22.);vec3 q=p*vec3(1.,1.05,.86)+.010*vec3(wq,1.-wq,wq*.6);vec3 c=cells(q*N);float e=smoothstep(.0,.42,c.y-c.x);hideId=c.z;hideEdge=e;float dome=e*(1.-c.x*c.x*.55);float w=n3(p*vec3(40.,40.,90.))*.5+n3(p*vec3(150.,150.,210.))*.28;return (dome*(.65+.5*c.z)*.00088*(1.-hd*.3)+w*.0022)*${rex?'1.':'.60'}*far;}
`;
export async function loadDino(kind,size=1){
  const raw=await(await fetch(new URL('../models/dino-'+kind+'.bin',import.meta.url))).arrayBuffer(),n=new DataView(raw).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n))),B=4+n,rex=meta.rex;
  const geo=q=>{const g=new T.BufferGeometry(),A=(C,[o,l])=>new C(raw,B+o,l),P=Float32Array.from(A(Int16Array,q.p),v=>v*4/32767),c=Float32Array.from(A(Uint8Array,q.c),v=>(v/255)**2);g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(A(Int8Array,q.n)),3,true));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(A(Uint8Array,q.si)),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(A(Uint8Array,q.sw)),4,true));g.setIndex(new T.BufferAttribute(A(Uint32Array,q.i),1));return g;};
  const J=meta.joints,list=J.map(([name,p,q])=>{const b=new T.Bone(),o=p<0?[0,0,0]:J[p][2];b.name=name;b.position.set(q[0]-o[0],q[1]-o[1],q[2]-o[2]);b.userData.rest=b.position.clone();return b;}),root=new T.Group(),body=new T.Group();
  J.forEach(([,p],i)=>p>=0&&list[p].add(list[i]));body.add(list[0]);root.add(body);root.updateMatrixWorld(true);const sk=new T.Skeleton(list);body.scale.setScalar(size);
  const un={breath:{value:0},throat:{value:0},skinK:{value:1},wet:{value:0},blood:{value:0}};
  const skin=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.62}),{detail:'beast'}),base=skin.onBeforeCompile;skin.userData.gore=un.blood;
  skin.customProgramCacheKey=()=>'dino'+kind+size;skin.onBeforeCompile=s=>{base(s);Object.assign(s.uniforms,un);s.vertexShader='uniform float breath,throat;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vR=position;{float r=smoothstep(${rex?'-.45,-.05':'-.36,-.05'},position.z)*smoothstep(${rex?'.62,.30':'.42,.16'},position.z)*smoothstep(${rex?'1.56,1.25':'1.46,1.25'},position.y)*step(${rex?'.66':'.84'},position.y);transformed+=normal*r*breath*${rex?'.020':'.013'};float t=smoothstep(${rex?'.58,.76':'.36,.48'},position.z)*smoothstep(${rex?'1.10,.96':'.74,.64'},position.z)*smoothstep(${rex?'1.42,1.20':'1.50,1.34'},position.y);transformed+=normal*t*throat*${rex?'.020':'.011'};}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float wet,blood;\n').replace('void main() {',NOISE+HIDE(rex)+'void main() {').replace('#include <color_fragment>',`#include <color_fragment>
float hFar=1.-smoothstep(${rex?'6.,15.':'5.,13.'},length(vViewPosition)),hH=hide(vR,hFar);{float t=n3(vR*9.),e=mix(1.,.66+.40*hideEdge,hFar)*mix(1.,.86+.28*hideId,hFar);diffuseColor.rgb*=e*(.84+.32*t);diffuseColor.rgb=diffuseColor.rgb*${rex?'.92':'.62'}/(1.+diffuseColor.rgb*${rex?'.35':'1.9'});float mz=smoothstep(${rex?'1.02,1.40':'.80,1.02'},vR.z)*smoothstep(${rex?'1.66,1.52':'1.75,1.68'},vR.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.008,.006)*(.5+.6*n3(vR*30.)),mz*blood*smoothstep(.35,.6,n3(vR*14.)+mz*.25));}`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;{float redm=smoothstep(.02,.10,diffuseColor.r-diffuseColor.g*2.2);roughnessFactor=mix(mix(.74,.50,hideEdge*hFar),.22,max(redm,wet*.8));}`)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float bh=hH*${size.toFixed(3)};vec2 dh=vec2(dFdx(bh),dFdy(bh));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`);};
  const hard=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.32})),eye=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.12,emissive:rex?0x2a2412:0xc77a10,emissiveIntensity:rex?1:1.7})),mesh={};{const b0=eye.onBeforeCompile;eye.customProgramCacheKey=()=>'dinoeye';eye.onBeforeCompile=q=>{b0(q);q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=smoothstep(.05,.75,vColor.r);');};} // the slit stays black // eyes that catch any light and shine back out of the dark
  for(const [k,m] of [['skin',skin],['hard',hard],['eye',eye]]){const q=mesh[k]=new T.SkinnedMesh(geo(meta[k]),m);q.castShadow=k!=='eye';q.receiveShadow=true;q.frustumCulled=false;body.add(q);q.bind(sk,new T.Matrix4());}
  const rest=Object.fromEntries(J.map(([n,,q])=>[n,V(...q)])),b=Object.fromEntries(list.map(o=>[o.name,o]));
  return {kind,rex,size,scale:size,dino:true,voice:null,step:false,mouth:0,root,body,b,rest,mesh,meshes:mesh,un,G:Object.fromEntries(J.map(([n])=>[n,{q:new T.Quaternion(),p:V()}])),par:Object.fromEntries(J.map(([n,p])=>[n,p<0?null:J[p][0]])),st:null};
}
// ------------------------------------------------------------------ motion
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),qa=new T.Quaternion(),qb=new T.Quaternion(),ma=new T.Matrix4();
const eul=(p,y,r,q=new T.Quaternion())=>q.setFromEuler(new T.Euler(p,y,r,'YXZ'));
const basis=(d,side,q)=>{const y=d.clone().normalize(),x=side.clone().addScaledVector(y,-side.dot(y)).normalize(),z=V().crossVectors(x,y);return q.setFromRotationMatrix(ma.makeBasis(x,y,z));};
// a spring that can overshoot a little: f how fast (Hz), z how damped
const spring=(o,to,f,z,dt)=>{const w=f*6.2832,n=Math.max(1,Math.ceil(dt*w/.5)),h=dt/n;for(let i=0;i<n;i++){o.v+=((to-o.x)*w*w-2*z*w*o.v)*h;o.x+=o.v*h;}return o.x;};
export function poseDino(m,s,dt,time){
  const R=m.rest,K=m.rex,S=m.size,root=m.root;dt=Math.min(dt,.05);if(dt<=0)dt=1e-4;
  let st=m.st;if(!st){st=m.st={ph:.1,sp:{},leg:[{},{}],tail:Array.from({length:6},()=>({y:0,v:0,p:0,w:0})),yaw0:root.rotation.y,pos0:root.position.clone(),acc:{x:0,v:0},vz:0};}
  const sp=(k,to,f=2.2,z=.9)=>spring(st.sp[k]??={x:to,v:0},to,f,z,dt),yaw=root.rotation.y,turn=clamp(wrap(yaw-st.yaw0)/dt,-6,6);st.yaw0=yaw;
  if(st.pos0.distanceTo(root.position)>2.5*S||s.reset){st.leg=[{},{}];}st.pos0.copy(root.position);
  const v=Math.max(0,s.speed||0)/S*1,sv=sp('v',v,2.6,1),acc=sp('acc',clamp((v-sv)*1.2,-1,1),2,.9),tr=sp('turn',turn,1.6,.85),fast=smooth(K?1.6:2.4,K?3.6:6,sv),move=smooth(.05,.45,sv);
  const low=sp('low',s.low||0,1.6,.95),gape=sp('gape',s.gape||0,s.snap?9:4.5,.72),rear=sp('rear',s.rear||0,1.5,.8),duck=sp('duck',s.duck||0,1.5,.88),sniff=sp('sniff',s.sniff||0,1.3,.95),look=sp('look',s.look||0,1.5,.85),tilt=sp('tilt',s.tilt||0,2,.8),coil=sp('coil',s.coil||0,3,.9),shake=sp('shake',s.shake||0,2.5,.9),lookUp=sp('lookUp',s.lookUp||0,1.4,.85),roar=sp('roar',s.roar||0,1.9,.72),yawB=sp('swingB',s.swing||0,1.6,.8),reach=sp('reach',s.reach||0,2.6,.75),leap=s.leap||0,lp=s.lp||0;
  // ---- the clock of the legs. Longer strides first, quicker ones only after
  const L=(K?1.62:1.72)*Math.pow(Math.max(sv,.12),K?.46:.47),T1=clamp(L/Math.max(sv,.05),.42,2.6),D=lerp(.64,K?.37:.27,fast),ph0=st.ph;const go=sv>.06;if(go&&!st.go){/* first step: the leg that is further back goes first */const z=i=>st.leg[i].w?root.worldToLocal(st.leg[i].w.clone()).z:i;st.ph=z(0)<z(1)?D-.02:(D-.02+.5)%1;for(const g of st.leg)if(g.sw>=0||g.idle!=null){const i=st.leg.indexOf(g);st.ph=(D+(1-D)*Math.max(0,g.sw)-i*.5+1)%1;g.idle=null;}}st.go=go;st.ph=(st.ph+dt/T1*(go?1:0))%1;const ph=st.ph;
  st.warm=s.reset?0:(st.warm||0)+1;const inv=root.matrixWorld;root.updateMatrixWorld();const toW=(p)=>root.localToWorld(p.clone().multiplyScalar(S)),toL=p=>root.worldToLocal(p.clone()).multiplyScalar(1/S);
  const mean=ph*2*Math.PI,feet=[];
  const lift0=leap>0;
  for(let i=0;i<2;i++){
    const n=i?'R':'L',sg=i?-1:1,g=st.leg[i],home=V(R['to'+n].x*(1-fast*.42-(sv>.3?.10:0)),0,R['to'+n].z+.10+(K?.05:.07)*(1-move)*(i?-1.2:1.0)+low*.10-fast*(K?.08:.13));
    if(!g.w){g.w=toW(home);g.w.y=root.position.y;g.y=yaw;g.sw=-1;g.th=0;}
    const f=(ph+i*.5)%1,moving=sv>.06;let sw=-1;
    if(moving){if(f>D)sw=(f-D)/(1-D);if(sw<0&&g.sw>=0){/* touch down */g.idle=null;st.hit=(st.hit||0)+1;st.hitV=1;}if(sw>=0&&g.sw<0){g.from=g.w.clone();g.y0=g.y;}}
    else{/* standing: a foot that ended up in a bad place takes its own step */const h=toW(home);if(g.sw>=0&&g.idle==null)g.idle=g.sw;if(g.idle==null&&st.leg[1-i].idle==null&&st.leg[1-i].sw<0&&(Math.hypot(h.x-g.w.x,h.z-g.w.z)>.17*S||Math.abs(wrap(yaw-g.y))>.38)){g.idle=0;g.from=g.w.clone();g.y0=g.y;}if(g.idle!=null){g.idle+=dt/(K?.62:.36);if(g.idle>=1){g.idle=null;st.hitV=.5;}else sw=g.idle;}}
    if(sw>=0){const rem=moving?(1-sw)*(1-D)*T1:0,dst=home.clone();dst.z+=moving?sv*(rem+T1*D*.5)*.98:0;const w=toW(dst);w.y=root.position.y;const e=sw*sw*(3-2*sw),e2=lerp(e,Math.pow(sw,1.0),.25);g.from??=g.w.clone();g.w.lerpVectors(g.from,w,e2);let H=(K?.17:.20)+fast*(K?.20:.24)+Math.min(.1,sv*.05);H*=(1-.5*clamp(low))*(1-.75*clamp(coil));g.w.y=root.position.y+Math.sin(Math.pow(sw,.80)*Math.PI)*H*S;g.y=(g.y0??yaw)+wrap(yaw+sg*(K?.10:.05)-(g.y0??yaw))*e;}
    else g.w.y=root.position.y;
    g.sw=sw;const p=toL(g.w);p.y=Math.max(0,p.y);
    // how the foot rolls: flat, heel up, off the toes, folded, reaching
    const u=moving?(sw<0?f/D:0):.4;let th=sw<0?lerp(-.10,lerp(.50,.62,fast),Math.pow(u,2.6))*(moving?1:0):sw<.45?lerp(lerp(.50,.62,fast),-.62,smooth(0,.45,sw)):lerp(-.62,-.16,smooth(.45,.95,sw));const cu=sw<0?-(th>0?th*.0:0):Math.sin(Math.pow(sw,.7)*Math.PI)*(K?.95:1.05)-smooth(.70,.95,sw)*(1-smooth(.95,1,sw))*.30;
    feet.push({p,th,cu,sw,yaw:wrap(g.y-yaw),u});
  }
  // ---- the body over the feet
  const w2=(q,o=0)=>Math.sin((ph*2+q)*Math.PI*2),w1=q=>Math.sin((ph+q)*Math.PI*2),mid=D*.5; // leg 0 stands on its middle at ph=mid
  const bobW=Math.cos((ph-mid)*Math.PI*4),bob=lerp(bobW*(K?.032:.030),-bobW*(K?.045:.066),fast)*move,side=Math.cos((ph-mid)*Math.PI*2),sway=side*(K?.075:.045)*(1-fast*.55)*move;
  if(st.hitV>.01){st.hit1=st.hit1||{x:0,v:0};st.hit1.v-=st.hitV*(K?.55:.30)*(.35+move*.65)*(.6+fast);st.hitV=0;}const thud=spring(st.hit1??={x:0,v:0},0,K?2.8:3.8,.42,dt);
  const br=time*(K?.62:.9)*Math.PI*2*(1+fast*1.6)*(1-.0),breath=Math.sin(br)*(.7+fast*.6)+Math.sin(br*2)*.12;m.un.breath.value=breath;m.un.throat.value=(s.growl||0)*(Math.sin(time*46)*.3+.35)+gape*.4;
  const air=leap>0?Math.sin(clamp(lp)*Math.PI)*leap:0,idle=1-move,shift=Math.sin(time*.43)*.6+Math.sin(time*.29+1.3)*.4;
  const pel=V(sway+idle*shift*(K?.030:.018)-tr*.012,R.pelvis.y-.035-move*.02-fast*(K?.075:.095)-low*(K?.26:.34)-roar*.07-coil*.24-reach*.05+bob+thud+breath*.0025,R.pelvis.z+idle*Math.sin(time*.37)*.012-coil*.10+reach*.16);
  const pitch=duck*(K?.50:.42)+low*.06-rear*(K?.24:.34)+acc*.10+fast*(K?.035:.02)+(-w2(-mid*2+.12)*(K?.026+fast*.020:.034+fast*.075)*move)-roar*.03+thud*.45+coil*.12+sp('lpt',leap?lerp(K?-.34:-.95,K?.38:.22,smooth(.05,.95,lp))*(s.steep??1):0,3.0,.8)+reach*.10;
  const roll=-side*(K?.062:.055)*(1-fast*.4)*move-clamp(tr*sv*.045,-.24,.24)-idle*shift*.014,pyaw=Math.sin((ph-mid)*Math.PI*2+.5)*(K?-.110:-.105)*(1-fast*.2)*move+yawB*.22;
  const joint=/^(th|sh|me|to)[LR]$/,most=22*dt; // no leg joint turns faster than a living one can: whatever the mind asks, nothing snaps
  const set=(n,q)=>{if(joint.test(n)&&st.warm>3){const o=m.b[n].quaternion,an=o.angleTo(q);if(an>most)q=q.clone().slerp(o,1-most/an);}const p=m.par[n],G=m.G[n],P=p?m.G[p]:null;if(!P){G.q.copy(q);m.b[n].quaternion.copy(q);m.b[n].position.copy(pel);G.p.copy(pel);}else{m.b[n].quaternion.copy(q);G.q.multiplyQuaternions(P.q,q);G.p.copy(m.b[n].userData.rest).applyQuaternion(P.q).add(P.p);}},world=(n,Q)=>{const P=m.G[m.par[n]];set(n,qa.copy(P.q).invert().multiply(Q).clone());};
  // feet too far for the legs: the hips come down to them, softly
  set('pelvis',eul(pitch,pyaw,roll));
  const ll=['L','R'].map(n=>[R['th'+n].distanceTo(R['sh'+n]),R['sh'+n].distanceTo(R['me'+n])]);
  const ankle=(i,th)=>{const n=i?'R':'L',f=feet[i],r=V().subVectors(R['me'+n],R['to'+n]),b0=f.p.clone();b0.y+=R['to'+n].y;return b0.add(r.applyAxisAngle(X,th).applyAxisAngle(Y,f.yaw));};
  let drop=0;for(let i=0;i<2;i++)if(feet[i].sw<0){const n=i?'R':'L',h=R['th'+n].clone().sub(R.pelvis).applyQuaternion(m.G.pelvis.q).add(pel),a=ankle(i,Math.max(feet[i].th,.35)),mx=(ll[i][0]+ll[i][1])*.985,dx=Math.hypot(a.x-h.x,a.z-h.z),yy=Math.sqrt(Math.max(.01,mx*mx-dx*dx));drop=Math.max(drop,h.y-a.y-yy);}
  pel.y-=sp('drop',clamp(drop,0,.3),5,1);set('pelvis',eul(pitch,pyaw,roll));
  // back
  const bend=clamp(tr*.10,-.26,.26);set('spine',eul(-pitch*.10+duck*.05+Math.sin(br-.4)*.004,-pyaw*.75+bend*.5,-roll*.5));set('chest',eul(-pitch*.12+duck*.10-rear*.10+Math.sin(br)*.007,-pyaw*.9+bend*.6,-roll*.6+0));
  // ---- neck and head: the head is held where it wants to be, the neck takes up everything the body does
  const roarT=time*(K?9:13),sh=shake*(Math.sin(roarT)*.6+Math.sin(roarT*1.73+1)*.4),swing=Math.sin(time*(K?.9:1.4))*sniff,lag=sp('hy',clamp(tr*.16,-.5,.5)+look+swing*.42,K?1.3:2.0,.8),nod=(K?.030:.035)*Math.sin((ph*2-mid*2)*Math.PI*2+.9)*move*(1-fast*.4);
  const up=(K?-.02:.10)+rear*.30-roar*.34+lookUp*.35-duck*(K?.42:.62)-sniff*(K?.40:.62)-low*(K?.12:.42)-fast*(K?.16:.42)-reach*.42-idle*Math.sin(time*.51)*.02,np=-up+nod-pitch*(1-duck*.8-rear*.5)*.55;
  set('neck1',eul(np*.45,lag*.22,0));set('neck2',eul(np*.36,lag*.26,sh*.05));set('neck3',eul(np*.20,lag*.24,sh*.08));
  const hp=(K?.10:.10)-roar*.40+duck*(K?.55:.75)+sniff*(K?.42:.62)-rear*(K?.38:.45)-lookUp*.22+reach*.22-fast*.02+Math.sin(time*.83)*.015*idle+nod*.35+(s.nod||0),hy=lag*1.12+sh*(K?.10:.12)+Math.sin(time*.61+.7)*.03*idle,hr=tilt*.35+sh*(K?.16:.18)+roll*.25;
  world('head',eul(hp,hy,hr));
  m.un.wet.value=0;const pant=(fast*.35+idle*.04)*(.5+.5*Math.sin(br*1.0+.6));set('jaw',eul(clamp(gape*(K?.62:.70)+roar*.54+pant*.12+.015,0,1.12),0,0));
  // ---- legs
  for(let i=0;i<2;i++){
    const n=i?'R':'L',sg=i?-1:1,f=feet[i],P=m.G.pelvis,h=R['th'+n].clone().sub(R.pelvis).applyQuaternion(P.q).add(P.p),[A,B]=ll[i];let a;
    if(air>0){const tuck=lerp(-.1,1,smooth(.05,.5,lp)*smooth(1.0,.75,lp));f.p.set(R['to'+n].x*.9,pel.y-lerp(1.18,.78,tuck),pel.z+lerp(-.25,.55,smooth(.2,.9,lp)));f.cu=.4;f.th=lerp(.5,-.5,lp);const g=st.leg[i];g.w=toW(V(f.p.x,0,f.p.z+sv*.10));g.w.y=root.position.y-(s.y||0);g.y=yaw;g.sw=-1;g.idle=null;st.go=false;}
    // whatever just changed (a step cut short, a leap, a landing), the leg flows into it instead of jumping
    const g=st.leg[i],md=air>0?2:f.sw<0?0:1;if(g.md!==undefined&&g.md!==md&&g.vp){g.of=g.vp.clone().sub(toW(f.p)).multiplyScalar(1/S).applyAxisAngle(Y,-yaw);if(md===0&&g.of.length()<.03)g.of=null;}g.md=md;if(g.of){g.of.multiplyScalar(Math.exp(-dt*13));f.p.add(g.of);if(g.of.length()<.002)g.of=null;}g.vp=toW(f.p);
    const rt=1-Math.exp(-dt*(16+fast*14));f.th=g.vth=(g.vth??f.th)+(f.th-(g.vth??f.th))*rt;f.cu=g.vcu=(g.vcu??f.cu)+(f.cu-(g.vcu??f.cu))*rt;
    let th=f.th;a=ankle(i,th);if(air<=0){const hi=a.y-(h.y-.46*(A+B));if(hi>0){f.p.y=Math.max(-.02,f.p.y-hi);a=ankle(i,th);}}const mx=(A+B)*.965;if(a.distanceTo(h)>mx){const D2=q=>ankle(i,q).distanceToSquared(h);let l1=th,h1=1.6;for(let k=0;k<16;k++){const x=l1+(h1-l1)/3,y=h1-(h1-l1)/3;if(D2(x)<D2(y))h1=y;else l1=x;}let lo=th,hi=(l1+h1)/2;for(let k=0;k<12;k++){const q=(lo+hi)/2;if(ankle(i,q).distanceTo(h)>mx)lo=q;else hi=q;}th=hi;a=ankle(i,th);const ov=a.distanceTo(h)-mx;if(ov>0){/* past its reach: the toe leaves the ground */f.p.addScaledVector(V().subVectors(h,a).normalize(),ov);a=ankle(i,th);}}
    const d=V().subVectors(a,h),dl=clamp(d.length(),(A+B)*.40,(A+B)*.985);d.normalize();const sd=V(1,0,-sg*(K?.24:.16)-Math.sin(f.yaw)*.4).normalize().applyQuaternion(P.q);sd.addScaledVector(d,-sd.dot(d)).normalize();const pole=V().crossVectors(d,sd).normalize(); // the knee is a hinge across the body, so it can never flip
    const c=(A*A+dl*dl-B*B)/(2*A*dl),kn=h.clone().addScaledVector(d,A*c).addScaledVector(pole,A*Math.sqrt(Math.max(0,1-c*c))),an=h.clone().addScaledVector(d,dl);
    const seg=(bone,r0,r1,dir)=>{const rs=basis(V().subVectors(R[r1+n],R[r0+n]),X,new T.Quaternion()),nw=basis(dir,sd,new T.Quaternion());world(bone+n,nw.multiply(rs.invert()).clone());};
    seg('th','th','sh',V().subVectors(kn,h));seg('sh','sh','me',V().subVectors(an,kn));
    const ball=f.p.clone();ball.y+=R['to'+n].y;seg('me','me','to',V().subVectors(ball,an));world('to'+n,eul(f.cu,f.yaw,0));
  }
  // ---- arms: carried, never still
  const arm=Math.sin(time*1.3)*.05+bobW*.06*move;for(let i=0;i<2;i++){const n=i?'R':'L',sg=i?-1:1,o=reach*(K?.3:1.1)+(leap?.9*Math.sin(lp*3.14):0);set('ua'+n,eul((K?.10:.25)+arm+fast*.25-o*.9+sg*w1(-mid)*.10*move,-sg*(.04+o*.10),sg*(.05+o*.15)));set('fa'+n,eul((K?-.15:-.45)-arm*1.4-fast*.25+o*.55,0,0));set('ha'+n,eul(.25+Math.sin(time*1.9+i)*.10+fast*.2-o*.5,0,0));}
  // ---- tail: every joint chases the one in front of it, in the world, so a turn runs down it like a wave
  let py=yaw+pyaw*.5,pp=0;const waveA=(K?.085:.115)*move*(1-fast*.25)+(K?.045:.090)*idle,rate=move>.3?null:time*.55*6.28*.35;
  const base=pitch*.72+duck*(K?.02:.05)-low*.03;
  for(let i=0;i<6;i++){const t=st.tail[i],phz=rate===null?(ph-mid)*Math.PI*2-i*.62:rate-i*.7,to=py+Math.sin(phz)*waveA*(.6+i*.16)-pyaw*(i?0:.6),f=(K?1.55:2.1)-i*.10;
    if(t.y===0&&t.v===0)t.y=py;let e=wrap(to-t.y);const w=f*6.2832;t.v+=(e*w*w-2*.62*w*t.v)*dt;t.y+=t.v*dt;let rel=wrap(t.y-py);const mx=.42;if(Math.abs(rel)>mx){rel=clamp(rel,-mx,mx);t.y=py+rel;t.v*=.5;}
    const tp=(i===0?-base*.85+(K?-.02:-.03):0)+(K?[0,.012,.012,.010,.006,0]:[-.0,.0,-.012,-.02,-.02,-.02])[i]+thud*(.25+i*.10)+Math.sin((ph*2-i*.13)*Math.PI*2)*(K?.020:.022+.030*fast)*move*(1+i*.25)+Math.sin(time*.9-i*.7)*(K?.018:.034)*idle;const g=.5*w;t.w+=((tp-t.p)*w*w-2*.6*w*t.w)*dt;t.p+=t.w*dt;
    set('tail'+(i+1),eul(t.p+(i===0?0:0),rel,i===0?-roll*.6:0));py=t.y;}
  m.stat={ph,T1,D,feet};root.updateMatrixWorld(true);
}

// ------------------------------------------------------------------ what the minds ask for, in the words of this body
// The minds speak of speed, low, coil, leap, lp, sniff, rear, tilt, duck, tuck and land. Ground covered is measured, not believed: a foot never slides, even when a wall holds the animal back.
const WET=-.9;
export function poseBeast(m,s,dt,time){
  if(dt<=0)return;const p=m.root.position,yaw=m.root.rotation.y,q=m.live??={x:p.x,z:p.z,v:0,hop:0,land:0,show:0};
  const far=Math.hypot(p.x-q.x,p.z-q.z)>3||m.st===null,go=far?0:((p.x-q.x)*Math.sin(yaw)+(p.z-q.z)*Math.cos(yaw))/dt;q.x=p.x;q.z=p.z;q.v=lerp(q.v,clamp(go,0,14),1-Math.exp(-dt*(far?60:12)));if(far)q.v=0;
  const swim=m.rex&&p.y<WET,L=s.leap||0,jump=!m.rex&&L>.6&&(s.lp??.55)<.995;
  if(s.tuck&&!jump)q.hop=Math.min(.9,(q.hop||.12)+dt*2.2);else q.hop=0; // over a sill: one gathered bound
  let gape=clamp(s.gape||0),roar=0,shake=0,growl=0;const V=m.voice;
  if(V){V.t+=dt;const at=(V.t+.03)*V.rate/V.e.step,i=Math.floor(at),a=V.e.a,e=lerp(a[i]??0,a[i+1]??0,at-i);V.open=lerp(V.open||0,Math.min(1,e*1.15),1-Math.exp(-dt*(e>(V.open||0)?34:15)));const show=V.display?smooth(0,.22,V.t)*smooth(V.len,V.len-.35,V.t):0;gape=Math.max(V.display?.03:gape*.6,V.open*V.wide);growl=V.open;if(!jump&&!swim)roar=show*(q.v>3?.35:.85);shake=show*.7*V.open;if(V.t>V.len)m.voice=null;}
  m.mouth=gape;const land=s.land||0;if(land>.2&&!q.land&&m.st)m.st.hitV=1;q.land=land>.2?1:0;const sn=s.sniff||0,air=jump||q.hop>0;
  poseDino(m,{speed:swim?2:q.v,low:clamp((s.low||0)*.8+(s.duck||0)*(m.rex?.2:.5)+land*.6),gape,roar,shake,growl,look:clamp(s.look||0,-1.2,1.2)*(sn>.5?.4:1),rear:Math.min(1.3,s.rear||0),tilt:(s.tilt||0)*2.4,coil:Math.min(1.15,s.coil||0),
    duck:sn*(m.rex?.78:.74),sniff:sn*.22,reach:jump?.8*smooth(.35,.85,s.lp):!m.rex&&L>.1&&L<=.6?L*1.2:0,leap:air||swim?1:0,lp:jump?clamp(s.lp??.55,.03,.99):swim?.5+.12*Math.sin(time*2.2):q.hop,steep:jump?.42:swim?0:.25,y:air?p.y:0,swing:swim?.25*Math.sin(time*2.2):0},dt,time);
  const n=m.st.hit||0;m.step=n!==(q.n??n)&&q.v>.12&&!air&&!swim;q.n=n;
}
