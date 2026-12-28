// Geometri gedung Ozon. Murni data: tidak memakai three.js, jadi bisa diuji dan dihitung cahayanya lewat node (lihat tools/).
// Sumbu: x ke kanan, y ke atas, z ke depan gedung (jalan). Dinding membaca pintu dari ruang.js.
var OZON=(()=>{
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},rr=(a,b)=>a+rnd()*(b-a);
const boxes=[],mesh={},inst={},spots=[];
let OX=0,OY=0,OZ=0,kaku=0;
// semua angka di bawah memakai ukuran lama; wx/wz memindahkannya ke gedung yang sudah diperluas (lihat ruang.js). tegar(): benda ditaruh langsung dengan koordinat baru
const wx=v=>kaku?v:WX(v),wz=v=>kaku?v:WZ(v),tegar=(X,Z,f)=>{const a=OX,b=OZ;kaku=1;OX=X;OZ=Z;f();kaku=0;OX=a;OZ=b};
// deret titik yang jaraknya tetap rata sesudah diperluas
const deret=(a,b,s,z)=>{const O=z?OZ:OX,W=z?wz:wx,I=kaku?v=>v:z?IZ:IX,A=W(a+O),B=W(b+O),n=Math.max(1,Math.round((B-A)/s));return [...Array(n)].map((_,i)=>i?I(A+(B-A)*i/n)-O:a)};
const M=m=>mesh[m]||(mesh[m]={pos:[],nor:[],uv:[],idx:[]});
const CELL=.8;
// permukaan datar dibagi petak kecil supaya cahaya per titik halus. o=asal, a/b=vektor sisi, n=normal
function face(m,o,a,b,n,uv){{const p=[o[0]+OX,o[1]+OY,o[2]+OZ],q=[wx(p[0]),p[1],wz(p[2])],v=c=>[wx(p[0]+c[0])-q[0],c[1],wz(p[2]+c[2])-q[2]];a=v(a);b=v(b);o=q}const g=M(m),la=Math.hypot(...a),lb=Math.hypot(...b);if(la<.001||lb<.001)return;
 const na=Math.max(1,Math.ceil(la/CELL)),nb=Math.max(1,Math.ceil(lb/CELL)),s=g.pos.length/3;
 for(let j=0;j<=nb;j++)for(let i=0;i<=na;i++){const u=i/na,v=j/nb,p=[0,1,2].map(k=>o[k]+a[k]*u+b[k]*v);g.pos.push(...p);g.nor.push(...n);
  if(uv==='satu')g.uv.push(u,v);else if(Math.abs(n[1])>.5)g.uv.push(p[0],p[2]);else if(Math.abs(n[0])>.5)g.uv.push(p[2],p[1]);else g.uv.push(p[0],p[1])}
 const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],flip=c[0]*n[0]+c[1]*n[1]+c[2]*n[2]<0;
 for(let j=0;j<nb;j++)for(let i=0;i<na;i++){const p=s+j*(na+1)+i,q=p+1,r=p+na+1,t=r+1;flip?g.idx.push(p,r,q,q,r,t):g.idx.push(p,q,r,q,t,r)}}
// kotak. m = satu bahan, atau {d,xn,xp,zn,zp,yn,yp}. f: s padat, o menghalangi cahaya
function box(x0,y0,z0,x1,y1,z1,m,f='so'){const k=typeof m==='string'?{d:m}:m,q=s=>s in k?k[s]:k.d,X=x1-x0,Y=y1-y0,Z=z1-z0;if(X<=0||Y<=0||Z<=0)return;
 q('xn')&&face(q('xn'),[x0,y0,z0],[0,0,Z],[0,Y,0],[-1,0,0]);q('xp')&&face(q('xp'),[x1,y0,z0],[0,0,Z],[0,Y,0],[1,0,0]);
 q('zn')&&face(q('zn'),[x0,y0,z0],[X,0,0],[0,Y,0],[0,0,-1]);q('zp')&&face(q('zp'),[x0,y0,z1],[X,0,0],[0,Y,0],[0,0,1]);
 q('yn')&&face(q('yn'),[x0,y0,z0],[X,0,0],[0,0,Z],[0,-1,0]);q('yp')&&face(q('yp'),[x0,y1,z0],[X,0,0],[0,0,Z],[0,1,0]);
 if(f)boxes.push({a:[wx(x0+OX),y0+OY,wz(z0+OZ)],b:[wx(x1+OX),y1+OY,wz(z1+OZ)],s:f.includes('s'),o:f.includes('o')})}
const solid=(x0,y0,z0,x1,y1,z1,f='s')=>boxes.push({a:[wx(x0+OX),y0+OY,wz(z0+OZ)],b:[wx(x1+OX),y1+OY,wz(z1+OZ)],s:f.includes('s'),o:f.includes('o')});
const solid0=(x0,y0,z0,x1,y1,z1,f)=>boxes.push({a:[x0+OX,y0+OY,z0+OZ],b:[x1+OX,y1+OY,z1+OZ],s:f.includes('s'),o:f.includes('o')});
// tabung tegak; r1 jari-jari atas
function cyl(x,z,r,y0,y1,m,o={}){x=wx(x+OX)-OX;z=wz(z+OZ)-OZ;const g=M(m),n=o.n||20,r1=o.r1??r,rows=Math.max(1,Math.ceil((y1-y0)/CELL)),a0=o.a0||0,a1=o.a1??Math.PI*2,s=g.pos.length/3,sg=o.in?-1:1;
 for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,R=r+(r1-r)*j/rows,y=y0+(y1-y0)*j/rows;g.pos.push(x+Math.cos(a)*R,y,z+Math.sin(a)*R);g.nor.push(Math.cos(a)*sg,0,Math.sin(a)*sg);g.uv.push(a*r,y)}
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const p=s+j*(n+1)+i,q=p+1,t=p+n+1;o.in?g.idx.push(p,q,t,q,t+1,t):g.idx.push(p,t,q,q,t,t+1)}
 if(o.cap!==0)for(const [y,ny,R] of [[y1,1,r1],[y0,-1,r]]){const c=g.pos.length/3;g.pos.push(x,y,z);g.nor.push(0,ny,0);g.uv.push(x,z);for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;g.pos.push(x+Math.cos(a)*R,y,z+Math.sin(a)*R);g.nor.push(0,ny,0);g.uv.push(x+Math.cos(a)*R,z+Math.sin(a)*R)}
  for(let i=1;i<=n;i++)ny>0?g.idx.push(c,c+i+1,c+i):g.idx.push(c,c+i,c+i+1)}
 for(let i=s*3;i<g.pos.length;i+=3){g.pos[i]+=OX;g.pos[i+1]+=OY;g.pos[i+2]+=OZ}
 if(o.f!==''){const f=o.f||'so',k=r*.92,h=r*.38;if(r<.5)solid0(x-r*.8,y0,z-r*.8,x+r*.8,y1,z+r*.8,f);else{solid0(x-k,y0,z-h,x+k,y1,z+h,f);solid0(x-h,y0,z-k,x+h,y1,z+k,f);solid0(x-k*.75,y0,z-k*.75,x+k*.75,y1,z+k*.75,f)}}}
// dinding pada lantai l. ax 'z' = sejajar x pada z=p. mn/mp = bahan sisi negatif/positif
function wall(l,ax,p,a,b,mn,mp,o={}){const L=typeof l==='object'?l:LANTAI[l],y0=o.y0??L.y,y1=o.y1??L.atas??(l<3?LANTAI[l+1].y-.3:L.y+2.7),t=(o.t||.2)/2,rim=o.rim||'kusam';
 const B=(s,e,c,d)=>{if(e-s<.001||d-c<.001)return;ax==='z'?box(s,c,p-t,e,d,p+t,{d:rim,zn:mn,zp:mp}):box(p-t,c,s,p+t,d,e,{d:rim,xn:mn,xp:mp})};
 const D=(L.pintu0||L.pintu).filter(d=>d[0]===ax&&Math.abs(d[1]-p)<.16&&d[3]>a&&d[2]<b).sort((u,v)=>u[2]-v[2]);let c=a;
 for(const d of D){const h=L.y+(d[4]||2.2),s=L.y+(d[5]||0);B(c,d[2],y0,y1);if(d[5])B(d[2],d[3],y0,s);B(d[2],d[3],h,y1);c=d[3];
  if(o.kusen!==0){const m=o.kusen||'kayu',k=t+.04,T=(s0,e0,c0,d0)=>ax==='z'?box(s0,c0,p-k,e0,d0,p+k,m,''):box(p-k,c0,s0,p+k,d0,e0,m,'');T(d[2]-.09,d[2]+.02,s,h+.09);T(d[3]-.02,d[3]+.09,s,h+.09);T(d[2],d[3],h-.02,h+.09);if(d[5])T(d[2]-.09,d[3]+.09,s-.09,s+.03)}}
 B(c,b,y0,y1)}
// pelat lantai dengan lubang [x0,z0,x1,z1]
function slab(x0,z0,x1,z1,y0,y1,m,holes=[]){const xs=[...new Set([x0,x1,...holes.flatMap(h=>[h[0],h[2]])])].filter(v=>v>=x0&&v<=x1).sort((a,b)=>a-b),zs=[...new Set([z0,z1,...holes.flatMap(h=>[h[1],h[3]])])].filter(v=>v>=z0&&v<=z1).sort((a,b)=>a-b);
 for(let j=0;j<zs.length-1;j++){let s=null;for(let i=0;i<xs.length;i++){const cx=(xs[i]+(xs[i+1]??xs[i]))/2,cz=(zs[j]+zs[j+1])/2,open=i===xs.length-1||holes.some(h=>cx>h[0]&&cx<h[2]&&cz>h[1]&&cz<h[3]);if(!open&&s===null)s=xs[i];if(open&&s!==null){box(s,y0,zs[j],xs[i],y1,zs[j+1],m);s=null}}}}
