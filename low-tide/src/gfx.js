// Renderer: one baked 2D light field shared by every surface, the air and the AI; planar wet-floor reflections; HDR post.
import * as T from '../vendor/three.module.js';
import { SCALES, PAINT, hideGLSL } from './creature.js';

export const U = { time: { value: 0 }, holes: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 1, 0)) }, holeN: { value: 0 }, bakeN: { value: null }, dirN: { value: null }, bakeE: { value: null }, dirE: { value: null }, power: { value: 1 }, red: { value: 0 }, seaX: { value: 999 }, seaZ: { value: -999 }, mudX: { value: 20 }, flatOn: { value: 0 }, flatT: { value: null }, tide: { value: 0 }, size: { value: new T.Vector2(1, 1) }, room: { value: [0, 1, 2].map(() => new T.Vector4()) }, mirror: { value: null }, screen: { value: new T.Vector2(1, 1) }, rain: { value: 1 }, gust: { value: 1 }, dusk: { value: 1 }, walls: { value: null }, src: { value: [0, 1, 2, 3].map(() => new T.Vector4()) } };
// How far each moving light reaches before it meets a wall, one row per light, one column per direction. Rows: guard torch, guard torch, flare, Ray's torch.
const COLS = 512, reachMap = new Float32Array(COLS * 4).fill(60); export const wallMap = U.walls.value = new T.DataTexture(reachMap, COLS, 4, T.RedFormat, T.FloatType); wallMap.wrapS = T.RepeatWrapping; wallMap.needsUpdate = true;
export function castWalls(row, x, y, z, yaw, half, far, reach) { U.src.value[row].set(x, z, far, 0); const n = Math.ceil(half / Math.PI * COLS / 2) + 2, c = Math.round(yaw / (Math.PI * 2) * COLS); for (let i = -Math.min(n, COLS / 2); i < Math.min(n, COLS / 2); i++) { const k = ((c + i) % COLS + COLS) % COLS, a = (k + .5) / COLS * Math.PI * 2; reachMap[row * COLS + k] = reach(x, y, z, Math.sin(a), 0, Math.cos(a), far); } wallMap.needsUpdate = true; }
const FIELD = `uniform highp sampler2D walls;uniform vec4 src[4];
float past(int r,vec2 p){vec2 d=p-src[r].xy;float l=length(d),a=atan(d.x,d.y)/6.2831853*512.,s=0.;for(int i=-1;i<2;i++){float w=texelFetch(walls,ivec2(int(mod(floor(a)+float(i),512.)),r),0).r;s+=1.-smoothstep(w+.10,w+.32,l);}return s/3.;}
uniform sampler2D bakeN,dirN,bakeE,dirE;uniform float power,red,time,rain,dusk,seaX,seaZ,mudX,flatOn,tide;uniform sampler2D flatT;uniform vec2 size;uniform vec4 room[3];
float within(vec2 p){float s=0.;for(int i=0;i<3;i++){vec4 q=room[i];s+=step(q.x,p.x)*step(p.x,q.y)*step(q.z,p.y)*step(p.y,q.w);}return min(s,1.);}
vec3 lit(vec2 p,float y,out vec3 L){vec2 uv=p/size;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){L=vec3(0.,1.,0.);return vec3(0.);}float k=mix(.50,power,within(p));vec3 a=texture2D(bakeN,uv).rgb*k,e=texture2D(bakeE,uv).rgb*red;vec4 da=texture2D(dirN,uv),de=texture2D(dirE,uv);
 float wa=dot(a,vec3(1.)),we=dot(e,vec3(1.)),s=wa+we+1e-5;L=(da.xyz*wa+de.xyz*we)/s;float h=(da.w*wa+de.w*we)/s;return (a+e)*(1.-.82*smoothstep(h-.3,h+1.6,y));}`;
