// GTA VI lighting rig, Venice Sunset HDRI IBL, Three.js EffectComposer post-processing
// (Bloom + custom GTA VI color grading & animated 35mm film grain + ACES Filmic + Vignette),
// and software-WebGL + Android mobile performance guards.

import { GTA6_CONFIG } from './config.js';

export function buildLightingSectionSource() {
  const c = GTA6_CONFIG;
  return `const f5=(${c.hdriAzimuthOffset}-.5)*Math.PI*2,U5=Math.atan2(bE.z,bE.x),N5=new gC(0,f5-U5,0);function F5(){const g=O.useRef(null),hRef=O.useRef(null),rRef=O.useRef(null),{scene:A}=Te(),I=fI(C=>C.quality);return O.useEffect(()=>(A.add(g.current.target),window.__LIGHT_REFS={sun:g.current,hemi:hRef.current,rim:rRef.current},()=>{A.remove(g.current.target),window.__LIGHT_REFS=null}),[A]),O.useEffect(()=>{var t;const C=g.current,i=I==="ultra",e=i?80:48,m=!!window.__IS_MOBILE_DEVICE;C.shadow.mapSize.set(window.__IS_SW_GL?1024:m?2048:4096,window.__IS_SW_GL?1024:m?2048:4096);const B=C.shadow.camera;B.left=B.bottom=-e,B.right=B.top=e,B.updateProjectionMatrix(),(t=C.shadow.map)==null||t.dispose(),C.shadow.map=null},[I]),Wg(()=>{const C=dq(fI.getState().mode==="foot"),i=.5,e=Math.round(C.x/i)*i,B=Math.round(C.z/i)*i;g.current.position.set(e+bE.x*500,Math.max(45,bE.y*500+30),B+bE.z*500),g.current.target.position.set(e,0,B)}),b.jsxs(b.Fragment,{children:[b.jsx("hemisphereLight",{ref:hRef,args:["${c.hemiSky}","${c.hemiGround}",${c.hemiIntensity}]}),b.jsx("directionalLight",{ref:g,color:"${c.sunColor}",intensity:${c.sunIntensity},castShadow:!window.__IS_SW_GL,"shadow-bias":-1e-4,"shadow-normalBias":.02,"shadow-camera-near":1,"shadow-camera-far":1100}),b.jsx("directionalLight",{ref:rRef,position:[-bE.x*220,120,-bE.z*220],color:"${c.rimColor}",intensity:${c.rimIntensity},castShadow:!1}),b.jsx(a5,{files:"${c.hdriPath}",environmentIntensity:${c.hdriIntensity},environmentRotation:N5})]})}
`;
}