// tangga lurus sepanjang x; naik ke arah dir
function stairs(x0,x1,z0,z1,y0,y1,dir,m){const n=Math.round((y1-y0)/.2),d=(x1-x0)/n,h=(y1-y0)/n;for(let i=0;i<n-0;i++){const y=y0+h*(i+1),a=dir>0?x0+d*i:x1-d*(i+1);box(a,Math.max(y0,y-.55),z0,a+d,Math.min(y,y1),z1,{d:m,yn:'hitam'},i===n-1?'s':'so')}}
// pagar pendek yang sudah roboh sebagian: tinggi paling banyak 0,6 m, jadi bisa dilompati
const rail=(x0,z0,x1,z1,y,m='hitam',top='oranye')=>{const v=x0===x1,t=.07,T=v?deret(z0,z1,.8,1):deret(x0,x1,.8),n=T.length;for(let i=0;i<n;i++){const a=T[i],b=T[i+1]??(v?z1:x1),h=rnd()<.24?rr(.08,.26):rr(.42,.52);v?box(x0-t,y,a,x0+t,y+h,b,m):box(a,y,z0-t,b,y+h,z0+t,m);if(h>.4)v?box(x0-.11,y+h,a,x0+.11,y+h+.08,b,top):box(a,y+h,z0-.11,b,y+h+.08,z0+.11,top);else for(let k=0;k<3;k++)put('puing',v?x0+rr(-.5,.5):rr(a,b),y+.05,v?rr(a,b):z0+rr(-.5,.5),[rr(.1,.26),rr(.08,.16),rr(.1,.24)],[rr(0,3),rr(0,6),0],pick(C.puing))}};
// benda lepas (tanpa tabrakan), digambar berulang
function put(k,x,y,z,s,r,c){(inst[k]||(inst[k]=[])).push({p:[wx(x+OX),y+OY,wz(z+OZ)],s,r,c})}
const C={papan:[0x5d4a38,0x75604a,0x43352a,0x7a5740],puing:[0x8d857a,0x6f675c,0xa69a88,0x54483d],asbes:[0xa9aaa6,0x8f918d,0xc2c1ba],busa:[0xc7a23f,0xa98530,0xd8bd62],kertas:[0xd8d0bd,0xb9ab8c],kaca:[0x9fb8b4]};
const pick=a=>a[rnd()*a.length|0];
function scatter(x0,z0,x1,z1,y,n,kinds,skip=[]){const X0=wx(x0+OX),X1=wx(x1+OX),Z0=wz(z0+OZ),Z1=wz(z1+OZ);n=Math.round(n*(X1-X0)*(Z1-Z0)/((x1-x0)*(z1-z0))*.85);for(let i=0;i<n;i++){const x=(kaku?v=>v:IX)(rr(X0,X1))-OX,z=(kaku?v=>v:IZ)(rr(Z0,Z1))-OZ;if(skip.some(h=>x>h[0]-.2&&x<h[2]+.2&&z>h[1]-.2&&z<h[3]+.2))continue;const k=pick(kinds),c=pick(C[k]);
 if(k==='papan')put(k,x,y+rr(.02,.06),z,[rr(.5,1.9),.03,rr(.07,.2)],[rr(-.05,.05),rr(0,6.3),rr(-.04,.04)],c);else if(k==='puing'){const s=rr(.05,.24);put(k,x,y+s*.35,z,[s,s*rr(.5,.9),s*rr(.6,1.1)],[rr(0,3),rr(0,6),rr(0,3)],c)}
 else if(k==='asbes')put(k,x,y+rr(.02,.09),z,[rr(.3,1.1),.015,rr(.2,.6)],[rr(-.12,.12),rr(0,6.3),rr(-.12,.12)],c);else if(k==='busa')put('puing',x,y+.03,z,[rr(.12,.4),rr(.05,.13),rr(.12,.35)],[rr(-.3,.3),rr(0,6),rr(-.3,.3)],c);
 else put('asbes',x,y+.012,z,[rr(.08,.24),.008,rr(.08,.2)],[rr(-.05,.05),rr(0,6),0],c)}}
const heap=(x,z,y,r,n,kinds)=>{for(let i=0;i<n;i++){const a=rr(0,6.3),d=r*Math.sqrt(rnd()),k=pick(kinds),c=pick(C[k]),h=(1-d/r)*r*.33;put(k==='busa'?'puing':k==='kertas'?'asbes':k,x+Math.cos(a)*d,y+h*rnd()+.04,z+Math.sin(a)*d,k==='papan'?[rr(.6,1.8),.035,.13]:k==='asbes'||k==='kertas'?[rr(.4,1),.02,rr(.3,.6)]:[rr(.12,.4),rr(.08,.25),rr(.12,.35)],[rr(-.4,.4),rr(0,6.3),rr(-.4,.4)],c)}};

// coretan dinding: bidang tipis di depan dinding. ax/p = dinding, d = arah hadap, u0 = ujung terkecil
const coret=(m,ax,p,u0,w,y,h,d)=>{const q=p+d*.014;ax==='z'?face(m,[d>0?u0:u0+w,y,q],[d>0?w:-w,0,0],[0,h,0],[0,0,d],'satu'):face(m,[q,y,d>0?u0+w:u0],[0,0,d>0?-w:w],[0,h,0],[d,0,0],'satu')};

/* ---------- tanah ---------- */
const ss=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)},FP={x0:2,x1:46,z0:3,z1:31};
const bump=(x,z)=>Math.sin(x*.31+z*.17)*.5+Math.sin(x*.13-z*.23+2)*.5;
// jalan menanjak ke villa: mulai di kiri gedung, kira-kira 100 m
const JALAN=[[-3,46,-1],[-10,34,-1],[-13,5,8],[-21,-12,11],[-33,-23,13.6],[-41,-35,16],[-34,-48,18]];
const keJalan=(x,z)=>{let d=1e9,y=0;for(let i=0;i<JALAN.length-1;i++){const a=JALAN[i],b=JALAN[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),q=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(q<d){d=q;y=a[2]+(b[2]-a[2])*t}}return [d,y]};
const VR={x0:-72,x1:4,z0:-134,z1:-47},keVilla=(x,z)=>Math.hypot(Math.max(VR.x0-x,0,x-VR.x1),Math.max(VR.z0-z,0,z-VR.z1)),KOLAM={x0:-46,x1:-26,z0:-114,z1:-104};
const lap=(a,b,t)=>a+(b-a)*t;
function dasar(x,z){const side=x<FP.x0?FP.x0-x:x>FP.x1?x-FP.x1:0;let h=-1+9*(1-ss(4,31,z));if(z>31)h+=bump(x,z)*.12*ss(34,44,z);
 const path=x<-8;if((z<-5||path)&&z<4)h=Math.max(h,8+3.5*(path?1-ss(-24,-6,z):1));
 if(z<-22)h+=(-22-z)*.21+bump(x,z)*.7*ss(22,34,-z);if(z<30&&side>16)h+=bump(x,z)*.35*ss(16,24,side);
 const [d,y]=keJalan(x,z);if(d<10)h=lap(y+bump(x*2,z*2)*.05,h,ss(2.2,10,d));const v=keVilla(x,z);if(v<16)h=lap(18,h,ss(0,16,v));return h}