const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// The big one: violet-grey, darker along the back, paler below, with old scars.
const REX_PAINT = `{vec3 q=normalize(vRN);float n=n3(vR*5.),f=n3(vR*26.),sc=mix(.62,scale3(vR*HIDE_N),rexFade()),under=smoothstep(-.10,-.70,q.y+n*.25-.12);
vec3 c=mix(vec3(.080,.068,.046),vec3(.122,.094,.062),n)*(.65+.7*f);c=mix(c,vec3(.20,.165,.118),under*.75);c=mix(c,vec3(.022,.019,.014),smoothstep(.25,.95,q.y+(n-.5)*.6)*.78);
 float bar=smoothstep(.5,.75,sin(vR.z*7.+n*3.4+f*1.2))*smoothstep(-.2,.45,q.y)*(1.-under);c=mix(c,vec3(.016,.013,.010),bar*.7);
vec3 k=vR*vec3(9.,3.,5.)+n3(vR*3.)*1.6;float scar=smoothstep(.035,.0,abs(fract(k.x+k.y*.6)-.5))*smoothstep(.66,.74,n3(vR*4.3+9.));c=mix(c,vec3(.36,.19,.17),scar*.7);c*=.42+.66*sc;diffuseColor.rgb=c;}`;
// The island's animals share one paint: dark back, coloured flank, pale belly, broken bars, scars; the face stays darker round the eye.
const TONES = `{vec3 q=normalize(vRN);float n=n3(vR*5.),f=n3(vR*26.),sc=mix(.62,scale3(vR*HIDE_N),rexFade()),under=smoothstep(-.02,-.70,q.y+n*.25-.12);
vec3 c=FLANK*(.62+.75*f)*(.8+.4*n);c=mix(c,BELLY*(.8+.4*f),under*.85);c=mix(c,BACK,smoothstep(.15,.90,q.y+(n-.5)*.7)*.88);
 float bar=smoothstep(.42,.72,sin(vR.z*9.+n*4.2+f*1.4+abs(vR.x)*3.))*smoothstep(-.35,.35,q.y)*(1.-under*.8);c=mix(c,BAR,bar*FORCE);
vec3 k=vR*vec3(9.,3.,5.)+n3(vR*3.)*1.6;float scar=smoothstep(.03,.0,abs(fract(k.x+k.y*.6)-.5))*smoothstep(.68,.76,n3(vR*4.3+9.));c=mix(c,vec3(.30,.17,.15),scar*.6);c*=.42+.66*sc;diffuseColor.rgb=c;}`;
const HEIGHT = {
  rex: 'hideH(vR)*2.77*rexFade()',
  cloth: 'n3(vR*vec3(18.,9.,18.))*.0022+n3(vR*520.)*.00025', skin: 'n3(vR*900.)*.00004+n3(vR*240.)*.00004',
  hide: 'hideH(vR)', hair: 'n3(vR*vec3(420.,70.,420.))*.0009'
};
const GROUND = `
 vec2 gp=vW.xz;float inR=within(gp);float sea=max(smoothstep(-.4,.5,gp.x-seaX+sin(gp.y*.7)*.10),smoothstep(.5,-6.,gp.y-seaZ+sin(gp.x*.21)*3.)),bank=flatOn>.5?texture2D(flatT,(gp+32.)/128.).r*2.-1.:1.;sea=max(sea,flatOn*(1.-inR)*smoothstep(.035,-.045,bank-tide+(n3(vec3(gp*2.6,1.))-.5)*.06));float edge=min(min(gp.x,size.x-gp.x),min(gp.y,size.y-gp.y));float mud=max(1.-smoothstep(mudX-2.,mudX+2.,gp.x+n3(vec3(gp*.6,0.))*4.),1.-smoothstep(3.4,5.6,edge+n3(vec3(gp*.8,3.))*1.6));
 vec3 ca=texture2D(tA,gp*.22).rgb,ct=texture2D(tB,gp*.25).rgb;float big=n3(vec3(gp*.23,3.))*.65+n3(vec3(gp*.9,7.))*.35;
 vec3 outc=ca*mix(vec3(.50,.54,.60),vec3(.50,.42,.31),mud);/* tidal sand: ribbed, darker and shining where the water has just left it */ if(flatOn>.5){float rib=.5+.5*sin(gp.y*5.2+gp.x*1.1+n3(vec3(gp*.7,2.))*7.),wetS=smoothstep(.30,.02,bank-tide);outc=mix(vec3(.145,.118,.082),vec3(.090,.074,.054),rib*.7)*(.72+.5*big);outc=mix(outc,vec3(.034,.034,.030),wetS*.72);}
 float wild=(1.-flatOn)*smoothstep(3.2,-1.5,edge+n3(vec3(gp*.5,5.))*2.)*(1.-sea);outc=mix(outc,vec3(.010,.013,.009),wild*.9);outc=mix(outc,vec3(.010,.024,.030),sea);
 outc*=mix(1.,mix(.10,1.,smoothstep(-7.,2.5,edge)),1.-sea); /* past the fence line the forest floor sinks into black */
 diffuseColor.rgb=mix(outc,ct*vec3(.62,.68,.68)*(.75+.4*big),inR);
 float puddle=mix(max(smoothstep(.43,.60,big)*(1.-mud*.4)*(1.-flatOn*.55),flatOn*smoothstep(.16,.02,bank-tide)*.72),.28+.45*smoothstep(.5,.75,big),inR);puddle=max(puddle,sea)*(1.-wild);`;
