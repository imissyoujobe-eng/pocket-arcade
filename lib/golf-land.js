// Draws the land of a golf hole with WebGL: ground, grass, water, mountains, trees, rocks and sky, with light, shadow and haze.
// Pure drawing. The heights and outlines come from golf-course.js, so what you see is what the ball meets.
// Everything about the look is in EARTH.
const GolfLand = (() => {
const { HOLES, LIMIT, TREE, fairwayEdge, greenEdge, land, rawHeight, sandEdge, toLine, treesOf, waterEdge } = GolfCourse;

const EARTH = {
  sun: [-0.66, -0.2, 0.58], light: '#fff0cf', shade: '#6f8fd0',
  zenith: '#2f7ddb', horizon: '#d3e8fa', haze: '#b9d3ee', cloud: '#ffffff',
  rough: ['#227a26', '#3f9c2e'], wild: ['#2f7a2c', '#5d9440'], fairway: ['#5cbf3a', '#93e05c'], fringe: '#52b338', green: ['#a2ea6c', '#b6f480'],
  tee: '#58b53a', sand: '#fbe6b4', lip: '#a58a4c', water: ['#0a5a92', '#2fb3cf'], bank: '#8f8a5e', rock: ['#5e6078', '#b3aeb4'], snow: '#ffffff', wood: '#2c6b3a',
  tip: '#8fe04a', flowers: ['#ffffff', '#ffd83d', '#f27fb2'],
  // Trees: [shape, dark side, sunny side, how often]. Shapes: 0 pine, 1 broad, 2 tall and slim.
  trees: [[0, '#0d4a2c', '#3f9048', 5], [0, '#12553a', '#57a463', 3], [1, '#1c7a22', '#86d63c', 5], [1, '#2a8a26', '#b4e548', 3], [2, '#1f7030', '#79c64a', 2], [1, '#9a6a10', '#f4c33a', 0.35]],
  // Trees where it is warm: shape 5 is a palm.
  warm: [[5, '#1d6b2a', '#8fd04a', 7], [5, '#2a7a30', '#b0dc58', 4], [1, '#1c7a22', '#86d63c', 3], [0, '#17603a', '#5cae5a', 2]],
  trunk: '#5b4030', stone: ['#6e6c78', '#c2bcb8'],
};
// Holes with a look of their own: what differs from the colors above.
const LOOKS = {
  palms: { rock: ['#2c8034', '#62b144'], crag: 0, rough: ['#238a2c', '#52b038'], wild: ['#2f8a34', '#6cb048'], wood: '#2f7f38', snow: 0, trees: EARTH.warm, bank: '#8a6a42' },
  quarry: { stone: ['#9c8a68', '#eadcb8'], rough: ['#2c8230', '#5fa63a'], wild: ['#3c8038', '#7fa04c'], rock: ['#a8895c', '#f3e4c0'], wood: '#35733a', snow: 0, trees: [...EARTH.warm.slice(2), EARTH.warm[0]], bank: '#c9b68c' },
  dunes: { crag: 0, stone: ['#a8966c', '#efe2bd'], rough: ['#6f8f34', '#c0b254'], wild: ['#c2a45c', '#efdca0'], rock: ['#d8b872', '#fbeabb'], wood: '#c9ae68', snow: 0, trees: EARTH.warm, bank: '#e0cb92', tip: '#e6d67a' },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const vec = h => `vec3(${rgb(h).map(x => x.toFixed(3)).join()})`;
const { min, max, abs, hypot, sin, cos, floor, ceil, round, PI } = Math;
const SUN = (([x, y, z]) => { const d = hypot(x, y, z); return [x / d, y / d, z / d]; })(EARTH.sun);
const PATCH = 36, BLADES = 42000; // yards of real grass around the camera, and how many blades that takes

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.28+noise(p*4.3+3.)*.17;}`;
const SKY = `
vec3 sky(vec3 d){float h=max(d.z,0.);vec3 c=mix(${vec(EARTH.horizon)},${vec(EARTH.zenith)},pow(min(h*1.6,1.),.7));
 float s=max(dot(d,sun),0.);return c+${vec(EARTH.light)}*(pow(s,350.)*1.2+pow(s,9.)*.13);}`;
const HEAD = 'precision highp float;uniform vec3 eye,sun;uniform float time;';
const HAZE = `
vec3 haze(vec3 c,vec3 p){float d=distance(p,eye);float f=(1.-exp(-d*.00042))*exp(-max(p.z,0.)*.0022);return mix(c,${vec(EARTH.haze)},clamp(f,0.,.85));}`;
// The two greens of the rough, shared by the ground and the blades standing on it.
const MOWN = `vec3 mownAt(vec2 p,vec2 dir,float w){float a=dot(p,dir),b=dot(p,vec2(dir.y,-dir.x));return mix(${vec(EARTH.fairway[0])},${vec(EARTH.fairway[1])},smoothstep(-w,w,sin(a*.21))*.68+smoothstep(-w,w,sin(b*.42))*.32);}`;
const ROUGH = `vec3 roughAt(vec2 p){return mix(rough0,rough1,clamp(fbm(p*.02)*.85+(fbm(p*.13)-.5)*.7,0.,1.));}`;

const GROUND = {
  v: `attribute vec3 at;attribute vec4 lit;uniform mat4 view;varying vec3 p;varying vec4 l;void main(){p=at;l=lit;gl_Position=view*vec4(at,1.);}`,
  // Outlines arrive as distances in yards, so edges stay sharp however close the camera is.
  f: `${HEAD}varying vec3 p;varying vec4 l;uniform sampler2D shapes,dark;uniform vec4 box;uniform vec2 dir;uniform vec3 rough0,rough1,wild0,wild1,rock0,rock1,wood,bank;uniform float snow,crag;${NOISE}${SKY}${HAZE}${ROUGH}${MOWN}
void main(){
 vec2 uv=(p.xy-box.xy)/box.zw;bool in_=uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.;
 vec4 s=in_?(texture2D(shapes,uv)-.5)*16.:vec4(8.);float shadow=in_?texture2D(dark,uv).r:1.;
 vec3 n=normalize(l.xyz*2.-1.);float d=distance(p,eye),near=clamp(1.-d/70.,0.,1.),mid=clamp(1.-d/420.,0.,1.),big=fbm(p.xy*.02),small=noise(p.xy*.9),fine=noise(p.xy*vec2(9.,9.));
 // Crags and gullies too small for the mesh.
 float wildness=in_?0.:smoothstep(150.,420.,d),far=wildness*smoothstep(.06,.24,1.-n.z);
 if(far>0.){vec2 q=p.xy*.013+vec2(p.z*.004,0.);float a=fbm(q),b=fbm(q*3.7);n=normalize(n+(vec3(a-fbm(q+vec2(.16,0.)),a-fbm(q+vec2(0.,.16)),0.)*3.4+vec3(b-fbm(q*3.7+vec2(.2,0.)),b-fbm(q*3.7+vec2(0.,.2)),0.)*1.3)*far);}
 float e=.05+d*.0022;
 vec3 rough=roughAt(p.xy);
 rough*=1.-.3*near*(noise(p.xy*3.4)*.6+fine*.6-.35)-.2*mid*(small-.5);
 vec3 wild=mix(wild0,wild1,fbm(p.xy*.011))*(.8+.4*noise(p.xy*.07));
 vec3 c=mix(wild,rough,in_?clamp((min(min(uv.x,1.-uv.x)*box.z,min(uv.y,1.-uv.y)*box.w)-5.)/35.,0.,1.):0.);
 // Wildflowers and dry grass on the slopes, seen from afar.
 float bloom=smoothstep(.62,.74,fbm(p.xy*.045+40.))*smoothstep(2.,8.,s.r);c=mix(c,mix(${vec(EARTH.flowers[1])},c,.55),bloom*smoothstep(.62,.8,noise(p.xy*5.))*mid*.45);
 // Mown both ways, so the fairway is a checkerboard of light and dark.
 vec3 mown=mownAt(p.xy,dir,.02+d*.0014)*(.92+.16*big-.16*near*(fine-.5)-.06*mid*(small-.5));
 float wob=(noise(p.xy*1.7)-.5)*.5*mid;
 // A step cut of longer grass between the fairway and the rough.
 c=mix(mix(mown,rough,.55),c,smoothstep(-e,e,s.r-2.4+wob));c=mix(mown,c,smoothstep(-e,e,s.r+wob));
 vec3 green=mix(${vec(EARTH.green[0])},${vec(EARTH.green[1])},smoothstep(-.1,.1,sin(p.x*1.6))*.6+smoothstep(-.1,.1,sin(p.y*1.6))*.4)*(1.-.05*near*(fine-.5));
 c=mix(${vec(EARTH.fringe)}*(1.-.12*near*(fine-.5)),c,smoothstep(-e,e,s.g-4.));c=mix(green,c,smoothstep(-e,e,s.g));
 vec3 tee=${vec(EARTH.tee)}*(1.+.08*smoothstep(-.1,.1,sin(p.y*2.6)))*(1.-.22*near*(noise(p.xy*5.)*.5+fine*.6-.5));
 c=mix(tee,c,smoothstep(-e,e,length(p.xy)-6.+wob*.6));
 float steep=1.-n.z,rocky=smoothstep(.17,.32,steep+(small-.5)*.08*mid+(noise(p.xy*.06)-.5)*.12);
 rocky*=smoothstep(-.5,2.5,min(s.r,min(s.g-4.,s.b)));
 // Rock: big faces, broken by ledges and cracks. Read across the cliff and up it, so nothing is smeared on a steep wall.
 vec2 wall=vec2(p.x*.8+p.y*.6,p.z*1.5+(p.y-p.x)*.3);float faces=fbm(wall*.13),chips=noise(wall*.75),crack=abs(noise(wall*vec2(.5,.32)+faces*3.)-.5);
 float ledge=smoothstep(.35,.5,abs(fract(p.z*.16+faces*1.6)-.5))*mid;
 vec3 rock=mix(rock0,rock1,clamp((faces-.5)*1.8+.5+(chips-.5)*.7*mid,0.,1.))*(1.-.45*crag*smoothstep(.07,0.,crack)*mid)*(1.-.28*crag*ledge)*(1.-.4*near*(noise(p.xy*2.)-.5));
 rock=mix(rock,rough*.8,smoothstep(.62,.72,noise(wall*vec2(.22,.6)+5.))*mid*.7*crag); // grass on the ledges
 c=mix(c,rock,rocky*.94);
 // Forest climbs the foothills, then bare rock, then snow with a crisp edge.
 c=mix(c,wood*(.62+.7*noise(p.xy*.16)*noise(p.xy*.05+9.)+.2*big),wildness*(1.-rocky)*smoothstep(.42,.5,fbm(p.xy*.009+3.)+.1));
 float high=smoothstep(120.,200.,p.z+(big-.5)*110.);c=mix(c,mix(rock,c,.12),high*.95);
 float line=p.z+(fbm(p.xy*.016)-.5)*150.+(noise(p.xy*.06)-.5)*36.;
 c=mix(c,${vec(EARTH.snow)},smoothstep(196.,212.,line)*smoothstep(.60,.52,steep+(noise(p.xy*.045)-.5)*.28)*snow);
 c=mix(bank*(.7+.6*noise(p.xy*2.6)),c,smoothstep(.2,2.4,s.a+wob*2.));
 float lip=smoothstep(.9+e,.3,abs(s.b));vec3 sand=${vec(EARTH.sand)}*(1.-.08*near*(fine-.5)-.07*mid*sin(p.x*4.+p.y*1.2+sin(p.y*1.3)*1.6));
 c=mix(sand,c,smoothstep(-e,e,s.b));c=mix(c,${vec(EARTH.lip)},lip*.6);
 float sunny=max(dot(n,sun),0.)*l.a*mix(1.,shadow,.8);
 sunny*=1.-.3*smoothstep(.5,.72,fbm(p.xy*.0032+time*.006));
 c*=${vec(EARTH.shade)}*(.5+.22*n.z)+${vec(EARTH.light)}*sunny*1.28;
 if(s.a<.35){
  vec3 to=normalize(p-eye);vec2 w=p.xy*.55+vec2(time*.5,time*.3);
  vec3 wn=normalize(vec3((noise(w)-noise(w+vec2(.6,0.)))*.2*mid,(noise(w*1.3+5.)-noise(w*1.3+vec2(5.,5.6)))*.2*mid,1.));
  vec3 r=reflect(to,wn);float f=.14+.75*pow(1.-max(dot(-to,wn),0.),3.);r.z=abs(r.z);
  // The far shore and the mountains stand upside down in the water.
  float ridge=.13+.09*noise(vec2(r.x/(abs(r.y)+.2)*5.,2.))+.04*noise(vec2(r.x/(abs(r.y)+.2)*17.,5.));
  vec3 mirror=mix(mix(wood*.8,rock1,smoothstep(.05,.1,r.z)),sky(r),smoothstep(ridge-.06,ridge+.06,r.z));
  vec3 q=mix(mix(${vec(EARTH.water[1])},${vec(EARTH.water[0])},smoothstep(0.,-6.,s.a)),mirror,f);
  q+=pow(max(dot(r,sun),0.),90.)*.9*mid;q=mix(q,vec3(.96),smoothstep(.5,0.,abs(s.a+.12+.28*sin(time*1.4+p.x*.4)))*.5*mid);
  c=mix(q*mix(1.,shadow,.35),c,smoothstep(-.1,.35,s.a));
 }
 gl_FragColor=vec4(haze(c,p),1.);}`,
};
const AIR = {
  v: `attribute vec2 at;varying vec2 q;void main(){q=at;gl_Position=vec4(at,.9999,1.);}`,
  f: `${HEAD}varying vec2 q;uniform vec3 right,up,ahead;uniform vec2 lens;${NOISE}${SKY}
void main(){vec3 d=normalize(ahead+right*q.x*lens.x+up*q.y*lens.y);vec3 c=sky(d);
 if(d.z>.01){vec2 w=d.xy/(d.z+.12)*vec2(.9,1.5)+time*.01;float bend=fbm(w*.7+9.);float k=fbm(w+bend*.8)+.4*fbm(w*vec2(2.2,5.)+4.)-.2;float m=smoothstep(.44,.86,k)*smoothstep(.02,.16,d.z);
 c=mix(c,mix(${vec(EARTH.shade)}*1.5,${vec(EARTH.cloud)},smoothstep(1.,.5,k)*.5+.5),m*.85);}
 gl_FragColor=vec4(mix(${vec(EARTH.haze)},c,smoothstep(-.02,.1,d.z)),1.);}`,
};
// Trees, bushes and rocks: a few solid shapes, each drawn many times at different sizes, turns and colors.
const WOOD = {
  v: `attribute vec3 at,out_;attribute vec2 kind;attribute vec4 spot,tint;attribute vec3 deep;uniform mat4 view;uniform vec3 side,eye;uniform float time;uniform vec2 blow;
varying vec3 p,n,q,lo,hi;varying vec2 k;varying float thin,size;
void main(){float h=spot.w,s=sin(tint.w),c=cos(tint.w);mat2 turn=mat2(c,s,-s,c);
 // A tree right in front would fill the picture, so it is drawn see-through.
 vec2 to=spot.xy-eye.xy;float along=side.x*to.y-side.y*to.x;thin=along>0.&&h>6.?(1.-smoothstep(45.,75.,along))*(1.-smoothstep(h*.3,h*.45,abs(dot(to,side.xy)))):0.;
 q=at*h;p=spot.xyz+vec3(turn*at.xy,at.z)*h;n=vec3(turn*out_.xy,out_.z);k=kind;lo=deep;hi=tint.rgb;size=h;
 if(kind.x<1.5)p.xy+=blow*at.z*at.z*h*(.012+.008*sin(time*2.6+spot.x+spot.y));
 gl_Position=view*vec4(p,1.);}`,
  f: `${HEAD}varying vec3 p,n,q,lo,hi;varying vec2 k;varying float thin,size;${NOISE}${HAZE}
void main(){float d=distance(p,eye),mid=clamp(1.-d/260.,0.,1.);vec3 m=normalize(n),to=normalize(eye-p);
 vec2 g=floor(gl_FragCoord.xy);if(mod(g.x+g.y*2.,4.)/4.>=min(max(.25,(d-5.)/10.),1.-thin*.75))discard;
 vec3 c;
 if(k.x<.5)c=${vec(EARTH.trunk)}*(.7+.5*noise(vec2(q.x*9.+q.y*9.,q.z*1.5)));
 else if(k.x<1.5){
  // Leaves: clumps that catch the light, and a ragged outline.
  float a=noise(q.xy*1.9+q.z*1.3),b=noise(q.yz*4.6+q.x*3.1),leaf=(a*.6+b*.4-.5)*mid;
  if(k.x>1.1)m=dot(m,to)<0.?m*vec3(-1.,-1.,.4):m;else if(dot(m,to)<(b-.35)*.5*mid)discard;
  m=normalize(m+vec3(a-.5,b-.5,(a+b-1.)*.6)*1.1*mid);
  float lit=max(dot(m,sun),0.);
  c=mix(lo,hi,clamp(k.y*(.25+.95*lit)+leaf*.75,0.,1.))*(.72+.5*lit);
  c+=hi*pow(max(dot(-to,sun),0.),3.)*.18;
 }else{m=normalize(m+(vec3(noise(q.xy*3.),noise(q.yz*3.),noise(q.zx*3.))-.5)*.9*mid);c=mix(lo,hi,noise(q.xz*1.4+q.y)*.7+.2)*(${vec(EARTH.shade)}*.55+${vec(EARTH.light)}*max(dot(m,sun),0.)*1.1);c=mix(c,${vec(EARTH.rough[1])}*.8,smoothstep(.55,.8,m.z*noise(q.xy*2.+4.)*1.5)*.6);}
 if(k.x<.5)c*=${vec(EARTH.shade)}*.6+${vec(EARTH.light)}*max(dot(m,sun),0.)*.8;
 gl_FragColor=vec4(haze(c,p),1.);}`,
};
// Blades of grass around the camera. The same patch repeats as the camera moves, so nothing has to be rebuilt.
const GRASS = {
  v: `precision highp float;attribute vec4 at;uniform mat4 view;uniform vec3 eye,sun;uniform vec2 focus,blow,grid,span,dir;uniform vec4 box;uniform float time;uniform sampler2D shapes,dark,tall;uniform vec3 rough0,rough1,tip;varying vec3 c;varying vec3 p;${NOISE}${ROUGH}${MOWN}
float up(vec2 i){vec4 t=texture2D(tall,(i+.5)/grid);return span.x+(t.r*255.*256.+t.g*255.)/65535.*span.y;}
void main(){
 vec2 rel=mod(at.xy*${PATCH}.-focus+${PATCH / 2}.,${PATCH}.)-${PATCH / 2}.,b=focus+rel,uv=(b-box.xy)/box.zw;
 float seed=fract(at.w),corner=floor(at.w),r2=fract(seed*17.3),r3=fract(seed*61.7);
 vec4 s=(texture2D(shapes,uv)-.5)*16.;
 vec2 f=(b-box.xy)/2.5,i=floor(f);f-=i;float a=up(i),x1=up(i+vec2(1,0)),y1=up(i+vec2(0,1)),z=mix(mix(a,x1,f.x),mix(y1,up(i+1.),f.x),f.y);
 vec3 n=normalize(vec3(a-x1,a-y1,2.5));
 float clump=noise(b*.55),h=mix(.3,.8,clump)*(.65+.7*r2);
 h=mix(.09,h,smoothstep(.2,2.6,s.r));                                  // short on the fairway
 h=mix(h,1.1+r2*.7,smoothstep(3.4,1.6,s.a)*step(.45,noise(b*.35+20.)));  // reeds along the water
 if(s.g<4.2||s.b<.5||s.a<.4||length(b)<6.1||n.z<.72||uv.x<.01||uv.y<.01||uv.x>.99||uv.y>.99)h=0.;
 float edge=length(rel)/${PATCH / 2}.;h*=smoothstep(1.,.72,edge)*smoothstep(1.6,3.2,distance(vec3(b,z),eye));
 float field=fbm(b*.045+40.);
 float flower=step(.6,field)*step(.86,r3)*step(3.,s.r);
 float turn=seed*6.283,w=(.03+.025*r2)*(1.+distance(vec3(b,z),eye)*.035);
 vec2 across=vec2(cos(turn),sin(turn))*w;
 vec2 lean=vec2(sin(turn*3.),cos(turn*5.))*.35+blow*(.35+.3*sin(time*2.2+b.x*.5+b.y*.35));
 p=vec3(b,z-.02);if(corner<.5)p.xy-=across;else if(corner<1.5)p.xy+=across;else{p.xy+=lean*h;p.z+=h;}
 if(flower>.5&&h>0.){p=vec3(b,z+h*.95);if(corner<.5)p+=vec3(-across,.0);else if(corner<1.5)p+=vec3(across,.0);else p.z+=w*2.;}
 vec3 base=roughAt(b);float mowed=smoothstep(2.6,.2,s.r);base=mix(base,mownAt(b,dir,.1),mowed);
 float end=corner>1.5?1.:0.;
 c=mix(base*mix(.5,.85,mowed),mix(base,tip,(.4+.5*r3)*(1.-mowed*.7)),end);
 if(flower>.5)c=r2<.4?${vec(EARTH.flowers[0])}:r2<.75?${vec(EARTH.flowers[1])}:${vec(EARTH.flowers[2])};
 float sunny=(.35+.65*max(dot(n,sun),0.)/max(sun.z,.1))*mix(1.,texture2D(dark,uv).r,.8);
 c*=${vec(EARTH.shade)}*.66+${vec(EARTH.light)}*sunny*(.62+.3*end);
 gl_Position=h>0.?view*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
  f: `precision highp float;varying vec3 c;varying vec3 p;void main(){gl_FragColor=vec4(c,1.);}`,
};

// ---- the solid shapes, about one yard tall; each point is x, y, z, facing x, y, z, stuff, light ----
// Stuff: 0 bark, 1 leaves, 2 stone. Light: 0 deep inside to 1 at the sunny top.
const luck = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const balls = new Map();
function ball(detail) { // a round shape cut from an icosahedron
  if (balls.has(detail)) return balls.get(detail);
  const t = (1 + Math.sqrt(5)) / 2, unit = v => { const d = hypot(...v); return v.map(x => x / d); };
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < detail; k++) {
    const seen = {}, half = (a, b) => { const k = min(a, b) + '-' + max(a, b); if (!(k in seen)) seen[k] = v.push(unit(v[a].map((x, i) => x + v[b][i]))) - 1; return seen[k]; };
    f = f.flatMap(([a, b, c]) => { const p = half(a, b), q = half(b, c), r = half(c, a); return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]]; });
  }
  balls.set(detail, { v, f });
  return balls.get(detail);
}
function shape(kind, detail) {
  const v = [], ids = [], r = luck(kind * 97 + 11);
  const lump = (cx, cy, cz, rx, rz, stuff, rough, seed, fine = max(0, detail - 1)) => {
    const b = ball(fine), at = v.length / 8;
    for (const [x, y, z] of b.v) {
      const g = 1 + rough * (sin(x * 5.1 + seed) * sin(y * 4.3 + seed * 2) * 0.6 + sin(z * 6.7 + x * 3.1 + seed * 3) * 0.4);
      const px = cx + x * rx * g, py = cy + y * rx * g, pz = cz + z * rz * g;
      v.push(px, py, pz, x, y, z * 0.9 + 0.1, stuff, max(0.05, min(1, stuff === 2 ? 1 : 0.42 + 0.34 * z + 0.45 * (pz - 0.45))));
    }
    for (const t of b.f) ids.push(...t.map(i => i + at));
  };
  const trunk = (tall, wide) => {
    const at = v.length / 8, n = detail ? 7 : 4;
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; for (const [z, w] of [[-0.06, wide], [tall, wide * 0.6]]) v.push(cos(a) * w, sin(a) * w, z, cos(a), sin(a), 0, 0, 0.5); }
    for (let i = 0; i < n; i++) ids.push(...[0, 2, 1, 1, 2, 3].map(q => q + at + i * 2));
  };
  if (kind === 0) {
    // A pine: skirts of branches, each with a ragged hem.
    trunk(0.3, 0.028);
    const rows = [4, 7, 11][detail], n = [7, 12, 18][detail];
    for (let k = 0; k < rows; k++) {
      const u = k / rows, low = 0.1 + u * 0.8, high = min(1, low + 0.95 / rows + 0.12), wide = 0.25 * (1 - u) ** 0.85 + 0.03, at = v.length / 8, spin = r() * 6;
      v.push(0, 0, high, 0, 0, 1, 1, 0.55 + u * 0.4);
      for (let i = 0; i <= n; i++) { const a = i / n * PI * 2 + spin, o = i === n ? 0 : i, w = wide * (o % 2 ? 0.74 : 1) * (0.88 + 0.24 * sin(o * 5.3 + k * 2.1) ** 2); v.push(cos(a) * w, sin(a) * w, low - (o % 2 ? 0 : 0.028), cos(a) * 0.83, sin(a) * 0.83, 0.55, 1, 0.34 + u * 0.4 + (o % 2 ? 0 : 0.2)); }
      for (let i = 0; i < n; i++) ids.push(at, at + 1 + i, at + 2 + i);
    }
  } else if (kind === 1) {
    trunk(0.4, 0.032);
    lump(0, 0, 0.62, 0.25, 0.27, 1, 0.16, 1, detail);
    for (let i = 0, m = [3, 5, 8][detail]; i < m; i++) { const a = i / m * 6.283 + r() * 0.5, up = 0.4 + r() * 0.34, o = 0.17 + r() * 0.06; lump(cos(a) * o, sin(a) * o, up, 0.13 + r() * 0.05, 0.12 + r() * 0.05, 1, 0.2, i * 3 + 2); }
    if (detail) lump(0.03, -0.02, 0.86, 0.14, 0.12, 1, 0.2, 40);
  } else if (kind === 2) {
    trunk(0.25, 0.026);
    for (let i = 0, m = [2, 4, 6][detail]; i < m; i++) { const u = (i + 0.5) / m; lump((r() - 0.5) * 0.05, (r() - 0.5) * 0.05, 0.2 + u * 0.68, 0.1 + 0.055 * sin(u * PI), 0.62 / m + 0.05, 1, 0.2, i * 5); }
  } else if (kind === 3) { // a bush
    for (let i = 0, m = [1, 3, 5][detail]; i < m; i++) { const a = i / m * 6.283; lump(m > 1 ? cos(a) * 0.5 : 0, m > 1 ? sin(a) * 0.5 : 0, 0.36 + (i % 2) * 0.16, 0.5, 0.46, 1, 0.22, i * 4 + 1); }
  } else if (kind === 4) lump(0, 0, 0.22, 0.75, 0.5, 2, 0.42, 3, detail); // a rock
  else {
    // A palm: a leaning trunk and long fronds that arch over, each with a saw-toothed edge.
    const n = detail ? 6 : 4, m = detail ? 7 : 3, lean = z => 0.09 * z * z;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, z = j / m * 0.8 - 0.05, w = 0.024 - 0.009 * j / m + (j ? 0 : 0.012); v.push(lean(z) + cos(a) * w, sin(a) * w, z, cos(a), sin(a), 0, 0, 0.5); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ids.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    for (let i = 0, count = [9, 15, 22][detail], steps = [3, 6, 10][detail]; i < count; i++) {
      const a = i / count * PI * 2 * 2.4 + r() * 0.3, up = 0.9 - 1.15 * i / count, long = 0.3 + r() * 0.07, at = v.length / 8, c = cos(a), s = sin(a);
      for (let k = 0; k <= steps; k++) {
        const u = k / steps, o = long * u * (1 - 0.18 * u), z = 0.75 + long * (up * u - (0.75 + up * 0.35) * u * u), w = 0.062 * sin(PI * min(1, 0.12 + u * 0.88)) * (k % 2 ? 1 : 0.5) + 0.004;
        for (const q of [-1, 0, 1]) v.push(lean(0.75) + c * o - s * w * q, s * o + c * w * q, z - abs(q) * w * 0.55, c * 0.35 - s * q * 0.5, s * 0.35 + c * q * 0.5, 0.8, 1.2, 0.45 + 0.4 * (1 - i / count) + (q ? 0 : 0.2));
      }
      for (let k = 0; k < steps; k++) for (const q of [0, 1]) { const b = at + k * 3 + q; ids.push(b, b + 1, b + 3, b + 1, b + 4, b + 3); }
    }
  }
  return { v: new Float32Array(v), ids: new Uint16Array(ids) };
}
const NEAR = 75, MIDDLE = 260; // yards at which a tree gets a simpler shape