const garis=(a,b,c,d)=>{const r=[];for(let v=a;v<c;v+=2)r.push(v);for(let v=c;v<d;v++)r.push(v);for(let v=d;v<=b;v+=2)r.push(v);return r},GX=garis(-110,112,-18,70),GZ=garis(-160,88,-10,58),NX=GX.length,HG=new Float32Array(NX*GZ.length);GZ.forEach((z,j)=>GX.forEach((x,i)=>HG[j*NX+i]=dasar(IX(x),IZ(z))));
const cari=(v,a,c,d,b,n)=>v<c?Math.max(0,Math.floor((v-a)/2)):v<d?(c-a)/2+Math.floor(v-c):Math.min(n-2,(c-a)/2+(d-c)+Math.floor((v-d)/2));
const lubang=(x,z)=>(x>=2&&x<66&&z>=3&&z<41)||(x>=KOLAM.x0&&x<KOLAM.x1&&z>=KOLAM.z0&&z<KOLAM.z1);
// tinggi tanah persis sama dengan segitiga yang digambar
function H(x,z){if(x>2&&x<66&&z>3&&z<41)return -9;if(x>KOLAM.x0&&x<KOLAM.x1&&z>KOLAM.z0&&z<KOLAM.z1)return 13;
 const i=cari(x,-110,-18,70,112,NX),j=cari(z,-160,-10,58,88,GZ.length),u=(x-GX[i])/(GX[i+1]-GX[i]),v=(z-GZ[j])/(GZ[j+1]-GZ[j]),a=HG[j*NX+i],b=HG[j*NX+i+1],c=HG[j*NX+NX+i],d=HG[j*NX+NX+i+1];return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const Ho=(x,z)=>H(wx(x),wz(z));
{const g=M('tanah');GZ.forEach((z,j)=>GX.forEach((x,i)=>{const w=(I,J)=>HG[Math.min(GZ.length-1,Math.max(0,J))*NX+Math.min(NX-1,Math.max(0,I))],dx=(GX[Math.min(NX-1,i+1)]-GX[Math.max(0,i-1)]),dz=(GZ[Math.min(GZ.length-1,j+1)]-GZ[Math.max(0,j-1)]),nx=(w(i-1,j)-w(i+1,j))/dx,nz=(w(i,j-1)-w(i,j+1))/dz,l=Math.hypot(nx,1,nz);g.pos.push(x,HG[j*NX+i],z);g.nor.push(nx/l,1/l,nz/l);g.uv.push(x,z)}));
 for(let j=0;j<GZ.length-1;j++)for(let i=0;i<NX-1;i++){if(lubang(GX[i],GZ[j]))continue;const a=j*NX+i,b=a+1,c=a+NX,d=c+1;g.idx.push(a,c,b,b,c,d)}}
// jalur tanah yang terinjak
{const g=M('jalur');for(let k=0;k<JALAN.length-1;k++){const a=JALAN[k],b=JALAN[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/1.5),px=-(b[1]-a[1])/L,pz=(b[0]-a[0])/L,s=g.pos.length/3;for(let i=0;i<=n;i++)for(let q=-2;q<=2;q++){const t=i/n,wv=.62+.12*Math.sin(t*L*.9+k),x=a[0]+(b[0]-a[0])*t+px*q*wv,z=a[1]+(b[1]-a[1])*t+pz*q*wv;g.pos.push(wx(x),Ho(x,z)+.035,wz(z));g.nor.push(0,1,0);g.uv.push(wx(x),wz(z))}
 for(let i=0;i<n;i++)for(let q=0;q<4;q++){const p=s+i*5+q;g.idx.push(p,p+1,p+5,p+1,p+6,p+5)}}}
// tembok penahan batu di belakang gedung
box(-8,7.5,-5.9,54,11.62,-5,{d:'batu',yp:'beton'});
// aspal Jl. Gn. Bromo dan pelataran
box(-44,-1.25,62,92,-.93,70,'aspal','s');box(20,-1.25,44,28,-.965,62,'aspal','s');

/* ---------- lantai 1 ---------- */
box(2,-1.3,3,46,0,29,{d:'beton',yp:'lantaihitam',zp:'krem'});box(2,-1.3,29,17,0,31,{d:'krem',yp:'lantai'});box(31,-1.3,29,46,0,31,{d:'krem',yp:'lantai'});
box(17,.0,23,31,.012,29,'lantai','');box(2,0,23,17,.012,31,'lantai','');box(31,0,23,46,.012,31,'lantai','');
box(17,-1.3,29,19,-1,31,'tanah');box(29,-1.3,29,31,-1,31,'tanah');
box(19,-1.3,29,29,0,33,{d:'krem',yp:'lantai'});for(let i=0;i<4;i++)box(19.2,-1,33+i*.38,28.8,-.2*(i+1),33.38+i*.38,'beton');box(19,-1.2,33,29,-.96,41,'beton','s');
// dinding luar: krem di luar
const out=(l,ax,p,a,b,inn,neg,o)=>wall(l,ax,p,a,b,neg?'krem':inn,neg?inn:'krem',{kusen:'bata',...o});
wall(0,'z',3.1,2,33,'krem','hitam');wall(0,'z',3.1,33,46,'krem','ubin');wall(0,'x',2.1,3,23,'krem','hitam');wall(0,'x',2.1,23,31,'krem','putih');wall(0,'x',45.9,3,8,'ubin','krem');wall(0,'x',45.9,8,23,'hitam','krem');wall(0,'x',45.9,23,31,'putih','krem');
out(0,'z',31,2,17,'putih');out(0,'z',31,31,46,'putih');wall(0,'x',17,23,29,'putih','oranye');wall(0,'x',17,29,31,'putih','krem');wall(0,'x',31,23,29,'oranye','putih');wall(0,'x',31,29,31,'krem','putih');
wall(0,'z',29,17,31,'oranye','krem',{kusen:'bata'});
wall(0,'z',23,2,17,'hitam','putih');wall(0,'z',23,17,31,'hitam','oranye');wall(0,'z',23,31,46,'hitam','putih');
wall(0,'x',33,3,8,'hitam','ubin');wall(0,'z',8,33,46,'ubin','hitam');
stairs(5,12,19.8,22.9,0,4,-1,'keramik');box(2.2,0,19.8,5,3.7,19.95,'hitam');box(4.9,0,19.95,5,3.4,22.9,'hitam');
// tiang aula, menerus sampai lantai 3
const kol=[[12,8.6],[12,17.4],[22,17.4],[32,17.4],[41.4,17.4],[22,8.6],[32,8.6],[41.4,8.6],[4,16.6],[17.25,8.6],[17.25,17.4],[30.62,8.6],[30.62,17.4]];
for(const [x,z] of kol){cyl(x,z,.3,0,7.7,'hitam',{n:14});cyl(x,z,.44,0,.5,'beton',{n:14,f:''});cyl(x,z,.42,7.2,7.7,'emas',{n:14,f:'',r1:.6})}
for(const [x,z] of [[22,21.4],[27,21.4],[38,21.4],[44,5]])0;
// menara DJ bundar
{const x=37.5,z=12.5;cyl(x,z,3.3,0,.45,'beton',{n:28});cyl(x,z,2.8,.45,1.6,'oranye',{n:28});cyl(x,z,2.95,1.6,1.72,'emas',{n:28,f:''});cyl(x,z,2.1,1.72,3.3,'oranye',{n:26});cyl(x,z,2.35,3.3,3.5,'emas',{n:26,f:''});cyl(x,z,1.5,3.5,5.2,'hitam',{n:22});cyl(x,z,1.75,5.2,5.75,'oranye',{n:22,f:'o'});
 for(let i=0;i<9;i++){const a=i*.7;cyl(x+Math.cos(a)*2.45,z+Math.sin(a)*2.45,.03,1.72,2.6,'besi',{n:6,f:''})}
 for(const [a,b] of [[33.1,8.7],[33.1,15.6],[42.3,14.9]]){box(a,0,b,a+.95,1.15,b+.8,{d:'speaker'});box(a+.05,1.15,b+.05,a+.85,2.1,b+.75,{d:'speaker'})}}
// meja bar bergelombang dan lemari
box(5,0,12.2,16,1.05,12.95,'gelombang');box(4.7,1.05,12,16.3,1.13,13.15,'kayu','s');cyl(5,12.05,.9,0,1.05,'gelombang',{n:18,a0:Math.PI/2,a1:Math.PI*1.5});cyl(16,12.05,.9,0,1.05,'gelombang',{n:18,a0:-Math.PI/2,a1:Math.PI/2});
for(let i=0;i<6;i++){const x=4.4+i*2;if(i===3)continue;box(x,0,9.8,x+1.85,2.3,10.3,'kayu');for(const y of [.8,1.4,2])box(x+.08,y,10.3,x+1.77,y+.04,10.45,'kayu','')}
for(let i=0;i<6;i++){const x=6+i*1.75;if(i%3===1)put('kursi',x,.02,14.3,[1,1,1],[1.5,rr(0,6),0],0x5a1f1c);else{cyl(x,13.8,.05,0,.72,'besi',{n:8,f:'s'});cyl(x,13.8,.21,.72,.82,'sofa',{n:14,f:''})}}
// lantai dansa, rangka lampu, bola disko
box(17.3,0,7.5,32,.14,17,{d:'emas',yp:'dansa'},'s');
for(const z of [9.6,15]){box(17.3,5.9,z-.06,32,6.02,z+.06,'besi','');box(17.3,6.3,z-.06,32,6.42,z+.06,'besi','');for(const x of deret(17.35,32,1.2))box(x,6,z-.03,x+.06,6.32,z+.03,'besi','')}
for(const x of [17.35,20,25.5,30.6,31.8])box(x-.05,6.3,9.6,x+.05,6.42,15,'besi','');for(const x of [17.3,18.5,21,24,28,30.5,30.7,31.5])for(const z of [9.6,15])cyl(x,z,.12,5.5,5.88,'speaker',{n:10,f:'',r1:.17});
for(const [x,R,y] of [[33.5,.72,5],[26.8,.4,5.4],[40.2,.4,5.4]]){const g=M('cermin'),z=12.3,n=22,m=12;tegar(x,wz(z),()=>box(-.01,y+R,-.01,.01,7.7,.01,'besi',''));for(let j=0;j<m;j++)for(let i=0;i<n;i++){if((i*7+j*13)%11===0)continue;const P=(a,b)=>{const t=b/m*Math.PI,p=a/n*Math.PI*2;return [Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)]},c=P(i+.5,j+.5),s=g.pos.length/3;for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){const q=P(i+a*.92,j+b*.92);g.pos.push(x+q[0]*R,y+q[1]*R,wz(z)+q[2]*R);g.nor.push(...c);g.uv.push(a,b)}g.idx.push(s,s+1,s+2,s+1,s+3,s+2)}}
// sudut sofa
const sofa=(x,z,w,d,y=0,back='n')=>{box(x,y+.08,z,x+w,y+.42,z+d,'sofa','s');if(back==='n')box(x,y+.42,z,x+w,y+.95,z+.22,'sofa','s');if(back==='s')box(x,y+.42,z+d-.22,x+w,y+.95,z+d,'sofa','s');if(back==='w')box(x,y+.42,z,x+.22,y+.95,z+d,'sofa','s');if(back==='e')box(x+w-.22,y+.42,z,x+w,y+.95,z+d,'sofa','s')};
for(const x of [34.6,38.4,42.2]){sofa(x,22-.1,2.8,.8,0,'s');sofa(x,19.9,.8,1.6,0,'w');cyl(x+1.8,20.7,.42,.62,.68,'kayu',{n:16,f:'s'});cyl(x+1.8,20.7,.05,0,.62,'besi',{n:8,f:'s'})}
sofa(4,3.3,3.2,.85);sofa(8.5,3.3,3.2,.85);sofa(14,3.3,3.2,.85);sofa(24,3.3,4,.85);
// aula yang lebih luas: kelompok sofa di tepi lantai dansa, menara pengeras suara, meja tinggi, kursi terguling. Koordinat dunia
for(const [X,Z,b] of [[17.6,24,0],[22.6,24.4,1],[38.6,24.2,0],[43.4,24,1],[47.8,24.4,0]])tegar(X,Z,()=>{sofa(0,2.4,2.8,.8,0,'s');b?sofa(2,.4,.8,1.6,0,'e'):sofa(0,.4,.8,1.6,0,'w');const x=b?1:1.8;cyl(x,1.2,.42,.62,.68,'kayu',{n:16,f:'s'});cyl(x,1.2,.05,0,.62,'besi',{n:8,f:'s'});put('kursi',x+.9*(b?-1:1),.18,.3,[1,1,1],[1.5,rr(0,6),0],0x5a1f1c)});
for(const [X,Z] of [[20.6,9.2],[45.8,9.2],[20.6,21.6],[45.8,21.4]])tegar(X,Z,()=>{box(0,0,0,1.05,1.3,.9,'speaker');box(.05,1.3,.05,1,2.35,.85,'speaker');if(X>40)box(.15,2.35,.12,.9,3.1,.8,'speaker')});
for(const [X,Z] of [[23,6.2],[28.4,5.4],[41,5.8],[46.4,6.4],[6.4,24.2]])tegar(X,Z,()=>{cyl(0,0,.05,0,1.06,'besi',{n:8,f:'s'});cyl(0,0,.4,1.06,1.12,'kayu',{n:16,f:'s'});cyl(0,0,.26,0,.04,'besi',{n:12,f:''});if(X<30)put('kursi',.8,.18,.3,[1,1,1],[1.5,rr(0,6),0],0x5a1f1c)});
for(const [X,Z,R] of [[24,12,1.4],[37,24.6,1.2],[50,7,1.6],[14,22.5,1.5],[43,19,1.1]])tegar(X,Z,()=>heap(0,0,0,R,60,['puing','puing','papan','busa']));
// toilet, dipakai di dua lantai
function toilet(y,win){box(33.1,y,3.2,45.8,y+.012,7.9,'ubinlantai','');for(let i=0;i<4;i++){const x=33.3+i*1.9;if(i)box(x-.05,y,3.2,x+.05,y+2.1,4.9,{d:'ubin',zp:'mosaik'});box(x+.6,y,3.9,x+1.1,y+.12,4.5,'keramikputih','');box(x+.7,y+.12,3.98,x+1,y+.13,4.4,'hitam','')}box(40.85,y,3.2,40.95,y+2.1,4.9,{d:'ubin',zp:'mosaik'});
 box(41.6,y+.72,3.2,45.4,y+.84,3.8,'keramikputih','s');for(const x of [42.1,43.4,44.7]){cyl(x,3.5,.2,y+.84,y+.9,'keramikputih',{n:14,f:''});box(x-.4,y+1.2,3.2,x+.4,y+2,3.23,'cermin','')}
 scatter(33.3,3.4,45.6,7.6,y,70,['puing','puing','kertas','papan']);heap(38.6,4,y,.8,40,['puing','papan','busa'])}
toilet(0);
// lobi dan ruang samping
box(17.4,0,23.12,17.9,1,24.4,'kayu','s');box(28.9,1.4,22.88+.24,30.4,2.4,23.16,'cermin','');