export const textures = {};

const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;
export function patch(m, { detail = '', wind = false, ground = false, tone = null, name = '' } = {}) {
  m.customProgramCacheKey = () => detail + wind + ground + name + (m.userData.hole || '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, ground ? { tA: { value: textures.asphalt.map }, tAn: { value: textures.asphalt.normalMap }, tB: { value: textures.tile.map }, tBn: { value: textures.tile.normalMap } } : {});
    s.vertexShader = 'varying vec3 vW,vR,vRN;uniform float time,gust;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
${wind ? 'float wv=uv.y*uv.y;vec3 ip=vec3(0.);\n#ifdef USE_INSTANCING\nip=instanceMatrix[3].xyz;\n#endif\ntransformed.y+=sin(time*2.1*gust+ip.x*1.7+ip.z)*.07*wv;transformed.x+=sin(time*3.3*gust+ip.z*2.3+uv.y*3.)*.08*wv;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;vR=position;vRN=normal;`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vR,vRN;\n' + FIELD + NOISE + (detail === 'hide' || detail === 'rex' ? (detail === 'hide' ? 'uniform float gore;float goreM;\n' : '') + hideGLSL(SCALES, tone ? 2 : detail === 'rex') + (detail === 'rex' ? '\nfloat rexFade(){return 1.-smoothstep(' + (tone ? '1.6,7.' : '3.,10.') + ',length(vViewPosition));}' : '') : '') + (ground ? 'uniform sampler2D tA,tAn,tB,tBn,mirror;uniform vec2 screen;float gWet;vec3 gN;' : ''));
    // Where a big animal came through a wall: a ragged hole, cut out of everything the wall is made of
    if (m.userData.hole) f = f.replace('void main() {', 'uniform vec4 holes[6];uniform float holeN;\nvoid main() {\nif(holeN>.5)for(int i=0;i<6;i++){vec4 h=holes[i];if(h.w<.5)continue;vec2 q=vW.xz-h.xy;if(h.z<0.)q=q.yx;float rn=(n3(vW*3.4)-.5)*.34+(n3(vW*9.)-.5)*.10;if(abs(q.y)<.46&&abs(q.x)<1.45+rn&&vW.y<3.15+rn&&vW.y>.012)discard;}');
    // Foliage right in front of the lens dissolves (screen-door), so a hiding clump hides Ray from guards but never blinds the player.
    if (wind) f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float cd=length(vViewPosition),ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(ig>smoothstep(.7,2.3,cd)*.92+.08)discard;}');
    if (detail === 'wall') f = f.replace('#include <color_fragment>', `#include <color_fragment>
{float vert=1.-abs(vRN.y),ins=within(vW.xz+vRN.xz*.4),g1=n3(vW*vec3(1.3,.8,1.3)),g2=n3(vec3((vW.x+vW.z)*4.6,vW.y*.34,3.));vec3 c=diffuseColor.rgb;
 c=mix(c,c*vec3(.60,.76,.74),ins*vert*(1.-smoothstep(1.118,1.124,vW.y))*(.86+.14*g2));
 float low=smoothstep(.62,.0,vW.y+(g1-.5)*.7),hi=smoothstep(2.3,3.6,vW.y+(g1-.5)*1.2);c*=1.-vert*(.44*low+.20*hi)-vert*.22*smoothstep(.52,.80,g2)*smoothstep(.6,3.,vW.y);c*=mix(1.,.72+.60*g1,.55);diffuseColor.rgb=c;}`);
    if (detail === 'rex') f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + hideGLSL(tone ? TONES.replace('BACK', v3(tone[0])).replace('FLANK', v3(tone[1])).replace('BELLY', v3(tone[2])).replace('BAR', v3(tone[3])).replace('FORCE', tone[4].toFixed(2)) : REX_PAINT, tone ? 2 : true));
    if (detail === 'hide') { s.uniforms.gore = m.userData.gore ??= { value: 0 }; f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + hideGLSL(PAINT, false)).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.14,goreM);'); }
    if (HEIGHT[detail]) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 {float bh=${tone ? 'hideH(vR)*1.35*rexFade()' : HEIGHT[detail]};vec2 dh=vec2(dFdx(bh),dFdy(bh));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`);
    if (ground) f = f.replace('#include <map_fragment>', GROUND + 'gWet=puddle;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.62,.42,inR),.07,gWet);')
      .replace('#include <normal_fragment_maps>', `vec3 na=texture2D(tAn,gp*.22).xyz*2.-1.,nb=texture2D(tBn,gp*.25).xyz*2.-1.;vec2 nn=mix(na.xy*.55,nb.xy*.35,inR)*(1.-gWet*.9);
 {vec2 rp=gp*2.6,ri=floor(rp),rf=fract(rp)-.5;float t=fract(time*1.15+h31(vec3(ri,1.))),r=length(rf-(vec2(h31(vec3(ri,2.)),h31(vec3(ri,4.)))-.5)*.5);float w=sin((r-t*.42)*62.)*exp(-abs(r-t*.42)*26.)*(1.-t);nn+=normalize(rf+.001)*w*.34*(1.-inR)*rain*gWet;}
 nn+=sea*vec2(n3(vec3(gp*1.1,time*.5))-.5+.35*n3(vec3(gp*4.,time*1.3)),n3(vec3(gp.yx*1.3,time*.55+9.))-.5)*.32;
 gN=normalize(vec3(nn.x,1.,nn.y));normal=normalize((viewMatrix*vec4(gN,0.)).xyz);`)
      .replace('#include <opaque_fragment>', `{vec2 suv=gl_FragCoord.xy/screen;suv.y=1.-suv.y;vec3 V=normalize(cameraPosition-vW);float fr=.045+.955*pow(1.-max(dot(gN,V),0.),4.2),sp=mix(.030,.004,gWet);vec2 o=gN.xz*vec2(.16,.20);
 vec3 rf=vec3(0.);for(int i=0;i<7;i++){float k=float(i)-3.;rf+=min(texture2D(mirror,suv+o+vec2(sin(k*2.4)*.35,k)*sp).rgb,vec3(9.));}
 outgoingLight+=rf/7.*fr*mix(.16,1.,gWet);}\n#include <opaque_fragment>`);
    // Torches and flares stop at walls; sun and moon stop at the roof.
    const sub = (s, a, b) => { if (!s.includes(a)) throw new Error('light chunk changed: ' + a); return s.replace(a, b); };
    let lb = T.ShaderChunk.lights_fragment_begin; lb = sub(lb, 'getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight );\n#if UNROLLED_LOOP_INDEX > 0\nif(directLight.visible)directLight.color*=past(UNROLLED_LOOP_INDEX-1,vW.xz);\n#endif\n'); lb = sub(lb, 'getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight );\n#if UNROLLED_LOOP_INDEX == 0\nif(directLight.visible)directLight.color*=past(2,vW.xz);\n#endif\n'); lb = sub(lb, 'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=roofed;');
    f = f.replace('#include <lights_fragment_begin>', 'float roofed=1.-within(vW.xz+normalize((vec4(normal,0.)*viewMatrix).xyz).xz*.22)*step(vW.y,3.5);\n' + lb);
    f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 {vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz),V=normalize(cameraPosition-vW),L;vec3 a=lit(vW.xz+wn.xz*.34,vW.y,L);float nl=clamp(dot(wn,L),0.,1.),g=mix(160.,5.,material.roughness);
 reflectedLight.indirectDiffuse+=a*material.diffuseColor*(.30+1.15*nl);reflectedLight.directSpecular+=a*material.specularColor*pow(max(dot(wn,normalize(L+V+1e-4)),0.),g)*(.5+g*.07);
 reflectedLight.indirectDiffuse+=material.diffuseColor*mix(vec3(.030,.042,.060),vec3(.060,.044,.056),dusk)*(1.-within(vW.xz))*(.6+.4*wn.y);
 float rim=pow(1.-max(dot(wn,V),0.),3.);reflectedLight.indirectDiffuse+=${detail && detail !== 'wall' ? '(a*.16+vec3(.020,.029,.040))' : 'vec3(0.)'}*rim;
 reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(.038,.053,.062)*within(vW.xz)*(.65+.35*wn.y);${detail === 'skin' ? 'float wr=clamp((dot(wn,L)+.45)/1.45,0.,1.);reflectedLight.indirectDiffuse+=a*material.diffuseColor*vec3(.62,.16,.09)*max(0.,wr-nl);' : ''}}`);
    s.fragmentShader = f;
  };
  return m;
}

const QUAD = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (frag, uniforms) => new T.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 v;\n' + frag, uniforms, depthTest: false, depthWrite: false });
export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.outputColorSpace = T.LinearSRGBColorSpace; r.info.autoReset = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(58, 1, .06, 130); this.mcam = new T.PerspectiveCamera(); this.hidden = []; this.q = 1; this.level = 'auto'; this.fps = 60;
    const hdr = o => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, ...o });
    this.main = hdr({ samples: 4, depthTexture: new T.DepthTexture(4, 4) }); this.refl = hdr(); this.air = hdr(); this.bloom = [0, 1, 2, 3, 4].map(() => hdr({ depthBuffer: false }));
    this.quadScene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.quadScene.add(this.quad); this.ortho = new T.Camera();
    const torch = this.torch = { p: { value: new T.Vector3() }, d: { value: new T.Vector3(0, 0, 1) }, k: { value: 0 }, row: { value: 0 } };
    this.mAir = pass(`uniform sampler2D dep;uniform mat4 ip,cw;uniform vec3 eye,tp,td;uniform float tk,near,far;uniform int trow;uniform vec2 px;${FIELD}${NOISE}
