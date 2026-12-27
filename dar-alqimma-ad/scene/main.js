import * as T from 'three'
const q=new URLSearchParams(location.search), SC=+(q.get('s')||1), W=Math.round(1080*SC), H=Math.round(1920*SC)
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); R.setSize(W,H,false); R.setPixelRatio(1); R.outputColorSpace=T.LinearSRGBColorSpace; R.autoClear=false
const img=u=>new Promise((a,b)=>{const i=new Image;i.onload=()=>a(i);i.onerror=b;i.src=u})
const tx=async(u,near)=>{const t=new T.Texture(await img(u));t.needsUpdate=true;t.colorSpace=T.NoColorSpace;t.generateMipmaps=!near;t.minFilter=near?T.LinearFilter:T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=near?1:8;return t}
const [fac,sid,msk,smk,pla,tree,car]=await Promise.all([tx('facade.jpg'),tx('side.jpg'),tx('mask.png',1),tx('smask.png',1),tx('plants.png'),tx('tree.png'),tx('car.png')])
const idTex=async u=>{const t=await tx(u,1);t.minFilter=t.magFilter=T.NearestFilter;return t}
const mskN=await idTex('mask.png'),smkN=await idTex('smask.png')
const logo=await img('logo.png'),pattern=await img('pattern.png'),wins=await(await fetch('wins.json')).json()
await Promise.all(['300 40px Alx','600 40px Alx'].map(f=>document.fonts.load(f,'دار'))); await document.fonts.load('600 40px AlxL','107')
const win=new Float32Array(128); const winT=new T.DataTexture(win,128,1,T.RedFormat,T.FloatType)
const U={time:{value:0},night:{value:0},led:{value:9},burg:{value:0},mir:{value:0},winT:{value:winT},camP:{value:new T.Vector3}}
const S=.02,X=x=>(x-573)*S,Y=y=>(940-y)*S
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`
const SKY=NOISE+`uniform float time,night,burg;
vec3 sky(vec3 d){float h=clamp(d.y,0.,1.);
 vec3 c=mix(vec3(.98,.60,.33),vec3(.86,.52,.47),smoothstep(0.,.16,h));c=mix(c,vec3(.52,.50,.60),smoothstep(.12,.36,h));c=mix(c,vec3(.25,.34,.48),smoothstep(.3,.8,h));
 vec2 p=d.xz/(d.y+.16)*1.1+vec2(time*.05,time*.012);float f=fbm(p*vec2(1.,1.7)),k=smoothstep(.45,.78,f)*smoothstep(.0,.1,h);
 vec3 cl=mix(vec3(1.,.63,.42),vec3(.62,.50,.55),smoothstep(.05,.45,h));cl=mix(cl,vec3(.36,.36,.46),smoothstep(.6,.85,f)*.7);c=mix(c,cl,k*.85);
 vec3 n=mix(vec3(.20,.16,.24),vec3(.035,.05,.105),smoothstep(0.,.35,h));n=mix(n,vec3(.12,.12,.19),k*.45);
 vec2 g=d.xy/abs(d.z)*170.;float st=step(.992,h2(floor(g)))*smoothstep(.42,.05,length(fract(g)-.5));n+=st*(1.-k)*smoothstep(.08,.3,h)*.8*(.6+.4*sin(time*3.+h2(floor(g))*40.));
 c=mix(c,n,night);
 return mix(c,mix(vec3(.24,.115,.11),vec3(.115,.052,.052),smoothstep(-.1,.7,d.y)),burg);}`
const VS=`attribute vec2 puv;varying vec2 vU;varying vec3 vN,vP;void main(){vU=puv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
const WALL=(side)=>`precision highp float;uniform sampler2D map,mk,mkN,winT;uniform float time,night,led,burg,refl,mir;uniform vec3 camP;varying vec2 vU;varying vec3 vN,vP;${NOISE}
void main(){if(mir>.5&&vP.y>0.)discard;vec3 t=texture2D(map,vU).rgb;vec3 m=texture2D(mk,vU).rgb;float id=floor(texture2D(mkN,vU).r*255.+.5);
 float l=dot(t,vec3(.3,.59,.11));vec3 n=normalize(vN);
 float sh=${side?'abs(n.x)>.5?1.:(n.y>.5?1.12:(n.y<-.5?.4:.8))':'n.z>.5?1.:(n.y>.5?1.12:(n.y<-.5?.42:(n.x<0.?.9:.7)))'};
 float gl=m.b,co=m.g;float ord=${side?'0.':'(vU.x+(1.-vU.y)*.55)'};float on=smoothstep(ord-.02,ord+.06,led);
 vec3 warm=vec3(1.,.70,.38);
 vec3 dusk=mix(mix(t,vec3(l)*vec3(.86,.9,1.)*.82,gl*.85),t*(1.+gl*.22),on)+warm*co*on*.55;
 vec3 nt=vec3(l)*vec3(.17,.21,.34)+t*.05;nt+=on*(gl*t*warm*1.05+co*warm*1.1);
 float w=id>.5?texture2D(winT,vec2((id+.5)/128.,.5)).r:0.;
 if(id>.5&&id<98.){vec3 off=vec3(l)*vec3(.10,.13,.20)+vec3(.012,.018,.032);vec3 lit=pow(t,vec3(.72))*vec3(1.16,.96,.72)*(.5+.72*l)+vec3(1.,.74,.48)*.14*smoothstep(.12,.4,l);
   nt=mix(off,lit,w);dusk=mix(dusk,dusk*(1.+.35*w)+warm*.05*w,1.);}
 if(id>98.)nt=vec3(l)*vec3(.12,.15,.22);
 vec3 c=mix(dusk,nt,night)*sh;
 c=mix(c,vec3(l*1.05)*vec3(1.,.86,.83),burg*.75);
 gl_FragColor=vec4(c,1.);}`
const mk=(map,m,mn,side)=>new T.ShaderMaterial({side:T.DoubleSide,vertexShader:VS,fragmentShader:WALL(side),uniforms:{...U,map:{value:map},mk:{value:m},mkN:{value:mn},refl:{value:0}}})
const MF=mk(fac,msk,mskN,0),MS=mk(sid,smk,smkN,1)
const world=new T.Group,bld=new T.Group;world.add(bld);const parts=[]
// صندوق بإسقاط صورة الواجهة، مع حصر الإسقاط داخل مستطيل العنصر
function box(x0,x1,y0,y1,z0,z1,fl,o={}){const g=new T.BoxGeometry((x1-x0)*S,(y1-y0)*S,(z1-z0)*S);const p=g.attributes.position,uv=new Float32Array(p.count*2),cx=(x0+x1)/2,cy=(y0+y1)/2
 const c=o.clamp||[x0+1.5,x1-1.5,y0+1.5,y1-1.5];for(let i=0;i<p.count;i++){let x=cx+p.getX(i)/S,y=cy-p.getY(i)/S;x=Math.min(c[1],Math.max(c[0],x));y=Math.min(c[3],Math.max(c[2],y));uv[i*2]=x/1100;uv[i*2+1]=1-y/980}
 g.setAttribute('puv',new T.BufferAttribute(uv,2));const m=new T.Mesh(g,o.mat||MF);m.position.set(X(cx),Y(cy),(z0+z1)/2*S);m.userData={fl,y:m.position.y,h:(y1-y0)*S,k:parts.length};bld.add(m);parts.push(m);return m}
function sbox(u0,u1,v0,v1,d,fl){ // عنصر بارز على الواجهة الجانبية
 const D=600/620,z1=-(620-u1)*D,z0=-(620-u0)*D,y0=128+v0,y1=128+v1;const g=new T.BoxGeometry((d+2)*S,(y1-y0)*S,(z1-z0)*S),p=g.attributes.position,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){const z=(z0+z1)/2+p.getZ(i)/S,y=(y0+y1)/2-p.getY(i)/S;uv[i*2]=Math.min((u1-1)/620,Math.max((u0+1)/620,(620+z/D)/620));uv[i*2+1]=1-Math.min((v1-1)/672,Math.max((v0+1)/672,(y-128)/672))}
 g.setAttribute('puv',new T.BufferAttribute(uv,2));const m=new T.Mesh(g,MS);m.position.set(X(68-d/2-1),Y((y0+y1)/2),(z0+z1)/2*S);m.userData={fl,y:m.position.y,h:(y1-y0)*S,k:parts.length};bld.add(m);parts.push(m)}