heap(8,27,0,2.2,120,['puing','puing','papan','asbes']);heap(38,26,0,2,90,['puing','papan','kertas']);
scatter(2.4,23.3,16.7,30.7,0,150,['puing','puing','papan','kertas']);scatter(31.4,23.3,45.7,30.7,0,140,['puing','papan','kertas']);scatter(17.3,23.3,30.7,32.6,0,170,['puing','puing','papan','kertas','kaca']);
coret('g_muka','z',40.8,19.8,5.5,-.7,2,1);
scatter(2.4,3.4,45.6,22.6,0,620,['puing','puing','puing','papan','busa','kertas','asbes'],[[2,19.7,12.6,23],[33.5,8.5,41,16],[33,3,46,8],[4,10,17,13]]);
for(const h of [[15,19.4,1.6],[27,5.6,1.9],[8,15.6,1.5],[30.6,19.6,1.3],[43.6,11.6,1.4],[20.4,5.2,1.5]])heap(h[0],h[1],0,h[2],70,['puing','puing','papan','busa']);

// lapisan kedap suara: busa akustik di dinding aula dan daun pintu tebal yang terbuka
for(const [a,b] of [[17.2,19.9],[28.1,30.8]]){box(a,.1,22.8,b,3.3,22.9,'busaakustik','');box(a,.1,23.1,b,3.3,23.2,'busaakustik','')}
box(19.9,0,20.7,20.12,2.96,22.85,{d:'busaakustik',zn:'besi',yp:'besi'});box(27.88,0,20.7,28.1,2.96,22.85,{d:'busaakustik',zn:'besi',yp:'besi'});
box(19.3,0,29.12,19.42,3.05,31,{d:'busaakustik'});box(28.58,0,29.12,28.7,3.05,31,{d:'busaakustik'});



/* ---------- teras dan kanopi ---------- */
for(const [x,z] of [[19.4,32.7],[28.6,32.7],[19.4,36.8],[28.6,36.8],[19.4,40.7],[28.6,40.7]]){const y=z<33?0:-1;box(x-.28,y,z-.28,x+.28,2.75,z+.28,'krem');box(x-.36,y,z-.36,x+.36,y+.45,z+.36,'bata');box(x-.36,2.5,z-.36,x+.36,2.75,z+.36,'bata')}
box(28.75,0,29.1,28.95,2.75,32.4,{d:'krem',xn:'cerminkotak'});
box(19.7,-1,40.6,25.4,1.7,40.8,'batako');for(let i=0;i<8;i++)box(25.4+i*.3625,-1,40.6,25.4+(i+1)*.3625,Math.max(-.62,1.35-i*.42+rr(-.12,.12)),40.8,'batako');heap(27,41.6,-.6,1.2,46,['puing']);heap(27,39.9,-.96,.9,30,['puing']);
box(18.9,2.75,31.05,29.1,3.05,41.1,{d:'krem',yn:'kayu'});
{const g=(x0,x1,s)=>{const y0=3.02,y1=4.9,xm=24,o=[s<0?18.4:29.6,y0,31.1],e=xm;const n=[s*.32,.95,0];face('genteng',o,[e-o[0],y1-y0,0],[0,0,10.6],n);face('kayu',o,[e-o[0],y1-y0,0],[0,0,10.6],n.map(v=>-v))};g(0,0,-1);g(0,0,1);
 for(const z of [41.15]){const m=M('krem'),s=m.pos.length/3;for(const p of [[18.7,3.05],[29.3,3.05],[24,4.85]]){m.pos.push(wx(p[0]),p[1],wz(z));m.nor.push(0,0,1);m.uv.push(p[0],p[1])}m.idx.push(s,s+1,s+2);
  const bar=(x0,y0,x1,y1)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l*.09,ny=dx/l*.09;face('bata',[x0-nx,y0-ny,z+.05],[dx,dy,0],[nx*2,ny*2,0],[0,0,1])};bar(18.6,3.1,24,4.9);bar(24,4.9,29.4,3.1);bar(18.6,3.12,29.4,3.12);bar(24,3.1,24,4.8);bar(21.4,3.1,24,4.1);bar(24,4.1,26.6,3.1)}}
solid(18.6,3.05,31.1,29.4,4.2,41.2,'so');
scatter(19.6,33.5,28.4,40.3,-.96,60,['puing','papan','kertas']);

/* ---------- lantai 2 ---------- */
const V2=[10,8,42,18];
slab(2,3,46,31,3.7,4,{d:'hitam',yp:'lantaihitam',yn:'plafon'},[V2,[5,19.8,12,23]]);box(17,3.7,29,31,4,31.1,{d:'krem'},'');
for(const [a,b] of [[2,17],[17,31],[31,46]])box(a,4,23,b,4.012,31,'lantai','');
wall(1,'z',3.1,2,33,'krem','hitam');wall(1,'z',3.1,33,46,'krem','ubin');wall(1,'x',2.1,3,23,'krem','hitam',{kusen:'besi'});wall(1,'x',2.1,23,31,'krem','putih',{kusen:'krem'});wall(1,'x',45.9,3,8,'ubin','krem');wall(1,'x',45.9,8,23,'hitam','krem');wall(1,'x',45.9,23,31,'putih','krem',{kusen:'krem'});
out(1,'z',31,2,46,'putih');wall(1,'x',17,25,31,'putih','putih');wall(1,'x',31,25,31,'putih','putih');
wall(1,'z',23,2,46,'hitam','putih',{kusen:'hitam'});wall(1,'z',25,2,46,'krem','putih');
// ujung balkon tengah menjorok ke luar gedung
for(const [a,b,q] of [[.8,2,.87],[46,47.2,47.13]]){box(a,3.7,22.9,b,4,25.1,{d:'krem',yp:'lantai'});rail(q,22.9,q,25.1,4,'krem','bata');rail(a,22.97,b,22.97,4,'krem','bata');rail(a,25.03,b,25.03,4,'krem','bata');for(const z of [23.05,24.95])box(a+.1,3.35,z-.08,b,3.7,z+.08,'krem','')}
wall(1,'x',33,3,8,'hitam','ubin');wall(1,'z',8,33,46,'ubin','hitam');
wall(1,'z',8,2,10,'hitam','hitam');wall(1,'x',10,3,8,'hitam','hitam');
for(let z=20.55;z<22.2;z+=.27)box(2,5.2,z,2.2,6.6,z+.03,'besi','');for(let y=5.4;y<6.6;y+=.27)box(2.02,y,20.4,2.18,y+.03,22.2,'besi','');
// tepi aula tanpa pagar: hanya sisa besi tulangan yang bengkok dan bibir beton pecah
for(const [x0,z0,x1,z1] of [[10,18,42,18],[42,8,42,18],[10,8,33,8],[10,8,10,18]]){const L=x1-x0+z1-z0;for(let d=rr(.3,1);d<L;d+=rr(.5,1.7)){const x=x1>x0?x0+d:x0+(x0>20?.06:-.06),z=z1>z0?z0+d:z0+(z0>12?.06:-.06),h=rr(.05,.34);put('papan',x,4+h/2,z,[.022,h,.022],[rr(-.5,.5),0,rr(-.5,.5)],0x5a3424);if(rnd()<.45)put('puing',x,4.03,z,[rr(.12,.3),.09,rr(.1,.24)],[0,rr(0,6),0],pick(C.puing))}}

rail(5,19.8,12,19.8,4);rail(12,19.8,12,23,4);
stairs(10,17,3.2,5,4,8,1,'keramik');box(10.1,4,5,17,4.9,5.12,'hitam');
// meja lengkung balkon bundar
cyl(6.2,13,2.5,4,5,'oranye',{n:26,a0:-1.9,a1:1.9,cap:0,f:''});cyl(6.2,13,2,4,5,'krem',{n:26,a0:-1.9,a1:1.9,cap:0,in:1,f:''});{const g=M('kayu'),s=g.pos.length/3;for(let i=0;i<=26;i++){const a=-1.9+3.8*i/26;for(const r of [1.9,2.62]){g.pos.push(wx(6.2)+Math.cos(a)*r,5.02,wz(13)+Math.sin(a)*r);g.nor.push(0,1,0);g.uv.push(a*2,r)}}for(let i=0;i<26;i++){const p=s+i*2;g.idx.push(p,p+2,p+1,p+1,p+2,p+3)}}
for(let i=0;i<14;i++){const a=-1.8+3.6*i/13;solid(6.2+Math.cos(a)*2.25-.25,4,13+Math.sin(a)*2.25-.25,6.2+Math.cos(a)*2.25+.25,5,13+Math.sin(a)*2.25+.25,'s')}
toilet(4);coret('g_toilet','x',45.8,4.4,2.2,5.1,1.2,-1);
box(34,4,27.4,37,4.9,28.6,'kayu','s');box(40.6,4,25.6,41.1,5.9,27.6,'kayu');box(18,4,25.6,18.5,6,28.4,'kayu');sofa(20,29.9,3,.85,4,'s');sofa(3,29.9,3,.85,4,'s');sofa(44.9,10,.85,3,4,'e');
heap(41,28.5,4,2.4,150,['puing','papan','papan','asbes']);heap(23,28,4,2,90,['puing','papan','busa']);heap(6,27,4,1.8,70,['puing','papan']);
const S2=[V2,[5,19.8,12,23],[10,3,17,5.1],[33,3,46,8]];
scatter(2.4,3.4,45.6,22.6,4,420,['puing','puing','papan','busa','kertas'],S2);scatter(2.4,23.3,45.6,24.8,4,70,['puing','puing','kertas','papan']);scatter(2.4,25.4,16.6,30.6,4,90,['puing','papan','kertas']);scatter(17.4,25.4,30.6,30.6,4,130,['puing','papan','busa','kertas']);scatter(31.4,25.4,45.6,30.6,4,150,['puing','papan','asbes']);

/* ---------- lantai 3 ---------- */
const S3=[10,3.2,17,5];
slab(2,3,46,31,7.7,8,{d:'hitam',yp:'lantai',yn:'plafon'},[S3]);box(2,7.7,31,46,8,33,{d:'krem',yp:'beton'});
face('kosmos',[2.2,7.69,8],[43.6,0,0],[0,0,14.9],[0,-1,0],'satu');
wall(2,'z',3.1,2,20,'krem','kuning');wall(2,'z',3,20,46,'krem','putih',{t:.3});wall(2,'x',2.1,3,12,'krem','kuning');wall(2,'x',2.1,12,24,'krem','kuning');wall(2,'x',2.1,24,31,'krem','putih');wall(2,'x',45.9,3,12,'putih','krem');wall(2,'x',45.9,12,24,'betonlumut','krem');wall(2,'x',45.9,24,31,'putih','krem');
wall(2,'z',12,2,20,'kuning','putih');wall(2,'z',12,20,46,'putih','putih');wall(2,'x',20,3,12,'kuning','putih');wall(2,'x',28,3,12,'putih','putih');wall(2,'x',36,3,12,'putih','putih');
wall(2,'z',14.5,5,14,'putih','panel');wall(2,'z',14.5,14,23,'putih','kuning');wall(2,'z',14.5,23,32,'putih','biru');wall(2,'z',14.5,32,43,'putih','panel');
wall(2,'z',21.5,5,14,'panel','putih');wall(2,'z',21.5,14,23,'kuning','putih');wall(2,'z',21.5,23,32,'biru','putih');wall(2,'z',21.5,32,43,'panel','putih');
wall(2,'x',5,14.5,21.5,'kuning','panel');wall(2,'x',14,14.5,21.5,'panel','kuning');wall(2,'x',23,14.5,21.5,'kuning','biru');wall(2,'x',32,14.5,21.5,'biru','panel');wall(2,'x',43,14.5,21.5,'panel','betonlumut');

