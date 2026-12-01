// Android / Mobile Auto-Landscape Manager & Liquid Glass HUD Controllers.
// Exports pure, deterministic logic helpers for Node unit testing and generates the runtime
// React component + analog touch input bridge injected into the bundled Three.js/R3F app.

/**
 * Pure detection helper for Android & touch mobile devices (plus ?mobile=1 test override).
 */
export function isAndroidOrMobile({
  userAgent = '',
  maxTouchPoints = 0,
  innerWidth = 1280,
  innerHeight = 720,
  search = '',
  coarsePointer = false,
} = {}) {
  const params = new URLSearchParams(search || '');
  if (params.has('mobile') || params.has('touch')) {
    const val = params.get('mobile') ?? params.get('touch');
    return val !== '0' && val !== 'false';
  }
  const ua = String(userAgent || '');
  if (/Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  const shortSide = Math.min(innerWidth || 0, innerHeight || 0);
  return Boolean((coarsePointer || maxTouchPoints > 0) && shortSide > 0 && shortSide <= 920);
}

/**
 * Pure analog thumbstick math: converts pointer delta into clamped normalized axes,
 * deadzone-filtered steering/throttle, and visual knob offset.
 */
export function computeJoystickOutput(dx, dy, maxRadius = 46, deadzone = 0.12) {
  const dist = Math.hypot(dx, dy);
  if (dist <= 1e-6) {
    return {
      knobX: 0,
      knobY: 0,
      x: 0,
      y: 0,
      steer: 0,
      throttle: 0,
      magnitude: 0,
      active: false,
    };
  }
  const clampedDist = Math.min(dist, maxRadius);
  const nx = dx / dist;
  const ny = dy / dist;
  const rawMag = clampedDist / maxRadius;
  const knobX = nx * clampedDist;
  const knobY = ny * clampedDist;

  if (rawMag < deadzone) {
    return {
      knobX,
      knobY,
      x: 0,
      y: 0,
      steer: 0,
      throttle: 0,
      magnitude: 0,
      active: true,
    };
  }

  const scaled = (rawMag - deadzone) / (1 - deadzone);
  // Subtle non-linear response curve for precise low-speed steering and crisp full lock
  const curved = Math.pow(scaled, 1.25);
  const x = +(nx * curved).toFixed(4);
  const y = +(-ny * curved).toFixed(4); // Up on screen = positive forward

  return {
    knobX,
    knobY,
    x,
    y,
    steer: x,
    throttle: y,
    magnitude: +curved.toFixed(4),
    active: true,
  };
}

/**
 * Pure check for whether the portrait-to-landscape orientation lock overlay should display.
 */
export function shouldShowRotateOverlay({
  isMobile = false,
  innerWidth = 1280,
  innerHeight = 720,
  cssLandscapeActive = false,
} = {}) {
  if (!isMobile || cssLandscapeActive) return false;
  return innerHeight > innerWidth;
}

/**
 * Replaces h5() with analog-touch-aware driving controls + exposes window.__TOUCH_INPUT.
 */
export function buildTouchInputBridgeSource() {
  return `const __touchAnalog={steer:0,throttle:0,walkX:0,walkY:0,gas:!1,brake:!1,drift:!1,boost:!1,heliUp:!1,heliDown:!1};const __detectMobileInit=(()=>{try{const p=new URLSearchParams(location.search);if(p.has("mobile")||p.has("touch")){const v=p.get("mobile")??p.get("touch");return v!=="0"&&v!=="false"}const ua=navigator.userAgent||"";if(/Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua))return!0;const coarse=window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;return(coarse||navigator.maxTouchPoints>0)&&Math.min(window.innerWidth,window.innerHeight)<=920}catch{return!1}})();window.__IS_MOBILE_DEVICE=__detectMobileInit;window.__TOUCH_INPUT={analog:__touchAnalog,press(code){if(!Wh.has(code)){const s=Ua.get(code);s&&s.forEach(fn=>fn());Wh.add(code)}},release(code){Wh.delete(code)},tap(code){const s=Ua.get(code);s&&s.forEach(fn=>fn())},reset(){Wh.clear();__touchAnalog.steer=0;__touchAnalog.throttle=0;__touchAnalog.walkX=0;__touchAnalog.walkY=0;__touchAnalog.gas=!1;__touchAnalog.brake=!1;__touchAnalog.drift=!1;__touchAnalog.boost=!1;__touchAnalog.heliUp=!1;__touchAnalog.heliDown=!1}};window.addEventListener("blur",()=>window.__TOUCH_INPUT.reset());document.addEventListener("visibilitychange",()=>{document.hidden&&window.__TOUCH_INPUT.reset()});function h5(){const g=tB("KeyW","ArrowUp")?1:0,A=tB("KeyS","ArrowDown")?1:0,I=tB("KeyA","ArrowLeft")?1:0,C=tB("KeyD","ArrowRight")?1:0,kT=g-A,kS=C-I,pT=(__touchAnalog.gas?1:0)-(__touchAnalog.brake?1:0),tT=pT!==0?pT:__touchAnalog.throttle;return{throttle:Math.max(-1,Math.min(1,kT!==0?kT:tT)),steer:Math.max(-1,Math.min(1,kS!==0?kS:__touchAnalog.steer)),handbrake:tB("Space")||__touchAnalog.drift,boost:tB("ShiftLeft","ShiftRight")||__touchAnalog.boost}}`;
}

/**
 * Replaces digital-only foot walking read so analog Liquid Glass thumbstick smoothly walks in 360 deg.
 */
export function buildFootTouchInputPatch() {
  return `const kbD=(tB("KeyW","ArrowUp")?1:0)-(tB("KeyS","ArrowDown")?1:0),kbC=(tB("KeyD","ArrowRight")?1:0)-(tB("KeyA","ArrowLeft")?1:0),D=kbD!==0?kbD:__touchAnalog.walkY,c=kbC!==0?kbC:__touchAnalog.walkX;if(Math.abs(D)>.01||Math.abs(c)>.01){const w=Jq.value;aa.set(Math.sin(w),0,Math.cos(w));const y=-aa.z,p=aa.x;let R=aa.x*D+y*c,J=aa.z*D+p*c;const U=Math.hypot(R,J)||1,mag=Math.min(1,Math.hypot(D,c));R/=U,J/=U;const F=(tB("ShiftLeft","ShiftRight")||__touchAnalog.boost)?HK:SV;r=R*F*mag,l=J*F*mag}`;
}

/**
 * Builds the runtime MobileLiquidGlassHUD React component injected alongside yX, rX, YX.
 */
export function buildMobileHudComponentSource() {
  return `function MobileLiquidGlassHUD(){
  const phase=fI(s=>s.phase);
  const mode=fI(s=>s.mode);
  const hud=fI(s=>s.hud);
  const ready=fI(s=>s.ready);
  const [isMobile,setIsMobile]=O.useState(()=>!!window.__IS_MOBILE_DEVICE);
  const [isPortrait,setIsPortrait]=O.useState(()=>typeof window<"u"?window.innerHeight>window.innerWidth:!1);
  const [cssLandscape,setCssLandscape]=O.useState(!1);
  const [lockMsg,setLockMsg]=O.useState("");
  const [muted,setMuted]=O.useState(!1);
  const [activeBtns,setActiveBtns]=O.useState({});
  const stickRef=O.useRef(null);
  const knobRef=O.useRef(null);
  const stickPidRef=O.useRef(null);
  const cssLandRef=O.useRef(!1);

  O.useEffect(()=>{cssLandRef.current=cssLandscape},[cssLandscape]);

  const attemptLandscapeLock=O.useCallback(async(fromGesture=!1,allowCssFallback=!1)=>{
    try{
      if(fromGesture){
        const el=document.documentElement;
        if(!document.fullscreenElement){
          const req=el.requestFullscreen||el.webkitRequestFullscreen||el.mozRequestFullScreen;
          if(req)try{await req.call(el)}catch{}
        }
      }
      if(screen.orientation&&typeof screen.orientation.lock==="function"){
        try{
          await screen.orientation.lock("landscape");
          setCssLandscape(!1);
          setLockMsg("");
          return!0;
        }catch{
          try{
            await screen.orientation.lock("landscape-primary");
            setCssLandscape(!1);
            setLockMsg("");
            return!0;
          }catch{}
        }
      }
    }catch{}
    if(allowCssFallback&&window.innerHeight>window.innerWidth){
      setCssLandscape(!0);
      setLockMsg("Landscape mode active");
      return!0;
    }
    return!1;
  },[]);

  O.useEffect(()=>{
    const check=()=>{
      const p=new URLSearchParams(location.search);
      const forced=p.has("mobile")||p.has("touch")?(p.get("mobile")??p.get("touch"))!=="0":null;
      const ua=/Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent||"");
      const coarse=window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;
      const mob=forced!==null?forced:(ua||((coarse||navigator.maxTouchPoints>0)&&Math.min(window.innerWidth,window.innerHeight)<=920));
      window.__IS_MOBILE_DEVICE=mob;
      setIsMobile(mob);
      const port=window.innerHeight>window.innerWidth;
      setIsPortrait(port);
      if(!port)setCssLandscape(!1);
    };
    check();
    window.addEventListener("resize",check);
    window.addEventListener("orientationchange",check);
    screen.orientation&&screen.orientation.addEventListener&&screen.orientation.addEventListener("change",check);
    return()=>{
      window.removeEventListener("resize",check);
      window.removeEventListener("orientationchange",check);
      screen.orientation&&screen.orientation.removeEventListener&&screen.orientation.removeEventListener("change",check);
    };
  },[]);

  O.useEffect(()=>{
    document.body.classList.toggle("mobile-hud",isMobile);
    document.body.classList.toggle("mobile-css-landscape",isMobile&&cssLandscape);
    if(isMobile){
      // Attempt silent orientation lock without triggering non-gesture fullscreen warning
      attemptLandscapeLock(!1,!1);
      const onFirstGesture=()=>{
        attemptLandscapeLock(!0,!1);
        window.removeEventListener("pointerdown",onFirstGesture);
      };
      window.addEventListener("pointerdown",onFirstGesture,{passive:!0});
      return()=>{
        window.removeEventListener("pointerdown",onFirstGesture);
        document.body.classList.remove("mobile-hud","mobile-css-landscape");
      };
    }
    return()=>{document.body.classList.remove("mobile-hud","mobile-css-landscape")};
  },[isMobile,cssLandscape,attemptLandscapeLock]);

  O.useEffect(()=>{
    document.body.dataset.state=phase;
  },[phase]);

  const setBtnState=(name,val)=>{
    setActiveBtns(prev=>prev[name]===val?prev:{...prev,[name]:val});
  };

  const updateStick=(clientX,clientY)=>{
    const el=stickRef.current;
    if(!el)return;
    const rect=el.getBoundingClientRect();
    const cx=rect.left+rect.width*.5;
    const cy=rect.top+rect.height*.5;
    let dx=clientX-cx;
    let dy=clientY-cy;
    if(cssLandRef.current){
      // Remap pointer axes cleanly when CSS 90deg landscape fallback is active
      const rdx=dy;
      const rdy=-dx;
      dx=rdx;
      dy=rdy;
    }
    const maxR=Math.max(36,Math.min(rect.width,rect.height)*.38);
    const dist=Math.hypot(dx,dy);
    const clamped=Math.min(dist,maxR);
    const nx=dist>1e-5?dx/dist:0;
    const ny=dist>1e-5?dy/dist:0;
    const rawMag=clamped/maxR;
    if(knobRef.current){
      knobRef.current.style.transform=\`translate3d(\${(nx*clamped).toFixed(1)}px,\${(ny*clamped).toFixed(1)}px,0)\`;
    }
    const dead=.12;
    if(rawMag<dead){
      __touchAnalog.steer=0;
      __touchAnalog.throttle=0;
      __touchAnalog.walkX=0;
      __touchAnalog.walkY=0;
      return;
    }
    const curved=Math.pow((rawMag-dead)/(1-dead),1.25);
    const ax=nx*curved;
    const ay=-ny*curved;
    __touchAnalog.steer=ax;
    __touchAnalog.throttle=ay;
    __touchAnalog.walkX=ax;
    __touchAnalog.walkY=ay;
  };

  const resetStick=()=>{
    stickPidRef.current=null;
    __touchAnalog.steer=0;
    __touchAnalog.throttle=0;
    __touchAnalog.walkX=0;
    __touchAnalog.walkY=0;
    if(knobRef.current)knobRef.current.style.transform="translate3d(0px,0px,0)";
    setBtnState("stick",!1);
  };

  const onStickDown=e=>{
    if(stickPidRef.current!==null)return;
    e.preventDefault();
    e.stopPropagation();
    stickPidRef.current=e.pointerId;
    e.currentTarget.setPointerCapture&&e.currentTarget.setPointerCapture(e.pointerId);
    setBtnState("stick",!0);
    updateStick(e.clientX,e.clientY);
  };
  const onStickMove=e=>{
    if(e.pointerId!==stickPidRef.current)return;
    e.preventDefault();
    updateStick(e.clientX,e.clientY);
  };
  const onStickUp=e=>{
    if(e.pointerId!==stickPidRef.current)return;
    e.preventDefault();
    resetStick();
  };

  const holdProps=(key,flagName)=>({
    onPointerDown:e=>{
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture&&e.currentTarget.setPointerCapture(e.pointerId);
      if(flagName)__touchAnalog[flagName]=!0;
      if(key)window.__TOUCH_INPUT.press(key);
      setBtnState(flagName||key,!0);
    },
    onPointerUp:e=>{
      e.preventDefault();
      if(flagName)__touchAnalog[flagName]=!1;
      if(key)window.__TOUCH_INPUT.release(key);
      setBtnState(flagName||key,!1);
    },
    onPointerCancel:()=>{
      if(flagName)__touchAnalog[flagName]=!1;
      if(key)window.__TOUCH_INPUT.release(key);
      setBtnState(flagName||key,!1);
    },
    onLostPointerCapture:()=>{
      if(flagName)__touchAnalog[flagName]=!1;
      if(key)window.__TOUCH_INPUT.release(key);
      setBtnState(flagName||key,!1);
    },
    onContextMenu:e=>e.preventDefault()
  });

  const handleStartTap=async e=>{
    e.preventDefault();
    e.currentTarget.blur();
    await attemptLandscapeLock(!0,!0);
    const st=fI.getState();
    if(st.phase==="intro")st.setPhase("swoop");
    else if(st.phase==="ready"||st.phase==="swoop")st.setPhase("playing");
  };

  const handleEnterLandscape=async e=>{
    e.preventDefault();
    e.currentTarget.blur();
    await attemptLandscapeLock(!0,!0);
  };

  const promptText=fI(s=>s.prompt);
  if(!isMobile)return null;

  const mobileHint=promptText==="FIND_CAR"
    ? "Use the left stick to walk to your car · Hold RUN to sprint"
    : promptText==="ENTER_CAR"
      ? "Tap DRIVE to enter your car"
      : "";

  const showRotate=isPortrait&&!cssLandscape;
  const showPlayHud=phase==="playing"&&hud&&!showRotate;
  const showMobileStart=ready&&phase!=="playing"&&!showRotate;

  return b.jsxs(b.Fragment,{children:[
    showRotate&&b.jsx("div",{className:"lg-rotate-gate",role:"dialog","aria-modal":"true","aria-label":"Rotate device to landscape mode",children:b.jsxs("div",{className:"lg-rotate-card",children:[
      b.jsx("div",{className:"lg-rotate-icon","aria-hidden":"true",children:b.jsx("svg",{viewBox:"0 0 64 64",width:"56",height:"56",fill:"none",children:[
        b.jsx("rect",{x:"18",y:"8",width:"28",height:"48",rx:"6",stroke:"currentColor",strokeWidth:"2.5",className:"lg-phone-outline"}),
        b.jsx("line",{x1:"28",y1:"14",x2:"36",y2:"14",stroke:"currentColor",strokeWidth:"2.2",strokeLinecap:"round"}),
        b.jsx("circle",{cx:"32",cy:"49",r:"2",fill:"currentColor"}),
        b.jsx("path",{d:"M51 22C55 27 56 35 52 42",stroke:"#2ee6ff",strokeWidth:"2.4",strokeLinecap:"round"}),
        b.jsx("path",{d:"M49 38L52 43L57 40",stroke:"#2ee6ff",strokeWidth:"2.4",strokeLinecap:"round",strokeLinejoin:"round"})
      ]})}),
      b.jsx("h2",{className:"lg-rotate-title",children:"LANDSCAPE MODE"}),
      b.jsx("p",{className:"lg-rotate-desc",children:"Rotate your phone sideways for full-screen Vice Coast driving and Liquid Glass touch controls."}),
      b.jsx("button",{type:"button",className:"lg-btn lg-btn-primary lg-rotate-cta","data-landscape-lock":"true",onClick:handleEnterLandscape,children:"ENTER LANDSCAPE"}),
      lockMsg&&b.jsx("span",{className:"lg-rotate-note",children:lockMsg})
    ]})}),

    showMobileStart&&b.jsx("div",{className:"lg-start-wrap",children:b.jsx("button",{type:"button",className:"lg-btn lg-btn-primary lg-start-cta","data-start":"true",onClick:handleStartTap,children:phase==="intro"?"SKIP INTRO":"TAP TO PLAY"})}),

    showPlayHud&&b.jsxs("div",{className:"lg-hud","data-testid":"mobile-liquid-glass-hud",children:[
      mobileHint&&b.jsx("div",{className:"lg-mobile-hint",children:mobileHint}),
      /* Top compact Liquid Glass utility dock */
      b.jsxs("div",{className:"lg-util-bar",children:[
        b.jsxs("button",{type:"button",className:"lg-btn lg-util-btn",tabIndex:-1,"aria-label":"Open World Studio",onClick:e=>{e.currentTarget.blur();window.__WORLD_STORE&&window.__WORLD_STORE.getState().toggleStudio()},children:[
          b.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[
            b.jsx("line",{x1:"4",y1:"21",x2:"4",y2:"14"}),
            b.jsx("line",{x1:"4",y1:"10",x2:"4",y2:"3"}),
            b.jsx("line",{x1:"12",y1:"21",x2:"12",y2:"12"}),
            b.jsx("line",{x1:"12",y1:"8",x2:"12",y2:"3"}),
            b.jsx("line",{x1:"20",y1:"21",x2:"20",y2:"16"}),
            b.jsx("line",{x1:"20",y1:"12",x2:"20",y2:"3"})
          ]}),
          b.jsx("span",{children:"STUDIO"})
        ]}),
        b.jsxs("button",{type:"button",className:"lg-btn lg-util-btn",tabIndex:-1,"aria-label":"Open Street Atlas",onClick:e=>{e.currentTarget.blur();window.__WORLD_STORE&&window.__WORLD_STORE.getState().toggleAtlas()},children:[
          b.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[
            b.jsx("polygon",{points:"1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"}),
            b.jsx("line",{x1:"8",y1:"2",x2:"8",y2:"18"}),
            b.jsx("line",{x1:"16",y1:"6",x2:"16",y2:"22"})
          ]}),
          b.jsx("span",{children:"ATLAS"})
        ]}),
        b.jsxs("button",{type:"button",className:"lg-btn lg-util-btn",tabIndex:-1,"aria-label":"Switch camera",onClick:e=>{e.currentTarget.blur();window.__TOUCH_INPUT.tap("KeyC")},children:[
          b.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[
            b.jsx("path",{d:"M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"}),
            b.jsx("circle",{cx:"12",cy:"13",r:"4"})
          ]}),
          b.jsx("span",{children:"CAM"})
        ]}),
        b.jsxs("button",{type:"button",className:"lg-btn lg-util-btn",tabIndex:-1,"aria-label":muted?"Unmute sound":"Mute sound",onClick:e=>{e.currentTarget.blur();window.__TOUCH_INPUT.tap("KeyM");setMuted(m=>!m)},children:[
          b.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:muted?[
            b.jsx("polygon",{points:"11 5 6 9 2 9 2 15 6 15 11 19 11 5"}),
            b.jsx("line",{x1:"23",y1:"9",x2:"17",y2:"15"}),
            b.jsx("line",{x1:"17",y1:"9",x2:"23",y2:"15"})
          ]:[
            b.jsx("polygon",{points:"11 5 6 9 2 9 2 15 6 15 11 19 11 5"}),
            b.jsx("path",{d:"M15.54 8.46a5 5 0 0 1 0 7.07"}),
            b.jsx("path",{d:"M19.07 4.93a10 10 0 0 1 0 14.14"})
          ]}),
          b.jsx("span",{children:muted?"MUTED":"SFX"})
        ]}),
        b.jsxs("button",{type:"button",className:"lg-btn lg-util-btn",tabIndex:-1,"aria-label":"Lock landscape fullscreen",onClick:handleEnterLandscape,children:[
          b.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[
            b.jsx("polyline",{points:"15 3 21 3 21 9"}),
            b.jsx("polyline",{points:"9 21 3 21 3 15"}),
            b.jsx("line",{x1:"21",y1:"3",x2:"14",y2:"10"}),
            b.jsx("line",{x1:"3",y1:"21",x2:"10",y2:"14"})
          ]}),
          b.jsx("span",{children:"FULL"})
        ]})
      ]}),

      /* Bottom-Left: Liquid Glass Analog Thumbstick */
      b.jsx("div",{className:"lg-left-zone",children:b.jsxs("div",{ref:stickRef,className:\`lg-stick-base \${activeBtns.stick?"active":""}\`,role:"slider","aria-label":mode==="car"?"Steering joystick":"Movement joystick",onPointerDown:onStickDown,onPointerMove:onStickMove,onPointerUp:onStickUp,onPointerCancel:onStickUp,onLostPointerCapture:resetStick,onContextMenu:e=>e.preventDefault(),children:[
        b.jsx("div",{className:"lg-stick-ring"}),
        b.jsx("span",{className:"lg-stick-dir lg-dir-n","aria-hidden":"true",children:"▲"}),
        b.jsx("span",{className:"lg-stick-dir lg-dir-s","aria-hidden":"true",children:"▼"}),
        b.jsx("span",{className:"lg-stick-dir lg-dir-w","aria-hidden":"true",children:"◀"}),
        b.jsx("span",{className:"lg-stick-dir lg-dir-e","aria-hidden":"true",children:"▶"}),
        b.jsx("div",{ref:knobRef,className:"lg-stick-knob",children:b.jsx("div",{className:"lg-stick-specular"})})
      ]})}),

      /* Bottom-Right: Mode-Adaptive Liquid Glass Controls (Car / Bike / Heli / Foot) */
      b.jsx("div",{className:"lg-right-zone",children:mode==="car"?b.jsxs("div",{className:"lg-drive-cluster",children:[
        b.jsxs("div",{className:"lg-drive-top",children:[
          b.jsxs("button",{type:"button",className:\`lg-btn lg-action-orb lg-drift \${activeBtns.drift?"pressed":""}\`,tabIndex:-1,"aria-label":"Drift handbrake",...holdProps("Space","drift"),children:[
            b.jsx("span",{className:"lg-orb-label",children:"DRIFT"})
          ]}),
          b.jsxs("button",{type:"button",className:\`lg-btn lg-action-orb lg-nitro \${activeBtns.boost?"pressed":""}\`,tabIndex:-1,"aria-label":"Nitro boost",...holdProps("ShiftLeft","boost"),children:[
            b.jsx("span",{className:"lg-orb-label",children:"NITRO"})
          ]})
        ]}),
        b.jsxs("div",{className:"lg-pedal-row",children:[
          b.jsxs("button",{type:"button",className:\`lg-btn lg-pedal lg-brake \${activeBtns.brake?"pressed":""}\`,tabIndex:-1,"aria-label":"Brake and reverse",...holdProps(null,"brake"),children:[
            b.jsx("span",{className:"lg-pedal-bars","aria-hidden":"true"}),
            b.jsx("span",{className:"lg-pedal-label",children:"REV"})
          ]}),
          b.jsxs("button",{type:"button",className:\`lg-btn lg-pedal lg-gas \${activeBtns.gas?"pressed":""}\`,tabIndex:-1,"aria-label":"Accelerate gas",...holdProps(null,"gas"),children:[
            b.jsx("span",{className:"lg-pedal-bars","aria-hidden":"true"}),
            b.jsx("span",{className:"lg-pedal-label",children:"GAS"})
          ]})
        ]})
      ]}):mode==="bike"?b.jsxs("div",{className:"lg-drive-cluster",children:[
        b.jsxs("div",{className:"lg-drive-top",children:[
          b.jsxs("button",{type:"button",className:"lg-btn lg-action-orb lg-drift",tabIndex:-1,"aria-label":"Ring bicycle bell",onClick:e=>{e.currentTarget.blur();window.__WORLD_API&&window.__WORLD_API.ringBell()},children:[
            b.jsx("span",{className:"lg-orb-label",children:"BELL"})
          ]}),
          b.jsxs("button",{type:"button",className:\`lg-btn lg-action-orb lg-nitro \${activeBtns.boost?"pressed":""}\`,tabIndex:-1,"aria-label":"Sprint pedal",...holdProps("ShiftLeft","boost"),children:[
            b.jsx("span",{className:"lg-orb-label",children:"SPRINT"})
          ]})
        ]}),
        b.jsxs("div",{className:"lg-pedal-row",children:[
          b.jsxs("button",{type:"button",className:\`lg-btn lg-pedal lg-brake \${activeBtns.brake?"pressed":""}\`,tabIndex:-1,"aria-label":"Bike brake",...holdProps(null,"brake"),children:[
            b.jsx("span",{className:"lg-pedal-bars","aria-hidden":"true"}),
            b.jsx("span",{className:"lg-pedal-label",children:"BRK"})
          ]}),
          b.jsxs("button",{type:"button",className:\`lg-btn lg-pedal lg-gas \${activeBtns.gas?"pressed":""}\`,tabIndex:-1,"aria-label":"Pedal forward",...holdProps(null,"gas"),children:[
            b.jsx("span",{className:"lg-pedal-bars","aria-hidden":"true"}),
            b.jsx("span",{className:"lg-pedal-label",children:"PEDAL"})
          ]})
        ]})
      ]}):mode==="heli"?b.jsxs("div",{className:"lg-drive-cluster",children:[
        b.jsxs("div",{className:"lg-drive-top",children:[
          b.jsxs("button",{type:"button",className:\`lg-btn lg-action-orb lg-drift \${activeBtns.heliDown?"pressed":""}\`,tabIndex:-1,"aria-label":"Descend helicopter",...holdProps(null,"heliDown"),children:[
            b.jsx("span",{className:"lg-orb-label",children:"DOWN"})
          ]}),
          b.jsxs("button",{type:"button",className:\`lg-btn lg-action-orb lg-nitro \${activeBtns.heliUp?"pressed":""}\`,tabIndex:-1,"aria-label":"Ascend helicopter",...holdProps(null,"heliUp"),children:[
            b.jsx("span",{className:"lg-orb-label",children:"UP"})
          ]})
        ]}),
        b.jsxs("div",{className:"lg-pedal-row",children:[
          b.jsxs("button",{type:"button",className:\`lg-btn lg-pedal lg-brake \${activeBtns.brake?"pressed":""}\`,tabIndex:-1,"aria-label":"Fly backward",...holdProps(null,"brake"),children:[
            b.jsx("span",{className:"lg-pedal-bars","aria-hidden":"true"}),
            b.jsx("span",{className:"lg-pedal-label",children:"BACK"})
          ]}),
          b.jsxs("button",{type:"button",className:\`lg-btn lg-pedal lg-gas \${activeBtns.gas?"pressed":""}\`,tabIndex:-1,"aria-label":"Fly forward",...holdProps(null,"gas"),children:[
            b.jsx("span",{className:"lg-pedal-bars","aria-hidden":"true"}),
            b.jsx("span",{className:"lg-pedal-label",children:"FWD"})
          ]})
        ]})
      ]}):b.jsxs("div",{className:"lg-foot-cluster",children:[
        b.jsxs("button",{type:"button",className:"lg-btn lg-action-orb lg-enter-car",tabIndex:-1,"aria-label":"Enter car",onClick:e=>{e.currentTarget.blur();window.__WORLD_API?window.__WORLD_API.setMode("car"):window.__TOUCH_INPUT.tap("KeyF")},children:[
          b.jsx("span",{className:"lg-orb-label",children:"DRIVE"})
        ]}),
        b.jsxs("button",{type:"button",className:\`lg-btn lg-action-orb lg-sprint \${activeBtns.boost?"pressed":""}\`,tabIndex:-1,"aria-label":"Hold to sprint",...holdProps("ShiftLeft","boost"),children:[
          b.jsx("span",{className:"lg-orb-label",children:"RUN"})
        ]})
      ]})})
    ]})
  ]});
}`;
}