const F=[[232,375],[375,517],[517,659],[659,800]] // أعلى إلى أسفل
const RC=-38,bays=[[245,408,1],[416,580,0],[589,752,1],[761,1070,0]]
F.forEach(([a,b],r)=>{const fl=4-r,sl=b-34
 bays.forEach(([x0,x1,wood])=>{const yt=a+(r?2:0);box(x0,x1,yt,b,RC-6,RC,fl,{clamp:[x0+3,x1-3,yt+3,wood?sl-1:b-32]});
  if(wood)box(x0,x1,sl-1,b,RC,4,fl);else{box(x0,x1,b-32,b-9,RC,3,fl);box(x0-1,x1+1,b-9,b,RC,1,fl)}})
 for(const [x0,x1] of [[229,245],[408,416],[580,589],[752,761],[1070,1079]])box(x0,x1,a,b,RC-6,2,fl)
 box(68,121,a,b,-60,0,fl);box(121,229,a,b-(r==3?32:0),-60,-9,fl);if(r==3)box(121,229,768,800,-60,0,fl)
 box(100,1074,a,b,-600,RC-6,fl,{clamp:[620,660,a+40,a+90]})
 // الواجهة الجانبية
 const v0=a-128,v1=b-128;sbox(0,620,v0,v1,1,fl)
 for(const [u0,u1,d] of [[70,128,16],[138,192,16],[446,501,16],[503,620,34],[0,70,34]])sbox(u0,u1,v0,v1,d,fl)})
