// Collapsible "World Studio" control drawer & interactive "Street Atlas" teleport modal.
// Gives the player explicit choice over Modes, Cars, Characters, Time-of-Day, 11 Cameras,
// NPCs, Transit Traffic, Police Pursuit, and Landmark Teleporting without cluttering the viewport.

export function buildStudioUISource() {
  return `function WorldStudioUI(){
  const phase=fI(s=>s.phase);
  const mode=fI(s=>s.mode);
  const camMode=fI(s=>s.camMode);
  const underglow=fI(s=>s.underglow);
  const quality=fI(s=>s.quality);
  const stars=fI(s=>s.stars);
  const hud=fI(s=>s.hud);

  const tod=__WORLD_STORE(s=>s.tod);
  const carPreset=__WORLD_STORE(s=>s.carPreset);
  const carCustomPaint=__WORLD_STORE(s=>s.carCustomPaint);
  const carTrim=__WORLD_STORE(s=>s.carTrim);
  const carWheel=__WORLD_STORE(s=>s.carWheel);
  const carUnderglow=__WORLD_STORE(s=>s.carUnderglow);
  const charPreset=__WORLD_STORE(s=>s.charPreset);
  const charFemale=__WORLD_STORE(s=>s.charFemale);
  const charSeed=__WORLD_STORE(s=>s.charSeed);
  const npcDensity=__WORLD_STORE(s=>s.npcDensity);
  const trafficDensity=__WORLD_STORE(s=>s.trafficDensity);
  const policeMode=__WORLD_STORE(s=>s.policeMode);
  const sirenOn=__WORLD_STORE(s=>s.sirenOn);
  const showSignals=__WORLD_STORE(s=>s.showSignals);
  const showProps=__WORLD_STORE(s=>s.showProps);
  const showTrees=__WORLD_STORE(s=>s.showTrees);
  const audioVolume=__WORLD_STORE(s=>s.audioVolume);
  const fps=__WORLD_STORE(s=>s.fps);
  const activeVehicles=__WORLD_STORE(s=>s.activeVehicles);
  const activePeds=__WORLD_STORE(s=>s.activePeds);
  const studioOpen=__WORLD_STORE(s=>s.studioOpen);
  const atlasOpen=__WORLD_STORE(s=>s.atlasOpen);
  const activeTab=__WORLD_STORE(s=>s.activeTab);
  const soundOn=__WORLD_STORE(s=>s.soundOn);

  const[search,setSearch]=O.useState("");
  const[mapTick,setMapTick]=O.useState(0);

  O.useEffect(()=>{
    document.body.classList.toggle("ws-studio-open",studioOpen);
    return()=>document.body.classList.remove("ws-studio-open");
  },[studioOpen]);

  O.useEffect(()=>{
    if(!atlasOpen)return;
    const id=setInterval(()=>setMapTick(t=>t+1),220);
    return()=>clearInterval(id);
  },[atlasOpen]);

  if(phase!=="playing"||!hud)return null;

  const curTod=__WORLD_DATA.tod.find(x=>x.id===tod)||__WORLD_DATA.tod[0];
  const curMode=__WORLD_DATA.modes.find(x=>x.id===mode)||__WORLD_DATA.modes[0];
  const curCar=__WORLD_DATA.cars.find(x=>x.id===carPreset)||__WORLD_DATA.cars[0];
  const landmarks=window.__WORLD_API.getLandmarks();
  const qNorm=search.trim().toLowerCase();
  const filteredLandmarks=qNorm?landmarks.filter(l=>l.name.toLowerCase().includes(qNorm)||l.district.toLowerCase().includes(qNorm)):landmarks;

  const toPct=(x,z)=>({
    x:Math.max(4,Math.min(96,((x+440)/880)*100)),
    y:Math.max(4,Math.min(96,((z+440)/880)*100)),
  });

  const pPos=dq(mode==="foot");
  const pMap=toPct(pPos.x,pPos.z);

  const tabs=[
    {id:"modes",label:"Modes"},
    {id:"garage",label:"Cars"},
    {id:"character",label:"Avatar"},
    {id:"atmosphere",label:"Sky & Time"},
    {id:"cameras",label:"Cameras"},
    {id:"city",label:"NPCs & Police"},
  ];

  const densityOpts=["off","low","med","high"];

  return b.jsxs("div",{className:"ws-root","data-testid":"world-studio-root",children:[
    /* Compact Desktop Top-Center Quick Dock (hidden on mobile where Liquid Glass bar triggers it) */
    b.jsxs("div",{className:"ws-quick-dock",children:[
      b.jsxs("button",{type:"button",className:\`ws-dock-btn \${studioOpen?"active":""}\`,"data-testid":"open-studio-btn",onClick:e=>{e.currentTarget.blur();__WORLD_STORE.getState().toggleStudio()},children:[
        b.jsx("span",{className:"ws-dock-dot"}),
        b.jsx("span",{children:"WORLD STUDIO"}),
        b.jsx("kbd",{children:"G"})
      ]}),
      b.jsxs("button",{type:"button",className:\`ws-dock-btn \${atlasOpen?"active":""}\`,"data-testid":"open-atlas-btn",onClick:e=>{e.currentTarget.blur();__WORLD_STORE.getState().toggleAtlas()},children:[
        b.jsx("span",{children:"STREET ATLAS"}),
        b.jsx("kbd",{children:"TAB"})
      ]}),
      b.jsxs("button",{type:"button",className:"ws-dock-btn ws-dock-subtle",onClick:e=>{e.currentTarget.blur();__WORLD_STORE.getState().cycleTod()},children:[
        b.jsx("span",{className:"ws-tod-chip",style:{background:curTod.swatch}}),
        b.jsx("span",{children:curTod.label.toUpperCase()}),
        b.jsx("kbd",{children:"T"})
      ]}),
      b.jsxs("div",{className:"ws-dock-mode",children:[
        b.jsx("span",{className:"ws-dock-mode-lbl",children:curMode.label.toUpperCase()}),
        b.jsx("span",{className:"ws-fps-pill",children:fps+" FPS"}),
        (policeMode==="chase"||stars>=1)&&b.jsx("span",{className:"ws-chase-flag",children:"PURSUIT"})
      ]})
    ]}),

    /* Live Controls Hint for Bicycle / Helicopter */
    (mode==="bike"||mode==="heli")&&!studioOpen&&!atlasOpen&&b.jsx("div",{className:"ws-mode-banner",children:
      mode==="bike"
        ? "BICYCLE · WASD Steer & Pedal · SHIFT Sprint · SPACE Brake · B Ring Bell · 1-4 Switch Mode"
        : "HELICOPTER · WASD Pitch & Yaw · SPACE / E Ascend · SHIFT / Q Descend · C Camera · 1-4 Switch Mode"
    }),

    /* Collapsible Right-Hand World Studio Drawer */
    studioOpen&&b.jsxs("aside",{className:"ws-drawer",role:"dialog","aria-label":"World Studio","data-testid":"world-studio-drawer",children:[
      b.jsxs("header",{className:"ws-drawer-head",children:[
        b.jsxs("div",{children:[
          b.jsx("div",{className:"ws-drawer-kicker",children:"VICE COAST SANDBOX"}),
          b.jsx("h2",{className:"ws-drawer-title",children:"WORLD STUDIO"})
        ]}),
        b.jsx("button",{type:"button",className:"ws-close-btn","aria-label":"Close World Studio",onClick:()=>__WORLD_STORE.getState().setStudioOpen(!1),children:"✕"})
      ]}),

      b.jsx("nav",{className:"ws-tabs",role:"tablist",children:tabs.map(t=>b.jsx("button",{
        type:"button",
        role:"tab",
        "aria-selected":activeTab===t.id,
        "data-tab":t.id,
        className:\`ws-tab \${activeTab===t.id?"active":""}\`,
        onClick:()=>__WORLD_STORE.getState().setActiveTab(t.id),
        children:t.label
      },t.id))}),

      b.jsxs("div",{className:"ws-body",children:[
        /* TAB 1: TRAVERSAL MODES */
        activeTab==="modes"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"CHOOSE TRAVERSAL MODE"}),
          b.jsx("div",{className:"ws-grid-2",children:__WORLD_DATA.modes.map(m=>b.jsxs("button",{
            type:"button",
            "data-mode":m.id,
            className:\`ws-card \${mode===m.id?"selected":""}\`,
            onClick:()=>window.__WORLD_API.setMode(m.id),
            children:[
              b.jsxs("div",{className:"ws-card-top",children:[
                b.jsx("span",{className:"ws-card-title",children:m.label}),
                b.jsx("kbd",{className:"ws-key",children:m.key})
              ]}),
              b.jsx("div",{className:"ws-card-sub",children:m.desc})
            ]
          },m.id))}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"CHOOSE VEHICLE · BEACH ENTRY"}),
          b.jsxs("div",{className:"ws-grid-2",children:[
            b.jsxs("button",{type:"button",className:\`ws-card \${carPreset==="hero_glb"?"selected":""}\`,"data-quick-car":"hero_glb",onClick:()=>window.__WORLD_API.enterVehicle("hero_glb"),children:[
              b.jsx("div",{className:"ws-card-title",children:"Previous Car"}),
              b.jsx("div",{className:"ws-card-sub",children:"Origin Coupe (GLB)"})
            ]}),
            b.jsxs("button",{type:"button",className:\`ws-card \${carPreset==="taxi"?"selected":""}\`,"data-quick-car":"taxi",onClick:()=>window.__WORLD_API.enterVehicle("taxi"),children:[
              b.jsx("div",{className:"ws-card-title",children:"Latest Taxi"}),
              b.jsx("div",{className:"ws-card-sub",children:"NYC Yellow Taxi"})
            ]})
          ]}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"CHOOSE CHARACTER · BEACH ENTRY"}),
          b.jsxs("div",{className:"ws-grid-2",children:[
            b.jsxs("button",{type:"button",className:\`ws-card \${charPreset==="protagonist_glb"?"selected":""}\`,"data-quick-char":"protagonist_glb",onClick:()=>window.__WORLD_API.setCharPreset("protagonist_glb"),children:[
              b.jsx("div",{className:"ws-card-title",children:"Previous Hero"}),
              b.jsx("div",{className:"ws-card-sub",children:"Origin Protagonist (GLB)"})
            ]}),
            b.jsxs("button",{type:"button",className:\`ws-card \${charPreset==="nyc_classic"?"selected":""}\`,"data-quick-char":"nyc_classic",onClick:()=>window.__WORLD_API.setCharPreset("nyc_classic"),children:[
              b.jsx("div",{className:"ws-card-title",children:"Latest Human"}),
              b.jsx("div",{className:"ws-card-sub",children:"15-Bone NYC Citizen"})
            ]})
          ]}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"QUICK ACTIONS"}),
          b.jsxs("div",{className:"ws-row-actions",children:[
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.ringBell(),children:"Ring Bike Bell"}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${sirenOn?"active":""}\`,onClick:()=>window.__WORLD_API.toggleSiren(),children:sirenOn?"Stop Siren":"Police Siren"}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${soundOn?"active":""}\`,"data-testid":"studio-audio-btn",onClick:()=>window.__WORLD_API.toggleAudio(),children:soundOn?"Audio: ON":"Audio: MUTED (M)"}),
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>__WORLD_STORE.getState().setAtlasOpen(!0),children:"Open Street Atlas"})
          ]})
        ]}),

        /* TAB 2: GARAGE / CAR SELECTOR */
        activeTab==="garage"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"FEATURED · PREVIOUS CAR & LATEST TAXI"}),
          b.jsxs("div",{className:"ws-row-actions",style:{marginBottom:"10px"},children:[
            b.jsx("button",{type:"button",className:\`ws-action-btn \${mode==="car"?"active":""}\`,onClick:()=>window.__WORLD_API.enterVehicle(),children:"Drive Car (2)"}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${mode==="foot"?"active":""}\`,onClick:()=>window.__WORLD_API.setMode("foot"),children:"Walk Beside Car (1)"})
          ]}),
          b.jsx("div",{className:"ws-sec-label",children:"ALL VEHICLES (10 MODELS)"}),
          b.jsx("div",{className:"ws-list",children:__WORLD_DATA.cars.map(c=>b.jsxs("button",{
            type:"button",
            "data-car":c.id,
            className:\`ws-car-card \${carPreset===c.id?"selected":""}\`,
            onClick:()=>window.__WORLD_API.enterVehicle(c.id),
            children:[
              b.jsx("span",{className:"ws-swatch",style:{background:c.paint,boxShadow:\`0 0 12px \${c.underglow}55\`}}),
              b.jsxs("div",{className:"ws-car-info",children:[
                b.jsxs("div",{className:"ws-car-head",children:[
                  b.jsx("span",{className:"ws-card-title",children:c.label}),
                  b.jsx("span",{className:"ws-tag",children:c.tag})
                ]}),
                b.jsxs("div",{className:"ws-stat-bars",children:[
                  b.jsxs("span",{className:"ws-stat",children:["SPD ",b.jsx("i",{children:b.jsx("b",{style:{width:c.statSpeed+"%"}})})]}),
                  b.jsxs("span",{className:"ws-stat",children:["GRP ",b.jsx("i",{children:b.jsx("b",{style:{width:c.statHandling+"%"}})})]})
                ]})
              ]})
            ]
          },c.id))}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"12px"},children:"PAINT FINISH"}),
          b.jsxs("div",{className:"ws-swatch-row",children:[
            b.jsx("button",{type:"button",className:\`ws-paint-chip \${carCustomPaint===null?"selected":""}\`,title:"Factory Paint",onClick:()=>__WORLD_STORE.getState().setCarOption({carCustomPaint:null}),children:"AUTO"}),
            [{h:0x14171c,c:"#14171c",n:"Obsidian"},{h:0xf2f4f7,c:"#f2f4f7",n:"Alpine"},{h:0x8f1a1d,c:"#8f1a1d",n:"Crimson"},{h:0x1d3b6c,c:"#1d3b6c",n:"Manhattan Blue"},{h:0xffbe14,c:"#ffbe14",n:"Medallion Yellow"},{h:0x168052,c:"#168052",n:"Emerald"},{h:0xff4d1c,c:"#ff4d1c",n:"Sunset Orange"}].map(p=>b.jsx("button",{
              type:"button",
              title:p.n,
              className:\`ws-paint-dot \${carCustomPaint===p.h?"selected":""}\`,
              style:{background:p.c},
              onClick:()=>{fI.setState({paint:0});__WORLD_STORE.getState().setCarOption({carCustomPaint:p.h})}
            },p.h))
          ]}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"10px"},children:"TRIM & ALLOY WHEELS"}),
          b.jsxs("div",{className:"ws-seg-row",children:[
            [{v:0,l:"CHROME"},{v:1,l:"SATIN"},{v:2,l:"BLACKOUT"}].map(t=>b.jsx("button",{type:"button",className:\`ws-seg-btn \${(carTrim??curCar.trim)===t.v?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setCarOption({carTrim:t.v}),children:t.l},t.v))
          ]}),
          b.jsxs("div",{className:"ws-seg-row",style:{marginTop:"6px"},children:[
            [{v:0,l:"5-SPOKE"},{v:1,l:"TURBINE"},{v:2,l:"SPLIT-7"},{v:3,l:"STEALTH"}].map(w=>b.jsx("button",{type:"button",className:\`ws-seg-btn \${(carWheel??curCar.wheel)===w.v?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setCarOption({carWheel:w.v}),children:w.l},w.v))
          ]}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"10px"},children:"UNDERGLOW & CONTROLS"}),
          b.jsxs("div",{className:"ws-seg-row",children:[
            [{v:"none",l:"OFF"},{v:"cyan",l:"CYAN"},{v:"magenta",l:"PINK"},{v:"amber",l:"GOLD"},{v:"emerald",l:"MINT"}].map(u=>b.jsx("button",{type:"button",className:\`ws-seg-btn \${carUnderglow===u.v?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setCarOption({carUnderglow:u.v}),children:u.l},u.v))
          ]}),
          b.jsxs("div",{className:"ws-row-actions",style:{marginTop:"10px"},children:[
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.honkCar(),children:"Horn (H)"}),
            curCar.attachment==="police"&&b.jsx("button",{type:"button",className:\`ws-action-btn \${sirenOn?"active":""}\`,onClick:()=>window.__WORLD_API.toggleSiren(),children:sirenOn?"Siren: CODE 3":"Siren: OFF"})
          ]})
        ]}),

        /* TAB 3: CHARACTER SELECTOR */
        activeTab==="character"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"SELECT CHARACTER (7 OPTIONS)"}),
          b.jsx("div",{className:"ws-list",children:__WORLD_DATA.chars.map(ch=>b.jsxs("button",{
            type:"button",
            "data-char":ch.id,
            className:\`ws-car-card \${charPreset===ch.id?"selected":""}\`,
            onClick:()=>window.__WORLD_API.setCharPreset(ch.id),
            children:[
              b.jsx("span",{className:"ws-swatch",style:{background:ch.swatch,boxShadow:\`0 0 10px \${ch.accent}66\`}}),
              b.jsxs("div",{className:"ws-car-info",children:[
                b.jsx("div",{className:"ws-card-title",children:ch.label}),
                b.jsx("div",{className:"ws-card-sub",children:ch.role})
              ]})
            ]
          },ch.id))}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"12px"},children:"15-BONE RIG APPEARANCE"}),
          b.jsxs("div",{className:"ws-seg-row",children:[
            b.jsx("button",{type:"button",className:\`ws-seg-btn \${!charFemale?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setCharOption({charFemale:!1}),children:"STYLE A"}),
            b.jsx("button",{type:"button",className:\`ws-seg-btn \${charFemale?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setCharOption({charFemale:!0}),children:"STYLE B"})
          ]}),
          b.jsxs("div",{className:"ws-row-actions",style:{marginTop:"10px"},children:[
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>__WORLD_STORE.getState().randomizeCharSeed(),children:"Reroll Appearance (#"+Math.floor(charSeed)+")"}),
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.setMode("foot"),children:"Inspect On Foot"})
          ]})
        ]}),

        /* TAB 4: TIME-OF-DAY & GRAPHICS */
        activeTab==="atmosphere"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"TIME-OF-DAY PRESETS"}),
          b.jsx("div",{className:"ws-grid-2",children:__WORLD_DATA.tod.map(tp=>b.jsxs("button",{
            type:"button",
            "data-tod":tp.id,
            className:\`ws-tod-card \${tod===tp.id?"selected":""}\`,
            onClick:()=>window.__WORLD_API.setTimeOfDay(tp.id),
            children:[
              b.jsx("div",{className:"ws-tod-preview",style:{background:tp.swatch}}),
              b.jsx("div",{className:"ws-card-title",children:tp.label}),
              b.jsx("div",{className:"ws-card-sub",children:tp.subtitle})
            ]
          },tp.id))}),
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"60 FPS ENGINE & SPATIAL AUDIO"}),
          b.jsx("div",{className:"ws-telemetry-bar",children:fps+" FPS · "+activeVehicles+" Vehicles · "+activePeds+" Pedestrians"}),
          b.jsxs("div",{className:"ws-row-actions",style:{marginTop:"8px"},children:[
            b.jsx("button",{type:"button",className:\`ws-action-btn \${quality==="ultra"?"active":""}\`,onClick:()=>fI.getState().cycleQuality(),children:"Quality: "+quality.toUpperCase()}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${soundOn?"active":""}\`,onClick:()=>window.__WORLD_API.toggleAudio(),children:soundOn?"Spatial Audio: ON":"Spatial Audio: OFF (M)"})
          ]}),
          b.jsxs("div",{className:"ws-slider-row",children:[
            b.jsx("span",{children:"Audio Mix"}),
            b.jsx("input",{type:"range",min:"0",max:"1",step:"0.05",value:audioVolume,onChange:e=>__WORLD_STORE.getState().setAudioVolume(e.target.value)}),
            b.jsx("span",{children:Math.round(audioVolume*100)+"%"})
          ]})
        ]}),

        /* TAB 5: 11 CINEMATIC CAMERAS */
        activeTab==="cameras"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"11 CINEMATIC CAMERAS (KEY C TO CYCLE)"}),
          b.jsx("div",{className:"ws-grid-2",children:__WORLD_DATA.cams.map(cm=>b.jsxs("button",{
            type:"button",
            "data-cam":cm.id,
            className:\`ws-card ws-cam-card \${camMode===cm.id?"selected":""}\`,
            onClick:()=>window.__WORLD_API.setCamera(cm.id),
            children:[
              b.jsx("div",{className:"ws-card-title",children:cm.short}),
              b.jsx("div",{className:"ws-card-sub",children:cm.label})
            ]
          },cm.id))})
        ]}),

        /* TAB 6: LIVING SIDEWALKS, TRAFFIC & POLICE AI */
        activeTab==="city"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"LIVING SIDEWALKS (15-BONE NPCS & RAGDOLLS)"}),
          b.jsx("div",{className:"ws-seg-row",children:densityOpts.map(lvl=>b.jsx("button",{
            type:"button",
            "data-npc":lvl,
            className:\`ws-seg-btn \${npcDensity===lvl?"selected":""}\`,
            onClick:()=>__WORLD_STORE.getState().setNpcDensity(lvl),
            children:lvl.toUpperCase()
          },lvl))}),

          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"200 LOFTED CARS & 12 MTA BUSES"}),
          b.jsx("div",{className:"ws-seg-row",children:densityOpts.map(lvl=>b.jsx("button",{
            type:"button",
            "data-traffic":lvl,
            className:\`ws-seg-btn \${trafficDensity===lvl?"selected":""}\`,
            onClick:()=>__WORLD_STORE.getState().setTrafficDensity(lvl),
            children:lvl.toUpperCase()
          },lvl))}),

          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"NYPD POLICE CRUISERS & PURSUIT AI"}),
          b.jsxs("div",{className:"ws-seg-row",children:[
            b.jsx("button",{type:"button","data-police":"off",className:\`ws-seg-btn \${policeMode==="off"?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setPoliceMode("off"),children:"OFF"}),
            b.jsx("button",{type:"button","data-police":"patrol",className:\`ws-seg-btn \${policeMode==="patrol"?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setPoliceMode("patrol"),children:"PATROL"}),
            b.jsx("button",{type:"button","data-police":"chase",className:\`ws-seg-btn ws-seg-danger \${policeMode==="chase"?"selected":""}\`,onClick:()=>window.__WORLD_API.triggerPoliceChase(),children:"PURSUIT"})
          ]}),
          b.jsxs("div",{className:"ws-row-actions",style:{marginTop:"10px"},children:[
            b.jsx("button",{type:"button",className:"ws-action-btn ws-btn-danger",onClick:()=>window.__WORLD_API.spawnPoliceBackup(),children:"Dispatch NYPD Backup"}),
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.clearWanted(),children:"Clear Wanted"})
          ]}),

          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"LIVING STREET DETAILS & TREES"}),
          b.jsxs("div",{className:"ws-row-actions",children:[
            b.jsx("button",{type:"button",className:\`ws-action-btn \${showSignals?"active":""}\`,onClick:()=>__WORLD_STORE.getState().setStreetToggle("showSignals",!showSignals),children:showSignals?"Signals: ON":"Signals: OFF"}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${showProps?"active":""}\`,onClick:()=>__WORLD_STORE.getState().setStreetToggle("showProps",!showProps),children:showProps?"Carts & Props: ON":"Props: OFF"}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${showTrees?"active":""}\`,onClick:()=>__WORLD_STORE.getState().setStreetToggle("showTrees",!showTrees),children:showTrees?"Trees: ON":"Trees: OFF"})
          ]})
        ]})
      ]})
    ]}),

    /* Interactive Street Atlas & Landmark Teleport Modal */
    atlasOpen&&b.jsx("div",{className:"ws-atlas-backdrop",onClick:e=>{if(e.target===e.currentTarget)__WORLD_STORE.getState().setAtlasOpen(!1)},children:
      b.jsxs("div",{className:"ws-atlas-modal",role:"dialog","aria-label":"Vice Coast Street Atlas","data-testid":"street-atlas-modal",children:[
        b.jsxs("header",{className:"ws-drawer-head",children:[
          b.jsxs("div",{children:[
            b.jsx("div",{className:"ws-drawer-kicker",children:"LIVE GPS & INSTANT TELEPORT"}),
            b.jsx("h2",{className:"ws-drawer-title",children:"STREET ATLAS"})
          ]}),
          b.jsx("button",{type:"button",className:"ws-close-btn","aria-label":"Close Street Atlas",onClick:()=>__WORLD_STORE.getState().setAtlasOpen(!1),children:"✕"})
        ]}),
        b.jsxs("div",{className:"ws-atlas-content",children:[
          /* Live 2D City Grid Map */
          b.jsxs("div",{className:"ws-atlas-map",children:[
            b.jsxs("svg",{viewBox:"0 0 100 100",className:"ws-atlas-svg",children:[
              /* Ocean strip on East side */
              b.jsx("rect",{x:"89",y:"0",width:"11",height:"100",fill:"rgba(20,164,186,0.28)"}),
              b.jsx("rect",{x:"85",y:"0",width:"4",height:"100",fill:"rgba(240,196,138,0.25)"}),
              /* 10x10 Orthogonal Avenue Grid */
              [-360,-288,-216,-144,-72,0,72,144,216,288,360].map(r=>{
                const p=((r+440)/880)*100;
                return b.jsxs("g",{children:[
                  b.jsx("line",{x1:p,y1:9,x2:p,y2:91,stroke:"rgba(255,255,255,0.16)",strokeWidth:".55"}),
                  b.jsx("line",{x1:9,y1:p,x2:91,y2:p,stroke:"rgba(255,255,255,0.16)",strokeWidth:".55"})
                ]},r);
              }),
              /* Live Police Cruiser Blips */
              policeMode!=="off"&&__WORLD_RUNTIME.policeUnits.map(u=>{
                const pt=toPct(u.x,u.z);
                return b.jsx("circle",{cx:pt.x,cy:pt.y,r:"1.5",fill:mapTick%2===0?"#ff3344":"#3388ff"},u.id);
              }),
              /* Clickable Landmark Pins */
              landmarks.map(lm=>{
                const pt=toPct(lm.x,lm.z);
                return b.jsx("circle",{cx:pt.x,cy:pt.y,r:"1.7",fill:"#ffb84d",stroke:"#120b1f",strokeWidth:".5",style:{cursor:"pointer"},onClick:()=>window.__WORLD_API.teleportTo(lm.x,lm.z,lm.name)},lm.id);
              }),
              /* Live Player Position Marker */
              b.jsx("circle",{cx:pMap.x,cy:pMap.y,r:"2.6",fill:"#2ee6ff",stroke:"#ffffff",strokeWidth:".8"})
            ]}),
            b.jsxs("div",{className:"ws-atlas-legend",children:[
              b.jsxs("span",{children:[b.jsx("i",{style:{background:"#2ee6ff"}}),"You"]}),
              b.jsxs("span",{children:[b.jsx("i",{style:{background:"#ffb84d"}}),"Landmarks"]}),
              b.jsxs("span",{children:[b.jsx("i",{style:{background:"#ff3344"}}),"Police"]})
            ]})
          ]}),
          /* Searchable Landmark Teleport List */
          b.jsxs("div",{className:"ws-atlas-side",children:[
            b.jsx("input",{
              type:"search",
              className:"ws-search",
              "data-testid":"atlas-search-input",
              placeholder:"Search landmarks or districts...",
              value:search,
              onChange:e=>setSearch(e.target.value)
            }),
            b.jsx("div",{className:"ws-landmark-list",children:filteredLandmarks.map(lm=>b.jsxs("button",{
              type:"button",
              "data-teleport":lm.id,
              className:"ws-landmark-item",
              onClick:()=>window.__WORLD_API.teleportTo(lm.x,lm.z,lm.name),
              children:[
                b.jsxs("div",{children:[
                  b.jsx("div",{className:"ws-card-title",children:lm.name}),
                  b.jsx("div",{className:"ws-card-sub",children:lm.district})
                ]}),
                b.jsx("span",{className:"ws-tp-tag",children:"GO →"})
              ]
            },lm.id))})
          ]})
        ]})
      ]})
    })
  ]});
}`;
}