wall(2,'z',24,2,46,'putih','putih');for(const x of [13,24,35])wall(2,'x',x,24,31,'putih','putih');wall(2,'z',31,2,46,'putih','oranye',{kusen:'krem'});
coret('g_turun','z',14.385,22.4,1.3,9.1,.9,-1);coret('g_atap','z',14.385,24.6,1.3,9.1,.9,-1);coret('g_lorong','z',12.115,34.5,2.6,8.9,1.3,1);rail(10,5.1,17,5.1,8,'kuning','kayu');rail(9.93,3.2,9.93,5.1,8,'kuning','kayu');
// pagar balkon depan
rail(2,32.9,46,32.9,8,'krem','bata');rail(2.1,31,2.1,33,8,'krem','bata');rail(45.9,31,45.9,33,8,'krem','bata');
// lengkung gapura
box(22.8,10.6,11.8,25.2,10.9,12.2,'krem','');box(22.55,8,11.8,22.85,10.8,12.22,'krem','s');box(25.15,8,11.8,25.45,10.8,12.22,'krem','s');
// isi room
sofa(5.3,20.4,5,.9,8,'s');sofa(5.3,15.2,.9,4,8,'w');box(12.9,8,16.5,13.7,8.9,19.5,'kayu','s');heap(9,18,8,1.7,110,['busa','busa','papan','puing']);
heap(18.5,18,8,3,190,['asbes','asbes','asbes','papan','puing']);heap(28,18.4,8,2.4,130,['asbes','puing','papan','papan']);box(24.2,8,20.3,25.8,9.1,21.1,'kayu','s');box(30.2,8,18.2,31.2,8.8,19.6,'sofa','s');
sofa(37.6,20.4,4.8,.9,8,'s');sofa(41.9,16,.9,4,8,'e');box(32.3,8,17,33,9,20,'kayu','s');
for(const x of [34,38.5])for(const z of [21.38]){box(x,9.2,z-.04,x+.9,9.9,z,'emas','')}
box(6,8,7.6,7.6,8.9,9,'kayu','s');box(3,8,3.4,3.4,10,6,'kayu','s');
for(const [a,b] of [[2.4,12.7],[13.3,23.7],[24.3,34.7],[35.3,45.6]])scatter(a,24.4,b,30.7,8,70,['puing','papan','kertas','asbes']);
scatter(2.4,12.3,45.6,14.3,8,170,['puing','papan','kertas']);scatter(2.4,21.8,45.6,23.8,8,140,['puing','papan','asbes']);scatter(2.4,14.7,4.8,21.3,8,20,['puing']);scatter(43.2,14.7,45.6,21.3,8,20,['puing']);
scatter(2.4,3.4,19.7,11.7,8,150,['puing','papan','asbes','kertas'],[S3]);scatter(20.3,3.4,45.6,11.7,8,170,['puing','papan','asbes'],[[38,3.9,46,6.7]]);scatter(14.3,14.8,31.7,21.2,8,230,['asbes','asbes','puing','papan']);scatter(32.3,14.8,42.7,21.2,8,60,['puing','papan','busa']);
stairs(38,44.5,4,6.4,8,11.5,1,'lumut');
// atap asbes yang bolong; room tanpa atap dan room biru benar-benar terbuka
{const xs=[...deret(2,14,2),...deret(14,32,2),...deret(32,46,2),46],zs=[...deret(3,14.5,2,1),...deret(14.5,21.5,2,1),...deret(21.5,31,2,1),31];
for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const x=xs[i],x2=xs[i+1],z=zs[j],z2=zs[j+1],cx=(x+x2)/2,cz=(z+z2)/2;if(cx>14&&cz<14.5)continue;const open=(cx>14&&cx<32&&cz>14.5&&cz<21.5);if(open)continue;const panel=(cx>32&&cz>14.5&&cz<21.5),p=panel?0:cx<14?.55:cx<32?.38:.06;if(rnd()<p){if(rnd()<.5)put('asbes',cx,11.1,cz,[1.6,.02,.8],[rr(-.5,.5),rr(0,6),rr(-.4,.4)],pick(C.asbes));continue}
 box(x,11.2,z,x2,11.24,z2,{d:'asbesatap'},'o')}}
for(const z of deret(15,31,2,1))box(2,11.05,z-.05,46,11.18,z+.05,'kayutua','');for(const x of [...deret(2,46,4),45.95])box(x-.05,10.92,14.5,x+.05,11.06,31,'kayutua','');for(const x of deret(3,14,2))box(x-.05,11.05,3,x+.05,11.18,14.5,'kayutua','');
box(33,10.9,14.6,43,10.95,21.4,'plafonputih','o');

/* ---------- lantai 4 ---------- */
slab(14,3,46,14.5,11.2,11.5,{d:'beton',yp:'betonlumut',yn:'plafonputih'},[[38,4,44.5,6.4]]);
const f4={kusen:'betonlumut',rim:'betonlumut'};
wall(3,'z',3.1,14,46,'krem','betonlumut',f4);wall(3,'z',14.5,14,46,'betonlumut','krem',f4);wall(3,'x',14.1,3,14.5,'krem','betonlumut',f4);wall(3,'x',45.9,3,14.5,'betonlumut','krem',f4);
rail(38,6.45,44.5,6.45,11.5,'betonlumut','beton');rail(37.95,4,37.95,6.45,11.5,'betonlumut','beton');rail(38,3.95,44.5,3.95,11.5,'betonlumut','beton');
for(const x of [20,27,34,41]){box(x-.07,11.5,3.3,x+.07,14.9,3.44,'besimerah','');box(x-.07,11.5,14.2,x+.07,14.3,14.34,'besimerah','');face('besimerah',[x-.07,14.9,3.3],[.14,0,0],[0,-.6,11],[0,1,.05]);face('besimerah',[x-.07,14.76,3.3],[.14,0,0],[0,-.6,11],[0,-1,-.05]);face('besimerah',[x-.07,14.76,3.3],[0,.14,0],[0,-.6,11],[-1,0,0]);face('besimerah',[x+.07,14.76,3.3],[0,.14,0],[0,-.6,11],[1,0,0])}
for(const x of [24,26,27.95])box(x,11.5,3.02,x+.06,14,3.18,'besimerah','');
box(23.4,11.2,1.9,28.6,11.5,3,'beton');for(let i=0;i<9;i++)box(23.6+i*.6,11.3,1.1+((i*7)%5)*.12,23.63+i*.6,11.34,1.95,'besi','');rail(24,2,28,2,11.5,'betonlumut','besi');
box(23.4,11.2,-5.4,28.6,11.63,-4.2,'beton');box(23.8,8,-5,24.4,11.2,-4.4,'batu');box(27.6,8,-5,28.2,11.2,-4.4,'batu');
for(const [x,z,a,b] of [[18,8,3.2,2],[30,10.5,4,1.7],[35,6.4,1.6,1.1],[26,7,2.2,1.4]])face('air',[x-a/2,11.512,z-b/2],[a,0,0],[0,0,b],[0,1,0],'satu');
// hutan di lantai 4. Jalur jendela (z>11.7), kepala tangga, dan pintu ke bukit dibiarkan lega
{const pohon=[];for(let i=0;i<1500&&pohon.length<40;i++){const x=IX(rr(WX(14.8),WX(45.2))),z=IZ(rr(WZ(3.7),WZ(11.5)));if((x>35.9&&z<7.7)||(x>23.4&&x<28.6&&z<7)||pohon.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.55))continue;pohon.push([x,z]);const s=rr(.5,1.05),a=rr(0,6.3);
 put('batang',x,11.4,z,[s*1.15,s,s*1.15],[rr(-.09,.09),a,rr(-.09,.09)],pick([0x4a4034,0x5b5042,0x3d352b]));put('daun',x,11.4,z,[s,s,s],[0,a,0],pick([0x4c6b34,0x3d5a2c,0x5d7a3c,0x47602f]));solid(x-.14,11.5,z-.14,x+.14,15,z+.14);cyl(x,z,rr(.5,1),11.5,11.53,'tanah',{n:9,f:''});
 for(let k=0;k<4;k++){const b=a+k*1.6+rr(-.3,.3);put('papan',x+Math.cos(b)*.4,11.55,z-Math.sin(b)*.4,[rr(.6,1.1),.09,.08],[0,b,rr(-.12,-.04)],0x4a4034)}}
 for(let i=0;i<430;i++){const x=IX(rr(WX(14.4),WX(45.6))),z=IZ(rr(WZ(3.4),WZ(14.2)));if((x>37.6&&z<6.7)||(x>24.6&&x<27.4&&z<6))continue;const j=z>11.6,s=j?rr(.2,.45):rr(.35,1);put('semak',x,11.48,z,[s,s*rr(.7,1.2),s],[0,rr(0,6.3),0],pick([0x557038,0x6b7f42,0x47602f,0x7d8a4c]))}}
scatter(14.4,3.4,45.6,14.2,11.5,220,['asbes','puing','asbes','papan'],[[37.8,3.8,46,6.6]]);heap(15.8,12.4,11.5,1.4,60,['puing','papan']);

/* ---------- muka gedung ---------- */
for(const y of [3.75,7.75]){box(1.85,y,31.1,46.15,y+.28,31.28,'bata','');box(1.7,y,3,2,y+.28,31.1,'bata','');box(46,y,3,46.3,y+.28,31.1,'bata','')}
box(1.8,11.24,30.9,46.2,11.75,31.3,'bata','o');box(1.8,11.24,14.5,2.2,11.75,31,'krem','o');box(45.8,11.24,14.5,46.2,11.75,31,'krem','o');
for(const x of [2.3,7.2,11.8,16.6,31.4,36.2,40.8,45.7])box(x-.22,-1,31.1,x+.22,7.75,31.24,'bata','');