box(68,415,128,161,-60,0,5);box(68,121,161,232,-60,0,5);box(121,229,161,232,-60,-9,5);box(229,415,161,189,-60,-9,5);box(229,415,189,232,RC,2,5)
for(const [x0,x1] of [[416,580],[589,752],[761,1079]])box(x0-8,x1,196,232,RC-8,2,5)
box(385,1074,31,197,-600,-62,6);box(250,386,70,128,-600,-130,6);box(100,1074,128,232,-600,-70,5,{clamp:[620,660,150,180]})
sbox(0,620,0,104,1,5);for(const [u0,u1,d] of [[70,128,16],[138,192,16],[446,501,16],[503,620,34],[0,70,34]])sbox(u0,u1,4,104,d,5)
sbox(236,498,199,240,30,4);sbox(121,380,348,386,30,3);sbox(178,503,491,528,30,2)
// الدور الأرضي
const cols=[[84,130],[384,400],[578,592],[770,785],[908,925],[1010,1030],[190,208]];for(const z of [-6,-190,-380,-575])for(const [x0,x1] of cols){if(z==-6&&x0==190)continue;const w=x1-x0;for(const [a,b] of [[800,904],[904,941]])box(x0,x1,a,b,z-Math.max(16,w*.7),z,0,{clamp:z==-6&&x0<600?undefined:[386,398,a+2,b-2]})}
const lob=box(450,678,802,941,-420,-130,0,{clamp:[452,676,806,936]});box(230,1060,802,941,-606,-600,0,{clamp:[455,530,810,900]});box(100,1074,797,801,-600,-4,1,{clamp:[620,660,560,600]})
// نباتات متحركة
const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{...U,map:{value:pla}},vertexShader:`varying vec2 vU;varying float vH;uniform float time;void main(){vU=uv;vH=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform float time,night;uniform vec4 r;varying vec2 vU;void main(){float k=vU.y*vU.y;vec2 p=vec2(mix(r.x,r.y,vU.x),mix(r.w,r.z,vU.y));p.x+=(sin(time*1.7+p.x*.045)+.6*sin(time*2.9+p.x*.11))*2.6*k;vec4 t=texture2D(map,vec2(p.x/1100.,1.-(p.y-300.)/500.));float l=dot(t.rgb,vec3(.3,.6,.1));gl_FragColor=vec4(mix(t.rgb*1.05,vec3(l)*vec3(.16,.24,.24)+t.rgb*vec3(.22,.17,.08),night),t.a);}`})
for(const [a,b] of [[306,347],[448,487],[574,629],[730,769]])for(const [x0,x1] of [[416,581],[761,1069]])for(const z of [6,-12]){const m=new T.Mesh(new T.PlaneGeometry((x1-x0)*S,(b-a)*S),pm.clone());m.material.uniforms={...U,map:{value:pla},r:{value:new T.Vector4(x0,x1,a,b)}};m.position.set(X((x0+x1)/2),Y((a+b)/2),z*S);m.userData={fl:a<400?4:a<500?3:a<650?2:1,y:m.position.y,h:1,k:200,pl:1};bld.add(m);parts.push(m)}
// أبنية الأفق
const cg=new T.BoxGeometry(1,1,1);{const u=new Float32Array(cg.attributes.position.count*2);cg.setAttribute('puv',new T.BufferAttribute(u,2))}
const CM=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:VS,fragmentShader:`${SKY}varying vec3 vN,vP;uniform vec3 camP;void main(){vec3 n=normalize(vN);vec2 p=vec2(abs(n.x)>.5?vP.z:vP.x,vP.y);vec2 c=floor(p/vec2(1.7,2.9)),f=fract(p/vec2(1.7,2.9));float w=step(.28,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.78)*(1.-step(.5,abs(n.y)));float r=h2(c+floor(vP.z*.03));
 vec3 b=mix(vec3(.44,.37,.36),vec3(.05,.058,.09),night)*(abs(n.x)>.5?.8:1.);b=mix(b,mix(vec3(.30,.27,.30),vec3(.03,.036,.06),night),w);b+=w*step(mix(.72,.5,night),r)*vec3(1.,.62,.30)*mix(.35,.62,night)*(.4+r*.7);
 float d=length(vP-camP);vec3 dir=normalize(vP-camP);dir.y=max(dir.y,.02);b=mix(b,sky(dir),clamp((d-60.)/190.,0.,.82));b=mix(b,sky(vec3(dir.x,.1,dir.z)),burg);gl_FragColor=vec4(b,1.);}`})
