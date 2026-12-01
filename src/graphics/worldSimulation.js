// Runtime 3D World Simulation, Procedural Web Audio, Vehicles (Bicycle & Helicopter),
// Living Instanced NPCs, Yellow Cabs & City Buses, Police Cruisers with Pursuit AI,
// Hero Car Attachments, Character Styler, Time-of-Day Rig, and 11 Cinematic Cameras.

import {
  CAMERA_MODES,
  CAR_PRESETS,
  CHARACTER_PRESETS,
  DENSITY_LEVELS,
  LANDMARKS,
  TIME_OF_DAY_PRESETS,
  TRAVERSAL_MODES,
} from './worldPresets.js';

export function buildExtendedStorePatch() {
  const camIds = JSON.stringify(CAMERA_MODES.map((c) => c.id));
  const camLabels = JSON.stringify(
    Object.fromEntries(CAMERA_MODES.map((c) => [c.id, `CAM · ${c.label}`])),
  );
  return `const py=${camIds},D5=${camLabels},`;
}

export function buildExtendedPositionHelpersPatch() {
  return `function dq(g){const m=fI.getState().mode;if(m==="bike"&&window.__WORLD_RUNTIME)return window.__WORLD_RUNTIME.bikePos;if(m==="heli"&&window.__WORLD_RUNTIME)return window.__WORLD_RUNTIME.heliPos;return(g||m==="foot")?XI.pos:xA.pos}function M5(g){const m=fI.getState().mode;if(m==="bike"&&window.__WORLD_RUNTIME)return window.__WORLD_RUNTIME.bikeYaw;if(m==="heli"&&window.__WORLD_RUNTIME)return window.__WORLD_RUNTIME.heliYaw;return(g||m==="foot")?XI.yaw:xA.yaw}`;
}

export function buildExtendedCameraSource() {
  return `function UV(){
  const{camera:g}=Te(),A=g,I=O.useRef(new q(Math.sin(xA.yaw),0,Math.cos(xA.yaw))),C=O.useRef(new q),i=O.useRef(fV),e=O.useRef(st.yaw),B=O.useRef({t:0,from:new q,fromLook:new q,fromFov:50,started:!1}),t=O.useRef({mode:"chase",orbit:0,roadside:new q,hasRoadside:!1,side:1}),Q=O.useRef(8),{world:E,rapier:n}=hs(),a=O.useRef(null);
  const r=(h,u,D)=>{D.subVectors(u,h);const c=D.length();if(c<.01)return c;D.divideScalar(c),a.current||(a.current=new n.Ray({x:0,y:0,z:0},{x:0,y:0,z:1})),a.current.origin={x:h.x,y:h.y,z:h.z},a.current.dir={x:D.x,y:D.y,z:D.z};const w=E.castRay(a.current,c,!0,void 0,void 0,void 0,void 0,y=>{var R;const p=(R=y.parent())==null?void 0:R.userData;return(p==null?void 0:p.type)==="building"});return w?w.timeOfImpact:c};
  const l=(h,u)=>{const D=h.distanceTo(u);if(D<.01)return u;const c=r(h,u,Et),w=c<D?Math.max(1.2,c-.6):D;return Q.current=w<Q.current?w:Q.current+(w-Q.current)*.06,u.copy(h).addScaledVector(Et,Math.min(D,Q.current))};
  return Wg((h,u)=>{
    if(tQ&&tQ.length===6){A.position.set(tQ[0],tQ[1],tQ[2]),A.lookAt(tQ[3],tQ[4],tQ[5]);return}
    const D=Math.min(u,.1),stNow=fI.getState(),c=stNow.phase,modeNow=stNow.mode;
    if(c==="intro"){
      stNow.ready&&(i.current+=D);
      const F=Math.min(1,i.current/dV),v=vK(F)*.55+F*.45;
      pV.getPoint(v,A.position),GV.getPoint(v,C.current),A.lookAt(C.current),A.fov=48,A.updateProjectionMatrix(),F>=1&&stNow.setPhase("swoop");
      return;
    }
    const rt=window.__WORLD_RUNTIME;
    const tgtPos=modeNow==="bike"&&rt?rt.bikePos:modeNow==="heli"&&rt?rt.heliPos:modeNow==="foot"?XI.pos:xA.pos;
    const tgtYaw=modeNow==="bike"&&rt?rt.bikeYaw:modeNow==="heli"&&rt?rt.heliYaw:modeNow==="foot"?XI.yaw:xA.yaw;
    const tgtSpd=modeNow==="bike"&&rt?rt.bikeSpeed:modeNow==="heli"&&rt?rt.heliSpeed:modeNow==="foot"?XI.speed:xA.speed;

    Fy.set(Math.sin(tgtYaw),0,Math.cos(tgtYaw));
    if(modeNow==="car"&&xA.vel.lengthSq()>9){
      Ky.set(xA.vel.x,0,xA.vel.z).normalize();
      xA.speed<0&&Ky.negate();
      Fy.lerp(Ky,.35).normalize();
    }
    I.current.lerp(Fy,1-Math.exp(-4.8*D)).normalize();
    kV(I.current,Ce,In);

    const y=c==="playing"?stNow.camMode:"chase";
    if(modeNow==="foot"&&y==="chase"){
      if(XI.speed>.5||c!=="playing"){
        const Z=Math.atan2(Math.sin(XI.yaw-e.current),Math.cos(XI.yaw-e.current));
        e.current+=Z*Math.min(1,(c==="playing"?2.2:6)*D);
      }
      Jq.value=e.current;
      const F=Math.sin(e.current),v=Math.cos(e.current),f=Math.min(1,XI.speed/5.6),K=2.9+f*1;
      Ce.set(XI.pos.x-F*K-v*.55,1.78+f*.15,XI.pos.z-v*K+F*.55);
      In.set(XI.pos.x+F*2-v*.55,1.42,XI.pos.z+v*2+F*.55);
      if(c==="playing"||c==="ready"){
        l(ra.set(XI.pos.x,1.6,XI.pos.z),Ce);
        A.position.lerp(Ce,1-Math.exp(-6*D));
        C.current.lerp(In,1-Math.exp(-10*D));
        A.lookAt(C.current);
        A.fov+=(BQ()+f*4-A.fov)*(1-Math.exp(-3*D));
        A.updateProjectionMatrix();
        return;
      }
    }

    if(c==="swoop"){
      const F=B.current;
      F.started||(F.started=!0,F.t=0,F.from.copy(A.position),F.fromLook.copy(C.current),F.fromFov=A.fov);
      F.t+=D/MV;
      const v=vK(Math.min(1,F.t));
      A.position.lerpVectors(F.from,Ce,v);
      A.position.y+=Math.sin(v*Math.PI)*6*(1-v);
      C.current.lerpVectors(F.fromLook,In,Math.min(1,v*1.25));
      A.lookAt(C.current);
      A.fov=ae.lerp(F.fromFov,BQ(),v);
      A.updateProjectionMatrix();
      F.t>=1&&stNow.setPhase("ready");
      return;
    }

    const p=t.current;
    y!==p.mode&&(p.mode=y,p.hasRoadside=!1,p.orbit=Math.atan2(A.position.x-tgtPos.x,A.position.z-tgtPos.z));
    ot.set(Math.sin(tgtYaw),0,Math.cos(tgtYaw));
    Jy.set(-ot.z,0,ot.x);
    let R=BQ();
    const altBase=tgtPos.y+(modeNow==="heli"?1.8:modeNow==="bike"?1.15:modeNow==="foot"?1.35:.85);

    if(y==="orbit"){
      p.orbit+=D*.34;
      const rad=modeNow==="heli"?17:modeNow==="bike"?6.2:9.5;
      A.position.set(tgtPos.x+Math.sin(p.orbit)*rad,altBase+2.1+Math.sin(p.orbit*.7)*1.1,tgtPos.z+Math.cos(p.orbit)*rad);
      C.current.set(tgtPos.x,altBase,tgtPos.z);
      R=BQ()-8;
    }else if(y==="closechase"){
      const dist=modeNow==="heli"?11.5:modeNow==="bike"?3.4:4.6;
      const ht=modeNow==="heli"?3.6:modeNow==="bike"?1.85:1.65;
      Ce.copy(tgtPos).addScaledVector(I.current,-dist);
      Ce.y=tgtPos.y+ht;
      modeNow!=="heli"&&l(ra.set(tgtPos.x,altBase,tgtPos.z),Ce);
      A.position.lerp(Ce,1-Math.exp(-9*D));
      C.current.lerp(Et.copy(tgtPos).addScaledVector(I.current,6).setY(altBase+.15),1-Math.exp(-14*D));
      R=BQ()+6;
    }else if(y==="lowtrack"){
      Ce.copy(tgtPos).addScaledVector(Jy,modeNow==="heli"?10:5.2).addScaledVector(ot,1.5+Math.abs(tgtSpd)*.04);
      Ce.y=Math.max(.55,tgtPos.y+(modeNow==="heli"?-.8:.55));
      A.position.lerp(Ce,1-Math.exp(-5*D));
      C.current.lerp(Et.set(tgtPos.x,altBase,tgtPos.z),1-Math.exp(-14*D));
      R=BQ()-4;
    }else if(y==="drone"){
      Ce.copy(tgtPos).addScaledVector(I.current,-26);
      Ce.y=tgtPos.y+28;
      A.position.lerp(Ce,1-Math.exp(-2*D));
      C.current.lerp(Et.copy(tgtPos).addScaledVector(I.current,10).setY(altBase),1-Math.exp(-4*D));
      R=BQ()-6;
    }else if(y==="helinews"){
      p.orbit+=D*.18;
      Ce.set(tgtPos.x+Math.sin(p.orbit)*24,tgtPos.y+22,tgtPos.z+Math.cos(p.orbit)*24);
      A.position.lerp(Ce,1-Math.exp(-2.8*D));
      C.current.lerp(Et.set(tgtPos.x,altBase,tgtPos.z),1-Math.exp(-8*D));
      R=36;
    }else if(y==="skyline"){
      Ce.set(tgtPos.x+38,Math.max(18,tgtPos.y+18),tgtPos.z+46);
      A.position.lerp(Ce,1-Math.exp(-2.2*D));
      C.current.lerp(Et.set(tgtPos.x-12,altBase+4,tgtPos.z-16),1-Math.exp(-6*D));
      R=34;
    }else if(y==="coastal"){
      Ce.set(Math.min(460,tgtPos.x+42),Math.max(9,tgtPos.y+8),tgtPos.z-32);
      A.position.lerp(Ce,1-Math.exp(-2.4*D));
      C.current.lerp(Et.set(tgtPos.x,altBase+1.5,tgtPos.z+6),1-Math.exp(-7*D));
      R=44;
    }else if(y==="topdown"){
      const hTop=modeNow==="heli"?Math.max(58,tgtPos.y+42):46+Math.min(26,Math.abs(tgtSpd)*.7);
      Ce.set(tgtPos.x-I.current.x*4,hTop,tgtPos.z-I.current.z*4);
      A.position.lerp(Ce,1-Math.exp(-5.5*D));
      C.current.lerp(Et.set(tgtPos.x+I.current.x*5,tgtPos.y,tgtPos.z+I.current.z*5),1-Math.exp(-10*D));
      R=48;
    }else if(y==="roadside"){
      const F=Et.subVectors(p.roadside,tgtPos);
      if(!p.hasRoadside||F.length()>140||F.length()<3.5||(F.dot(ot)<-28&&F.length()>28)){
        p.side=-p.side;
        const f=28+Math.abs(tgtSpd)*1.5;
        ra.copy(tgtPos).setY(Math.max(1.2,tgtPos.y+1.1));
        const K=[[f,7*p.side],[f,-7*p.side],[f*.6,3*p.side],[f*.35,0],[-14,4*p.side]];
        let Z=!1;
        for(const[AA,BA]of K){
          p.roadside.copy(tgtPos).addScaledVector(ot,AA).addScaledVector(Jy,BA).setY(Math.max(1.2,tgtPos.y+1.1));
          if(r(ra,p.roadside,Et)>=ra.distanceTo(p.roadside)-.01){Z=!0;break}
        }
        Z||p.roadside.copy(tgtPos).addScaledVector(ot,-10).setY(Math.max(3.5,tgtPos.y+3.5));
        p.hasRoadside=!0;
      }
      A.position.copy(p.roadside);
      C.current.lerp(Et.set(tgtPos.x,altBase,tgtPos.z),1-Math.exp(-20*D));
      const v=A.position.distanceTo(tgtPos);
      R=ae.clamp(900/Math.max(v,1),14,45);
    }else if(y==="hood"){
      const fwdOff=modeNow==="heli"?2.4:modeNow==="bike"?.45:modeNow==="foot"?.25:2.05;
      const yOff=modeNow==="heli"?1.35:modeNow==="bike"?1.45:modeNow==="foot"?1.62:.62;
      A.position.copy(tgtPos).addScaledVector(ot,fwdOff).setY(tgtPos.y+yOff);
      C.current.copy(tgtPos).addScaledVector(ot,32).setY(tgtPos.y+yOff+.15);
      R=BQ()+12;
    }else{
      if(modeNow==="heli"){
        Ce.copy(tgtPos).addScaledVector(I.current,-16.5);
        Ce.y=tgtPos.y+6.2;
        In.copy(tgtPos).addScaledVector(I.current,9).setY(tgtPos.y+1.2);
        A.position.lerp(Ce,1-Math.exp(-5.5*D));
        C.current.lerp(In,1-Math.exp(-9*D));
        R=BQ()+Math.min(10,tgtSpd*.2);
      }else if(modeNow==="bike"){
        Ce.copy(tgtPos).addScaledVector(I.current,-4.6);
        Ce.y=tgtPos.y+2.25;
        l(ra.set(tgtPos.x,tgtPos.y+1.3,tgtPos.z),Ce);
        A.position.lerp(Ce,1-Math.exp(-7*D));
        C.current.lerp(Et.copy(tgtPos).addScaledVector(I.current,4.5).setY(tgtPos.y+1.2),1-Math.exp(-12*D));
        R=BQ()+Math.min(7,Math.abs(tgtSpd)*.35);
      }else{
        In.y+=.2;
        l(ra.copy(xA.pos).setY(xA.pos.y+1.4),Ce);
        A.position.lerp(Ce,1-Math.exp(-7*D));
        C.current.lerp(In,1-Math.exp(-12*D));
        if(c==="ready"){
          const v=qB.t;
          A.position.y+=Math.sin(v*.8)*.006;
          A.position.addScaledVector(Et.set(-I.current.z,0,I.current.x),Math.sin(v*.5)*.004);
        }
        const F=Math.abs(xA.speed)/GC.maxSpeed;
        R=BQ()+F*10+(xA.boosting?9:0);
      }
    }

    const J=Math.max(0,1-(qB.t-xA.lastCrash)/.45);
    const U=(modeNow==="car"&&xA.boosting&&y!=="roadside"?.04:0)+J*.35;
    U>0&&A.position.add(Et.set((Math.random()-.5)*U,(Math.random()-.5)*U,(Math.random()-.5)*U));
    A.lookAt(C.current);
    A.fov+=(R-A.fov)*(1-Math.exp((y==="roadside"?-8:-3)*D));
    A.updateProjectionMatrix();
  }),null;
}`;
}