// segitiga kedua di atas kanopi, langkan, atap sayap, undakan melengkung (dari rekaman drone)
const quad=(m,p,n)=>{const g=M(m),s=g.pos.length/3;for(const q of p){g.pos.push(wx(q[0]+OX),q[1]+OY,wz(q[2]+OZ));g.nor.push(...n);g.uv.push(q[0]+q[2]*.0,q[2]+q[1])}const a=p[0],b=p[1],c=p[2],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],f=x[0]*n[0]+x[1]*n[1]+x[2]*n[2]<0;f?g.idx.push(s,s+2,s+1):g.idx.push(s,s+1,s+2);if(p.length>3)f?g.idx.push(s,s+3,s+2):g.idx.push(s,s+2,s+3)};
quad('krem',[[16.6,8,33.12],[31.4,8,33.12],[24,10.9,33.12]],[0,0,1]);quad('krem',[[16.6,8,32.95],[31.4,8,32.95],[24,10.9,32.95]],[0,0,-1]);
for(const d of [-1,1]){const x0=24+7.7*d,n=[.36*d,.93,0];quad('bata',[[x0,8,32.8],[x0,8,33.3],[24,11.05,33.3],[24,11.05,32.8]],n);quad('bata',[[x0,7.75,33.3],[x0,8,33.3],[24,11.05,33.3],[24,10.8,33.3]],[0,0,1])}
solid(17,8,32.9,31,8.95,33.15,'s');
for(const x of deret(2.4,46,.42))if(x<16.4||x>31.6)rnd()<.7&&box(x,8,33,x+.14,8.42,33.1,'bata','');
for(const [a,b] of [[1.6,13],[35,46.4]]){const z0=24.2,z1=31.7,zm=28,y0=11.5,y1=13.4;quad('atapabu',[[a,y0,z1],[b,y0,z1],[b-2.6,y1,zm],[a+2.6,y1,zm]],[0,.89,.45]);quad('atapabu',[[a,y0,z0],[b,y0,z0],[b-2.6,y1,zm],[a+2.6,y1,zm]],[0,.89,-.45]);quad('atapabu',[[a,y0,z0],[a,y0,z1],[a+2.6,y1,zm]],[-.6,.8,0]);quad('atapabu',[[b,y0,z0],[b,y0,z1],[b-2.6,y1,zm]],[.6,.8,0])}
for(let i=0;i<4;i++)cyl(24,40.7,3.9-i*.45,-1,-.86+i*.13,'batako',{n:26,a0:0,a1:Math.PI,f:''});solid(21,-1,40.8,27,-.6,43.6,'s');

/* ---------- villa di atas bukit ---------- */
OX=VILLA_DI.x;OY=VILLA_DI.y;OZ=VILLA_DI.z;{const A=VILLA[0],B=VILLA[1],k={kusen:'kayutua',rim:'putih'},Y=45.2,U=49;
box(5.8,44.3,15.8,42.2,Y,38.2,{d:'villa',yp:'marmer'});box(18,44.3,38.2,30,Y,41.6,{d:'villa',yp:'marmer'});box(17.6,44.3,41.6,30.4,45.1,42.1,'marmer');box(17,44.6,12.5,31,45.12,15.8,{d:'villa',yp:'marmer'});
const L=(l,ax,p,a,b,mn,mp,o)=>wall(l,ax,p,a,b,mn,mp,{...k,...o});
// pojok depan kanan runtuh di kedua lantai: tembok makin rendah ke arah pojok
const runtuh=(y,h)=>{for(let i=0;i<16;i++){const u=(i+.5)/16,q=()=>Math.max(.12,h*(1-u)**1.5+rr(-.2,.22));box(35.6+i*.4,y,37.85,36+i*.4,y+q(),38.15,'villa');box(41.85,y,33+i*.3125,42.15,y+q(),33.3125+i*.3125,'villa')}};runtuh(Y,2.9);runtuh(U,2.3);heap(41.5,37.6,Y,2.2,150,['puing','puing','puing','asbes','papan']);heap(43.6,39.6,44.95,2.6,170,['puing','puing','papan','asbes']);heap(41,36.6,U,1.3,60,['puing','papan']);
for(const l of [A,B]){L(l,'z',38,6,35.6,'putih','villa',{t:.3});L(l,'z',16,6,42,'villa','putih',{t:.3});L(l,'x',6,16,38,'villa','putih',{t:.3});L(l,'x',42,16,33,'putih','villa',{t:.3});L(l,'z',27,6,42,'putih','putih');L(l,'x',18,16,38,'putih','putih');L(l,'x',30,16,38,'putih','putih')}
wall(A,'x',12,16,27,'ubin','putih',k);
const lb=[20,24.7,27,26.9];slab(5.8,15.8,42.2,38.2,48.7,49,{d:'villa',yp:'marmer',yn:'plafonputih'},[lb]);stairs(20,27,24.7,26.9,Y,U,1,'marmer');rail(20,24.62,27,24.62,U,'putih','kayu');rail(19.93,24.6,19.93,26.9,U,'putih','kayu');
// balkon melengkung dan pagar pilar bulat
box(18,48.7,38.2,30,U,41.5,{d:'villa',yp:'marmer',yn:'plafonputih'});cyl(24,41.5,4.2,48.7,U,'villa',{n:28,a0:0,a1:Math.PI,f:''});solid(20.4,48.7,41.5,27.6,U,43.6,'so');solid(21.8,48.7,43.5,26.2,U,45.1,'so');
const pil=(x,z,y)=>{cyl(x,z,.07,y,y+.18,'keramikputih',{n:10,f:'',cap:0,r1:.1});cyl(x,z,.1,y+.18,y+.36,'keramikputih',{n:10,f:'',cap:0,r1:.045});cyl(x,z,.045,y+.36,y+.7,'keramikputih',{n:10,f:'',cap:0,r1:.07})};
for(const x of [18.12]){for(let z=38.5;z<41.5;z+=.3)pil(x,z,U);box(x-.12,U+.7,38.2,x+.12,U+.84,41.6,'keramikputih','');solid(x-.12,U,38.2,x+.12,U+.95,41.6)}
for(const [a,b] of [[18,19.9],[28.1,30]]){for(let x=a+.2;x<b;x+=.3)rnd()<.6&&pil(x,41.4,U);box(a,U+.7,41.28,b,U+.84,41.52,'keramikputih','');solid(a,U,41.25,b,U+.6,41.5)}
for(let i=1;i<40;i++){if(i>25&&i<30)continue;const a=i/40*Math.PI,x=24+Math.cos(a)*4.05,z=41.5+Math.sin(a)*4.05;i<20&&rnd()<.75&&pil(x,z,U);if(i>21)solid(x-.14,U,z-.14,x+.14,U+.95,z+.14)}

cyl(24,41.5,4.16,U+.7,U+.84,'keramikputih',{n:24,a0:1.75,a1:Math.PI,cap:0,f:''});cyl(24,41.5,3.94,U+.7,U+.84,'keramikputih',{n:24,a0:1.75,a1:Math.PI,cap:0,in:1,f:''});
for(const [x,z] of [[18.6,41],[22,44.6],[26,44.6]]){cyl(x,z,.26,z>42?44.9:Y,48.7,'villa',{n:18});cyl(x,z,.36,48.4,48.7,'villa',{n:18,f:''})}
// tiang kanan patah, balkon disangga balok kayu miring
cyl(29.4,41,.26,Y,Y+1.1,'villa',{n:18});heap(30.6,42,45,1.5,60,['puing','puing','papan']);for(const [x,z,a,b] of [[29.2,42.4,.24,.1],[30.3,40.6,.3,-.12],[27.9,45,-.16,.2]])put('papan',x,46.75,z,[.14,3.9,.14],[b,0,a],0x4b3a2a);
for(const [u,w,y,h] of [[11.15,1.7,Y,6.6],[16.15,1.7,Y+.2,6.6],[30.2,1.7,Y,6.6]])coret('g_retak','z',38.15,u,w,y,h,1);coret('g_retak','x',5.85,17,5.6,Y,6.8,-1);coret('g_retak','x',42.15,17,6,Y,6.8,1);coret('g_retak','z',27.1,31,3.6,Y,3.2,1);coret('g_retak','z',16.15,19,.9,U,3,1);
// atap: genteng berlubang, sebagian besar melorot
slab(5.8,15.8,42.2,38.2,52.3,52.5,{d:'villa',yn:'plafonputih'},[[33,29,36.5,32],[8,18,10.5,20.4],[36.5,31,42.2,38.2],[21,29,25,33],[37,18,40.4,22]]);
const y0=52.45,y1=56.2,c=[[5,39],[43,39],[43,15],[5,15]],t0=[15,27],t1=[33,27];
const atap=(a,b,d,e,n,nu,nv)=>{const P=(u,v)=>{const q=[0,1,2].map(k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(e[k]*(1-u)+d[k]*u)*v),f=q[1]-y0;q[1]=y0+Math.max(0,f*(1-.62*Math.exp(-((q[0]-33)**2+(q[2]-30)**2)/60)-.3*Math.exp(-((q[0]-11)**2+(q[2]-21)**2)/30)));return q};
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const m=P((i+.5)/nu,(j+.5)/nv),rusak=Math.max(.9*Math.exp(-((m[0]-38)**2+(m[2]-34)**2)/14),.75*Math.exp(-((m[0]-10)**2+(m[2]-20)**2)/9),.08);if(rnd()<rusak){if(rnd()<.4)put('papan',m[0],m[1]-.1,m[2],[1.8,.07,.09],[rr(-.3,.3),rr(0,6.3),rr(-.4,.4)],0x4a3a2a);continue}quad('genteng',[P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv)],n)}};
const A3=(q,y)=>[q[0],y,q[1]];atap(A3(c[0],y0),A3(c[1],y0),A3(t1,y1),A3(t0,y1),[0,.95,.3],26,9);atap(A3(c[3],y0),A3(c[2],y0),A3(t1,y1),A3(t0,y1),[0,.95,-.3],26,9);atap(A3(c[1],y0),A3(c[2],y0),A3(t1,y1),A3(t1,y1),[.4,.9,0],16,7);atap(A3(c[0],y0),A3(c[3],y0),A3(t0,y1),A3(t0,y1),[-.4,.9,0],16,7);
// tanaman merambat dari tepi atap dan balkon
for(let i=0;i<150;i++){const k=rnd(),[x,z]=k<.4?[rr(5,43),rr(38.2,39)]:k<.6?[rr(5,43),rr(14.9,15.8)]:k<.8?[rr(4.9,5.8),rr(15,39)]:[rr(42.2,43),rr(15,39)],s=rr(.8,2);put('semak',x,52.5,z,[s*.8,s*rr(.9,1.6),s*.8],[Math.PI,rr(0,6.3),0],pick([0x47602f,0x3f5a2c,0x557038]))}
for(let i=0;i<22;i++){const a=rr(0,3.14),s=rr(.6,1.4);put('semak',24+Math.cos(a)*4.2,48.95,41.5+Math.sin(a)*4.2,[s*.7,s,s*.7],[Math.PI,rr(0,6),0],0x47602f)}
for(const [x,z,y] of [[39,35,Y],[40,33.6,U],[9.4,19.4,U],[23,31,U],[35,30.4,Y],[8,35,Y]])for(let i=0;i<8;i++)put('semak',x+rr(-1.4,1.4),y,z+rr(-1.2,1.2),[rr(.3,.8),rr(.3,.9),rr(.3,.8)],[0,rr(0,6),0],pick([0x557038,0x6b7f42]));
// pintu yang disemen
box(14,Y,16.15,16,Y+2.3,16.42,'semen','s');for(let i=0;i<46;i++)put('puing',rr(14.05,15.95),Y+rr(.05,2.2),16.42,[rr(.16,.34),rr(.12,.26),.12],[rr(-.2,.2),0,rr(0,6)],pick(C.puing));box(13.86,Y,16.15,14,Y+2.44,16.5,'kayutua','');box(16,Y,16.15,16.14,Y+2.44,16.5,'kayutua','');box(13.86,Y+2.3,16.15,16.14,Y+2.44,16.5,'kayutua','');
// perabot
const kain=(x,z,w,d,h,y=Y)=>{box(x,y,z,x+w,y+h,z+d,'kain','s');box(x+.1,y+h,z+.08,x+w-.1,y+h+.12,z+d*.4,'kain','')};
kain(8,28,3.4,1.1,.85);kain(12.6,30.6,1.2,1.4,.8);kain(8.4,32.4,1.8,1,.45);kain(7,35.6,1.2,1.3,1.5);
box(33,Y+.72,31.4,39,Y+.8,33,'kayu','s');for(const [x,z] of [[33.3,31.6],[38.6,31.6],[33.3,32.7],[38.6,32.7]])box(x,Y,z,x+.12,Y+.72,z+.12,'kayu','');const kur=(x,z,d,y)=>{box(x-.22,y+.42,z-.22,x+.22,y+.47,z+.22,'kayu','s');for(const [a,b] of [[-.2,-.2],[.16,-.2],[-.2,.16],[.16,.16]])box(x+a,y,z+b,x+a+.05,y+.42,z+b+.05,'kayu','');d==='n'?box(x-.22,y+.47,z-.22,x+.22,y+1.02,z-.17,'kayu',''):box(x-.22,y+.47,z+.17,x+.22,y+1.02,z+.22,'kayu','')};
for(let i=0;i<4;i++){kur(33.9+i*1.4,30.9,'n',Y);kur(33.9+i*1.4,33.5,'s',Y)}
box(38.6,Y,16.2,41.8,Y+.9,17,{d:'ubin',yp:'keramikputih'},'s');box(41,Y,17,41.8,Y+.9,24,{d:'ubin',yp:'keramikputih'},'s');box(31,Y,24.5,31.9,Y+2,26.4,'besi','s');
cyl(24,33,1.1,Y+.12,Y+.2,'emas',{n:26,f:''});cyl(24,33,.6,Y+.3,Y+.38,'emas',{n:20,f:''});cyl(24,33,.06,Y,Y+.9,'emas',{n:8,f:'s'});for(let i=0;i<10;i++){const a=i*.63;cyl(24+Math.cos(a),33+Math.sin(a),.04,Y+.2,Y+.42,'keramikputih',{n:6,f:''})}
box(6.4,Y+.4,17,7,Y+.46,17.6,'keramikputih','');box(6.3,Y,23,7.2,Y+.8,24.6,'ubin','s');box(6.2,Y,16.2,11.85,Y+.012,26.85,'ubinlantai','');
// atas: ranjang, kamar anak, kursi menghadap dinding, bak mandi
box(7,U,30.5,9.4,U+.5,34,'kain','s');box(6.2,U,30.4,6.95,U+1.2,34.1,'kayu','s');box(15.6,U,36.9,17.6,U+2.1,37.7,'kayu','s');box(15.9,U+.1,36.86,16.6,U+2,36.9,'hitam','');
box(39.4,U,28,41.7,U+.42,29.2,'kain','s');box(40.9,U+.42,28.1,41.6,U+.55,29.1,'kain','');cyl(36,30,.14,U,U+.26,'sofa',{n:14,f:''});kur(31.4,37,'s',U);box(33.4,U,36.6,34.6,U+.5,37.2,'kayu','s');
kur(36,17.4,'s',U);box(8,U,21,10.4,U+.62,22.3,{d:'keramikputih',yp:'airkolam'},'s');box(6.2,U,16.2,17.9,U+.012,26.8,'ubinlantai','');box(14,U+1.1,26.86,16,U+2.1,26.89,'cermin','');
scatter(6.4,16.4,41.6,37.6,Y,420,['puing','puing','papan','kertas','kaca'],[[20,24.5,27,27]]);scatter(6.4,16.4,41.6,37.6,U,330,['puing','papan','kertas'],[[19.8,24.5,27.2,27.1]]);heap(34.8,30.6,U,1.4,70,['puing','papan','asbes']);heap(9.3,19.3,U,1.1,50,['puing','papan']);