const city=new T.Group;world.add(city);let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647
for(let i=0;i<64;i++){const m=new T.Mesh(cg,CM),h=9+rnd()*17,ring=i%3;const a=(i/64)*Math.PI*1.7-Math.PI*1.35,r=62+ring*34+rnd()*14;m.scale.set(9+rnd()*9,h,9+rnd()*9);m.position.set(Math.cos(a)*r*1.1,h/2,Math.sin(a)*r-14);if((m.position.z>-22&&Math.abs(m.position.x)<44)||m.position.z>-2)continue;city.add(m)}
const wallM=new T.Mesh(cg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:VS,fragmentShader:`uniform float night,burg;varying vec3 vN,vP;void main(){vec3 c=mix(vec3(.50,.43,.40),vec3(.07,.075,.11),night)*(.75+.12*vP.y);gl_FragColor=vec4(mix(c,vec3(.17,.08,.078),burg),1.);}`}));wallM.scale.set(90,2.3,.3);wallM.position.set(0,1.15,-16.5);city.add(wallM)
const TM=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{...U,map:{value:tree}},vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D map;uniform float night,burg,time;varying vec2 vU;void main(){vec4 t=texture2D(map,vU+vec2(sin(time*1.1+vU.y*9.)*.004*vU.y,0.));if(t.a<.35)discard;gl_FragColor=vec4(mix(t.rgb,t.rgb*vec3(.22,.26,.36),night),t.a*(1.-burg));}`})
const trees=[];for(const [x,z,s,f] of [[-17,-13,8.6,1],[-21,-9,7,-1],[15.5,-13.5,8.4,-1],[19.5,-9,7.4,1],[25,-13,8,1],[-27,-13,8.4,1]]){for(const h of [1,-1]){const m=new T.Mesh(new T.PlaneGeometry(s*.31,s),TM);m.geometry.translate(s*.155*h,0,0);m.scale.x=1;if(h<0){const u=m.geometry.attributes.uv;for(let i=0;i<4;i++)u.setX(i,1-u.getX(i))}const g=new T.Group;g.add(m);g.position.set(x,s/2-.1,z);world.add(g);trees.push(g)}}
// السيارة: العجلات تدور داخل الشيدر
const CR=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{...U,map:{value:car},roll:{value:0}},vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D map;uniform float roll,night;varying vec2 vU;void main(){vec2 p=vec2(vU.x,1.-vU.y)*vec2(630.,180.);vec4 o=texture2D(map,vU);
 for(int i=0;i<2;i++){vec2 c=vec2(i==0?150.:494.,142.),d=p-c;float r=length(d);if(r<33.){vec4 s=vec4(0.);for(int k=0;k<5;k++){float a=roll+float(k)*.05;vec2 e=vec2(cos(a)*d.x-sin(a)*d.y,sin(a)*d.x+cos(a)*d.y)+c;s+=texture2D(map,vec2(e.x/630.,1.-min(e.y,174.)/180.));}o.rgb=mix(o.rgb,s.rgb/5.,smoothstep(33.,30.,r));}}
 if(o.a<.02)discard;gl_FragColor=vec4(o.rgb*1.12,o.a);}`})