export function buildPostProcessingSectionSource() {
  const c = GTA6_CONFIG;
  return `const GTA6_GRADE_FRAG=\`
uniform float uSaturation;
uniform float uVibrance;
uniform float uContrast;
uniform float uGrainIntensity;

float gta6GrainHash(vec2 p, float t) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + fract(t * 0.371));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 col = max(inputColor.rgb, vec3(0.0));

  // 1. Filmic S-curve contrast (preserves deep twilight blacks & luminous sunset sky)
  vec3 sCurve = col * col * (3.0 - 2.0 * col);
  col = mix(col, sCurve, uContrast);

  // 2. GTA VI Leonida split-tone color grading (cool twilight-indigo shadows, warm golden-coral highlights)
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float shadowMask = pow(clamp(1.0 - luma, 0.0, 1.0), 2.1);
  float highMask = smoothstep(0.32, 0.92, luma);
  col += vec3(0.010, 0.004, 0.032) * shadowMask;
  col *= mix(vec3(1.0), vec3(1.045, 0.995, 0.945), highMask * 0.65);

  // 3. Vibrance-protected GTA VI saturation boost (rich turquoise water & neon/sunset without clipping)
  float maxC = max(col.r, max(col.g, col.b));
  float minC = min(col.r, min(col.g, col.b));
  float satNow = maxC - minC;
  float boost = 1.0 + uSaturation + uVibrance * (1.0 - clamp(satNow * 1.4, 0.0, 1.0));
  float lumaPost = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lumaPost), col, boost);

  // 4. Organic animated 35mm cinema film grain (stronger in midtones/shadows, clean in bright sky)
  vec2 grainCoord = uv * vec2(1280.0, 720.0);
  float g1 = gta6GrainHash(floor(grainCoord), time * 24.0);
  float g2 = gta6GrainHash(floor(grainCoord) + vec2(17.0, 31.0), time * 24.0 + 1.37);
  float grain = (g1 + g2 - 1.0) * 0.5;
  float grainWeight = mix(1.15, 0.32, smoothstep(0.18, 0.88, lumaPost));
  col += vec3(grain * uGrainIntensity * grainWeight);

  outputColor = vec4(clamp(col, 0.0, 1.0), inputColor.a);
}
\`;
class GTA6GradeEffect extends PB{constructor({blendFunction:g=vI.NORMAL,saturation:A=${c.saturation},vibrance:I=${c.vibrance},contrast:C=${c.contrast},grainIntensity:i=${c.filmGrainIntensity}}={}){super("GTA6CinematicGradeEffect",GTA6_GRADE_FRAG,{blendFunction:g,uniforms:new Map([["uSaturation",new rI(A)],["uVibrance",new rI(I)],["uContrast",new rI(C)],["uGrainIntensity",new rI(i)]])}),this.inputColorSpace=Qg}}
const GTA6GradePass=ao(GTA6GradeEffect);
function oX(){const g=fI(Q=>Q.quality),A=fI(Q=>Q.camMode),I=fI(Q=>Q.phase),C=g==="ultra",m=!!window.__IS_MOBILE_DEVICE,i=!m&&C&&I==="playing"&&(A==="orbit"||A==="lowtrack"||A==="roadside"),e=O.useRef(new JA(0,0)),B=O.useRef(null),t=O.useRef(new q);return Wg((Q,E)=>{const n=xA.boosting?.0016:0;e.current.x+=(n-e.current.x)*Math.min(1,E*6),e.current.y=e.current.x*.6,t.current.copy(xA.pos).setY(xA.pos.y+.8),B.current&&(B.current.target=t.current)}),window.__IS_SW_GL&&!WK.has("forcepost")?null:b.jsxs(fz,{multisampling:WK.has("noaa")||m||window.__IS_SW_GL?0:C?4:2,enableNormalPass:!1,children:[b.jsx(b.Fragment,{}),i?b.jsx(Nz,{ref:B,focusRange:.012,bokehScale:3.5,resolutionScale:.5}):b.jsx(b.Fragment,{}),b.jsx(Fz,{mipmapBlur:!0,luminanceThreshold:${c.bloomThreshold},luminanceSmoothing:${c.bloomSmoothing},intensity:${c.bloomIntensity},radius:${c.bloomRadius}}),b.jsx(Jz,{offset:e.current,radialModulation:!0,modulationOffset:.4}),b.jsx(Lz,{mode:vi.ACES_FILMIC}),b.jsx(GTA6GradePass,{saturation:${c.saturation},vibrance:${c.vibrance},contrast:${c.contrast},grainIntensity:${c.filmGrainIntensity}}),b.jsx(Yz,{offset:${c.vignetteOffset},darkness:${c.vignetteDarkness},blendFunction:vI.NORMAL})]},\`\${g}-\${i}-\${m}\`)}`;
}