vec3 vp(vec2 u){vec4 p=ip*vec4(vec3(u,texture2D(dep,u).x)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 P=vp(v),wp=(cw*vec4(P,1.)).xyz,rd=wp-eye;float len=min(length(rd),34.),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));rd=normalize(rd);vec3 s=vec3(0.);float ds=len/14.;
 for(int i=0;i<14;i++){vec3 p=eye+rd*(float(i)+j)*ds;vec3 L;float ins=within(p.xz),den=mix(.034,.017,ins)*(.55+.9*n3(p*vec3(.5,1.1,.5)+vec3(time*.22,0.,time*.1)))*exp(-max(p.y,0.)*.16);
  s+=lit(p.xz,p.y,L)*den*ds*.40;s+=mix(vec3(.0035,.0065,.0115),vec3(.0185,.0125,.0150),dusk)*den*ds*(1.-ins);vec3 q=p-tp;float l=length(q),cn=tk*smoothstep(.91,.975,dot(q/l,td));if(cn>0.)s+=vec3(1.,.94,.82)*cn*past(trow,p.xz)/(1.+l*l*.11)*den*ds*1.5;}
 vec3 nx=normalize(cross(dFdx(P),dFdy(P)));float ao=0.,R=.42/max(.6,-P.z);for(int i=0;i<9;i++){float a=(float(i)+j)*2.4,rr=R*sqrt((float(i)+.5)/9.);vec3 Q=vp(v+vec2(cos(a),sin(a)*px.x/px.y)*rr*.8)-P;float d=length(Q);ao+=max(0.,dot(nx,Q)/(d+.001)-.12)*smoothstep(.75,.1,d);}
 gl_FragColor=vec4(s,clamp(1.-ao/9.*2.5,0.,1.));}`, { ...U, dep: { value: this.main.depthTexture }, ip: { value: new T.Matrix4() }, cw: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, tp: torch.p, td: torch.d, tk: torch.k, trow: torch.row, near: { value: .06 }, far: { value: 130 }, px: { value: new T.Vector2() } });
    this.mDown = pass('uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=min(texture2D(t,v+vec2(x,y)*px).rgb,vec3(24.))*(x==0?2.:1.)*(y==0?2.:1.);c/=16.;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-.85)/(l+.001);}gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
    this.mUp = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(c/16.,1.);}', { t: { value: null }, px: { value: new T.Vector2() } });
    this.mUp.blending = T.AdditiveBlending; this.mUp.transparent = true;
    this.look = { hurt: { value: 0 }, fear: { value: 0 }, fade: { value: 1 }, expo: { value: 1.25 }, blur: { value: 0 } };
    this.mOut = pass(`uniform sampler2D t,air,glow;uniform vec2 px;uniform float time,hurt,fear,fade,expo,blur;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=v-.5;float e=dot(c,c);vec2 ab=c*e*(.006+.02*fear);vec3 s=vec3(texture2D(t,v+ab).r,texture2D(t,v).g,texture2D(t,v-ab).b);if(blur>.01){float bw=blur*(.0011+.013*e);vec3 q=s*1.5;for(int i=0;i<10;i++){float an=float(i)*2.4,rr=sqrt((float(i)+.5)/10.);q+=min(texture2D(t,v+vec2(cos(an),sin(an)*1.7)*bw*rr).rgb,vec3(12.));}s=q/11.5;}vec4 a=vec4(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++)a+=texture2D(air,v+(vec2(x,y)-1.5)*px);a/=16.;
 s=s*mix(.28,1.,a.a)+a.rgb+texture2D(glow,v).rgb*.105;s*=expo;s=aces(s);float l=dot(s,vec3(.299,.587,.114));s=mix(vec3(l),s,1.10-.35*hurt);s=mix(s,s*s*(3.-2.*s),.28);s+=vec3(-.004,.002,.010)*(1.-l);
 s*=1.-e*(1.05+fear*.8);s=mix(s,vec3(.30,.012,.008)*(.3+l),hurt*smoothstep(.08,.5,e));s=pow(max(s,0.),vec3(1./2.2));s+=(h(v*917.)-.5)*.028;gl_FragColor=vec4(s*fade,1.);}`, { t: { value: this.main.texture }, air: { value: this.air.texture }, glow: { value: this.bloom[0].texture }, px: { value: new T.Vector2() }, time: U.time, ...this.look });
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, cap = { low: .75, medium: 1, high: 1.5, auto: 1 }[this.level], p = Math.min(devicePixelRatio, cap) * this.q;
    this.r.setPixelRatio(p); this.r.setSize(w, h, false); const W = Math.round(w * p), H = Math.round(h * p); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.main.setSize(W, H); const k = this.level === 'high' ? .5 : .4, n = this.level === 'high' ? 4 : 2; if (this.main.samples !== n) { this.main.samples = n; this.main.dispose(); } this.refl.setSize(W * k | 0, H * k | 0); this.air.setSize(W * k | 0, H * k | 0); this.bloom.forEach((b, i) => b.setSize(Math.max(2, W >> i + 1), Math.max(2, H >> i + 1)));
    U.screen.value.set(W, H); this.mOut.uniforms.px.value.set(1 / (W * k), 1 / (H * k)); this.mAir.uniforms.px.value.set(W, H);
  }
  // Compile every shader and upload every mesh while the loading line is still up, so nothing stutters on first sight.
  async warm() { const { r, scene, cam } = this, undo = []; scene.traverse(o => { undo.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; if (o.isLight && o.shadow) o.shadow.needsUpdate = true; }); try { await r.compileAsync(scene, cam); this.render(); } finally { for (const [o, v, f] of undo) { o.visible = v; o.frustumCulled = f; } } }
  blit(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.quadScene, this.ortho); }
  adapt(dt) {
    this.fps = this.fps * .97 + .03 / Math.max(dt, .001); if (this.level !== 'auto') return; this.slow = this.fps < 50 ? (this.slow || 0) + dt : 0;
    if (this.slow > 1.2 && this.q > .55) { this.q -= .12; this.slow = 0; this.fps = 60; this.resize(); }
  }
  render() {
    const { r, cam, mcam, scene } = this; r.info.reset(); cam.updateMatrixWorld();
    r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true;
    mcam.copy(cam); mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); mcam.quaternion.set(-cam.quaternion.x, cam.quaternion.y, -cam.quaternion.z, cam.quaternion.w); mcam.updateMatrixWorld();
    const away = (this.actors || []).filter(o => o.visible && Math.hypot(o.position.x - cam.position.x, o.position.z - cam.position.z) > 15); // too far for a puddle to show
    for (const o of [...this.hidden, ...away]) o.visible = false; r.setRenderTarget(this.refl); r.clear(); r.render(scene, mcam); for (const o of [...this.hidden, ...away]) o.visible = true;
    U.mirror.value = this.refl.texture; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    const a = this.mAir.uniforms; a.ip.value.copy(cam.projectionMatrixInverse); a.cw.value.copy(cam.matrixWorld); a.eye.value.copy(cam.position); this.blit(this.mAir, this.air);
    r.autoClear = false; let src = this.main;
    this.bloom.forEach((b, i) => { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.blit(this.mDown, b); src = b; });
    for (let i = 4; i > 0; i--) { const u = this.mUp.uniforms, b = this.bloom[i]; u.t.value = b.texture; u.px.value.set(1 / b.width, 1 / b.height); this.blit(this.mUp, this.bloom[i - 1]); }
    this.blit(this.mOut, null); r.autoClear = true;
  }
}