const carG=new T.Group;const cb=new T.Mesh(new T.PlaneGeometry(6.0,6.0*180/630),CR);cb.position.y=6*180/630/2-.03;carG.add(cb)
const glow=(w,h,c,p=2)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color(...c)},k:{value:1}},vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 c;uniform float k;varying vec2 vU;void main(){float d=length(vU-.5)*2.;gl_FragColor=vec4(c*k*pow(max(0.,1.-d),${p.toFixed(1)}),1.);}`}))
const hl=glow(2.6,1.7,[1,.86,.62],3);hl.position.set(-2.55,.73,.08);carG.add(hl);const beam=glow(11,1.3,[.85,.66,.42],1.6);beam.position.set(-6.4,.45,.05);carG.add(beam);const tl=glow(1.1,.7,[.9,.08,.03],3);tl.position.set(2.75,.78,.05);carG.add(tl);world.add(carG)
// أعمدة الشعار
const LP=['0,60 44,25 44,190 0,190','0,202 44,202 44,245 0,245','0,263 44,263 44,345 0,345','67,20 109,0 109,143 67,143','67,155 109,155 109,345 67,345','132,67 175,92 175,225 132,225','132,235 175,235 175,345 132,345','197,103 240,127 240,187 197,187','197,202 240,202 240,255 197,255','197,273 240,273 240,345 197,345']
const LM=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{...U,al:{value:1},sweep:{value:-9}},vertexShader:VS.replace('attribute vec2 puv;','').replace('vU=puv;','vU=uv;'),fragmentShader:`uniform float al,sweep,mir;varying vec3 vN,vP;void main(){if(mir>.5&&vP.y>0.)discard;vec3 n=normalize(vN);float s=n.z>.5?1.:(n.y>.5?.95:(n.x<0.?.46:.36));vec3 c=vec3(1.,.965,.93)*s*(.72+.022*vP.y);c+=vec3(1.,.78,.5)*exp(-pow((vP.x+vP.y*.5-sweep)*.6,2.))*.5;gl_FragColor=vec4(c,al);}`})
const lg=new T.Group,ls=.0425,LC=[[],[],[],[]];for(const s of LP){const pts=s.split(' ').map(a=>a.split(',').map(Number)),sh=new T.Shape(pts.map(([x,y])=>new T.Vector2((x-120)*ls,(345-y)*ls)));const g=new T.ExtrudeGeometry(sh,{depth:1.9,bevelEnabled:false});g.translate(0,0,-.95);const m=new T.Mesh(g,LM);const i=pts[0][0]<60?0:pts[0][0]<120?1:pts[0][0]<190?2:3;LC[i].push(m);m.userData.b=pts[2][1];lg.add(m)}world.add(lg)
// الأرض
const rt=new T.WebGLRenderTarget(W/2|0,H/2|0);const GM=new T.ShaderMaterial({uniforms:{...U,rt:{value:rt.texture},res:{value:new T.Vector2(W,H)},hx:{value:-999},gk:{value:0}},vertexShader:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`${SKY}uniform sampler2D rt;uniform vec2 res;uniform vec3 camP;uniform float hx,gk;varying vec3 vP;void main(){vec2 s=gl_FragCoord.xy/res;float d=length(vP-camP);vec3 v=normalize(vP-camP);bool walk=vP.z<2.6&&vP.z>-16.&&abs(vP.x)<17.;
 float n=fbm(vP.xz*.55),n2=ns(vP.xz*9.);float wet=smoothstep(.36,.62,n)*(walk?.45:1.);vec2 o=(vec2(ns(vP.xz*3.),ns(vP.xz*3.+9.))-.5)*vec2(.006,.02)*(1.3-wet);
 vec3 r=vec3(0.);float a=0.;for(int i=0;i<6;i++){vec4 t=texture2D(rt,s+o+vec2(0.,(float(i)-1.)*.0055*(1.5-wet)));r+=t.rgb*t.a;a+=t.a;}r/=6.;a/=6.;
 vec3 rd=reflect(v,vec3(0,1,0));rd.y=max(rd.y,.03);r+=sky(rd)*(1.-a);
 float fr=pow(1.-clamp(-v.y,0.,1.),2.2);vec3 b=walk?vec3(.27,.235,.215):vec3(.105,.10,.108);b*=.82+.32*n2;if(walk){vec2 g=abs(fract(vP.xz/1.2)-.5);b*=1.-.3*smoothstep(.485,.497,max(g.x,g.y));}
 b=mix(b,b*vec3(.26,.3,.42),night);if(!walk&&vP.z>2.6&&vP.z<2.85)b=mix(vec3(.42,.38,.35),vec3(.08,.085,.11),night);
 if(!walk&&abs(vP.z-8.)<.09&&fract(vP.x/5.)<.5)b=mix(vec3(.62),vec3(.16),night);
 b+=vec3(1.,.72,.42)*gk*exp(-pow((vP.x-hx)/3.4,2.)-pow((vP.z+2.)/1.,2.))*.5;
 vec3 c=mix(b,r,clamp((.10+.75*fr)*(.35+.8*wet),0.,.9));
 vec3 bc=mix(vec3(.13,.058,.058),r,.10+.5*fr);c=mix(c,bc,burg);
 vec3 hz=normalize(vec3(v.x,.03,v.z));c=mix(c,sky(hz),smoothstep(70.,210.,d)*.9);gl_FragColor=vec4(c,1.);}`})
const gnd=new T.Mesh(new T.PlaneGeometry(700,700),GM);gnd.rotation.x=-Math.PI/2;const scene=new T.Scene;scene.add(world,gnd)
const skyM=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{...U,ip:{value:new T.Matrix4},cw:{value:new T.Matrix4}},vertexShader:`varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:`${SKY}uniform mat4 ip,cw;varying vec2 n;void main(){vec4 p=ip*vec4(n,1.,1.);vec3 d=normalize((cw*vec4(normalize(p.xyz/p.w),0.)).xyz);gl_FragColor=vec4(sky(d),1.);}`})
const skyS=new T.Scene;const sq=new T.Mesh(new T.PlaneGeometry(2,2),skyM);sq.frustumCulled=false;skyS.add(sq)
const cam=new T.PerspectiveCamera(30,W/H,.1,900)
// ————— الحركة
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ln=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>cl((t-a)/(b-a)),io=k=>k*k*(3-2*k),io5=k=>k*k*k*(k*(6*k-15)+10),out=k=>1-Math.pow(1-k,3),outE=k=>k>=1?1:1-Math.pow(2,-9*k),back=k=>{const c=1.15;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)}
const v3=(a,b,k)=>a.map((x,i)=>ln(x,b[i],k))
const sph=(az,el,d,c)=>[c[0]+Math.sin(az)*Math.cos(el)*d,c[1]+Math.sin(el)*d,c[2]+Math.cos(az)*Math.cos(el)*d],D=Math.PI/180
const winOrder=[0,14,7,21,4,17,9,2,11,23,5,18,1,13,20,8,15,3,22,10,6,19,16],YOU=12 // النافذة المنتظرة: بلكونة الدور الثاني
function setup(t){
 let P,L,f=30,ro=0;U.time.value=t;U.night.value=0;U.led.value=9;U.burg.value=0;win.fill(.35);for(let i=40;i<60;i++)win[i]=.3
 bld.visible=t>3.3;city.visible=true;lg.visible=t<6.2;carG.visible=false;GM.uniforms.gk.value=0;trees.forEach(x=>x.visible=t>5)
 if(t<7.5){ // الشعار ثم البناء
  U.burg.value=1-io(seg(t,5.1,7.1));U.led.value=ln(-.1,1.9,seg(t,6.5,7.6));win.fill(0)
  LC.forEach((c,i)=>{const k=outE(seg(t,.35+i*.42,1.55+i*.42));const down=io(seg(t,4.2+i*.2,5.4+i*.2));c.forEach((m,j)=>{const kk=outE(seg(t,.35+i*.42+(c.length-1-j)*.09,1.5+i*.42+(c.length-1-j)*.09));m.position.y=(kk-1)*16-down*16.5})})
  LM.uniforms.sweep.value=ln(-9,22,seg(t,2.1,3.5));LM.uniforms.al.value=1
  const st={0:3.55,1:3.95,2:4.4,3:4.85,4:5.3,5:5.75,6:6.1}
  for(const m of parts){const u=m.userData,s=st[u.fl]+(u.k*37%23)/23*.42,k=seg(t,s,s+.75),e=k<=0?0:back(k);m.visible=k>0;if(u.fl==0){m.scale.y=Math.max(.001,cl(out(k)));m.position.y=u.y-u.h/2*(1-m.scale.y)}else{m.position.y=u.y+(1-out(k))*7.5;m.scale.y=1}if(u.pl){m.visible=t>6.3;m.position.y=u.y;m.scale.y=Math.max(.01,out(seg(t,6.3+(u.fl*.1),7.1+u.fl*.1)))}}
  const a=io5(seg(t,0,3.6)),b=io5(seg(t,3.2,7.5));P=v3(sph(ln(-34,-8,a)*D,ln(1.5,6,a)*D,ln(30,43,a),[0,5.5,0]),sph(-38*D,ln(6,4,b)*D,80,[0,8,-4]),b);L=v3([0,ln(3.2,5.2,a),0],[-.8,7.4,-4],b);ro=ln(-2.2,0,a)
 }else{for(const m of parts){m.visible=true;m.position.y=m.userData.y;m.scale.y=1}
 if(t<11.5){const k=seg(t,7.5,11.5),e=ln(k,io(k),.4);P=sph(ln(-40,-14,e)*D,ln(3.2,8.5,e)*D,ln(84,80,e),[-.6,7.4,-4]);L=[-.6,ln(7.2,6.8,e),-4];U.led.value=9}
 else if(t<12.95){const k=seg(t,11.5,12.95);U.led.value=ln(.12,1.05,io(seg(t,11.55,12.7)));P=[ln(-13.5,-10.6,k),ln(6.2,11.2,out(k)),ln(12,13.5,k)];L=[-7.4,ln(7.4,11.2,out(k)),0];f=34;ro=ln(3,0,k)}
 else if(t<14.2){const k=seg(t,12.95,14.2);P=[ln(-26,-23.5,k),ln(5.2,6.1,k),ln(2.5,-1.5,k)];L=[-10.2,ln(3.6,4,k),ln(-5.2,-5.6,k)];f=30}
 else if(t<15.5){const k=seg(t,14.2,15.5);P=[ln(.6,3.6,k),ln(9.4,8.7,k),ln(9.5,8.6,k)];L=[ln(4.4,6.2,k),ln(8.3,8.5,k),-.4];f=33;ro=ln(-1.5,1,k)}
 else if(t<17.55){const k=seg(t,15.5,17.55),e=out(k);carG.visible=true;const x=ln(20,1.2,1-Math.pow(1-k,2.1));carG.position.set(x,0,-2.5);CR.uniforms.roll.value=-(20-x)/.62;GM.uniforms.hx.value=x-5.6;GM.uniforms.gk.value=1;P=[ln(8.6,-.6,io(k)),ln(1.15,1.35,k),ln(12.5,11.2,k)];L=[ln(5.6,.2,io(k)),1.9,-3];f=38;U.night.value=.25}
 else if(t<19.5){const k=seg(t,17.55,19.5),e=io(k);P=[ln(3.4,4.8,e),ln(2.2,13.6,e),ln(9.4,12.5,e)];L=[ln(1.2,2.2,e),ln(6.6,17,e),-1.2];f=46;ro=ln(-4,3,e);U.night.value=.25}
 else{U.night.value=io(seg(t,19.1,20.4));if(t<19.9)U.night.value=ln(.35,.9,seg(t,19.5,19.9)),U.night.value=Math.max(U.night.value,.35);if(t>=19.9)U.night.value=ln(.9,1,seg(t,19.9,20.5))
  win.fill(0);const T0=20.0;winOrder.forEach((w,i)=>{const s=T0+i*.123;const k=seg(t,s,s+.12);win[w+1]=k*(1-.35*Math.exp(-((t-s)*9))*Math.sin((t-s)*50>0?(t-s)*50:0))*(.82+.18*((w*7)%5)/4)});for(let i=41;i<57;i++)win[i]=(i*7%5<3?1:0)*seg(t,T0+(i*13%17)*.15,T0+.15+(i*13%17)*.15)*.9
  const y=seg(t,25.3,25.42);win[YOU+1]=y*1.35
  const wx=X(711),wy=Y(582);const a=io(seg(t,19.5,23.2)),b=io(seg(t,23.0,25.4)),c=Math.pow(seg(t,25.3,27.05),2.4);P=v3([ln(-7,-2,a),ln(7.5,8.6,a),ln(60,51,a)],[wx-1.2,wy+.2,17],b);L=v3([-.2,9.3,-1],[wx,wy,-.8],b);P=v3(P,[wx,wy,1.0],c);f=ln(30,31,b)}
 }
 cam.fov=f;cam.position.set(...P);cam.up.set(Math.sin(ro*D),Math.cos(ro*D),0);cam.lookAt(...L);cam.updateProjectionMatrix();cam.updateMatrixWorld();U.camP.value.copy(cam.position);trees.forEach(x=>x.rotation.y=Math.atan2(cam.position.x-x.position.x,cam.position.z-x.position.z));winT.needsUpdate=true}