coret('g_vtamu','z',27.1,7,6.4,Y+.7,1.7,1);coret('g_vtoilet','x',6.15,18,4.4,Y+.8,1.5,1);
// kolam renang
box(12,42.9,-2,32,43.3,8,{d:'mosaik'});box(11.7,42.9,-2.3,12,45.14,8.3,'mosaik');box(32,42.9,-2.3,32.3,45.14,8.3,'mosaik');box(12,42.9,-2.3,32,45.14,-2,'mosaik');box(12,42.9,8,32,45.14,8.3,'mosaik');
for(let i=0;i<9;i++)box(12+i*.42,43.3,5.8,12.42+i*.42,44.94-i*.2,8,'mosaik');
slab(10,-4,34,10,44.9,45.16,{d:'villa',yp:'marmer'},[[11.7,-2.3,32.3,8.3]]);face('airkolam',[12,44.62,-2],[20,0,0],[0,0,10],[0,1,0]);
for(let i=0;i<26;i++)put('puing',rr(20,29),44.62,rr(-1,6),[rr(.2,.7),.12,rr(.2,.5)],[0,rr(0,6),0],pick([0xc7762f,0xa85a22,0x4f5a2c]));for(let i=0;i<70;i++)put('asbes',rr(12.3,31.7),44.632,rr(-1.8,7.8),[.12,.005,.09],[0,rr(0,6),0],pick([0x5b5a26,0x4a3d1d,0x6d7030]));
box(29.4,44.9,-1.7,29.5,46.1,-1.6,'besi','');box(30.1,44.9,-1.7,30.2,46.1,-1.6,'besi','');for(const x of [14,17,20.4]){box(x,45.16,-3.7,x+.7,45.5,-2.4,'kain','s')}
box(36,44.8,-3,40,47.4,1,{d:'villa',yp:'genteng'});box(37.4,45,1,38.6,47,1.05,'kayutua','');
// altar terbengkalai: membelakangi kolam, menghadap hutan di belakang. Lantai halaman y 45
{const e=45,z=-12.7;cyl(22,z,4.1,44.5,e+.06,'semen',{n:32,f:''});solid(18.4,44.5,z-3.6,25.6,e+.06,z+3.6);face('g_lingkar',[19,e+.075,z-3.6],[6,0,0],[0,0,6],[0,1,0],'satu');
 box(20,e,-11.4,24,e+.28,-9.2,'betonlumut');box(20.45,e+.28,-10.9,23.55,e+.54,-9.2,'betonlumut');box(21,e+.54,-10.5,23,e+1.36,-9.75,'semen');box(20.65,e+1.36,-10.72,23.35,e+1.5,-9.6,'betonlumut');box(21.55,e+.95,-10.75,22.45,e+1.53,-9.62,'kainmerah','');
 // batu punggung: dari kolam hanya ini yang terlihat
 for(let i=0;i<9;i++){const x=20+i*.4444,h=[2.1,2.7,3.1,3.35,3.5,3.4,3.1,2.2,1.5][i];box(x,e-.3,-9.2,x+.4444,e+h+rr(-.08,.08),-8.75,'betonlumut')}
 // tengkorak bertanduk
 const t=0xb8ab8c;put('puing',22,e+2.55,-9.35,[.44,.5,.42],[0,0,0],t);put('puing',22,e+2.24,-9.5,[.24,.5,.3],[.25,0,0],t);for(const d of [-1,1]){put('puing',22+d*.13,e+2.6,-9.58,[.12,.11,.08],[0,0,0],0x0b0908);let x=22+d*.2,y=e+2.75,a=.35;for(let i=0;i<9;i++){const l=.17;put('papan',x+d*Math.cos(a)*l/2,y+Math.sin(a)*l/2,-9.36,[l*1.15,.085-.007*i,.085-.007*i],[0,0,d>0?a:Math.PI-a],0x3a3128);x+=d*Math.cos(a)*l;y+=Math.sin(a)*l;a+=.2}}
 for(const [x,h] of [[20.8,.2],[21,.11],[21.2,.27],[22.8,.24],[23,.09],[23.2,.17]]){cyl(x,-10.1+rr(-.25,.2),.045,e+1.5,e+1.5+h,'keramikputih',{n:8,f:'',r1:.035});cyl(x,-10.1,.1,e+1.5,e+1.515,'keramikputih',{n:9,f:''})}for(let i=0;i<16;i++){const a=rr(0,6.3),q=rr(2.6,3.7);cyl(22+Math.cos(a)*q,z+Math.sin(a)*q,.05,e+.06,e+rr(.1,.26),'keramikputih',{n:7,f:'',r1:.035})}
 cyl(22,-10.35,.2,e+1.53,e+1.62,'besi',{n:14,f:'',r1:.27});
 for(let i=0;i<9;i++){const a=Math.PI+.28+i*(Math.PI-.56)/8,x=22+Math.cos(a)*4.7,w=z+Math.sin(a)*4.7,h=rr(.7,2.1);i===3||i===6?put('papan',x,e+.2,w,[1.7,.36,.45],[0,a,.06],0x55524a):box(x-.24,e-.4,w-.18,x+.24,e+h,w+.18,'betonlumut')}
 heap(18.6,-10.6,e,1,40,['puing']);scatter(18.4,-16.4,25.6,-9.6,e+.06,60,['puing','kertas','papan'],[[20,-11.4,24,-9]])}
spots.push({n:'Halaman villa',x:24+OX,z:70+OZ,y:0,yaw:0});spots[0].y=Ho(spots[0].x,spots[0].z)}
OX=0;OY=0;OZ=0;
// seluruh villa sudah miring: lantai atas bergeser, balkon melorot. Geserannya kecil supaya tabrakan tetap cocok
for(const k in mesh){const P=mesh[k].pos;for(let i=0;i<P.length;i+=3){if(P[i]<-54||P[i]>-14||P[i+2]>-65||P[i+2]<-98||P[i+1]<21)continue;const y=P[i+1],z=P[i+2]-VILLA_DI.z;if(y>22)P[i]+=(y-22)*.036;if(z>38.4&&y<23.2)P[i+1]-=(z-38.4)*.03+Math.max(0,P[i]-VILLA_DI.x-24)*.018}}