export function buildBootSectionSource() {
  const c = GTA6_CONFIG;
  return `const __detectSwGl=(()=>{try{const c=document.createElement("canvas"),gl=c.getContext("webgl2")||c.getContext("webgl");if(!gl)return!0;const ext=gl.getExtension("WEBGL_debug_renderer_info"),gpu=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));gl.getExtension("WEBGL_lose_context")?.loseContext();return/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)}catch{return!1}})();window.__IS_SW_GL=__detectSwGl;if(__detectSwGl&&typeof document<"u")document.body.classList.add("sw-gl");function __SwPacer(){const{gl:g,advance:adv}=Te();return O.useEffect(()=>{if(!window.__IS_SW_GL)return;let alive=!0,tid=0;const waitAfterDraw=cb=>{const ctx=g.getContext();if(ctx&&typeof ctx.fenceSync==="function"){const sync=ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE,0);ctx.flush();const poll=()=>{if(!alive){sync&&ctx.deleteSync(sync);return}const st=sync&&ctx.getSyncParameter(sync,ctx.SYNC_STATUS);st===ctx.UNSIGNALED?tid=setTimeout(poll,8):(sync&&ctx.deleteSync(sync),tid=setTimeout(cb,120))};tid=setTimeout(poll,8)}else tid=setTimeout(cb,160)};const step=()=>{if(!alive)return;adv(performance.now()),waitAfterDraw(step)};tid=setTimeout(step,60);return()=>{alive=!1,clearTimeout(tid)}},[g,adv]),null}function vX(){const{gl:g,scene:A,camera:I}=Te();return O.useEffect(()=>{let C=!1;return(async()=>{if(window.__IS_SW_GL){await new Promise(e=>setTimeout(e,180)),C||fI.getState().setReady();return}const i=[];A.traverse(e=>{e.visible||(i.push(e),e.visible=!0)});try{await g.compileAsync(A,I)}catch{g.compile(A,I)}g.render(A,I),i.forEach(e=>e.visible=!1),await new Promise(e=>setTimeout(e,250)),C||fI.getState().setReady()})(),()=>{C=!0}},[g,A,I]),null}const pn=new URLSearchParams(location.search),Fa=pn.has("lite"),XK=window.__IS_SW_GL?1:pn.has("hq")?2:Fa?1:Math.min(window.devicePixelRatio,window.__IS_MOBILE_DEVICE?1.5:2);function TX(){const{scene:S}=Te();return O.useEffect(()=>{const L=new Lk;[["/models/landmarks/lingaraj-mandir.glb",0,1.05,0],["/models/landmarks/giet-campus.glb",1,.92,Math.PI],["/models/landmarks/bindu-sagar.glb",2,1.2,0],["/models/landmarks/khandagiri-udayagiri.glb",3,.62,0],["/models/landmarks/ram-mandir.glb",4,1.4,0]].forEach(([u,pi,sc,ry])=>{const pk=oC.parks[pi];pk&&L.load(u,g=>{const m=g.scene;m.position.set((pk.x0+pk.x1)*.5,.26,(pk.z0+pk.z1)*.5),m.scale.setScalar(sc),m.rotation.y=ry,m.traverse(o=>{o.isMesh&&(o.castShadow=!0,o.receiveShadow=!0,o.material&&(o.material.envMapIntensity=1.25))}),S.add(m)})})},[S]),Wg(({gl:g,scene:A,camera:I})=>{Hw.update()}),null}function bX(){const[g,A]=O.useState(XK),I=fI(C=>C.quality);return O.useEffect(()=>{!window.__IS_SW_GL&&!pn.has("hq")&&!Fa&&A(I==="ultra"?Math.min(window.devicePixelRatio,window.__IS_MOBILE_DEVICE?1.5:2):XK)},[I]),O.useEffect(()=>{pn.has("nointro")&&fI.getState().setPhase("ready");pn.has("autostart")&&fI.getState().setPhase("playing");const C=[ct("Enter",()=>{const{phase:i,setPhase:e}=fI.getState();i==="intro"?e("swoop"):(i==="ready"||i==="swoop")&&e("playing")}),ct("KeyH",()=>fI.getState().toggleHud()),ct("KeyC",()=>fI.getState().phase==="playing"&&fI.getState().cycleCam()),ct("KeyQ",()=>fI.getState().cycleQuality()),ct("KeyU",()=>fI.getState().toggleUnderglow()),ct("KeyM",()=>fI.getState().showToast(Hw.toggle()?"SOUND ON":"SOUND OFF"))];return()=>C.forEach(i=>i())},[]),b.jsxs(b.Fragment,{children:[b.jsxs(tZ,{frameloop:window.__IS_SW_GL?"demand":"always",shadows:!Fa&&!window.__IS_SW_GL,dpr:g,gl:{antialias:!window.__IS_SW_GL,powerPreference:"high-performance",toneMapping:qS,toneMappingExposure:${c.toneMappingExposure}},camera:{fov:58,near:.5,far:4e3,position:[380,8,175]},children:[b.jsx("fogExp2",{attach:"fog",args:["${c.fogHex}",aP]}),b.jsx(__SwPacer,{}),b.jsx(l5,{onDecline:()=>A(C=>Math.max(1,C-.25)),flipflops:3}),pn.has("stats")&&b.jsx(HW,{}),b.jsx(TX,{}),b.jsxs(O.Suspense,{fallback:null,children:[b.jsx(w5,{}),b.jsx(F5,{}),b.jsx(FV,{}),b.jsx(JV,{}),b.jsx(qV,{}),b.jsx(vV,{}),b.jsx(TV,{}),b.jsx(mX,{}),b.jsx(LX,{}),b.jsx(kX,{}),b.jsx(xX,{}),b.jsx(WorldSimulation,{}),pn.has("cars")&&b.jsx(z5,{}),b.jsxs(aW,{gravity:[0,-25,0],timeStep:1/60,interpolate:!0,updatePriority:-50,children:[b.jsx(k5,{}),b.jsx(bV,{}),b.jsx(tV,{}),b.jsx(DV,{}),b.jsx(yV,{}),b.jsx(rV,{}),b.jsx(UV,{})]}),b.jsx(hV,{}),!Fa&&b.jsx(oX,{}),b.jsx(vX,{})]})]}),b.jsx(yX,{}),b.jsx(rX,{}),b.jsx(YX,{}),b.jsx(WorldStudioUI,{}),b.jsx(MobileLiquidGlassHUD,{})]})}
`;
}
