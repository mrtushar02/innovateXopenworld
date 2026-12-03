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
        if(rt&&rt.camSnap){A.position.copy(Ce);C.current.copy(In);rt.camSnap=!1;}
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

    if(rt&&rt.camSnap){if(y==="chase"){A.position.copy(Ce);C.current.copy(In);}rt.camSnap=!1;}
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
  carPreset:"hero_glb",
  carCustomPaint:null,
  carTrim:null,
  carWheel:null,
  carUnderglow:"none",
  charPreset:"protagonist_glb",
  charFemale:!1,
  charSeed:4.2,
  soundOn:!1,
  npcDensity:"med",
  trafficDensity:"med",
  policeMode:"patrol",
  sirenOn:!1,
  showSignals:!0,
  showProps:!0,
  showTrees:!0,
  audioVolume:.65,
  fps:60,
  activeVehicles:0,
  activePeds:0,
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
    const prevId=get().carPreset;
    const p=__WORLD_DATA.cars.find(x=>x.id===id)||__WORLD_DATA.cars[0];
    const slopCar=window.__SLOP_MGR?.controllerManager?.entities?.car;
    __WORLD_RUNTIME.carHandling={speedMul:p.speedMul,accelMul:p.accelMul,gripMul:p.gripMul};
    fI.setState({paint:0});
    if(prevId!=="hero_glb"&&p.id==="hero_glb"){
      const ex=slopCar?slopCar.position.x:xA.pos.x;
      const ez=slopCar?slopCar.position.z:xA.pos.z;
      const eh=slopCar?slopCar.heading:xA.yaw;
      xA.pos.set(ex,.2,ez);
      xA.yaw=eh;
      xA.speed=0;
      if(xA.body){
        xA.body.setTranslation({x:ex,y:.6,z:ez},!0);
        xA.body.setLinvel({x:0,y:0,z:0},!0);
        xA.body.setAngvel({x:0,y:0,z:0},!0);
        xA.body.setEnabled(!0);
      }
      if(__WORLD_RUNTIME.heroCarGroupRef)__WORLD_RUNTIME.heroCarGroupRef.visible=!0;
    }else if(p.id!=="hero_glb"){
      if(slopCar){
        slopCar.position.set(xA.pos.x,0,xA.pos.z);
        slopCar.prevX=xA.pos.x;
        slopCar.prevZ=xA.pos.z;
        slopCar.heading=xA.yaw;
        slopCar.speed=xA.speed||0;
      }
      if(xA.body)xA.body.setEnabled(!1);
      if(__WORLD_RUNTIME.heroCarGroupRef)__WORLD_RUNTIME.heroCarGroupRef.visible=!1;
    }
    set({
      carPreset:p.id,
      carCustomPaint:null,
      carTrim:null,
      carWheel:null,
      sirenOn:p.attachment==="police"?!0:get().sirenOn,
    });
    fI.getState().showToast("CAR · "+p.label.toUpperCase());
  },
  setCarOption:partial=>set(partial),
  setCharPreset:id=>{
    const prevId=get().charPreset;
    const p=__WORLD_DATA.chars.find(x=>x.id===id)||__WORLD_DATA.chars[0];
    const slopMgr=window.__SLOP_MGR;
    const slopPerson=slopMgr?.controllerManager?.entities?.person;
    if(prevId!=="protagonist_glb"&&p.id==="protagonist_glb"){
      const px=slopPerson?slopPerson.position.x:XI.pos.x;
      const pz=slopPerson?slopPerson.position.z:XI.pos.z;
      const ph=slopPerson?slopPerson.heading:XI.yaw;
      XI.pos.set(px,0,pz);
      XI.yaw=ph;
      XI.speed=0;
      if(XI.body){
        XI.body.setTranslation({x:px,y:.95,z:pz},!0);
        XI.body.setLinvel({x:0,y:0,z:0},!0);
        XI.body.setEnabled(fI.getState().mode==="foot");
      }
      if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=fI.getState().mode==="foot";
    }else if(p.id!=="protagonist_glb"){
      if(slopPerson&&slopMgr?.controllerManager){
        const cm=slopMgr.controllerManager;
        const px=XI.pos.x,pz=XI.pos.z;
        const gy=cm.getGroundHeight(px,pz,"person");
        slopPerson.position.set(px,gy,pz);
        slopPerson.prevX=px;
        slopPerson.prevZ=pz;
        slopPerson.heading=XI.yaw;
        slopPerson.speed=XI.speed||0;
        slopPerson.rig?.reset?.(px,pz,XI.yaw,(c,x,z)=>c.getGroundHeight(x,z,"person"),cm);
      }
      if(XI.body)XI.body.setEnabled(!1);
      if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!1;
    }
    set({charPreset:p.id});
    __applyCharacterStyle(p);
    fI.getState().showToast("CHARACTER · "+p.label.toUpperCase());
  },
  setCharOption:partial=>set(partial),
  randomizeCharSeed:()=>{
    const next=Math.round((Math.random()*90+1)*10)/10;
    set({charSeed:next});
    fI.getState().showToast("CHARACTER STYLE SEED · #"+Math.floor(next));
  },
  setNpcDensity:v=>{set({npcDensity:v});fI.getState().showToast("PEDESTRIANS · "+v.toUpperCase())},
  setTrafficDensity:v=>{set({trafficDensity:v});fI.getState().showToast("TRAFFIC · "+v.toUpperCase())},
  setPoliceMode:v=>{
    set({policeMode:v});
    if(v==="chase"){
      bC.heat=Math.max(bC.heat,3);
      bC.lastOffense=qB.t;
      fI.getState().setWanted(3,!1);
      fI.getState().showToast("NYPD PURSUIT ACTIVE");
    }else if(v==="off"){
      bC.heat=0;
      fI.getState().setWanted(0,!1);
      fI.getState().showToast("POLICE · OFF");
    }else{
      bC.heat=0;
      fI.getState().setWanted(0,!1);
      fI.getState().showToast("NYPD · PATROL");
    }
  },
  toggleSiren:()=>{
    const next=!get().sirenOn;
    set({sirenOn:next});
    fI.getState().showToast(next?"SIREN CODE 3 · ON":"SIREN · OFF");
  },
  setStreetToggle:(key,val)=>{
    set({[key]:val});
    const st=get();
    window.__SLOP_MGR?.setStreetDetailsVisible?.({signals:st.showSignals,props:st.showProps,trees:st.showTrees});
  },
  setAudioVolume:vol=>{
    const clamped=Math.max(0,Math.min(1,Number(vol)||0));
    set({audioVolume:clamped});
    if(Hw.master&&Hw.ctx&&Hw.on){
      Hw.master.gain.setTargetAtTime(clamped*.85,Hw.ctx.currentTime,.04);
    }
    window.__SLOP_MGR?.audioSystem?.setMasterVolume?.(clamped);
  },
  setStudioOpen:v=>set({studioOpen:v,atlasOpen:v?!1:get().atlasOpen}),
  toggleStudio:()=>{
    const next=!get().studioOpen;
    set({studioOpen:next,atlasOpen:next?!1:get().atlasOpen});
  },
  setAtlasOpen:v=>{
    set({atlasOpen:v,studioOpen:v?!1:get().studioOpen});
    if(window.__SLOP_MGR?.toggleAtlas)window.__SLOP_MGR.toggleAtlas(!!v);
  },
  toggleAtlas:()=>{
    const next=!get().atlasOpen;
    set({atlasOpen:next,studioOpen:next?!1:get().studioOpen});
    if(window.__SLOP_MGR?.toggleAtlas)window.__SLOP_MGR.toggleAtlas(next);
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

function __setCarPlacement(x,z,heading){
  const ws=__WORLD_STORE.getState();
  const slopCar=window.__SLOP_MGR?.controllerManager?.entities?.car;
  xA.pos.set(x,.2,z);
  xA.yaw=heading;
  xA.speed=0;
  xA.vel.set(0,0,0);
  xA.steer=0;
  xA.drifting=!1;
  if(ws.carPreset!=="hero_glb"&&slopCar){
    slopCar.position.set(x,0,z);
    slopCar.prevX=x;
    slopCar.prevZ=z;
    slopCar.heading=heading;
    slopCar.speed=0;
    slopCar.vx=0;
    slopCar.vz=0;
    slopCar.angularVel=0;
    slopCar.steerAngle=0;
    if(slopCar.carState)slopCar.carState.value.x=slopCar.carState.value.w=0;
  }else if(xA.body){
    const half=heading*.5;
    xA.body.setTranslation({x,y:.6,z},!0);
    xA.body.setRotation({x:0,y:Math.sin(half),z:0,w:Math.cos(half)},!0);
    xA.body.setLinvel({x:0,y:0,z:0},!0);
    xA.body.setAngvel({x:0,y:0,z:0},!0);
  }
}

function __setPlayerPlacement(x,z,heading){
  const ws=__WORLD_STORE.getState();
  const cm=window.__SLOP_MGR?.controllerManager;
  const sp=cm?.entities?.person;
  XI.pos.set(x,0,z);
  XI.yaw=heading;
  XI.speed=0;
  if(ws.charPreset!=="protagonist_glb"&&sp&&cm){
    const gy=cm.getGroundHeight(x,z,"person");
    sp.position.set(x,gy,z);
    sp.prevX=x;
    sp.prevZ=z;
    sp.heading=heading;
    sp.speed=0;
    sp.rig?.reset?.(x,z,heading,(c,px,pz)=>c.getGroundHeight(px,pz,"person"),cm);
    if(XI.body)XI.body.setEnabled(!1);
  }else if(XI.body){
    XI.body.setEnabled(!0);
    XI.body.setTranslation({x,y:.95,z},!0);
    XI.body.setLinvel({x:0,y:0,z:0},!0);
  }
}

// Beach-side vehicle entry used by the World Studio "Previous Car" / "Latest Taxi" cards and garage.
// Selects the preset, puts the player beside the driver door and lets the existing walk-to-door sequence
// hand over to driving mode, so the chase camera glides into the car instead of cutting.
const __BEACH_ENTRY={x:368.4,z:196,heading:Math.PI};
function __enterVehicle(presetId){
  const st=fI.getState();
  if(st.phase!=="playing")return;
  if(presetId)__WORLD_STORE.getState().setCarPreset(presetId);
  const ws=__WORLD_STORE.getState();
  const cm=window.__SLOP_MGR?.controllerManager;
  const slopCar=cm?.entities?.car;
  const slopActive=ws.carPreset!=="hero_glb"&&slopCar;
  if(st.mode==="car"){
    // Already driving: make sure the camera is locked to the car that is now active.
    __WORLD_RUNTIME.camSnap=!0;
    fI.getState().showToast("DRIVING · "+(ws.carPreset==="hero_glb"?"PREVIOUS CAR":"LATEST TAXI"));
    return;
  }
  const carX=slopActive?slopCar.position.x:xA.pos.x;
  const carZ=slopActive?slopCar.position.z:xA.pos.z;
  const carYaw=slopActive?slopCar.heading:xA.yaw;
  const near=Math.hypot(XI.pos.x-carX,XI.pos.z-carZ)<16;
  if(!near)__setCarPlacement(__BEACH_ENTRY.x,__BEACH_ENTRY.z,__BEACH_ENTRY.heading);
  // Stand on the driver's (left) side, one step out from the door, matching the door point used by the
  // original walk-to-the-car sequence so the hand-over always starts no matter which way the car faces.
  const ex=near?carX:__BEACH_ENTRY.x;
  const ez=near?carZ:__BEACH_ENTRY.z;
  const pyaw=near?carYaw:__BEACH_ENTRY.heading;
  const fwdX=Math.sin(pyaw),fwdZ=Math.cos(pyaw);
  const leftX=-Math.cos(pyaw),leftZ=Math.sin(pyaw);
  const px=ex+leftX*2.45+fwdX*.35;
  const pz=ez+leftZ*2.45+fwdZ*.35;
  if(st.mode==="foot"){
    __setPlayerPlacement(px,pz,pyaw);
    __WORLD_RUNTIME.camSnap=!near;
    // The walk-to-the-door animation is part of the hero character rig; a custom character hands over directly.
    const canWalkIn=ws.charPreset==="protagonist_glb"&&!XI.entering;
    let walkedIn=!1;
    if(canWalkIn){
      try{window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyF",key:"f",bubbles:!0}))}catch{}
      walkedIn=XI.entering;
    }
    if(!walkedIn){
      // No entry listener mounted (e.g. headless) or a custom rig: hand over directly with a camera snap.
      __WORLD_RUNTIME.camSnap=!0;
      __switchTraversalMode("car");
    }else{
      fI.getState().setPrompt("ENTER_CAR");
    }
  }else{
    __setCarPlacement(near?carX:__BEACH_ENTRY.x,near?carZ:__BEACH_ENTRY.z,pyaw);
    __WORLD_RUNTIME.camSnap=!0;
    __switchTraversalMode("car");
  }
}

function __switchTraversalMode(nextMode){
  const st=fI.getState();
  const prev=st.mode;
  if(prev===nextMode)return;
  const ws=__WORLD_STORE.getState();
  const usingSlopChar=ws.charPreset!=="protagonist_glb";
  const usingSlopCar=ws.carPreset!=="hero_glb";
  const curPos=dq(prev==="foot").clone();
  const curYaw=M5(prev==="foot");

  if(nextMode==="foot"){
    const body=XI.body;
    const gx=Math.max(-368,Math.min(410,curPos.x+2.6));
    const gz=Math.max(-368,Math.min(368,curPos.z));
    if(body){
      body.setEnabled(!usingSlopChar);
      if(!usingSlopChar){
        body.setTranslation({x:gx,y:.95,z:gz},!0);
        body.setLinvel({x:0,y:0,z:0},!0);
      }
    }
    XI.pos.set(gx,0,gz);
    XI.yaw=curYaw;
    XI.entering=!1;
    const cm=window.__SLOP_MGR?.controllerManager;
    const sp=cm?.entities?.person;
    if(sp&&cm){
      const gy=cm.getGroundHeight(gx,gz,"person");
      sp.position.set(gx,gy,gz);
      sp.prevX=gx;
      sp.prevZ=gz;
      sp.heading=curYaw;
      sp.speed=0;
      sp.rig?.reset?.(gx,gz,curYaw,(c,x,z)=>c.getGroundHeight(x,z,"person"),cm);
    }
    if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!usingSlopChar;
    st.setMode("foot");
    st.setPrompt(null);
    st.showToast("MODE · ON FOOT");
  }else if(nextMode==="car"){
    if(XI.body)XI.body.setEnabled(!1);
    if(__WORLD_RUNTIME.protagonistGroupRef)__WORLD_RUNTIME.protagonistGroupRef.visible=!1;
    XI.entering=!1;
    if(xA.body&&!usingSlopCar)xA.body.setEnabled(!0);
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
    const cm=window.__SLOP_MGR?.controllerManager;
    const sh=cm?.entities?.helicopter;
    if(__WORLD_RUNTIME.heliPos.distanceTo(curPos)>55){
      __WORLD_RUNTIME.heliPos.set(Math.max(-360,Math.min(405,curPos.x)),Math.max(26,curPos.y+26),Math.max(-360,Math.min(360,curPos.z)));
      __WORLD_RUNTIME.heliYaw=curYaw;
    }else{
      __WORLD_RUNTIME.heliPos.y=Math.max(__WORLD_RUNTIME.heliPos.y,24);
    }
    if(sh){
      sh.position.set(__WORLD_RUNTIME.heliPos.x,Math.max(24,__WORLD_RUNTIME.heliPos.y),__WORLD_RUNTIME.heliPos.z);
      sh.heading=__WORLD_RUNTIME.heliYaw;
      sh.speed=0;
      sh.verticalSpeed=4.0;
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
  const slop=window.__SLOP_MGR;
  if(slop&&slop.controllerManager){
    const m=slop.controllerManager.activeMode;
    const y=m==="helicopter"?Math.max(40,slop.controllerManager.getActiveEntity()?.position?.y||40):slop.controllerManager.getGroundHeight(tx,tz,m);
    slop.controllerManager.teleportActive(tx,y,tz,0);
    slop.cameraSystem?.resetForTeleport?.();
  }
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

function __toggleWorldAudio(){
  const on=Hw.toggle();
  if(Hw.master&&Hw.ctx){
    const vol=__WORLD_STORE.getState().audioVolume;
    Hw.master.gain.setTargetAtTime(on?vol*.85:0,Hw.ctx.currentTime,.04);
  }
  __WORLD_STORE.setState({soundOn:on});
  const mgr=window.__SLOP_MGR;
  if(mgr?.audioSystem){
    mgr.audioSystem.setEnabled(on);
    if(on)mgr.unlockAudio?.();
  }
  fI.getState().showToast(on?"SOUND ON":"SOUND OFF");
  return on;
}

window.__WORLD_API={
  setMode:__switchTraversalMode,
  enterVehicle:__enterVehicle,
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
  spawnPoliceBackup:()=>{const ok=window.__SLOP_MGR?.spawnBackup?.();fI.getState().showToast(ok?"NYPD BACKUP DISPATCHED":"ALL UNITS ENGAGED")},
  honkCar:()=>{window.__SLOP_MGR?.honk?.()},
  ringBell:()=>{__ringBicycleBell();fI.getState().showToast("RING! RING!")},
  toggleSiren:()=>__WORLD_STORE.getState().toggleSiren(),
  toggleAudio:__toggleWorldAudio,
  openStreetAtlas:()=>__WORLD_STORE.getState().toggleAtlas(),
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
    const curCar=__WORLD_DATA.cars.find(x=>x.id===ws.carPreset);
    const playerPoliceSiren=ws.sirenOn&&gs.mode==="car"&&curCar?.attachment==="police";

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

function SlopWorldBridge(){
  const{scene,camera,gl}=Te();
  const ready=fI(C=>C.ready);
  const mgrRef=O.useRef(null);
  const loadingRef=O.useRef(!1);
  const hudSyncRef=O.useRef(0);
  const lastModeRef=O.useRef(fI.getState().mode);

  O.useEffect(()=>{
    let cancelled=!1;
    if(!ready||loadingRef.current)return;
    loadingRef.current=!0;
    import("/src/slop/slopManager.js").then(mod=>{
      if(cancelled||!mod||!mod.initSlopWorld)return;
      const mgr=mod.initSlopWorld({
        scene,
        camera,
        renderer:gl,
        cityRaw:window.__IX_CITY||oC,
        initialMode:fI.getState().mode,
        onTeleport:(tx,tz)=>{
          __WORLD_STORE.getState().setAtlasOpen(!1);
          fI.getState().showToast("TELEPORTED · "+Math.round(tx)+", "+Math.round(tz));
        },
        onAtlasToggle:open=>{
          __WORLD_STORE.setState({atlasOpen:!!open,studioOpen:!1});
        },
      });
      mgrRef.current=mgr;
    }).catch(err=>{
      console.error("[SlopWorldBridge] Failed loading slopManager:",err);
    });
    const unlock=()=>{
      if(__WORLD_STORE.getState().soundOn){
        if(Hw.ctx&&Hw.ctx.state==="suspended")Hw.ctx.resume().catch(()=>{});
        mgrRef.current?.unlockAudio?.();
      }
    };
    window.addEventListener("pointerdown",unlock,{passive:!0});
    window.addEventListener("keydown",unlock,{passive:!0});
    return()=>{
      cancelled=!0;
      window.removeEventListener("pointerdown",unlock);
      window.removeEventListener("keydown",unlock);
    };
  },[scene,camera,gl,ready]);

  Wg((st,delta)=>{
    const mgr=mgrRef.current;
    if(!mgr)return;
    const dt=Math.min(delta,.05);
    const gs=fI.getState();
    const ws=__WORLD_STORE.getState();
    const tod=__WORLD_DATA.tod.find(x=>x.id===ws.tod)||__WORLD_DATA.tod[0];
    const customHex=gs.paint>0?new HA(DF[gs.paint%DF.length]).getHex():ws.carCustomPaint;
    const usingSlopCar=ws.carPreset!=="hero_glb";
    const usingSlopChar=ws.charPreset!=="protagonist_glb";

    const prevMode=lastModeRef.current;
    if(prevMode!==gs.mode){
      lastModeRef.current=gs.mode;
      const cm=mgr.controllerManager;
      if(gs.mode==="foot"&&usingSlopChar&&cm?.entities?.person){
        const sp=cm.entities.person;
        const gy=cm.getGroundHeight(XI.pos.x,XI.pos.z,"person");
        sp.position.set(XI.pos.x,gy,XI.pos.z);
        sp.prevX=XI.pos.x;
        sp.prevZ=XI.pos.z;
        sp.heading=XI.yaw;
        sp.speed=0;
        sp.rig?.reset?.(XI.pos.x,XI.pos.z,XI.yaw,(c,x,z)=>c.getGroundHeight(x,z,"person"),cm);
        if(XI.body)XI.body.setEnabled(!1);
      }else if(gs.mode==="car"&&!usingSlopCar&&xA.body){
        xA.body.setEnabled(!0);
      }
    }

    if(gs.mode==="foot"&&XI.entering&&usingSlopChar&&mgr.controllerManager?.entities?.person){
      const sp=mgr.controllerManager.entities.person;
      const door=ph(new q,sp.position);
      const dx=door.x-sp.position.x,dz=door.z-sp.position.z;
      const dist=Math.hypot(dx,dz);
      if(dist>.35){
        const step=Math.min(dist,3.4*dt);
        sp.position.x+=(dx/dist)*step;
        sp.position.z+=(dz/dist)*step;
        sp.heading=Math.atan2(dx,dz);
        sp.speed=3.4;
        sp.position.y=mgr.controllerManager.getGroundHeight(sp.position.x,sp.position.z,"person");
        XI.pos.set(sp.position.x,0,sp.position.z);
        XI.yaw=sp.heading;
        XI.speed=sp.speed;
      }else{
        XI.entering=!1;
        gs.setMode("car");
        gs.setPrompt(null);
      }
    }

    if(window.__TOUCH_INPUT&&window.__TOUCH_INPUT.analog){
      const an=window.__TOUCH_INPUT.analog;
      mgr.setTouchInput({
        forward:gs.mode==="foot"?Math.max(0,an.walkY):(an.gas||an.throttle>0?1:0),
        backward:gs.mode==="foot"?Math.max(0,-an.walkY):(an.brake||an.throttle<0?1:0),
        left:gs.mode==="foot"?Math.max(0,-an.walkX):Math.max(0,-an.steer),
        right:gs.mode==="foot"?Math.max(0,an.walkX):Math.max(0,an.steer),
        up:an.heliUp||an.boost,
        down:an.heliDown||an.drift,
      });
    }

    mgr.update(dt,qB.t,{
      todPreset:tod,
      mode:gs.mode,
      carModel:ws.carPreset,
      carPaint:customHex,
      trim:ws.carTrim,
      wheelStyle:ws.carWheel,
      underglow:ws.carUnderglow,
      siren:ws.sirenOn,
      charModel:ws.charPreset,
      charFemale:ws.charFemale,
      charSeed:ws.charSeed,
      npcDensity:ws.npcDensity,
      trafficDensity:ws.trafficDensity,
      policeMode:ws.policeMode,
      soundEnabled:ws.soundOn,
      playing:gs.phase==="playing",
      useSlopCamera:!1,
    });

    const cm=mgr.controllerManager;
    const slopCar=cm?.entities?.car;
    const slopPerson=cm?.entities?.person;
    if(slopCar){
      if(!usingSlopCar){
        if(slopCar._hitPending&&xA.body&&gs.mode==="car"){
          slopCar._hitPending=!1;
          const curLv=xA.body.linvel();
          xA.body.setLinvel({x:slopCar._hitVx,y:curLv.y,z:slopCar._hitVz},!0);
        }
        slopCar.position.set(xA.pos.x,0,xA.pos.z);
        slopCar.heading=xA.yaw;
        slopCar.speed=xA.speed;
      }else{
        if(xA.body)xA.body.setEnabled(!1);
        xA.pos.set(slopCar.position.x,.2,slopCar.position.z);
        xA.yaw=slopCar.heading;
        xA.speed=gs.mode==="car"?(slopCar.speed||0):0;
        xA.vel.set(Math.sin(slopCar.heading)*xA.speed,0,Math.cos(slopCar.heading)*xA.speed);
        xA.steer=slopCar.steerAngle||0;
        xA.drifting=Math.abs(slopCar.angularVel||0)>.6&&Math.abs(xA.speed)>8;
      }
    }
    if(slopPerson&&gs.mode==="foot"){
      if(!usingSlopChar){
        slopPerson.position.set(XI.pos.x,XI.pos.y,XI.pos.z);
        slopPerson.heading=XI.yaw;
        slopPerson.speed=XI.speed;
      }else if(!XI.entering){
        if(XI.body)XI.body.setEnabled(!1);
        XI.pos.set(slopPerson.position.x,0,slopPerson.position.z);
        XI.yaw=slopPerson.heading;
        XI.speed=slopPerson.rig?.speed||slopPerson.speed||0;
      }
    }
    if(__WORLD_RUNTIME.protagonistGroupRef){
      __WORLD_RUNTIME.protagonistGroupRef.visible=!usingSlopChar&&gs.mode==="foot";
    }
    if(__WORLD_RUNTIME.heroCarGroupRef){
      __WORLD_RUNTIME.heroCarGroupRef.visible=!usingSlopCar;
    }
    const ent=mgr.getActiveEntity();
    if(ent){
      if(gs.mode==="bike"){
        __WORLD_RUNTIME.bikePos.copy(ent.position);
        __WORLD_RUNTIME.bikeYaw=ent.heading;
        __WORLD_RUNTIME.bikeSpeed=ent.speed||0;
      }else if(gs.mode==="heli"){
        __WORLD_RUNTIME.heliPos.copy(ent.position);
        __WORLD_RUNTIME.heliYaw=ent.heading;
        __WORLD_RUNTIME.heliSpeed=ent.speed||0;
      }
    }

    __WORLD_RUNTIME.policeUnits=mgr.state.policeUnits||[];
    hudSyncRef.current+=dt;
    if(hudSyncRef.current>.45){
      hudSyncRef.current=0;
      __WORLD_STORE.setState({
        fps:mgr.state.fps||60,
        activeVehicles:mgr.state.activeVehicles||0,
        activePeds:mgr.state.activePeds||0,
      });
    }
  });
  return null;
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
      ct("KeyH",()=>fI.getState().phase==="playing"&&window.__WORLD_API.honkCar()),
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
    b.jsx(SlopWorldBridge,{}),
  ]});
}
`;
}