export function buildWorldSimulationSource() {
  const payload = JSON.stringify({
    tod: TIME_OF_DAY_PRESETS,
    modes: TRAVERSAL_MODES,
    cars: CAR_PRESETS,
    chars: CHARACTER_PRESETS,
    cams: CAMERA_MODES,
    landmarks: LANDMARKS,
    density: DENSITY_LEVELS,
  });

  return `
const __WORLD_DATA=${payload};
window.__WORLD_DATA=__WORLD_DATA;

const __WORLD_RUNTIME={
  bikePos:new q(yn.pos.x+4.2,.16,yn.pos.z-6),
  bikeYaw:Math.PI,
  bikeSpeed:0,
  bikeLean:0,
  bikePedal:0,
  heliPos:new q(386,.22,172),
  heliVel:new q(0,0,0),
  heliYaw:Math.PI*1.15,
  heliPitch:0,
  heliRoll:0,
  heliRotor:0,
  heliSpeed:0,
  policeUnits:[],
  protagonistScene:null,
  protagonistGroupRef:null,
  carHandling:{speedMul:1,accelMul:1,gripMul:1},
  audio:{ctx:null,master:null,sirenOsc1:null,sirenOsc2:null,sirenGain:null,heliOsc:null,heliNoiseGain:null,heliGain:null,ambGain:null,init:!1},
};
window.__WORLD_RUNTIME=__WORLD_RUNTIME;

const __WORLD_STORE=mW((set,get)=>({
  tod:"golden",
  carPreset:"vice_gt",
  charPreset:"leonida_explorer",
  npcDensity:"med",
  trafficDensity:"med",
  policeMode:"patrol",
  sirenOn:!1,
  studioOpen:!1,
  atlasOpen:!1,
  activeTab:"modes",
  setTod:id=>{
    const p=__WORLD_DATA.tod.find(x=>x.id===id)||__WORLD_DATA.tod[0];
    set({tod:p.id});
    fI.getState().showToast("TIME · "+p.label.toUpperCase());
  },
  cycleTod:()=>{
    const idx=__WORLD_DATA.tod.findIndex(x=>x.id===get().tod);
    const next=__WORLD_DATA.tod[(idx+1)%__WORLD_DATA.tod.length];
    get().setTod(next.id);
  },
  setCarPreset:id=>{
    const p=__WORLD_DATA.cars.find(x=>x.id===id)||__WORLD_DATA.cars[0];
    __WORLD_RUNTIME.carHandling={speedMul:p.speedMul,accelMul:p.accelMul,gripMul:p.gripMul};
    fI.setState({paint:0});
    set({carPreset:p.id,sirenOn:p.attachment==="police"?get().sirenOn:!1});
    fI.getState().showToast("CAR · "+p.label.toUpperCase());
  },
  setCharPreset:id=>{
    const p=__WORLD_DATA.chars.find(x=>x.id===id)||__WORLD_DATA.chars[0];
    set({charPreset:p.id});
    __applyCharacterStyle(p);
    fI.getState().showToast("CHARACTER · "+p.label.toUpperCase());
  },
  setNpcDensity:v=>{set({npcDensity:v});fI.getState().showToast("PEDESTRIANS · "+v.toUpperCase())},
  setTrafficDensity:v=>{set({trafficDensity:v});fI.getState().showToast("TRAFFIC · "+v.toUpperCase())},
  setPoliceMode:v=>{
    set({policeMode:v});
    if(v==="chase"){
      bC.heat=Math.max(bC.heat,3);
      bC.lastOffense=qB.t;
      fI.getState().setWanted(3,!1);
      fI.getState().showToast("POLICE PURSUIT ACTIVE");
    }else if(v==="off"){
      bC.heat=0;
      fI.getState().setWanted(0,!1);
      fI.getState().showToast("POLICE · OFF");
    }else{
      bC.heat=0;
      fI.getState().setWanted(0,!1);
      fI.getState().showToast("POLICE · PATROL");
    }
  },
  toggleSiren:()=>{
    const next=!get().sirenOn;
    set({sirenOn:next});
    fI.getState().showToast(next?"SIREN ON":"SIREN OFF");
  },
  setStudioOpen:v=>set({studioOpen:v,atlasOpen:v?!1:get().atlasOpen}),
  toggleStudio:()=>{
    const next=!get().studioOpen;
    set({studioOpen:next,atlasOpen:next?!1:get().atlasOpen});
  },
  setAtlasOpen:v=>set({atlasOpen:v,studioOpen:v?!1:get().studioOpen}),
  toggleAtlas:()=>{
    const next=!get().atlasOpen;
    set({atlasOpen:next,studioOpen:next?!1:get().studioOpen});
  },
  setActiveTab:tab=>set({activeTab:tab}),
}));
window.__WORLD_STORE=__WORLD_STORE;

function __applyCharacterStyle(preset){
  const root=__WORLD_RUNTIME.protagonistScene;
  if(!root||!preset)return;
  const tint=new HA(preset.tint);
  const emissive=new HA(preset.emissive);
  root.traverse(obj=>{
    if(!obj.isMesh||!obj.material)return;
    const mats=Array.isArray(obj.material)?obj.material:[obj.material];
    mats.forEach(mat=>{
      if(!mat)return;
      if(!mat.userData.__origColor&&mat.color){
        mat.userData.__origColor=mat.color.clone();
      }
      const name=(obj.name+" "+(mat.name||"")).toLowerCase();
      const isSkin=/head|face|skin|hair|eye|mouth|teeth|hand/.test(name);
      if(mat.color&&mat.userData.__origColor){
        if(isSkin){
          mat.color.copy(mat.userData.__origColor);
        }else{
          mat.color.copy(mat.userData.__origColor).multiply(tint);
        }
      }
      if(mat.emissive&&!isSkin){
        mat.emissive.copy(emissive);
        mat.emissiveIntensity=.35;
      }
    });
  });
}

function __resolveLandmarks(){
  return __WORLD_DATA.landmarks.map(lm=>{
    if(lm.parkIndex>=0&&oC&&oC.parks&&oC.parks[lm.parkIndex]){
      const pk=oC.parks[lm.parkIndex];
      return{...lm,x:Math.round((pk.x0+pk.x1)*.5),z:Math.round(pk.z1+8)};
    }
    return lm;
  });
}

function __switchTraversalMode(nextMode){
  const st=fI.getState();
  const prev=st.mode;
  if(prev===nextMode)return;
  const curPos=dq(prev==="foot").clone();
  const curYaw=M5(prev==="foot");

  if(nextMode==="foot"){
    const body=XI.body;
    const gx=Math.max(-368,Math.min(410,curPos.x+2.6));
    const gz=Math.max(-368,Math.min(368,curPos.z));
    if(body){
      body.setEnabled(!0);
      body.setTranslation({x:gx,y:.95,z:gz},!0);
      body.setLinvel({x:0,y:0,z:0},!0);
    }
    XI.pos.set(gx,0,gz);
    XI.yaw=curYaw;
    XI.entering=!1;
    if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!0;
    st.setMode("foot");
    st.setPrompt(null);
    st.showToast("MODE · ON FOOT");
  }else if(nextMode==="car"){
    if(XI.body)XI.body.setEnabled(!1);
    if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!1;
    XI.entering=!1;
    st.setMode("car");
    st.setPrompt(null);
    st.showToast("MODE · DRIVING CAR");
  }else if(nextMode==="bike"){
    if(XI.body)XI.body.setEnabled(!1);
    if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!1;
    XI.entering=!1;
    if(__WORLD_RUNTIME.bikePos.distanceTo(curPos)>28||prev==="heli"){
      __WORLD_RUNTIME.bikePos.set(Math.max(-365,Math.min(405,curPos.x+2.2)),0,Math.max(-365,Math.min(365,curPos.z)));
      __WORLD_RUNTIME.bikeYaw=curYaw;
    }
    __WORLD_RUNTIME.bikeSpeed=0;
    st.setMode("bike");
    st.setPrompt(null);
    st.showToast("MODE · BICYCLE (B = BELL)");
  }else if(nextMode==="heli"){
    if(XI.body)XI.body.setEnabled(!1);
    if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!1;
    XI.entering=!1;
    if(__WORLD_RUNTIME.heliPos.distanceTo(curPos)>55){
      __WORLD_RUNTIME.heliPos.set(Math.max(-360,Math.min(405,curPos.x)),Math.max(28,curPos.y+28),Math.max(-360,Math.min(360,curPos.z)));
      __WORLD_RUNTIME.heliYaw=curYaw;
    }else{
      __WORLD_RUNTIME.heliPos.y=Math.max(__WORLD_RUNTIME.heliPos.y,26);
    }
    __WORLD_RUNTIME.heliVel.set(0,0,0);
    st.setMode("heli");
    st.setPrompt(null);
    st.showToast("MODE · HELICOPTER (SPACE UP · SHIFT DOWN)");
  }
}

function __teleportPlayerTo(x,z,label){
  const st=fI.getState();
  const mode=st.mode;
  const tx=Math.max(-365,Math.min(405,x));
  const tz=Math.max(-365,Math.min(365,z));
  if(mode==="foot"&&XI.body){
    XI.body.setTranslation({x:tx,y:.95,z:tz},!0);
    XI.body.setLinvel({x:0,y:0,z:0},!0);
    XI.pos.set(tx,0,tz);
  }else if(mode==="car"&&xA.body){
    xA.body.setTranslation({x:tx,y:.6,z:tz},!0);
    xA.body.setLinvel({x:0,y:0,z:0},!0);
    xA.body.setAngvel({x:0,y:0,z:0},!0);
    xA.pos.set(tx,.6,tz);
  }else if(mode==="bike"){
    __WORLD_RUNTIME.bikePos.set(tx,0,tz);
    __WORLD_RUNTIME.bikeSpeed=0;
  }else if(mode==="heli"){
    __WORLD_RUNTIME.heliPos.set(tx,Math.max(24,__WORLD_RUNTIME.heliPos.y),tz);
    __WORLD_RUNTIME.heliVel.set(0,0,0);
  }
  __WORLD_STORE.getState().setAtlasOpen(!1);
  st.showToast("TELEPORTED · "+(label||"WAYPOINT").toUpperCase());
}

function __ringBicycleBell(){
  if(!Hw.on)return;
  try{
    if(!Hw.ctx)Hw.init();
    const ctx=Hw.ctx;
    if(!ctx)return;
    const now=ctx.currentTime;
    [1760,2637].forEach((freq,idx)=>{
      const osc=ctx.createOscillator();
      const gain=ctx.createGain();
      osc.type="sine";
      osc.frequency.setValueAtTime(freq,now+idx*.04);
      gain.gain.setValueAtTime(.001,now+idx*.04);
      gain.gain.exponentialRampToValueAtTime(.18,now+idx*.04+.012);
      gain.gain.exponentialRampToValueAtTime(.0008,now+idx*.04+.68);
      osc.connect(gain).connect(Hw.master||ctx.destination);
      osc.start(now+idx*.04);
      osc.stop(now+idx*.04+.72);
    });
  }catch{}
}

window.__WORLD_API={
  setMode:__switchTraversalMode,
  teleportTo:__teleportPlayerTo,
  setTimeOfDay:id=>__WORLD_STORE.getState().setTod(id),
  setCarPreset:id=>__WORLD_STORE.getState().setCarPreset(id),
  setCharPreset:id=>__WORLD_STORE.getState().setCharPreset(id),
  setCamera:id=>{
    if(py.includes(id)){
      fI.setState({camMode:id});
      fI.getState().showToast(D5[id]||id.toUpperCase());
    }
  },
  triggerPoliceChase:()=>__WORLD_STORE.getState().setPoliceMode("chase"),
  clearWanted:()=>__WORLD_STORE.getState().setPoliceMode("patrol"),
  ringBell:()=>{__ringBicycleBell();fI.getState().showToast("RING! RING!")},
  toggleSiren:()=>__WORLD_STORE.getState().toggleSiren(),
  getLandmarks:__resolveLandmarks,
};

function WorldAudioRig(){
  Wg((state,delta)=>{
    const au=__WORLD_RUNTIME.audio;
    if(!Hw.on||!Hw.ctx){
      if(au.init&&au.master&&au.ctx){
        au.master.gain.setTargetAtTime(0,au.ctx.currentTime,.08);
      }
      return;
    }
    const ctx=Hw.ctx;
    if(!au.init){
      try{
        au.ctx=ctx;
        au.master=ctx.createGain();
        au.master.gain.value=.55;
        au.master.connect(Hw.master||ctx.destination);

        // Dual-tone Police Siren (Wail / Yelp + Doppler)
        au.sirenGain=ctx.createGain();
        au.sirenGain.gain.value=0;
        const sFilt=ctx.createBiquadFilter();
        sFilt.type="bandpass";
        sFilt.frequency.value=1080;
        sFilt.Q.value=2.4;
        au.sirenOsc1=ctx.createOscillator();
        au.sirenOsc1.type="sawtooth";
        au.sirenOsc2=ctx.createOscillator();
        au.sirenOsc2.type="triangle";
        au.sirenOsc1.connect(sFilt);
        au.sirenOsc2.connect(sFilt);
        sFilt.connect(au.sirenGain).connect(au.master);
        au.sirenOsc1.start();
        au.sirenOsc2.start();

        // Helicopter main rotor thump + turbine air
        au.heliGain=ctx.createGain();
        au.heliGain.gain.value=0;
        const hFilt=ctx.createBiquadFilter();
        hFilt.type="lowpass";
        hFilt.frequency.value=210;
        au.heliOsc=ctx.createOscillator();
        au.heliOsc.type="sawtooth";
        au.heliOsc.frequency.value=48;
        au.heliOsc.connect(hFilt).connect(au.heliGain).connect(au.master);
        au.heliOsc.start();

        // Subtle coastal ocean breeze ambience
        const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
        const ch=buf.getChannelData(0);
        let last=0;
        for(let i=0;i<ch.length;i++){
          const w=Math.random()*2-1;
          last=(last+.03*w)/1.03;
          ch[i]=last*2.2;
        }
        const noise=ctx.createBufferSource();
        noise.buffer=buf;
        noise.loop=!0;
        const nFilt=ctx.createBiquadFilter();
        nFilt.type="lowpass";
        nFilt.frequency.value=420;
        au.ambGain=ctx.createGain();
        au.ambGain.gain.value=.035;
        noise.connect(nFilt).connect(au.ambGain).connect(au.master);
        noise.start();

        au.init=!0;
      }catch{return}
    }
    const now=ctx.currentTime;
    au.master.gain.setTargetAtTime(.55,now,.1);

    const ws=__WORLD_STORE.getState();
    const gs=fI.getState();
    const playerPos=dq(gs.mode==="foot");
    const isChase=ws.policeMode==="chase"||gs.stars>=1;
    const playerPoliceSiren=ws.sirenOn&&gs.mode==="car";

    // Police siren with Doppler pitch shift from closest pursuing cruiser
    let targetSirenGain=0,doppler=1;
    if(playerPoliceSiren){
      targetSirenGain=.15;
      doppler=1;
    }else if(isChase&&__WORLD_RUNTIME.policeUnits.length>0){
      let minD=999,closest=null;
      for(const u of __WORLD_RUNTIME.policeUnits){
        const d=Math.hypot(u.x-playerPos.x,u.z-playerPos.z);
        if(d<minD){minD=d;closest=u}
      }
      if(closest&&minD<190){
        const nx=(closest.x-playerPos.x)/Math.max(minD,.5);
        const nz=(closest.z-playerPos.z)/Math.max(minD,.5);
        const relVel=((xA.vel.x||0)-(closest.vx||0))*nx+((xA.vel.z||0)-(closest.vz||0))*nz;
        doppler=343/(343-Math.max(-55,Math.min(55,relVel)));
        targetSirenGain=Math.min(.18,.22/(1+Math.pow(minD/36,1.5)));
      }
    }
    const tSec=qB.t;
    const yelp=targetSirenGain>.09;
    const sweep=yelp?(.5+.5*Math.sin(tSec*11.5)):(.5+.5*Math.sin(tSec*2.4));
    const baseFreq=(640+sweep*490)*doppler;
    au.sirenOsc1.frequency.setTargetAtTime(baseFreq,now,.03);
    au.sirenOsc2.frequency.setTargetAtTime(baseFreq*1.006,now,.03);
    au.sirenGain.gain.setTargetAtTime(targetSirenGain,now,.08);

    // Helicopter rotor beat when flying
    if(gs.mode==="heli"){
      const rpm=1+Math.min(.45,__WORLD_RUNTIME.heliSpeed/55);
      const slap=.5+.5*Math.sin(tSec*52*rpm);
      au.heliOsc.frequency.setTargetAtTime(42*rpm+slap*14,now,.02);
      au.heliGain.gain.setTargetAtTime(.14+.08*slap,now,.05);
    }else{
      au.heliGain.gain.setTargetAtTime(0,now,.1);
    }
  });
  return null;
}

function TimeOfDayController(){
  const{scene,gl}=Te();
  const curSun=O.useRef(new q().copy(bE));
  const curZen=O.useRef(new q(.012,.048,.21));
  const curUpp=O.useRef(new q(.045,.075,.29));
  const curMid=O.useRef(new q(.22,.072,.28));
  const curCor=O.useRef(new q(.68,.145,.29));
  const curHot=O.useRef(new q(.96,.34,.11));
  const curCool=O.useRef(new q(.24,.11,.29));
  const curCB=O.useRef(new q(1.15,.48,.22));
  const curCM=O.useRef(new q(.58,.16,.34));
  const curCS=O.useRef(new q(.09,.055,.19));
  const curNight=O.useRef(0);
  const curDay=O.useRef(0);
  const tmpV=O.useMemo(()=>new q,[]);
  const tmpC=O.useMemo(()=>new HA,[]);

  Wg((st,delta)=>{
    const dt=Math.min(delta,.1);
    const k=1-Math.exp(-3.4*dt);
    const id=__WORLD_STORE.getState().tod;
    const p=__WORLD_DATA.tod.find(x=>x.id===id)||__WORLD_DATA.tod[0];

    tmpV.set(p.sunDir[0],p.sunDir[1],p.sunDir[2]).normalize();
    curSun.current.lerp(tmpV,k).normalize();
    bE.copy(curSun.current);

    curNight.current+=(p.nightAmt-curNight.current)*k;
    curDay.current+=(p.dayAmt-curDay.current)*k;

    curZen.current.lerp(tmpV.set(...p.skyZenith),k);
    curUpp.current.lerp(tmpV.set(...p.skyUpper),k);
    curMid.current.lerp(tmpV.set(...p.skyMid),k);
    curCor.current.lerp(tmpV.set(...p.skyCoral),k);
    curHot.current.lerp(tmpV.set(...p.skyHorizHot),k);
    curCool.current.lerp(tmpV.set(...p.skyHorizCool),k);
    curCB.current.lerp(tmpV.set(...p.cloudBright),k);
    curCM.current.lerp(tmpV.set(...p.cloudMid),k);
    curCS.current.lerp(tmpV.set(...p.cloudShadow),k);

    // Sync global fog away/sun colors used by vcFogColor
    tmpC.setRGB(p.fogAway[0],p.fogAway[1],p.fogAway[2]);
    nP.lerp(tmpC,k);
    tmpC.setRGB(p.fogSun[0],p.fogSun[1],p.fogSun[2]);
    sP.lerp(tmpC,k);
    if(scene.fog){
      tmpC.set(p.fogHex);
      scene.fog.color.lerp(tmpC,k);
      scene.fog.density+=(p.fogDensity-scene.fog.density)*k;
    }

    gl.toneMappingExposure+=(p.exposure-gl.toneMappingExposure)*k;

    const su=window.__SKY_UNIFORMS;
    if(su){
      su.uNightAmt.value=curNight.current;
      su.uDayAmt.value=curDay.current;
      su.uSkyZenith.value.copy(curZen.current);
      su.uSkyUpper.value.copy(curUpp.current);
      su.uSkyMid.value.copy(curMid.current);
      su.uSkyCoral.value.copy(curCor.current);
      su.uSkyHorizHot.value.copy(curHot.current);
      su.uSkyHorizCool.value.copy(curCool.current);
      su.uCloudBright.value.copy(curCB.current);
      su.uCloudMid.value.copy(curCM.current);
      su.uCloudShadow.value.copy(curCS.current);
    }

    const ou=window.__OCEAN_UNIFORMS;
    if(ou){
      ou.uNightAmt.value=curNight.current;
      ou.uDayAmt.value=curDay.current;
      ou.uFogDensity.value+=(p.fogDensity-ou.uFogDensity.value)*k;
      ou.uSkyZenith.value.copy(curZen.current);
      ou.uSkyMid.value.copy(curMid.current);
      ou.uSkyCoral.value.copy(curCor.current);
      ou.uSkyHorizHot.value.copy(curHot.current);
      ou.uSkyHorizCool.value.copy(curCool.current);
    }

    const lr=window.__LIGHT_REFS;
    if(lr){
      if(lr.sun){
        lr.sun.color.lerp(tmpC.set(p.sunColor),k);
        lr.sun.intensity+=(p.sunIntensity-lr.sun.intensity)*k;
      }
      if(lr.hemi){
        lr.hemi.color.lerp(tmpC.set(p.hemiSky),k);
        lr.hemi.groundColor.lerp(tmpC.set(p.hemiGround),k);
        lr.hemi.intensity+=(p.hemiIntensity-lr.hemi.intensity)*k;
      }
      if(lr.rim){
        lr.rim.color.lerp(tmpC.set(p.rimColor),k);
        lr.rim.intensity+=(p.rimIntensity-lr.rim.intensity)*k;
      }
    }
    if(typeof scene.environmentIntensity==="number"){
      scene.environmentIntensity+=(p.envIntensity-scene.environmentIntensity)*k;
    }
  });
  return null;
}

function HeroCarExtras({size}){
  const carPresetId=__WORLD_STORE(s=>s.carPreset);
  const sirenOn=__WORLD_STORE(s=>s.sirenOn);
  const policeMode=__WORLD_STORE(s=>s.policeMode);
  const redRef=O.useRef(null);
  const blueRef=O.useRef(null);
  const preset=__WORLD_DATA.cars.find(c=>c.id===carPresetId)||__WORLD_DATA.cars[0];

  Wg((st,dt)=>{
    if(preset.attachment!=="police")return;
    const fast=sirenOn||policeMode==="chase";
    const ph=qB.t*(fast?16:4.5);
    const rOn=Math.sin(ph)>0;
    if(redRef.current)redRef.current.material.emissiveIntensity=rOn?(fast?9:2.5):.15;
    if(blueRef.current)blueRef.current.material.emissiveIntensity=!rOn?(fast?9:2.5):.15;
  });

  const roofY=(size&&size.y?size.y:1.38)+.04;
  if(preset.attachment==="taxi"){
    return b.jsxs("group",{position:[0,roofY,.05],children:[
      b.jsxs("mesh",{castShadow:!0,children:[
        b.jsx("boxGeometry",{args:[.66,.22,.26]}),
        b.jsx("meshStandardMaterial",{color:"#ffd028",emissive:"#ffaa00",emissiveIntensity:2.2,roughness:.3})
      ]}),
      b.jsxs("mesh",{position:[0,-.11,0],children:[
        b.jsx("boxGeometry",{args:[.74,.05,.32]}),
        b.jsx("meshStandardMaterial",{color:"#181a22",roughness:.6})
      ]})
    ]});
  }
  if(preset.attachment==="police"){
    return b.jsxs("group",{position:[0,roofY,.08],children:[
      b.jsxs("mesh",{children:[
        b.jsx("boxGeometry",{args:[1.12,.06,.24]}),
        b.jsx("meshStandardMaterial",{color:"#121622",roughness:.4,metalness:.6})
      ]}),
      b.jsxs("mesh",{ref:redRef,position:[-.32,.07,0],children:[
        b.jsx("boxGeometry",{args:[.44,.11,.20]}),
        b.jsx("meshStandardMaterial",{color:"#ff2233",emissive:"#ff1122",emissiveIntensity:3,roughness:.2,toneMapped:!1})
      ]}),
      b.jsxs("mesh",{ref:blueRef,position:[.32,.07,0],children:[
        b.jsx("boxGeometry",{args:[.44,.11,.20]}),
        b.jsx("meshStandardMaterial",{color:"#2288ff",emissive:"#1166ff",emissiveIntensity:3,roughness:.2,toneMapped:!1})
      ]})
    ]});
  }
  if(preset.attachment==="spoiler"){
    const rearZ=-(size&&size.z?size.z*.45:2.1);
    return b.jsxs("group",{position:[0,roofY-.34,rearZ],children:[
      b.jsxs("mesh",{position:[0,.16,0],rotation:[.08,0,0],castShadow:!0,children:[
        b.jsx("boxGeometry",{args:[1.66,.06,.32]}),
        b.jsx("meshStandardMaterial",{color:"#141822",roughness:.25,metalness:.75})
      ]}),
      [-.56,.56].map(x=>b.jsxs("mesh",{position:[x,.02,.04],children:[
        b.jsx("boxGeometry",{args:[.07,.28,.16]}),
        b.jsx("meshStandardMaterial",{color:"#1a2030",roughness:.35,metalness:.7})
      ]},x))
    ]});
  }
  return null;
}

function BicycleVehicle(){
  const mode=fI(s=>s.mode);
  const charId=__WORLD_STORE(s=>s.charPreset);
  const charPreset=__WORLD_DATA.chars.find(c=>c.id===charId)||__WORLD_DATA.chars[0];
  const rootRef=O.useRef(null);
  const leanRef=O.useRef(null);
  const fWheelRef=O.useRef(null);
  const rWheelRef=O.useRef(null);
  const legLRef=O.useRef(null);
  const legRRef=O.useRef(null);

  Wg((st,delta)=>{
    const dt=Math.min(delta,.1);
    const rt=__WORLD_RUNTIME;
    const isRiding=fI.getState().phase==="playing"&&fI.getState().mode==="bike";

    if(isRiding){
      const inp=h5();
      const maxSpd=inp.boost?19.5:13.5;
      const acc=inp.boost?11.5:7.8;
      if(inp.throttle>.05){
        rt.bikeSpeed=Math.min(maxSpd,rt.bikeSpeed+acc*inp.throttle*dt);
      }else if(inp.throttle<-.05){
        if(rt.bikeSpeed>.3)rt.bikeSpeed=Math.max(0,rt.bikeSpeed-18*Math.abs(inp.throttle)*dt);
        else rt.bikeSpeed=Math.max(-4.5,rt.bikeSpeed+5*inp.throttle*dt);
      }else{
        rt.bikeSpeed*=Math.exp(-1.15*dt);
        if(Math.abs(rt.bikeSpeed)<.04)rt.bikeSpeed=0;
      }
      if(inp.handbrake)rt.bikeSpeed*=Math.exp(-8*dt);

      const sf=Math.min(1,Math.abs(rt.bikeSpeed)/3.5);
      const steerRate=2.35*(.45+.55*sf)*(rt.bikeSpeed<-.1?-1:1);
      rt.bikeYaw-=inp.steer*steerRate*dt;
      const targetLean=ae.clamp(-inp.steer*sf*.36,-.42,.42);
      rt.bikeLean+=(targetLean-rt.bikeLean)*Math.min(1,9*dt);
      rt.bikePedal+=Math.abs(rt.bikeSpeed)*dt*2.1;

      const nx=ae.clamp(rt.bikePos.x+Math.sin(rt.bikeYaw)*rt.bikeSpeed*dt,-372,416);
      const nz=ae.clamp(rt.bikePos.z+Math.cos(rt.bikeYaw)*rt.bikeSpeed*dt,-372,372);
      rt.bikePos.set(nx,uV(nx,nz),nz);
    }else{
      rt.bikeSpeed*=Math.exp(-4*dt);
      rt.bikeLean+=(0-rt.bikeLean)*Math.min(1,6*dt);
    }

    if(rootRef.current){
      rootRef.current.position.copy(rt.bikePos);
      rootRef.current.rotation.y=rt.bikeYaw;
    }
    if(leanRef.current){
      leanRef.current.rotation.z=rt.bikeLean;
    }
    const wSpin=rt.bikeSpeed*dt/.34;
    if(fWheelRef.current)fWheelRef.current.rotation.x+=wSpin;
    if(rWheelRef.current)rWheelRef.current.rotation.x+=wSpin;
    if(legLRef.current)legLRef.current.rotation.x=Math.sin(rt.bikePedal)*.65;
    if(legRRef.current)legRRef.current.rotation.x=-Math.sin(rt.bikePedal)*.65;
  });

  return b.jsx("group",{ref:rootRef,position:[__WORLD_RUNTIME.bikePos.x,0,__WORLD_RUNTIME.bikePos.z],children:b.jsxs("group",{ref:leanRef,children:[
    // Front & Rear wheels
    b.jsxs("group",{ref:fWheelRef,position:[0,.35,.64],children:[
      b.jsxs("mesh",{rotation:[0,Math.PI/2,0],castShadow:!0,children:[
        b.jsx("torusGeometry",{args:[.33,.042,10,24]}),
        b.jsx("meshStandardMaterial",{color:"#1a1d24",roughness:.75})
      ]}),
      b.jsxs("mesh",{rotation:[0,0,Math.PI/2],children:[
        b.jsx("cylinderGeometry",{args:[.04,.04,.1,10]}),
        b.jsx("meshStandardMaterial",{color:"#cfd6e6",metalness:.85,roughness:.2})
      ]})
    ]}),
    b.jsxs("group",{ref:rWheelRef,position:[0,.35,-.62],children:[
      b.jsxs("mesh",{rotation:[0,Math.PI/2,0],castShadow:!0,children:[
        b.jsx("torusGeometry",{args:[.33,.042,10,24]}),
        b.jsx("meshStandardMaterial",{color:"#1a1d24",roughness:.75})
      ]}),
      b.jsxs("mesh",{rotation:[0,0,Math.PI/2],children:[
        b.jsx("cylinderGeometry",{args:[.04,.04,.1,10]}),
        b.jsx("meshStandardMaterial",{color:"#cfd6e6",metalness:.85,roughness:.2})
      ]})
    ]}),
    // Alloy road bike frame
    b.jsxs("mesh",{position:[0,.66,.02],rotation:[Math.PI/2,0,0],castShadow:!0,children:[
      b.jsx("cylinderGeometry",{args:[.028,.028,1.02,8]}),
      b.jsx("meshStandardMaterial",{color:"#2ee6ff",metalness:.65,roughness:.25})
    ]}),
    b.jsxs("mesh",{position:[0,.58,-.24],rotation:[-.42,0,0],castShadow:!0,children:[
      b.jsx("cylinderGeometry",{args:[.026,.026,.72,8]}),
      b.jsx("meshStandardMaterial",{color:"#2ee6ff",metalness:.65,roughness:.25})
    ]}),
    b.jsxs("mesh",{position:[0,.64,.52],rotation:[.26,0,0],castShadow:!0,children:[
      b.jsx("cylinderGeometry",{args:[.026,.026,.74,8]}),
      b.jsx("meshStandardMaterial",{color:"#2ee6ff",metalness:.65,roughness:.25})
    ]}),
    // Handlebars & LED headlight
    b.jsxs("mesh",{position:[0,.98,.46],rotation:[0,0,Math.PI/2],children:[
      b.jsx("cylinderGeometry",{args:[.02,.02,.56,8]}),
      b.jsx("meshStandardMaterial",{color:"#1f2430",metalness:.7,roughness:.3})
    ]}),
    b.jsxs("mesh",{position:[0,.95,.54],children:[
      b.jsx("sphereGeometry",{args:[.045,8,8]}),
      b.jsx("meshStandardMaterial",{color:"#ffffff",emissive:"#fff3c4",emissiveIntensity:4,toneMapped:!1})
    ]}),
    b.jsxs("mesh",{position:[0,.68,-.66],children:[
      b.jsx("boxGeometry",{args:[.05,.05,.05]}),
      b.jsx("meshStandardMaterial",{color:"#ff2244",emissive:"#ff1133",emissiveIntensity:3.5,toneMapped:!1})
    ]}),
    // Saddle
    b.jsxs("mesh",{position:[0,.89,-.32],children:[
      b.jsx("boxGeometry",{args:[.14,.05,.26]}),
      b.jsx("meshStandardMaterial",{color:"#161820",roughness:.6})
    ]}),
    // Sculpted Articulated Rider (visible while riding bicycle)
    mode==="bike"&&b.jsxs("group",{children:[
      // Athletic tapered torso + shoulder yoke
      b.jsxs("mesh",{position:[0,1.22,-.16],rotation:[.38,0,0],castShadow:!0,children:[
        b.jsx("cylinderGeometry",{args:[.17,.13,.46,12]}),
        b.jsx("meshStandardMaterial",{color:charPreset.swatch,roughness:.5})
      ]}),
      b.jsxs("mesh",{position:[0,1.40,-.09],rotation:[0,0,Math.PI/2],castShadow:!0,children:[
        b.jsx("cylinderGeometry",{args:[.085,.085,.34,10]}),
        b.jsx("meshStandardMaterial",{color:charPreset.swatch,roughness:.5})
      ]}),
      // Neck & Head
      b.jsxs("mesh",{position:[0,1.49,-.04],children:[
        b.jsx("cylinderGeometry",{args:[.048,.055,.10,8]}),
        b.jsx("meshStandardMaterial",{color:"#d8a384",roughness:.62})
      ]}),
      b.jsxs("mesh",{position:[0,1.59,-.01],castShadow:!0,children:[
        b.jsx("sphereGeometry",{args:[.125,14,12]}),
        b.jsx("meshStandardMaterial",{color:"#d8a384",roughness:.62})
      ]}),
      // Sculpted Aero Helmet & Visor
      b.jsxs("mesh",{position:[0,1.64,-.03],scale:[1,.85,1.18],children:[
        b.jsx("sphereGeometry",{args:[.142,14,10,0,Math.PI*2,0,Math.PI*.56]}),
        b.jsx("meshStandardMaterial",{color:charPreset.accent,roughness:.24,metalness:.35})
      ]}),
      b.jsxs("mesh",{position:[0,1.60,.10],children:[
        b.jsx("boxGeometry",{args:[.19,.055,.06]}),
        b.jsx("meshStandardMaterial",{color:"#101828",roughness:.12,metalness:.92})
      ]}),
      // Arms reaching handlebars
      [-.19,.19].map(x=>b.jsxs("mesh",{position:[x,1.18,.16],rotation:[-.92,0,x>0?-.12:.12],castShadow:!0,children:[
        b.jsx("cylinderGeometry",{args:[.042,.034,.52,10]}),
        b.jsx("meshStandardMaterial",{color:charPreset.swatch,roughness:.55})
      ]},x)),
      // Animated pedaling legs
      b.jsxs("group",{ref:legLRef,position:[-.11,.94,-.22],children:[
        b.jsxs("mesh",{position:[0,-.24,.06],castShadow:!0,children:[
          b.jsx("cylinderGeometry",{args:[.058,.044,.48,10]}),
          b.jsx("meshStandardMaterial",{color:"#1e2436",roughness:.72})
        ]})
      ]}),
      b.jsxs("group",{ref:legRRef,position:[.11,.94,-.22],children:[
        b.jsxs("mesh",{position:[0,-.24,.06],castShadow:!0,children:[
          b.jsx("cylinderGeometry",{args:[.058,.044,.48,10]}),
          b.jsx("meshStandardMaterial",{color:"#1e2436",roughness:.72})
        ]})
      ]})
    ]})
  ]})});
}

function HelicopterVehicle(){
  const mode=fI(s=>s.mode);
  const tod=__WORLD_STORE(s=>s.tod);
  const rootRef=O.useRef(null);
  const bodyRef=O.useRef(null);
  const mainRotorRef=O.useRef(null);
  const tailRotorRef=O.useRef(null);
  const strobeRef=O.useRef(null);

  Wg((st,delta)=>{
    const dt=Math.min(delta,.1);
    const rt=__WORLD_RUNTIME;
    const isFlying=fI.getState().phase==="playing"&&fI.getState().mode==="heli";

    let throttle=0,yawIn=0,ascend=0,descend=0;
    if(isFlying){
      const inp=h5();
      throttle=inp.throttle;
      yawIn=inp.steer;
      ascend=(tB("Space","KeyE")||__touchAnalog.heliUp)?1:0;
      descend=(tB("ShiftLeft","ShiftRight","KeyQ")||__touchAnalog.heliDown)?1:0;
    }

    rt.heliYaw-=yawIn*1.65*dt;
    const fx=Math.sin(rt.heliYaw),fz=Math.cos(rt.heliYaw);
    const airborne=rt.heliPos.y>.75||ascend>.05;
    const tVx=airborne?fx*throttle*46:0;
    const tVz=airborne?fz*throttle*46:0;
    const tVy=(ascend-descend)*24;

    const dampH=1-Math.exp(-2.5*dt);
    const dampV=1-Math.exp(-3.4*dt);
    rt.heliVel.x+=(tVx-rt.heliVel.x)*dampH;
    rt.heliVel.z+=(tVz-rt.heliVel.z)*dampH;
    rt.heliVel.y+=(tVy-rt.heliVel.y)*dampV;

    rt.heliPos.x=ae.clamp(rt.heliPos.x+rt.heliVel.x*dt,-490,490);
    rt.heliPos.z=ae.clamp(rt.heliPos.z+rt.heliVel.z*dt,-490,490);
    rt.heliPos.y=ae.clamp(rt.heliPos.y+rt.heliVel.y*dt,.25,165);
    if(rt.heliPos.y<=.26&&rt.heliVel.y<0)rt.heliVel.y=0;
    rt.heliSpeed=Math.hypot(rt.heliVel.x,rt.heliVel.z);

    const tPitch=airborne?ae.clamp(throttle*.24,-.26,.26):0;
    const tRoll=airborne?ae.clamp(-yawIn*.24,-.32,.32):0;
    rt.heliPitch+=(tPitch-rt.heliPitch)*Math.min(1,5.5*dt);
    rt.heliRoll+=(tRoll-rt.heliRoll)*Math.min(1,5.5*dt);
    const rpm=isFlying?(airborne?1.1:.65):.22;
    rt.heliRotor+=dt*26*rpm;

    if(rootRef.current){
      rootRef.current.position.copy(rt.heliPos);
      rootRef.current.rotation.y=rt.heliYaw;
    }
    if(bodyRef.current){
      bodyRef.current.rotation.x=rt.heliPitch;
      bodyRef.current.rotation.z=rt.heliRoll;
    }
    if(mainRotorRef.current)mainRotorRef.current.rotation.y=rt.heliRotor;
    if(tailRotorRef.current)tailRotorRef.current.rotation.x=rt.heliRotor*1.9;
    if(strobeRef.current){
      strobeRef.current.material.emissiveIntensity=Math.sin(qB.t*9)>.65?9:.2;
    }
  });

  const nightLight=tod==="night"||tod==="bluehour"||mode==="heli";

  return b.jsx("group",{ref:rootRef,position:[__WORLD_RUNTIME.heliPos.x,.22,__WORLD_RUNTIME.heliPos.z],children:b.jsxs("group",{ref:bodyRef,children:[
    // Sleek Sculpted Aerodynamic Fuselage (H145 Vice Coast Chopper)
    b.jsxs("mesh",{position:[0,1.38,.20],scale:[1.05,.76,1.95],castShadow:!0,children:[
      b.jsx("sphereGeometry",{args:[1.06,18,14]}),
      b.jsx("meshStandardMaterial",{color:"#182032",roughness:.24,metalness:.78})
    ]}),
    // Upper Turbine Engine Cowling & Twin Exhausts
    b.jsxs("mesh",{position:[0,2.08,-.15],rotation:[Math.PI/2,0,0],castShadow:!0,children:[
      b.jsx("cylinderGeometry",{args:[.46,.56,2.1,12]}),
      b.jsx("meshStandardMaterial",{color:"#242e44",roughness:.30,metalness:.72})
    ]}),
    [-.26,.26].map(x=>b.jsxs("mesh",{position:[x,2.05,-1.28],rotation:[Math.PI/2,0,0],children:[
      b.jsx("cylinderGeometry",{args:[.11,.13,.38,10]}),
      b.jsx("meshStandardMaterial",{color:"#525e74",metalness:.9,roughness:.25})
    ]},x)),
    // Vice Coral Racing Trim Band
    b.jsxs("mesh",{position:[0,1.22,.15],scale:[1.07,.16,1.88],children:[
      b.jsx("sphereGeometry",{args:[1.06,16,8]}),
      b.jsx("meshStandardMaterial",{color:"#ff3d8b",emissive:"#ff1e74",emissiveIntensity:.75,roughness:.26})
    ]}),
    // Tinted Bubble Cockpit Canopy
    b.jsxs("mesh",{position:[0,1.46,1.42],scale:[.92,.66,1.12],children:[
      b.jsx("sphereGeometry",{args:[1.0,16,12]}),
      b.jsx("meshStandardMaterial",{color:"#1f4e78",roughness:.08,metalness:.94})
    ]}),
    // Tapered Cylindrical Tail Boom + Horizontal Stabilizer + Swept Fin
    b.jsxs("mesh",{position:[0,1.64,-3.35],rotation:[Math.PI/2,0,0],castShadow:!0,children:[
      b.jsx("cylinderGeometry",{args:[.16,.38,4.6,12]}),
      b.jsx("meshStandardMaterial",{color:"#1b2336",roughness:.30,metalness:.70})
    ]}),
    b.jsxs("mesh",{position:[0,1.68,-4.55],children:[
      b.jsx("boxGeometry",{args:[1.85,.07,.38]}),
      b.jsx("meshStandardMaterial",{color:"#ff3d8b",roughness:.32,metalness:.45})
    ]}),
    b.jsxs("mesh",{position:[0,2.24,-5.42],rotation:[-.28,0,0],children:[
      b.jsx("boxGeometry",{args:[.14,1.38,.76]}),
      b.jsx("meshStandardMaterial",{color:"#ff3d8b",roughness:.32,metalness:.45})
    ]}),
    // Twin Landing Skids
    [-1.08,1.08].map(x=>b.jsxs("group",{position:[x,0,0],children:[
      b.jsxs("mesh",{position:[0,.16,.2],rotation:[Math.PI/2,0,0],children:[
        b.jsx("cylinderGeometry",{args:[.065,.065,4.2,10]}),
        b.jsx("meshStandardMaterial",{color:"#364258",metalness:.88,roughness:.26})
      ]}),
      [-.85,1.15].map(z=>b.jsxs("mesh",{position:[0,.56,z],rotation:[0,0,x>0?.32:-.32],children:[
        b.jsx("cylinderGeometry",{args:[.052,.052,.95,8]}),
        b.jsx("meshStandardMaterial",{color:"#364258",metalness:.88,roughness:.26})
      ]},z))
    ]},x)),
    // Rotor Mast, Hub Cap & Spinning 4-Blade Main Rotor
    b.jsxs("mesh",{position:[0,2.54,.10],children:[
      b.jsx("cylinderGeometry",{args:[.13,.17,.62,12]}),
      b.jsx("meshStandardMaterial",{color:"#252d40",metalness:.85,roughness:.25})
    ]}),
    b.jsxs("group",{ref:mainRotorRef,position:[0,2.88,.10],children:[
      b.jsxs("mesh",{children:[
        b.jsx("cylinderGeometry",{args:[.22,.22,.10,12]}),
        b.jsx("meshStandardMaterial",{color:"#dce4f5",metalness:.88,roughness:.2})
      ]}),
      b.jsxs("mesh",{children:[
        b.jsx("boxGeometry",{args:[10.2,.045,.22]}),
        b.jsx("meshStandardMaterial",{color:"#1c2230",roughness:.35,metalness:.6})
      ]}),
      b.jsxs("mesh",{children:[
        b.jsx("boxGeometry",{args:[.22,.045,10.2]}),
        b.jsx("meshStandardMaterial",{color:"#1c2230",roughness:.35,metalness:.6})
      ]})
    ]}),
    // Spinning Tail Rotor
    b.jsxs("group",{ref:tailRotorRef,position:[.22,2.24,-5.42],children:[
      b.jsxs("mesh",{children:[
        b.jsx("boxGeometry",{args:[.045,1.55,.13]}),
        b.jsx("meshStandardMaterial",{color:"#dce4f5",roughness:.3,metalness:.5})
      ]})
    ]}),
    // Navigation Strobes (Port Red, Starboard Green, Tail White Strobe)
    b.jsxs("mesh",{position:[-1.14,1.46,.5],children:[
      b.jsx("sphereGeometry",{args:[.08,8,8]}),
      b.jsx("meshStandardMaterial",{color:"#ff2233",emissive:"#ff1122",emissiveIntensity:5,toneMapped:!1})
    ]}),
    b.jsxs("mesh",{position:[1.14,1.46,.5],children:[
      b.jsx("sphereGeometry",{args:[.08,8,8]}),
      b.jsx("meshStandardMaterial",{color:"#22ff88",emissive:"#11ff66",emissiveIntensity:5,toneMapped:!1})
    ]}),
    b.jsxs("mesh",{ref:strobeRef,position:[0,2.94,-5.58],children:[
      b.jsx("sphereGeometry",{args:[.09,8,8]}),
      b.jsx("meshStandardMaterial",{color:"#ffffff",emissive:"#ffffff",emissiveIntensity:6,toneMapped:!1})
    ]}),
    // Searchlight Beam Cone
    nightLight&&b.jsxs("mesh",{position:[0,-1.8,3.6],rotation:[.42,0,0],children:[
      b.jsx("coneGeometry",{args:[2.6,8.5,14,1,!0]}),
      b.jsx("meshBasicMaterial",{color:"#dff4ff",transparent:!0,opacity:.14,depthWrite:!1,blending:lB,side:2})
    ]})
  ]})});
}

function LivingPedestrians(){
  const density=__WORLD_STORE(s=>s.npcDensity);
  const MAX=window.__IS_SW_GL?36:60;
  const torsoRef=O.useRef(null);
  const headRef=O.useRef(null);
  const legLRef=O.useRef(null);
  const legRRef=O.useRef(null);
  const armLRef=O.useRef(null);
  const armRRef=O.useRef(null);

  const agents=O.useMemo(()=>{
    const rng=al(424242);
    const list=[];
    const roads=[-288,-216,-144,-72,0,72,144,216,288,360];
    const shirtCols=["#ff4b8b","#2ee6ff","#ffaa36","#a66cff","#36e29c","#f4f6fc","#ff6448","#4a8cff","#ffd84a","#e856c2"];
    const pantCols=["#1b2234","#29344c","#2d2438","#3b3a44","#192a38","#423228"];
    const skinCols=["#e4b292","#cf9672","#a86e4c","#f0c4a8","#8a563c"];
    const swOff=SI.roadW/2+SI.sidewalk*.5;
    for(let i=0;i<MAX;i++){
      const alongZ=i%2===0;
      const road=roads[Math.floor(rng()*roads.length)];
      const side=rng()>.5?1:-1;
      const span=(rng()*2-1)*330;
      const x=alongZ?road+side*swOff:span;
      const z=alongZ?span:road+side*swOff;
      const dir=rng()>.5?1:-1;
      list.push({
        x,z,
        dirX:alongZ?0:dir,
        dirZ:alongZ?dir:0,
        yaw:Math.atan2(alongZ?0:dir,alongZ?dir:0),
        speed:1.25+rng()*.65,
        phase:rng()*Math.PI*2,
        state:"walk",
        stateTimer:3+rng()*8,
        shirt:new HA(shirtCols[i%shirtCols.length]),
        pants:new HA(pantCols[i%pantCols.length]),
        skin:new HA(skinCols[i%skinCols.length]),
        scale:.92+rng()*.16,
      });
    }
    return list;
  },[MAX]);

  const dummy=O.useMemo(()=>new gg,[]);
  const mTmp=O.useMemo(()=>new zA,[]);
  const qTmp=O.useMemo(()=>new ng,[]);
  const vPos=O.useMemo(()=>new q,[]);
  const vScl=O.useMemo(()=>new q,[]);
  const eTmp=O.useMemo(()=>new gC,[]);

  O.useEffect(()=>{
    if(!torsoRef.current||!headRef.current)return;
    agents.forEach((a,idx)=>{
      torsoRef.current.setColorAt(idx,a.shirt);
      headRef.current.setColorAt(idx,a.skin);
      legLRef.current.setColorAt(idx,a.pants);
      legRRef.current.setColorAt(idx,a.pants);
      armLRef.current.setColorAt(idx,a.shirt);
      armRRef.current.setColorAt(idx,a.shirt);
    });
    [torsoRef,headRef,legLRef,legRRef,armLRef,armRRef].forEach(r=>{
      if(r.current&&r.current.instanceColor)r.current.instanceColor.needsUpdate=!0;
    });
  },[agents]);

  Wg((st,delta)=>{
    if(!torsoRef.current)return;
    const dt=Math.min(delta,.08);
    const ratio=__WORLD_DATA.density[density]??.72;
    const activeCount=Math.round(MAX*ratio);
    const hazPos=fI.getState().mode==="bike"?__WORLD_RUNTIME.bikePos:xA.pos;
    const hazSpd=fI.getState().mode==="bike"?Math.abs(__WORLD_RUNTIME.bikeSpeed):Math.abs(xA.speed);

    for(let i=0;i<MAX;i++){
      if(i>=activeCount){
        mTmp.makeScale(0,0,0);
        torsoRef.current.setMatrixAt(i,mTmp);
        headRef.current.setMatrixAt(i,mTmp);
        legLRef.current.setMatrixAt(i,mTmp);
        legRRef.current.setMatrixAt(i,mTmp);
        armLRef.current.setMatrixAt(i,mTmp);
        armRRef.current.setMatrixAt(i,mTmp);
        continue;
      }
      const a=agents[i];
      // Reactive flee from speeding vehicles
      if(hazSpd>4.5){
        const dx=a.x-hazPos.x,dz=a.z-hazPos.z;
        const dSq=dx*dx+dz*dz;
        if(dSq<132&&dSq>.01){
          const d=Math.sqrt(dSq);
          a.dirX=dx/d;
          a.dirZ=dz/d;
          a.state="flee";
          a.stateTimer=1.5;
        }
      }
      if(a.state==="flee"){
        a.stateTimer-=dt;
        const spd=a.speed*2.15;
        a.x+=a.dirX*spd*dt;
        a.z+=a.dirZ*spd*dt;
        a.phase+=spd*dt*3.1;
        if(a.stateTimer<=0){
          a.state="walk";
          if(Math.abs(a.dirX)>=Math.abs(a.dirZ)){a.dirX=a.dirX>=0?1:-1;a.dirZ=0}
          else{a.dirX=0;a.dirZ=a.dirZ>=0?1:-1}
        }
      }else if(a.state==="idle"){
        a.stateTimer-=dt;
        if(a.stateTimer<=0){a.state="walk";a.stateTimer=4+(i%7)}
      }else{
        a.x+=a.dirX*a.speed*dt;
        a.z+=a.dirZ*a.speed*dt;
        a.phase+=a.speed*dt*2.4;
        a.stateTimer-=dt;
        if(a.stateTimer<=0){a.state="idle";a.stateTimer=1.4}
      }

      if(a.x>374){a.x=374;a.dirX=-Math.abs(a.dirX||1)}
      else if(a.x<-374){a.x=-374;a.dirX=Math.abs(a.dirX||1)}
      if(a.z>374){a.z=374;a.dirZ=-Math.abs(a.dirZ||1)}
      else if(a.z<-374){a.z=-374;a.dirZ=Math.abs(a.dirZ||1)}

      a.yaw=Math.atan2(a.dirX,a.dirZ);
      const s=a.scale;
      const swing=a.state==="idle"?0:Math.sin(a.phase)*(a.state==="flee"?.78:.48);
      const bob=a.state==="idle"?0:Math.abs(Math.sin(a.phase))*.045;
      const gy=.16+bob;
      const cy=Math.cos(a.yaw),sy=Math.sin(a.yaw);

      const writePart=(ref,lx,ly,lz,rx)=>{
        eTmp.set(rx,a.yaw,0,"YXZ");
        qTmp.setFromEuler(eTmp);
        vPos.set(a.x+lx*cy+lz*sy,gy+ly*s,a.z-lx*sy+lz*cy);
        vScl.set(s,s,s);
        mTmp.compose(vPos,qTmp,vScl);
        ref.setMatrixAt(i,mTmp);
      };

      writePart(torsoRef.current,0,1.06,0,a.state==="flee"?.16:0);
      writePart(headRef.current,0,1.52,0,0);
      writePart(legLRef.current,-.11,.42,0,swing);
      writePart(legRRef.current,.11,.42,0,-swing);
      writePart(armLRef.current,-.24,1.04,0,-swing*.85);
      writePart(armRRef.current,.24,1.04,0,swing*.85);
    }

    torsoRef.current.instanceMatrix.needsUpdate=!0;
    headRef.current.instanceMatrix.needsUpdate=!0;
    legLRef.current.instanceMatrix.needsUpdate=!0;
    legRRef.current.instanceMatrix.needsUpdate=!0;
    armLRef.current.instanceMatrix.needsUpdate=!0;
    armRRef.current.instanceMatrix.needsUpdate=!0;
  });

  return b.jsxs("group",{name:"LivingPedestrians",children:[
    b.jsxs("instancedMesh",{ref:torsoRef,args:[null,null,MAX],frustumCulled:!1,castShadow:!window.__IS_SW_GL,children:[
      b.jsx("boxGeometry",{args:[.36,.52,.22]}),
      b.jsx("meshStandardMaterial",{roughness:.62,metalness:.05})
    ]}),
    b.jsxs("instancedMesh",{ref:headRef,args:[null,null,MAX],frustumCulled:!1,children:[
      b.jsx("sphereGeometry",{args:[.14,8,8]}),
      b.jsx("meshStandardMaterial",{roughness:.65})
    ]}),
    b.jsxs("instancedMesh",{ref:legLRef,args:[null,null,MAX],frustumCulled:!1,children:[
      b.jsx("boxGeometry",{args:[.13,.68,.15]}),
      b.jsx("meshStandardMaterial",{roughness:.75})
    ]}),
    b.jsxs("instancedMesh",{ref:legRRef,args:[null,null,MAX],frustumCulled:!1,children:[
      b.jsx("boxGeometry",{args:[.13,.68,.15]}),
      b.jsx("meshStandardMaterial",{roughness:.75})
    ]}),
    b.jsxs("instancedMesh",{ref:armLRef,args:[null,null,MAX],frustumCulled:!1,children:[
      b.jsx("boxGeometry",{args:[.10,.50,.11]}),
      b.jsx("meshStandardMaterial",{roughness:.65})
    ]}),
    b.jsxs("instancedMesh",{ref:armRRef,args:[null,null,MAX],frustumCulled:!1,children:[
      b.jsx("boxGeometry",{args:[.10,.50,.11]}),
      b.jsx("meshStandardMaterial",{roughness:.65})
    ]})
  ]});
}

function PoliceCruiserMesh({unit,groupRef,redRef,blueRef}){
  return b.jsxs("group",{ref:groupRef,position:[unit.x,.05,unit.z],rotation:[0,unit.yaw,0],children:[
    // Lower black cruiser chassis
    b.jsxs("mesh",{position:[0,.55,0],castShadow:!window.__IS_SW_GL,children:[
      b.jsx("boxGeometry",{args:[2.05,.62,4.75]}),
      b.jsx("meshStandardMaterial",{color:"#10141e",roughness:.24,metalness:.65})
    ]}),
    // White police doors & quarter contrast band
    b.jsxs("mesh",{position:[0,.58,-.05],children:[
      b.jsx("boxGeometry",{args:[2.08,.52,2.15]}),
      b.jsx("meshStandardMaterial",{color:"#f2f5fb",roughness:.25,metalness:.25})
    ]}),
    // White Cabin & Tinted Greenhouse
    b.jsxs("mesh",{position:[0,1.08,-.15],castShadow:!window.__IS_SW_GL,children:[
      b.jsx("boxGeometry",{args:[1.76,.52,2.25]}),
      b.jsx("meshStandardMaterial",{color:"#f2f5fb",roughness:.28,metalness:.22})
    ]}),
    b.jsxs("mesh",{position:[0,1.05,-.15],children:[
      b.jsx("boxGeometry",{args:[1.80,.36,2.08]}),
      b.jsx("meshStandardMaterial",{color:"#162238",roughness:.12,metalness:.92})
    ]}),
    // Heavy steel front push bumper
    b.jsxs("mesh",{position:[0,.48,2.46],children:[
      b.jsx("boxGeometry",{args:[1.45,.34,.18]}),
      b.jsx("meshStandardMaterial",{color:"#1b202c",metalness:.85,roughness:.3})
    ]}),
    // Flashing Red & Blue Roof Lightbar
    b.jsxs("group",{position:[0,1.38,-.05],children:[
      b.jsxs("mesh",{children:[
        b.jsx("boxGeometry",{args:[1.18,.06,.24]}),
        b.jsx("meshStandardMaterial",{color:"#121622",roughness:.4})
      ]}),
      b.jsxs("mesh",{ref:redRef,position:[-.34,.08,0],children:[
        b.jsx("boxGeometry",{args:[.46,.12,.22]}),
        b.jsx("meshStandardMaterial",{color:"#ff2233",emissive:"#ff1122",emissiveIntensity:6,toneMapped:!1})
      ]}),
      b.jsxs("mesh",{ref:blueRef,position:[.34,.08,0],children:[
        b.jsx("boxGeometry",{args:[.46,.12,.22]}),
        b.jsx("meshStandardMaterial",{color:"#2288ff",emissive:"#1166ff",emissiveIntensity:6,toneMapped:!1})
      ]})
    ]}),
    // Headlights & Taillights
    [-.68,.68].map(x=>b.jsxs("mesh",{position:[x,.58,2.39],children:[
      b.jsx("boxGeometry",{args:[.38,.16,.06]}),
      b.jsx("meshStandardMaterial",{color:"#ffffff",emissive:"#fff2d6",emissiveIntensity:4.5,toneMapped:!1})
    ]},"h"+x)),
    [-.68,.68].map(x=>b.jsxs("mesh",{position:[x,.60,-2.39],children:[
      b.jsx("boxGeometry",{args:[.44,.16,.06]}),
      b.jsx("meshStandardMaterial",{color:"#ff2233",emissive:"#ff1122",emissiveIntensity:3.8,toneMapped:!1})
    ]},"t"+x)),
    // 4 Wheels
    [[-1.02,.34,1.45],[1.02,.34,1.45],[-1.02,.34,-1.45],[1.02,.34,-1.45]].map(([wx,wy,wz],idx)=>b.jsxs("mesh",{position:[wx,wy,wz],rotation:[0,0,Math.PI/2],children:[
      b.jsx("cylinderGeometry",{args:[.34,.34,.24,12]}),
      b.jsx("meshStandardMaterial",{color:"#14171f",roughness:.8})
    ]},idx))
  ]});
}

function PoliceUnits(){
  const policeMode=__WORLD_STORE(s=>s.policeMode);
  const units=O.useMemo(()=>{
    const arr=[
      {id:0,x:360+3.8,z:110,vx:0,vz:0,yaw:0,speed:12,strobePhase:0},
      {id:1,x:216-3.8,z:196,vx:0,vz:0,yaw:Math.PI/2,speed:12,strobePhase:1.6},
      {id:2,x:72+3.8,z:-72,vx:0,vz:0,yaw:Math.PI,speed:12,strobePhase:3.1},
      {id:3,x:-144+3.8,z:72,vx:0,vz:0,yaw:-Math.PI/2,speed:12,strobePhase:4.7},
    ];
    __WORLD_RUNTIME.policeUnits=arr;
    return arr;
  },[]);

  const groupRefs=O.useRef([]);
  const redRefs=O.useRef([]);
  const blueRefs=O.useRef([]);

  Wg((st,delta)=>{
    const dt=Math.min(delta,.08);
    const active=policeMode!=="off";
    const stars=fI.getState().stars;
    const chasing=policeMode==="chase"||stars>=1;
    const pPos=dq(fI.getState().mode==="foot");

    for(let i=0;i<units.length;i++){
      const u=units[i];
      const grp=groupRefs.current[i];
      if(!grp)continue;
      grp.visible=active;
      if(!active)continue;

      u.strobePhase+=dt*(chasing?17:5);
      if(chasing){
        const dx=pPos.x-u.x,dz=pPos.z-u.z;
        const dist=Math.hypot(dx,dz);
        const desYaw=Math.atan2(dx,dz);
        const diff=Math.atan2(Math.sin(desYaw-u.yaw),Math.cos(desYaw-u.yaw));
        u.yaw+=ae.clamp(diff,-2.5*dt,2.5*dt);
        const tSpd=dist>18?27:dist>9?15:3.5;
        u.speed+=(tSpd-u.speed)*Math.min(1,3.5*dt);
      }else{
        u.speed+=(12.5-u.speed)*Math.min(1,2.5*dt);
        if(Math.abs(u.x)>348||Math.abs(u.z)>348){
          const toC=Math.atan2(-u.x,-u.z);
          const diff=Math.atan2(Math.sin(toC-u.yaw),Math.cos(toC-u.yaw));
          u.yaw+=ae.clamp(diff,-2.1*dt,2.1*dt);
        }
      }
      u.vx=Math.sin(u.yaw)*u.speed;
      u.vz=Math.cos(u.yaw)*u.speed;
      u.x=ae.clamp(u.x+u.vx*dt,-364,364);
      u.z=ae.clamp(u.z+u.vz*dt,-364,364);

      grp.position.set(u.x,.05,u.z);
      grp.rotation.y=u.yaw;

      const rMesh=redRefs.current[i],bMesh=blueRefs.current[i];
      const rOn=Math.sin(u.strobePhase)>0;
      if(rMesh)rMesh.material.emissiveIntensity=chasing?(rOn?10:.15):(rOn?2.4:.2);
      if(bMesh)bMesh.material.emissiveIntensity=chasing?(!rOn?10:.15):(!rOn?2.4:.2);
    }
  });

  return b.jsx("group",{name:"PoliceUnits",children:units.map((u,idx)=>b.jsx(PoliceCruiserMesh,{
    unit:u,
    groupRef:el=>{groupRefs.current[idx]=el},
    redRef:el=>{redRefs.current[idx]=el},
    blueRef:el=>{blueRefs.current[idx]=el},
  },u.id))});
}

function CityTransitTraffic(){
  const density=__WORLD_STORE(s=>s.trafficDensity);
  const vehicles=O.useMemo(()=>{
    const roads=[-288,-216,-144,-72,0,72,144,216,288,360];
    const list=[];
    // 8 Yellow Cabs + 4 Coastal Metro Buses cruising orthogonal avenues
    for(let i=0;i<12;i++){
      const isBus=i>=8;
      const alongZ=i%2===0;
      const road=roads[(i*3+1)%roads.length];
      const dir=i%4<2?1:-1;
      const lane=dir*3.6;
      const pos=-260+((i*97)%520);
      list.push({
        id:i,
        kind:isBus?"bus":"cab",
        alongZ,
        road,
        dir,
        x:alongZ?road+lane:pos,
        z:alongZ?pos:road-lane,
        yaw:alongZ?(dir>0?0:Math.PI):(dir>0?Math.PI/2:-Math.PI/2),
        cruise:isBus?10.5:15.5,
        speed:isBus?10.5:15.5,
      });
    }
    return list;
  },[]);

  const refs=O.useRef([]);

  Wg((st,delta)=>{
    const dt=Math.min(delta,.08);
    const ratio=__WORLD_DATA.density[density]??.72;
    const count=Math.round(vehicles.length*ratio);
    const pPos=dq(fI.getState().mode==="foot");

    for(let i=0;i<vehicles.length;i++){
      const v=vehicles[i];
      const grp=refs.current[i];
      if(!grp)continue;
      const show=i<count;
      grp.visible=show;
      if(!show)continue;

      // Yield cleanly when player is right ahead
      const fx=Math.sin(v.yaw),fz=Math.cos(v.yaw);
      const dx=pPos.x-v.x,dz=pPos.z-v.z;
      const dist=Math.hypot(dx,dz);
      const ahead=dist<16&&((dx*fx+dz*fz)/Math.max(dist,.1))>.75;
      const targetSpd=ahead?0:v.cruise;
      v.speed+=(targetSpd-v.speed)*Math.min(1,4.5*dt);

      v.x+=fx*v.speed*dt;
      v.z+=fz*v.speed*dt;
      if(v.alongZ){
        if(v.z>364)v.z=-364;
        else if(v.z<-364)v.z=364;
      }else{
        if(v.x>364)v.x=-364;
        else if(v.x<-364)v.x=364;
      }
      grp.position.set(v.x,.05,v.z);
      grp.rotation.y=v.yaw;
    }
  });

  return b.jsx("group",{name:"CityTransitTraffic",children:vehicles.map((v,idx)=>v.kind==="bus"?b.jsxs("group",{ref:el=>{refs.current[idx]=el},position:[v.x,.05,v.z],rotation:[0,v.yaw,0],children:[
    // Coastal Metro Bus Body
    b.jsxs("mesh",{position:[0,1.55,0],castShadow:!window.__IS_SW_GL,children:[
      b.jsx("boxGeometry",{args:[2.65,2.45,10.2]}),
      b.jsx("meshStandardMaterial",{color:"#edf2f8",roughness:.32,metalness:.22})
    ]}),
    // Vice Teal Transit Stripe
    b.jsxs("mesh",{position:[0,.88,0],children:[
      b.jsx("boxGeometry",{args:[2.70,.68,10.26]}),
      b.jsx("meshStandardMaterial",{color:"#14b8a6",roughness:.35,metalness:.25})
    ]}),
    // Panoramic Dark Windows
    b.jsxs("mesh",{position:[0,1.88,.15],children:[
      b.jsx("boxGeometry",{args:[2.70,.92,9.4]}),
      b.jsx("meshStandardMaterial",{color:"#142034",roughness:.14,metalness:.88})
    ]}),
    // Roof AC Units & Route LED Header
    b.jsxs("mesh",{position:[0,2.88,-.8],children:[
      b.jsx("boxGeometry",{args:[1.6,.28,3.6]}),
      b.jsx("meshStandardMaterial",{color:"#c8d2e0",roughness:.5})
    ]}),
    b.jsxs("mesh",{position:[0,2.52,5.12],children:[
      b.jsx("boxGeometry",{args:[1.6,.24,.06]}),
      b.jsx("meshStandardMaterial",{color:"#ffaa22",emissive:"#ff9810",emissiveIntensity:3.4,toneMapped:!1})
    ]}),
    // Headlights & Taillights
    [-.92,.92].map(x=>b.jsxs("mesh",{position:[x,.68,5.12],children:[
      b.jsx("boxGeometry",{args:[.38,.20,.06]}),
      b.jsx("meshStandardMaterial",{color:"#fff",emissive:"#fff3d6",emissiveIntensity:4,toneMapped:!1})
    ]},"bh"+x)),
    [-.95,.95].map(x=>b.jsxs("mesh",{position:[x,.78,-5.12],children:[
      b.jsx("boxGeometry",{args:[.36,.24,.06]}),
      b.jsx("meshStandardMaterial",{color:"#ff2233",emissive:"#ff1122",emissiveIntensity:3.4,toneMapped:!1})
    ]},"bt"+x)),
    [[-1.32,.46,3.2],[1.32,.46,3.2],[-1.32,.46,-3.2],[1.32,.46,-3.2]].map(([wx,wy,wz],wi)=>b.jsxs("mesh",{position:[wx,wy,wz],rotation:[0,0,Math.PI/2],children:[
      b.jsx("cylinderGeometry",{args:[.46,.46,.32,12]}),
      b.jsx("meshStandardMaterial",{color:"#14171f",roughness:.8})
    ]},wi))
  ]},v.id):b.jsxs("group",{ref:el=>{refs.current[idx]=el},position:[v.x,.05,v.z],rotation:[0,v.yaw,0],children:[
    // Yellow Cab Body
    b.jsxs("mesh",{position:[0,.52,0],castShadow:!window.__IS_SW_GL,children:[
      b.jsx("boxGeometry",{args:[1.95,.58,4.45]}),
      b.jsx("meshStandardMaterial",{color:"#f5bd18",roughness:.28,metalness:.32})
    ]}),
    b.jsxs("mesh",{position:[0,1.02,-.12],castShadow:!window.__IS_SW_GL,children:[
      b.jsx("boxGeometry",{args:[1.66,.48,2.15]}),
      b.jsx("meshStandardMaterial",{color:"#f5bd18",roughness:.28,metalness:.32})
    ]}),
    b.jsxs("mesh",{position:[0,1.00,-.12],children:[
      b.jsx("boxGeometry",{args:[1.70,.34,1.98]}),
      b.jsx("meshStandardMaterial",{color:"#18243a",roughness:.12,metalness:.9})
    ]}),
    // Glowing TAXI Roof Sign
    b.jsxs("mesh",{position:[0,1.34,-.06],children:[
      b.jsx("boxGeometry",{args:[.62,.18,.24]}),
      b.jsx("meshStandardMaterial",{color:"#ffd640",emissive:"#ffae14",emissiveIntensity:3.0,toneMapped:!1})
    ]}),
    [-.65,.65].map(x=>b.jsxs("mesh",{position:[x,.54,2.24],children:[
      b.jsx("boxGeometry",{args:[.34,.15,.06]}),
      b.jsx("meshStandardMaterial",{color:"#fff",emissive:"#fff3d6",emissiveIntensity:4,toneMapped:!1})
    ]},"ch"+x)),
    [-.65,.65].map(x=>b.jsxs("mesh",{position:[x,.56,-2.24],children:[
      b.jsx("boxGeometry",{args:[.38,.15,.06]}),
      b.jsx("meshStandardMaterial",{color:"#ff2233",emissive:"#ff1122",emissiveIntensity:3.4,toneMapped:!1})
    ]},"ct"+x)),
    [[-.98,.32,1.35],[.98,.32,1.35],[-.98,.32,-1.35],[.98,.32,-1.35]].map(([wx,wy,wz],wi)=>b.jsxs("mesh",{position:[wx,wy,wz],rotation:[0,0,Math.PI/2],children:[
      b.jsx("cylinderGeometry",{args:[.32,.32,.22,10]}),
      b.jsx("meshStandardMaterial",{color:"#14171f",roughness:.8})
    ]},wi))
  ]},v.id))});
}

function WorldSimulation(){
  O.useEffect(()=>{
    const unsubs=[
      ct("Digit1",()=>fI.getState().phase==="playing"&&__switchTraversalMode("foot")),
      ct("Digit2",()=>fI.getState().phase==="playing"&&__switchTraversalMode("car")),
      ct("Digit3",()=>fI.getState().phase==="playing"&&__switchTraversalMode("bike")),
      ct("Digit4",()=>fI.getState().phase==="playing"&&__switchTraversalMode("heli")),
      ct("KeyG",()=>fI.getState().phase==="playing"&&__WORLD_STORE.getState().toggleStudio()),
      ct("Tab",()=>fI.getState().phase==="playing"&&__WORLD_STORE.getState().toggleAtlas()),
      ct("KeyT",()=>fI.getState().phase==="playing"&&__WORLD_STORE.getState().cycleTod()),
      ct("KeyB",()=>{
        const gs=fI.getState();
        if(gs.phase!=="playing")return;
        if(gs.mode==="bike")window.__WORLD_API.ringBell();
        else if(gs.mode==="car")window.__WORLD_API.toggleSiren();
      }),
    ];
    const preventTab=e=>{if(e.code==="Tab"&&fI.getState().phase==="playing")e.preventDefault()};
    window.addEventListener("keydown",preventTab);
    return()=>{unsubs.forEach(fn=>fn());window.removeEventListener("keydown",preventTab)};
  },[]);

  return b.jsxs(b.Fragment,{children:[
    b.jsx(TimeOfDayController,{}),
    b.jsx(WorldAudioRig,{}),
    b.jsx(BicycleVehicle,{}),
    b.jsx(HelicopterVehicle,{}),
    b.jsx(LivingPedestrians,{}),
    b.jsx(PoliceUnits,{}),
    b.jsx(CityTransitTraffic,{}),
  ]});
}
`;
}