class Land {
  // gl: a WebGL 1 context, shared with three.js. Call renderer.resetState() before setHole and draw, and again after them.
  constructor(canvas, gl) {
    this.canvas = canvas; this.gl = gl; this.n = -1; this.rich = 1; // rich: how much grass a device can take, 0 to 1
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this._start(); const n = this.n; this.n = -1; if (n >= 0) this.setHole(n); this.again?.(); });
    this._start();
  }
  _ready() { const gl = this.gl; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); }
  _start() {
    const gl = this.gl;
    this.many = gl.getExtension('ANGLE_instanced_arrays');
    this.ground = this._program(GROUND); this.air = this._program(AIR); this.wood = this._program(WOOD);
    this.quad = this._buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    this.shapes3 = [0, 1, 2, 3, 4, 5].map(kind => [0, 1, 2].map(detail => { const { v, ids } = shape(kind, detail); return { v: this._buffer(v), i: this._buffer(ids, gl.ELEMENT_ARRAY_BUFFER), n: ids.length }; }));
    this.crowd = gl.createBuffer();
    this.grass = null;
    if (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) >= 3) {
      this.grass = this._program(GRASS);
      const r = luck(77), v = new Float32Array(BLADES * 12);
      for (let i = 0; i < BLADES; i++) { const x = r(), y = r(), seed = r() * 0.998; for (let c = 0; c < 3; c++) v.set([x, y, 0, c + seed], (i * 3 + c) * 4); }
      this.blades = this._buffer(v);
    }
    this.held = [];
  }
  close() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }

  _program({ v, f }) {
    const gl = this.gl, p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p);
    const at = {}, u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES) - 1; i >= 0; i--) { const { name } = gl.getActiveAttrib(p, i); at[name] = gl.getAttribLocation(p, name); }
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, at, u };
  }
  _buffer(data, type = this.gl.ARRAY_BUFFER) { const b = this.gl.createBuffer(); this.gl.bindBuffer(type, b); this.gl.bufferData(type, data, this.gl.STATIC_DRAW); return b; }
  _texture(src, smooth, w, h) {
    const gl = this.gl, t = gl.createTexture(), how = smooth ? gl.LINEAR : gl.NEAREST;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, how); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, how);
    return t;
  }

  // Everything that stays put for a whole hole.
  setHole(n) {
    if (n === this.n || this.lost) return;
    this._ready();
    this.n = n; this.look = { ...EARTH, snow: 1, crag: 1, ...LOOKS[HOLES[n].look] };
    const gl = this.gl, H = HOLES[n], L = land(n), W = (L.w - 1) * L.step, D = (L.h - 1) * L.step;
    for (const [kind, x] of this.held) gl['delete' + kind](x);
    this.held = [];
    const keep = (kind, x) => { this.held.push([kind, x]); return x; };
    this.box = [L.x0, L.y0, W, D];

    // The ground near the hole, with sunlight worked out by looking towards the sun over the hills.
    const near = new Float32Array(L.w * L.h * 7), Z = (i, j) => L.z[max(0, min(L.h - 1, j)) * L.w + max(0, min(L.w - 1, i))];
    const put = (out, k, x, y, z, gx, gy, sun) => { const m = 1 / hypot(gx, gy, 1); k *= 7; out[k] = x; out[k + 1] = y; out[k + 2] = z; out[k + 3] = -gx * m * 0.5 + 0.5; out[k + 4] = -gy * m * 0.5 + 0.5; out[k + 5] = m * 0.5 + 0.5; out[k + 6] = sun; };
    for (let j = 0; j < L.h; j++) for (let i = 0; i < L.w; i++) {
      const z = Z(i, j); let lit = 1;
      for (let s = 2; s < 60 && lit > 0; s *= 1.3) { const a = round(i + SUN[0] * s), b = round(j + SUN[1] * s); if (a < 0 || b < 0 || a >= L.w || b >= L.h) break; lit = min(lit, 1 - (Z(a, b) - z - SUN[2] * s * L.step) / (1 + s * 0.15)); }
      put(near, j * L.w + i, L.x0 + i * L.step, L.y0 + j * L.step, z, (Z(i + 1, j) - Z(i - 1, j)) / (2 * L.step), (Z(i, j + 1) - Z(i, j - 1)) / (2 * L.step), max(0.12, min(1, lit)));
    }
    this.near = this._mesh(near, L.w, L.h, keep);
    // The same heights for the grass, in two bytes each.
    let low = Infinity, top = -Infinity; for (const z of L.z) { low = min(low, z); top = max(top, z); }
    const tall = new Uint8Array(L.w * L.h * 4); this.span = [low, top - low || 1];
    L.z.forEach((z, k) => { const q = round((z - low) / this.span[1] * 65535); tall[k * 4] = q >> 8; tall[k * 4 + 1] = q & 255; });
    this.tall = keep('Texture', this._texture(tall, false, L.w, L.h)); this.grid = [L.w, L.h];

    // The mountains: rings that get wider apart, tucked under the ground near the hole.
    const cx = L.x0 + W / 2, cy = L.y0 + D / 2, spokes = 440, rings = 92, row = spokes + 1, far = new Float32Array(row * rings * 7), ry = D / W;
    const xs = new Float32Array(row * rings), ys = new Float32Array(row * rings), zs = new Float32Array(row * rings);
    for (let j = 0; j < rings; j++) for (let i = 0; i <= spokes; i++) {
      const k = j * row + i, a = (i % spokes) / spokes * PI * 2, r = W * 0.47 * Math.pow(1.039, j), s = 1 + (ry - 1) * max(0, 1 - j / 50), x = xs[k] = cx + cos(a) * r, y = ys[k] = cy + sin(a) * r * s;
      zs[k] = rawHeight(n, x, y) - (x > L.x0 && x < L.x0 + W && y > L.y0 && y < L.y0 + D ? 14 : 0);
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i <= spokes; i++) {
      // Which way each point faces, from its neighbors along the ring and across it.
      const k = j * row + i, a = j * row + (i + 1) % spokes, b = j * row + (i + spokes - 1) % spokes, c = min(rings - 1, j + 1) * row + i, d = max(0, j - 1) * row + i;
      const ux = xs[a] - xs[b], uy = ys[a] - ys[b], uz = zs[a] - zs[b], vx = xs[c] - xs[d], vy = ys[c] - ys[d], vz = zs[c] - zs[d], m = ux * vy - uy * vx || 1;
      put(far, k, xs[k], ys[k], zs[k], (uz * vy - uy * vz) / m, (ux * vz - uz * vx) / m, 1);
    }
    this.far = this._mesh(far, row, rings, keep);
    this._edge(near, L, keep);

    // Distances to every edge, one sample a yard. Areas far from an edge are filled in blocks.
    const w = min(512, ceil(W * 1.1)), h = min(1400, ceil(D * 1.1)), px = new Uint8Array(w * h * 4), B = 8;
    const paint = (channel, edge) => {
      for (let bj = 0; bj < h; bj += B) for (let bi = 0; bi < w; bi += B) {
        const at = (i, j) => edge(L.x0 + (i + 0.5) / w * W, L.y0 + (j + 0.5) / h * D), c = at(bi + B / 2, bj + B / 2), flat = abs(c) > 16;
        for (let j = bj; j < min(h, bj + B); j++) for (let i = bi; i < min(w, bi + B); i++) px[(j * w + i) * 4 + channel] = max(0, min(255, round(((flat ? c : at(i, j)) / 16 + 0.5) * 255)));
      }
    };
    const least = (list, edge) => (x, y) => { let s = 99; for (let i = 0; i < list.length; i++) s = min(s, edge(n, i, x, y)); return s; };
    paint(0, (x, y) => fairwayEdge(n, x, y)); paint(1, (x, y) => greenEdge(n, x, y));
    paint(2, least(H.sand, (_, i, x, y) => abs(x - H.sand[i][0]) + abs(y - H.sand[i][1]) > 60 ? 99 : sandEdge(n, i, x, y))); paint(3, least(H.water || [], waterEdge));
    this.shapes = keep('Texture', this._texture(px, true, w, h));

    this._plant(n, H, L, W, D, cx, cy, keep);
    const [a, b] = [H.line[0], H.line[H.line.length - 1]], m = hypot(b[0] - a[0], b[1] - a[1]); this.dir = [(b[0] - a[0]) / m, (b[1] - a[1]) / m];
  }

  // Trees a ball can hit, then trees, bushes and rocks for show, where they are out of play.
  _plant(n, H, L, W, D, cx, cy, keep) {
    const r = luck(n * 991 + 7), { trees, stone } = this.look, all = trees.reduce((s, t) => s + t[3], 0), own = trees !== EARTH.trees;
    this.things = [];
    const mix = (lo, hi) => { const u = 0.82 + r() * 0.32, a = rgb(lo), b = rgb(hi); return [a.map(x => x * u), b.map(x => x * u)]; };
    const add = (kind, x, y, tall, lo, hi, z = rawHeight(n, x, y)) => { const [a, b] = mix(lo, hi); this.things.push({ kind, x, y, tall, data: [x, y, z, tall, ...b, r() * 6.28, ...a] }); };
    const tree = (x, y, tall) => {
      // Neighbors tend to be alike: pines up the slopes, leafy trees lower down.
      const grove = sin(x * 0.031 + n * 2) + sin(y * 0.027 + n) + (r() - 0.5) * 1.6;
      let q = r() * all, pick = trees[0];
      for (const t of trees) { if ((q -= t[3]) < 0) { pick = t; break; } }
      if (own); else if (grove > 0.7 && pick[0] === 1 && pick[3] > 1) pick = EARTH.trees[r() < 0.6 ? 0 : 1]; else if (grove < -0.7 && pick[0] === 0) pick = EARTH.trees[r() < 0.6 ? 2 : 3];
      add(pick[0], x, y, tall * (pick[0] === 1 ? 0.84 : pick[0] === 0 ? 1.12 : 1.04), pick[1], pick[2]);
    };
    treesOf(n).forEach(([x, y], i) => tree(x, y, TREE.h * (0.95 + (i * 37 % 40) / 90)));
    const dry = (x, y, gap) => (H.water || []).every((b, i) => waterEdge(n, i, x, y) > gap), slope = (x, y, z) => hypot(rawHeight(n, x + 3, y) - z, rawHeight(n, x, y + 3) - z) / 3;
    for (let i = 0; i < 5200 && this.things.length < (H.few ? 150 : 1150); i++) {
      const q = r(), x = cx + (r() - 0.5) * (W + q * 900), y = -40 + r() * (D + 40 + q * 700);
      if (toLine(x, y, H.line) < LIMIT + 20 || !(H.water || []).every((b, k) => waterEdge(n, k, x, y) > 5 + (b.deep || 0) * 0.5)) continue;
      const z = rawHeight(n, x, y);
      if (z > 190 || slope(x, y, z) > 0.75) continue;
      tree(x, y, 14 + r() * 13);
    }
    const [dark, light] = stone, green = EARTH.trees[2];
    for (let i = 0, count = 0; i < 2400 && count < 190; i++) {
      const x = L.x0 + 8 + r() * (W - 16), y = -45 + r() * (D - 30), play = toLine(x, y, H.line);
      if (play < H.width / 2 + 9 || hypot(x - H.green[0], y - H.green[1]) < 28 || H.sand.some(b => hypot(x - b[0], y - b[1]) < b[2] * 1.3 + 3)) continue;
      const z = rawHeight(n, x, y), s = slope(x, y, z), shore = !dry(x, y, 5) && dry(x, y, 0.6);
      if ((s > 0.55 && play > 55 && dry(x, y, 0.6)) || shore || (play > LIMIT && r() < 0.06 && dry(x, y, 2))) { add(4, x, y, (play > LIMIT ? 1.5 + r() * 4 : 0.7 + r() * 1.3), dark, light, z - 0.15); count++; }
      else if (dry(x, y, 4) && s < 0.5 && r() < 0.13) { add(3, x, y, 0.9 + r() * 0.9, green[1], green[2], z - 0.1); count++; }
    }

    // Long soft shadows, lying away from the sun.
    const c = document.createElement('canvas'); c.width = min(1024, round(W * 2)); c.height = min(2048, round(D * 2));
    const g = c.getContext('2d'), kx = c.width / W, ky = c.height / D, turn = Math.atan2(-SUN[1], -SUN[0]), run = hypot(SUN[0], SUN[1]) / SUN[2];
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    const soft = document.createElement('canvas'); soft.width = soft.height = 64;
    const sg = soft.getContext('2d'), f = sg.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#000d'); f.addColorStop(0.65, '#000a'); f.addColorStop(1, '#0000'); sg.fillStyle = f; sg.fillRect(0, 0, 64, 64);
    for (const { kind, x, y, tall } of this.things) {
      if (x < L.x0 - 30 || x > L.x0 + W + 30 || y < L.y0 - 30 || y > L.y0 + D + 30) continue;
      const wide = tall * [0.22, 0.34, 0.16, 0.8, 0.8, 0.26][kind], long = kind < 3 || kind === 5 ? tall * run * 0.55 : wide * 1.2;
      g.setTransform(kx, 0, 0, ky, (x - L.x0) * kx, (y - L.y0) * ky); g.rotate(turn); g.drawImage(soft, -wide * 0.8, -wide, long * 2, wide * 2);
    }
    this.dark = keep('Texture', this._texture(c, true));
    this.seen = null;
  }

  // Sort the trees by how far off they are, so only close ones are drawn in full. Done again when the camera has moved a good way.
  _sort(cam) {
    if (this.seen && hypot(cam.x - this.seen[0], cam.y - this.seen[1]) < 12) return;
    this.seen = [cam.x, cam.y];
    const gl = this.gl, sets = this.shapes3.map(() => [[], [], []]);
    for (const t of this.things) { const d = hypot(t.x - cam.x, t.y - cam.y); sets[t.kind][d < NEAR ? 2 : d < MIDDLE ? 1 : 0].push(t); }
    const out = new Float32Array(this.things.length * 11); this.groups = []; let k = 0;
    sets.forEach((levels, kind) => levels.forEach((list, detail) => { if (!list.length) return; this.groups.push([this.shapes3[kind][detail], k, list.length]); for (const t of list) out.set(t.data, k++ * 11); }));
    this.sorted = out;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.crowd); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
  }

  _mesh(v, w, h, keep) {
    const gl = this.gl, i = new Uint16Array((w - 1) * (h - 1) * 6);
    for (let y = 0, k = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const a = y * w + x; i[k++] = a; i[k++] = a + 1; i[k++] = a + w; i[k++] = a + 1; i[k++] = a + w + 1; i[k++] = a + w; }
    return { v: keep('Buffer', this._buffer(v)), i: keep('Buffer', this._buffer(i, gl.ELEMENT_ARRAY_BUFFER)), n: i.length };
  }
  // A curtain hanging from the edge of the near ground, so no gap shows where it meets the mountains.
  _edge(near, L, keep) {
    const ids = [], { w, h } = L;
    for (let i = 0; i < w; i++) ids.push(i); for (let j = 1; j < h; j++) ids.push(j * w + w - 1);
    for (let i = w - 2; i >= 0; i--) ids.push((h - 1) * w + i); for (let j = h - 2; j >= 0; j--) ids.push(j * w);
    const v = new Float32Array(ids.length * 14);
    ids.forEach((id, k) => { const p = near.subarray(id * 7, id * 7 + 7); v.set(p, k * 14); v.set(p, k * 14 + 7); v[k * 14 + 9] -= 45; });
    const i = new Uint16Array((ids.length - 1) * 6);
    for (let k = 0; k < ids.length - 1; k++) i.set([0, 1, 2, 1, 3, 2].map(q => q + k * 2), k * 6);
    this.skirt = { v: keep('Buffer', this._buffer(v)), i: keep('Buffer', this._buffer(i, this.gl.ELEMENT_ARRAY_BUFFER)), n: i.length };
  }

  // cam: { x, y, z, right, up, ahead }, the last three being directions of length 1. lens: [width, height] of the view one yard away. cy: how far down the picture straight ahead is, 0 to 1.
  // near, far: the same as the other camera's, so the two share one depth buffer.
  draw(cam, lens, cy, time, blow, near, far) {
    if (this.lost || this.n < 0) return;
    this._ready();
    const gl = this.gl, { width: W, height: H } = this.canvas, { right, up, ahead } = cam, flat = hypot(ahead[0], ahead[1]) || 1, S = ahead[0] / flat, C = ahead[1] / flat;
    const eye = [cam.x, cam.y, cam.z], n = near, f = far;
    const dot = v => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]), sx = 2 / lens[0], sy = 2 / lens[1], oy = 1 - 2 * cy, A = (f + n) / (f - n), B = -2 * f * n / (f - n);
    const row = [[...right.map(q => q * sx), dot(right) * sx], [0, 1, 2, 3].map(i => i < 3 ? up[i] * sy + ahead[i] * oy : dot(up) * sy + dot(ahead) * oy), [...ahead.map(q => q * A), dot(ahead) * A + B], [...ahead, dot(ahead)]];
    const view = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) view[c * 4 + r] = row[r][c];
    gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
    const use = P => { gl.useProgram(P.p); gl.uniform3fv(P.u.eye, eye); if (P.u.sun) gl.uniform3fv(P.u.sun, SUN); if (P.u.time) gl.uniform1f(P.u.time, time); if (P.u.view) gl.uniformMatrix4fv(P.u.view, false, view); };
    const link = (loc, size, stride, off) => { if (loc === undefined) return; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); };
    const done = P => { for (const l of Object.values(P.at)) gl.disableVertexAttribArray(l); };
    const bind = (P, list) => list.forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[name], i); });
    // Trees first: they hide a lot of ground that then need not be painted.
    const T = this.wood; this._sort(cam); use(T);
    gl.uniform3fv(T.u.side, right); gl.uniform2fv(T.u.blow, blow);
    const tone = (P, list) => { for (const q of list) gl.uniform3fv(P.u[q], rgb(/\d$/.test(q) ? this.look[q.slice(0, -1)][+q.slice(-1)] : this.look[q])); };
    const own = [['spot', 4, 0], ['tint', 4, 16], ['deep', 3, 32]];
    for (const [m, first, count] of this.groups) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v); link(T.at.at, 3, 32, 0); link(T.at.out_, 3, 32, 12); link(T.at.kind, 2, 32, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
      if (this.many) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.crowd);
        for (const [name, size, off] of own) { link(T.at[name], size, 44, first * 44 + off); this.many.vertexAttribDivisorANGLE(T.at[name], 1); }
        this.many.drawElementsInstancedANGLE(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, count);
      } else for (let i = first; i < first + count; i++) {
        const q = this.sorted.subarray(i * 11, i * 11 + 11);
        gl.vertexAttrib4f(T.at.spot, ...q.subarray(0, 4)); gl.vertexAttrib4f(T.at.tint, ...q.subarray(4, 8)); gl.vertexAttrib3f(T.at.deep, ...q.subarray(8));
        gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
      }
    }
    if (this.many) for (const [name] of own) this.many.vertexAttribDivisorANGLE(T.at[name], 0);
    done(T);
    const Q = this.grass, count = floor(BLADES * this.rich);
    if (Q && count) {
      use(Q); tone(Q, ['rough0', 'rough1', 'tip']); bind(Q, [['shapes', this.shapes], ['dark', this.dark], ['tall', this.tall]]);
      gl.uniform4fv(Q.u.box, this.box); gl.uniform2fv(Q.u.grid, this.grid); gl.uniform2fv(Q.u.dir, this.dir); gl.uniform2fv(Q.u.span, this.span); gl.uniform2fv(Q.u.blow, blow);
      gl.uniform2f(Q.u.focus, cam.x + S * PATCH * 0.44, cam.y + C * PATCH * 0.44);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.blades); link(Q.at.at, 4, 16, 0); gl.drawArrays(gl.TRIANGLES, 0, count * 3); done(Q);
    }
    const G = this.ground; use(G); tone(G, ['rough0', 'rough1', 'wild0', 'wild1', 'rock0', 'rock1', 'wood', 'bank']); gl.uniform1f(G.u.snow, this.look.snow); gl.uniform1f(G.u.crag, this.look.crag);
    gl.uniform4fv(G.u.box, this.box); gl.uniform2fv(G.u.dir, this.dir); bind(G, [['shapes', this.shapes], ['dark', this.dark]]);
    for (const m of [this.near, this.skirt, this.far]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v); link(G.at.at, 3, 28, 0); link(G.at.lit, 4, 28, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    }
    done(G);
    const K = this.air; use(K);
    // The sky's corners, shifted because straight ahead is not the middle of the picture.
    gl.uniform3fv(K.u.right, right); gl.uniform3fv(K.u.up, up); gl.uniform3fv(K.u.ahead, ahead.map((q, i) => q - up[i] * oy * lens[1] / 2)); gl.uniform2f(K.u.lens, lens[0] / 2, lens[1] / 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); link(K.at.at, 2, 8, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); done(K);
  }
}
return Land;
})();
