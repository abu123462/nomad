// GLSL for the NOMAD world: ridged-noise terrain, sky dome, ocean surface and caustic seabed.

export const noise2D = /* glsl */ `
vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy));
  vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
  i=mod(i,289.0);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0;
  vec3 h=abs(x)-0.5;
  vec3 ox=floor(x+0.5);
  vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g;
  g.x=a0.x*x0.x+h.x*x0.y;
  g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
`;

export const terrainVertex = /* glsl */ `
${noise2D}
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNormal2;
varying float vHeight;

float ridged(vec2 p){
  float sum=0.0, amp=0.55, freq=1.0, prev=1.0;
  for(int i=0;i<6;i++){
    float n=1.0-abs(snoise(p*freq));
    n=n*n;
    sum+=n*amp*prev;
    prev=n;
    freq*=2.03; amp*=0.5;
  }
  return sum;
}

float heightAt(vec2 xz){
  // mountains fade out towards the coast (negative z) and open a valley at x=0
  float coast = smoothstep(-265.0, -160.0, xz.y);
  float valley = mix(0.18, 1.0, smoothstep(6.0, 70.0, abs(xz.x + sin(xz.y*0.02)*14.0)));
  float r = ridged(xz*0.0105 + vec2(3.1, 7.7));
  float base = snoise(xz*0.004)*0.5+0.5;
  float h = (r*62.0 + base*18.0) * valley * coast;
  return h - 14.0 + (1.0-coast)*-8.0;
}

void main(){
  vec4 wp = modelMatrix*vec4(position,1.0);
  float h = heightAt(wp.xz);
  float e = 1.2;
  float hx = heightAt(wp.xz+vec2(e,0.0));
  float hz = heightAt(wp.xz+vec2(0.0,e));
  vNormal2 = normalize(vec3(h-hx, e, h-hz));
  wp.y += h;
  vHeight = h;
  vWorld = wp.xyz;
  gl_Position = projectionMatrix*viewMatrix*wp;
}
`;

export const terrainFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec3 uCamPos;
varying vec3 vWorld;
varying vec3 vNormal2;
varying float vHeight;

void main(){
  vec3 n = normalize(vNormal2);
  float slope = 1.0 - n.y;
  vec3 rock = mix(vec3(0.16,0.15,0.16), vec3(0.28,0.24,0.22), smoothstep(-10.0,30.0,vHeight));
  vec3 grass = vec3(0.12,0.16,0.11);
  vec3 col = mix(grass, rock, smoothstep(0.05, 0.35, slope + vHeight*0.012));
  float snowLine = 26.0 + slope*28.0;
  float snow = smoothstep(snowLine-4.0, snowLine+4.0, vHeight) * smoothstep(0.75,0.35,slope);
  col = mix(col, vec3(0.93,0.92,0.95), snow);

  float diff = max(dot(n, uSunDir), 0.0);
  vec3 sunCol = vec3(1.0,0.66,0.42);
  vec3 skyCol = vec3(0.36,0.42,0.62);
  vec3 lit = col*(sunCol*diff*1.35 + skyCol*(0.35+0.25*n.y));
  // rim light on ridges facing the sun
  lit += sunCol*pow(1.0-max(dot(n, normalize(uCamPos-vWorld)),0.0),4.0)*0.18*diff;

  float d = length(uCamPos - vWorld);
  float fog = 1.0 - exp(-pow(d*uFogDensity, 1.6));
  // height fog in valleys
  fog = max(fog, smoothstep(2.0, -14.0, vWorld.y)*0.55);
  gl_FragColor = vec4(mix(lit, uFogColor, clamp(fog,0.0,1.0)), 1.0);
  #include <colorspace_fragment>
}
`;

export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition);
  vec4 p = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0);
  gl_Position = p.xyww;
}
`;