// ————— التركيب والنصوص
const out2=cv(W,H),g=out2.getContext('2d',{willReadFrequently:false});document.body.append(out2);const bl=cv(W/4|0,H/4|0),bg=bl.getContext('2d'),nz=cv(256,256);{const c=nz.getContext('2d'),d=c.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=rnd()*255;d.data[i+3]=255}c.putImageData(d,0,0)}
const txt=(s,y,size,o={})=>{const a=o.a??1;if(a<=0)return;g.save();g.globalAlpha=a;g.font=`${o.w||600} ${size*SC}px Alx, AlxL`;g.textAlign='center';g.textBaseline='middle';g.direction='rtl';g.fillStyle=o.c||'#fff';if(o.sh!==0){g.shadowColor='rgba(15,6,6,.6)';g.shadowBlur=30*SC}g.fillText(s,W/2+(o.x||0)*SC,y*SC);g.restore()}
// ظهور من خلف خط، مع بقاء اتصال الحروف
const rise=(s,y,size,t,a,b,o={})=>{const i=out(seg(t,a,a+.6)),e=io(seg(t,b-.35,b));if(t<a||t>b)return;g.save();g.beginPath();g.rect(0,(y-size*.95)*SC,W,size*1.9*SC);g.clip();txt(s,y+(1-i)*size*1.5-e*size*.4,size,{...o,a:(o.a??1)*i*(1-e)});g.restore()}
const words=(s,y,size,t,a,b,o={})=>{if(t<a||t>b)return;g.font=`${o.w||600} ${size*SC}px Alx, AlxL`;const ws=s.split(' '),sp=size*.3*SC,wd=ws.map(w=>g.measureText(w).width),tot=wd.reduce((p,c)=>p+c,0)+sp*(ws.length-1);let x=W/2+tot/2;const e=io(seg(t,b-.35,b));ws.forEach((w,i)=>{const k=out(seg(t,a+i*(o.d||.16),a+i*(o.d||.16)+.55));g.save();g.globalAlpha=k*(1-e);g.font=`${o.w||600} ${size*SC}px Alx, AlxL`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.shadowColor='rgba(15,6,6,.65)';g.shadowBlur=30*SC;if(k<1)g.filter=`blur(${(1-k)*10*SC}px)`;g.fillText(w,x-wd[i]/2,(y+(1-k)*26)*SC);g.restore();x-=wd[i]+sp})}
const shade=(a,y0,y1)=>{const l=g.createLinearGradient(0,y0*SC,0,y1*SC);l.addColorStop(0,'rgba(20,8,8,0)');l.addColorStop(1,`rgba(20,8,8,${a})`);g.fillStyle=l;g.fillRect(0,Math.min(y0,y1)*SC,W,Math.abs(y1-y0)*SC)}
function endcard(t){const bgk=g.createRadialGradient(W/2,H*.42,0,W/2,H*.42,H*.75);bgk.addColorStop(0,'#46221f');bgk.addColorStop(.55,'#2f1717');bgk.addColorStop(1,'#1d0d0d');g.fillStyle=bgk;g.fillRect(0,0,W,H)
 const pk=seg(t,27.5,29.6),pw=W*1.12,ph=pw*pattern.height/pattern.width;g.save();g.globalAlpha=.5;g.beginPath();g.rect(W*(1-io(pk)),0,W,H);g.clip();g.drawImage(pattern,-W*.06-(t-27)*6*SC,H-ph*.98,pw,ph);g.restore()
 const z=1+.035*seg(t,27,33),lw=640*SC*z,lh=lw*logo.height/logo.width,lx=W/2-lw/2,ly=(690*SC)-lh/2,cut=.625 // الأعمدة ثم الاسم
 const kb=lw/570;[[0,232],[232,308],[308,380],[380,570]].forEach(([a,b],i)=>{const k=outE(seg(t,27.05+i*.13,27.95+i*.13));g.save();g.beginPath();g.rect(lx+a*kb*1,ly-9,(b-a)*kb,lh*cut+9);g.clip();g.drawImage(logo,lx,ly+(1-k)*lh*cut,lw,lh);g.restore()})
 const n=out(seg(t,27.75,28.5));g.save();g.globalAlpha=n;g.beginPath();g.rect(0,ly+lh*cut,W,lh);g.clip();g.drawImage(logo,lx,ly+(1-n)*40*SC,lw,lh);g.restore()
 const k=out(seg(t,28.75,29.4));if(k>0){g.save();g.globalAlpha=k;const w=620*SC,h=128*SC,x=W/2-w/2,y=(1235+(1-k)*40)*SC;const gg=g.createLinearGradient(x,y,x+w,y+h);gg.addColorStop(0,'#f1cf9b');gg.addColorStop(1,'#d9a566');g.fillStyle=gg;g.beginPath();g.roundRect(x,y,w,h,64*SC);g.fill();const sx=x+ln(-.3,1.4,seg(t,29.5,30.4))*w;g.clip();const sg=g.createLinearGradient(sx-70*SC,0,sx+70*SC,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.65)');sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.fillRect(x,y,w,h);g.restore();txt('احجز زيارتك اليوم',1300+(1-k)*40,50,{a:k,c:'#2f1717',sh:0})}
 const f=1-out(seg(t,27,27.75));if(f>0){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,240,214,${f})`;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
 const e=seg(t,32.4,33);if(e>0){g.fillStyle=`rgba(20,8,8,${e})`;g.fillRect(0,0,W,H)}}
window.frame=t=>{
 if(t<27){const mb=(t>4&&t<6.9)||(t>11.5&&t<12.3)||(t>15.5&&t<19.5)||t>25.3?5:1
  g.globalCompositeOperation='source-over';for(let i=0;i<mb;i++){let u=t+(i/mb)*.55/30;for(const c of [7.5,11.5,12.95,14.2,15.5,17.55,19.5,27])if(t<c&&u>=c)u=c-1e-4;setup(u)
  gnd.visible=false;world.scale.y=-1;U.mir.value=1;R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(scene,cam);R.setRenderTarget(null);world.scale.y=1;U.mir.value=0;gnd.visible=true
  skyM.uniforms.ip.value.copy(cam.projectionMatrixInverse);skyM.uniforms.cw.value.copy(cam.matrixWorld);R.clear();R.render(skyS,cam);R.render(scene,cam)
  g.globalAlpha=1/(i+1);g.filter='contrast(1.07) saturate(1.06)';g.drawImage(R.domElement,0,0,W,H);g.filter='none';g.globalAlpha=1}
  const n=U.night.value
  bg.filter=`brightness(.78) contrast(3.1) blur(${5*SC}px)`;bg.drawImage(R.domElement,0,0,bl.width,bl.height);g.globalCompositeOperation='screen';g.globalAlpha=ln(.16,.5,n)*(1-U.burg.value*.6);g.imageSmoothingQuality='high';g.filter=`blur(${7*SC}px)`;g.drawImage(bl,0,0,W,H);g.filter='none';g.globalAlpha=1;g.globalCompositeOperation='source-over'
  // قطع بوميض دافئ خفيف على الإيقاع
  for(const c of [7.5,11.5,15.5,19.5])if(t>=c&&t<c+.3){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,196,130,${.38*Math.pow(1-(t-c)/.3,1.6)})`;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
  if(t<.5){g.fillStyle=`rgba(20,8,8,${1-t/.5})`;g.fillRect(0,0,W,H)}
  const fl=Math.pow(seg(t,26.1,27),2.2);if(fl>0){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,214,160,${fl})`;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';g.fillStyle=`rgba(255,240,214,${fl*fl})`;g.fillRect(0,0,W,H)}
  if(t>7.5&&t<26.4){shade(.62,1180,1920)}
  if(t<7.5)shade(.72,1250,1920);words('كل بيت يبدأ بفكرة',1590,70,t,.75,3.5)
  words('نبنيه كما لو كان لنا',1590,64,t,5.05,7.4)
  if(t>7.8&&t<11.4){rise('دار القمة',1480,118,t,7.95,11.35);rise('107',1622,92,t,9.1,11.35,{c:'#f1cf9b'});const k=out(seg(t,8.5,9.3))*(1-seg(t,11,11.35));g.fillStyle='rgba(241,207,155,.9)';g.fillRect(W/2-150*SC*k,1562*SC,300*SC*k,2.5*SC)}
  words('تفاصيل تُرى من قريب',1540,66,t,13.25,15.45)
  words('مواقف أسفل المبنى',1540,68,t,15.9,17.5);words('وشرفتك على السماء',1540,68,t,17.7,19.4)
  words('كل نافذة هنا لها أهلها',1540,64,t,20.1,22.9);words('ونافذتك تنتظرك',1540,76,t,23.4,26.2,{d:1.1})
  const n2=Math.min(seg(t,7.6,8),1-seg(t,25.8,26.3));txt('صور تخيلية',1862,24,{a:.62*n2,w:300})
 }else endcard(t)
 const v=g.createRadialGradient(W/2,H/2,H*.33,W/2,H/2,H*.64);v.addColorStop(0,'rgba(10,3,3,0)');v.addColorStop(1,'rgba(10,3,3,.4)');g.globalAlpha=t<27?1-seg(t,26.2,27):seg(t,27,27.8);{g.fillStyle=v;g.fillRect(0,0,W,H);g.globalAlpha=1}
 g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.055;const fr=Math.round(t*30);g.translate(-(fr*97%256),-(fr*57%256));g.fillStyle=g.createPattern(nz,'repeat');g.fillRect(0,0,W+256,H+256);g.restore()
 return 1}
window.grab=()=>out2.toDataURL('image/jpeg',.95)
window.ready=1