/* ---------- pohon, semak ---------- */
for(const [x,z,s] of [[-2.5,33,1.3],[-6,27,1.5],[12,38.5,.95],[36.5,38.5,.9],[50.5,33.5,1.4],[53,25,1.5],[6,39,.8],[43,39.5,.85]]){put('batang',x,Ho(x,z)-.3,z,[s,s,s],[0,x,0],0x4a4034);put('daun',x,Ho(x,z)-.3,z,[s,s,s],[0,x,0],pick([0x4c6b34,0x3d5a2c,0x5d7a3c]));solid(x-.15,-3,z-.15,x+.15,6,z+.15)}
// beringin: batang berakar, tajuk lebar, akar gantung
const BR=[];const beringin=(x,z,s,y=Ho(x,z))=>{const a=rr(0,6.3);BR.push([x,z]);put('beringin',x,y-.15,z,[s,s,s],[0,a,0],pick([0x6a6255,0x5b5346,0x574c3e]));put('rindang',x,y-.15,z,[s,s,s],[0,a,0],pick([0x3d5a2c,0x34512a,0x456a3a,0x2e4a24]));put('akar',x,y-.15,z,[s,s,s],[0,a,0],pick([0x6b5a42,0x5a4b38,0x75664c]));solid(x-.62*s,y-2,z-.62*s,x+.62*s,y+5*s,z+.62*s)};
const rumah=(x,z,m=0)=>(x>-54-m&&x<-13.5+m&&z>-98-m&&z<-65+m)||(x>-49-m&&x<-23+m&&z>-117-m&&z<-101+m)||(Math.abs(x+34)<2+m&&z>-70&&z<-46)||Math.hypot(x+36,z+124.7)<5.4+m;
const clear=(x,z)=>(x>-1.5&&x<49.5&&z>-1&&z<46)||(x>17&&x<31&&z>40)||(z>59&&z<73&&x>-46)||(z>-13&&z<-6&&x>-14&&x<62)||keJalan(x,z)[0]<2.4||rumah(x,z);
const dekat=(x,z)=>Math.min(Math.hypot(Math.max(2-x,0,x-46),Math.max(3-z,0,z-60)),keJalan(x,z)[0],keVilla(x,z));
// tiga beringin menutup altar dari arah kolam, sisanya mengepung villa, jalan setapak, dan Ozon
for(const [x,z,s] of [[-40.4,-119.6,1.25],[-32,-119.3,1.3],[-36,-118.4,.95],[-45.5,-124,1.15],[-26.6,-124,1.2],[-10.4,33.6,1.2],[-7.4,22,1.1],[15.2,35.4,.72],[52.6,30,1.15],[55,16,1.2],[33.5,-15.5,1.2],[12,-15.8,1.15]])beringin(x,z,s);
for(let i=0,n=0;i<4000&&n<46;i++){const x=rr(-76,8),z=rr(-140,-34);if(rumah(x,z,1.8)||keJalan(x,z)[0]<3.6||BR.some(q=>Math.hypot(q[0]-x,q[1]-z)<6.2))continue;beringin(x,z,rr(.95,1.45));n++}
for(let i=0,n=0;i<4000&&n<14;i++){const x=rr(-52,-6),z=rr(-36,40),d=keJalan(x,z)[0];if(d<3.8||d>12||clear(x,z)||BR.some(q=>Math.hypot(q[0]-x,q[1]-z)<8))continue;beringin(x,z,rr(.9,1.3));n++}
// jarak antar batang dijaga lewat petak 1,5 m supaya rapat tetapi tidak bertumpuk
{const ada=new Set();for(let i=0;i<17000;i++){const x=IX(rr(-108,111)),z=IZ(rr(-158,87)),d=dekat(x,z);if(clear(x,z)||d>46||(d>26&&rnd()<.5)||BR.some(q=>Math.hypot(q[0]-x,q[1]-z)<2.6))continue;if(z>31&&z<60&&x>-8&&x<58&&rnd()<.95)continue;const dl=x>-70&&x<2&&z>-132&&z<-49;if(dl&&rnd()<.45)continue;const c=Math.floor(x/1.5)*999+Math.floor(z/1.5);if(ada.has(c)||ada.has(c+1)||ada.has(c+999))continue;ada.add(c);
 const muda=rnd()<.3,s=z>40&&x>-30&&x<78?rr(.55,z>70?.75:1.05):muda?rr(.4,.7):rr(.85,1.75),w=muda?.8:rr(.9,1.35);put('batang',x,Ho(x,z)-.3,z,[s*w,s,s*w],[rr(-.07,.07),rr(0,6.3),rr(-.07,.07)],pick([0x4a4034,0x5b5042,0x3d352b,0x433c33]));put('daun',x,Ho(x,z)-.3,z,[s*rr(1,1.25),s,s*rr(1,1.25)],[0,rr(0,6.3),0],pick([0x4c6b34,0x3d5a2c,0x5d7a3c,0x6a7f45,0x34512a,0x456a3a]))}}
for(let i=0;i<34000;i++){const x=IX(rr(-108,111)),z=IZ(rr(-150,70));if(x>1.2&&x<46.8&&z>2.4&&z<31.4)continue;if(x>18.4&&x<29.6&&z>28&&z<62)continue;if(z>-6.2&&z<-4.6&&x>-9)continue;const d=dekat(x,z);if(d>19||keJalan(x,z)[0]<1.95)continue;if((x>-52.5&&x<-15.4&&z>-97&&z<-66)||(x>-48.4&&x<-23.6&&z>-116.4&&z<-101.6)||(x>-42&&x<-26&&z>-72&&z<-65)||(Math.abs(x+34)<2.1&&z<-44&&z>-72)||Math.hypot(x+36,z+124.7)<4.6)continue;if(clear(x,z)&&rnd()<.35)continue;const s=rr(.4,1.4);put('semak',x,Ho(x,z)-.05,z,[s,s*rr(.7,1.3),s],[0,rr(0,6.3),0],pick([0x557038,0x6b7f42,0x47602f,0x7d8a4c,0x3f5a2c]))}
for(const [x,z,y,n] of [[18.5,18,8,16],[28,18.6,8,14],[15.6,6,11.5,12],[44.6,12.6,11.5,16],[33,13,11.5,10],[24,13.3,11.5,8],[5,9,8,5]])for(let i=0;i<n;i++)put('semak',x+rr(-1.4,1.4),y,z+rr(-1.1,1.1),[rr(.3,.8),rr(.3,.9),rr(.3,.8)],[0,rr(0,6),0],pick([0x557038,0x6b7f42]));
/* ---------- gerak pemain ---------- */
const G=new Map(),GS=2;for(const b of boxes)if(b.s)for(let i=Math.floor(b.a[0]/GS);i<=Math.floor(b.b[0]/GS);i++)for(let k=Math.floor(b.a[2]/GS);k<=Math.floor(b.b[2]/GS);k++){const q=i*4096+k;G.has(q)?G.get(q).push(b):G.set(q,[b])}
const R=.27,STEP=.42;
const near=(x,z)=>{const r=new Set();for(let i=Math.floor((x-R)/GS);i<=Math.floor((x+R)/GS);i++)for(let k=Math.floor((z-R)/GS);k<=Math.floor((z+R)/GS);k++)for(const b of G.get(i*4096+k)||[])r.add(b);return r};
const hit=(x,y,z,h)=>{for(const b of near(x,z))if(x+R>b.a[0]&&x-R<b.b[0]&&z+R>b.a[2]&&z-R<b.b[2]&&y+h>b.a[1]+.001&&y<b.b[1]-.001)return b;return null};
const floorAt=(x,y,z)=>{let t=H(x,z);if(t>y+STEP)t=-99;for(const b of near(x,z))if(x+R>b.a[0]&&x-R<b.b[0]&&z+R>b.a[2]&&z-R<b.b[2]&&b.b[1]<=y+.001&&b.b[1]>t)t=b.b[1];return t};
const B={x0:-107,x1:109,z0:-156,z1:85};
function step(p,dt){const h=p.h;const go=(dx,dz)=>{const x=Math.min(B.x1,Math.max(B.x0,p.x+dx)),z=Math.min(B.z1,Math.max(B.z0,p.z+dz)),g=H(x,z);if(g>p.y+STEP)return 0;
  const y=Math.max(p.y,g);if(!hit(x,y,z,h)){p.x=x;p.z=z;p.y=y;return 1}
  if(p.ground)for(let u=.1;u<=STEP+.001;u+=.08)if(!hit(x,p.y+u,z,h)&&!hit(p.x,p.y+u,p.z,h)){p.x=x;p.z=z;p.y=Math.max(floorAt(x,p.y+u,z),p.y);return 1}
  // di udara: tangan meraih tepi ambang atau pagar sampai 0,85 m di atas kaki
  if(!p.ground&&p.vy>-5)for(let u=.1;u<=.86;u+=.05)if(!hit(x,p.y+u,z,h)&&!hit(p.x,p.y+u,p.z,h)){p.x=x;p.z=z;p.y+=u;p.vy=Math.max(p.vy,1.2);return 1}return 0};
 const n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vz)*dt/.12));for(let i=0;i<n;i++){if(!go(p.vx*dt/n,0))p.vx*=.5;if(!go(0,p.vz*dt/n))p.vz*=.5}
 p.vy-=18*dt;let y=p.y+p.vy*dt;const f=floorAt(p.x,p.y+.02,p.z);
 if(p.vy<=0&&(y<=f||(p.ground&&p.y-f<STEP+.05))){y=f;p.vy=0;p.ground=true}else{p.ground=false;if(p.vy>0&&hit(p.x,y,p.z,h)){p.vy=0;y=p.y}}
 p.y=y;return p}
const free=(x,z,y,r=4)=>{for(let d=0;d<=r;d+=.3)for(let a=0;a<6.28;a+=.5){const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d,f=floorAt(X,y+.3,Z);if(Math.abs(f-y)<.35&&!hit(X,f+.01,Z,1.7))return {x:X,y:f,z:Z};if(!d)break}return null};
const roomAt=(x,y,z)=>{if(z<-46){const X=x-VILLA_DI.x,Z=z-VILLA_DI.z;y-=VILLA_DI.y;for(let l=1;l>=0;l--)if(y>(l?48.6:42)){const c=VILLA[l].ruang.find(r=>X>=r[0]&&X<=r[0]+r[2]&&Z>=r[1]&&Z<=r[1]+r[3]);if(c)return {l,r:c,villa:1}}return null}for(let l=3;l>=0;l--)if(y>LANTAI[l].y-(l?.9:1.2)){let best=null;for(const r of LANTAI[l].ruang)if(x>=r[0]&&x<=r[0]+r[2]&&z>=r[1]&&z<=r[1]+r[3]&&r[4]!=='Lubang aula'&&(!best||r[2]*r[3]<best[2]*best[3]))best=r;if(best)return {l,r:best}}return null};
const levelAt=(x,y,z)=>{for(let l=3;l>0;l--)if(y>LANTAI[l].y-.9)return l;return 0};
return {JALAN:JALAN.map(q=>[WX(q[0]),WZ(q[1]),q[2]]),keJalan:(x,z)=>keJalan(IX(x),IZ(z)),mesh,inst,boxes,H,step,free,floorAt,hit,roomAt,levelAt,spots,start:{x:WX(24),z:WZ(56),y:-.96}}})();
if(typeof module!=='undefined')module.exports=OZON;