export const skyFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform float uUnder;
uniform vec3 uFogColor;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 zenith = vec3(0.07,0.10,0.22);
  vec3 mid = vec3(0.42,0.36,0.52);
  vec3 horizon = vec3(1.0,0.58,0.36);
  vec3 col = mix(horizon, mid, smoothstep(0.0,0.22,h));
  col = mix(col, zenith, smoothstep(0.2,0.75,h));
  col = mix(col, vec3(0.55,0.32,0.30), smoothstep(0.0,-0.25,h));
  float s = max(dot(d, uSunDir),0.0);
  col += vec3(1.0,0.72,0.45)*pow(s,8.0)*0.55;
  col += vec3(1.0,0.86,0.66)*pow(s,350.0)*3.0;
  col = mix(col, uFogColor, uUnder);
  gl_FragColor = vec4(col,1.0);
  #include <colorspace_fragment>
}
`;

export const oceanVertex = /* glsl */ `
uniform float uTime;
uniform float uCalm;
varying vec3 vWorld;
varying vec3 vN;
float wave(vec2 p, vec2 dir, float freq, float speed, float amp){
  return sin(dot(p, dir)*freq + uTime*speed)*amp;
}
void main(){
  vec4 wp = modelMatrix*vec4(position,1.0);
  vec2 p = wp.xz;
  float h = wave(p, normalize(vec2(1.0,0.6)), 0.08, 1.1, 0.9)
          + wave(p, normalize(vec2(-0.7,1.0)), 0.13, 1.6, 0.45)
          + wave(p, normalize(vec2(0.2,-1.0)), 0.31, 2.2, 0.18);
  float e = 0.5;
  float hx = wave(p+vec2(e,0.0), normalize(vec2(1.0,0.6)), 0.08, 1.1, 0.9)
          + wave(p+vec2(e,0.0), normalize(vec2(-0.7,1.0)), 0.13, 1.6, 0.45)
          + wave(p+vec2(e,0.0), normalize(vec2(0.2,-1.0)), 0.31, 2.2, 0.18);
  float hz = wave(p+vec2(0.0,e), normalize(vec2(1.0,0.6)), 0.08, 1.1, 0.9)
          + wave(p+vec2(0.0,e), normalize(vec2(-0.7,1.0)), 0.13, 1.6, 0.45)
          + wave(p+vec2(0.0,e), normalize(vec2(0.2,-1.0)), 0.31, 2.2, 0.18);
  // While the camera crosses the surface, flatten the water around it so passing crests
  // can't flip the view above/below water; far waves are untouched.
  float amp = mix(1.0, smoothstep(6.0, 70.0, length(p - cameraPosition.xz)), uCalm);
  h *= amp; hx *= amp; hz *= amp;
  vN = normalize(vec3(h-hx, e, h-hz));
  wp.y += h;
  vWorld = wp.xyz;
  gl_Position = projectionMatrix*viewMatrix*wp;
}
`;

export const oceanFragment = /* glsl */ `
${noise2D}
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec3 vWorld;
varying vec3 vN;
void main(){
  vec3 V = normalize(cameraPosition - vWorld);
  vec2 q = vWorld.xz*0.35;
  vec3 n = normalize(vN + vec3(snoise(q+uTime*0.3), 0.0, snoise(q.yx-uTime*0.25))*0.12);
  bool below = cameraPosition.y < vWorld.y;
  vec3 col;
  if(!below){
    float fres = pow(1.0 - max(dot(n, V),0.0), 4.0);
    vec3 deep = vec3(0.01,0.16,0.22);
    vec3 shallow = vec3(0.05,0.47,0.52);
    vec3 skyRef = vec3(1.0,0.6,0.42);
    col = mix(deep, shallow, 0.35 + 0.35*n.y);
    col = mix(col, skyRef, clamp(fres*0.9,0.0,1.0));
    vec3 R = reflect(-V, n);
    float spec = pow(max(dot(R, uSunDir),0.0), 220.0);
    float glitter = pow(max(dot(R, uSunDir),0.0), 18.0)*smoothstep(0.55,1.0,snoise(vWorld.xz*1.8+uTime));
    col += vec3(1.0,0.82,0.6)*(spec*4.0 + glitter*1.2);
  } else {
    // looking up from below: bright snell's window with dancing ripples
    float win = smoothstep(0.55, 0.95, V.y*-1.0);
    float rip = snoise(vWorld.xz*0.25+uTime*0.4)*0.5+0.5;
    col = mix(vec3(0.03,0.32,0.38), vec3(0.75,0.95,0.92), win*(0.6+0.4*rip));
  }
  float d = length(cameraPosition - vWorld);
  float fog = 1.0 - exp(-pow(d*uFogDensity, 1.5));
  gl_FragColor = vec4(mix(col, uFogColor, clamp(fog,0.0,1.0)), 1.0);
  #include <colorspace_fragment>
}
`;

export const seabedFragment = /* glsl */ `
${noise2D}
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec3 vWorld;
float caustic(vec2 p){
  float c = 0.0;
  for(int i=0;i<3;i++){
    float fi = float(i);
    vec2 o = vec2(uTime*0.12*(fi+1.0), -uTime*0.09*(2.0-fi));
    c += pow(1.0-abs(snoise(p*(0.9+fi*0.45)+o)), 6.0);
  }
  return c;
}
void main(){
  vec2 p = vWorld.xz*0.12;
  float c = caustic(p);
  vec3 sand = vec3(0.10,0.30,0.32) + snoise(vWorld.xz*0.05)*0.03;
  vec3 col = sand + vec3(0.55,0.95,0.9)*c*0.55;
  float d = length(cameraPosition - vWorld);
  float fog = 1.0 - exp(-pow(d*uFogDensity, 1.4));
  gl_FragColor = vec4(mix(col, uFogColor, clamp(fog,0.0,1.0)), 1.0);
  #include <colorspace_fragment>
}
`;

export const simpleWorldVertex = /* glsl */ `
varying vec3 vWorld;
void main(){
  vec4 wp = modelMatrix*vec4(position,1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix*viewMatrix*wp;
}
`;

export const raysFragment = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying vec2 vUv;
void main(){
  float beam = 0.0;
  for(int i=0;i<7;i++){
    float fi=float(i);
    float x = fract(fi*0.137+0.1) ;
    float w = 0.04+0.06*fract(fi*0.71);
    float sway = sin(uTime*0.3+fi*1.7)*0.03;
    beam += smoothstep(w, 0.0, abs(vUv.x - x - sway*(1.0-vUv.y)));
  }
  float fade = smoothstep(0.0,0.6,vUv.y)*smoothstep(1.0,0.75,vUv.y);
  gl_FragColor = vec4(vec3(0.7,1.0,0.95), beam*fade*0.1*uOpacity);
}
`;

export const uvVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
`;
