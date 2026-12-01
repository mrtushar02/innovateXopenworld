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
  const charPreset=__WORLD_STORE(s=>s.charPreset);
  const npcDensity=__WORLD_STORE(s=>s.npcDensity);
  const trafficDensity=__WORLD_STORE(s=>s.trafficDensity);
  const policeMode=__WORLD_STORE(s=>s.policeMode);
  const sirenOn=__WORLD_STORE(s=>s.sirenOn);
  const studioOpen=__WORLD_STORE(s=>s.studioOpen);
  const atlasOpen=__WORLD_STORE(s=>s.atlasOpen);
  const activeTab=__WORLD_STORE(s=>s.activeTab);

  const[search,setSearch]=O.useState("");
  const[mapTick,setMapTick]=O.useState(0);
  const[soundOn,setSoundOn]=O.useState(()=>!!Hw.on);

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
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"QUICK ACTIONS"}),
          b.jsxs("div",{className:"ws-row-actions",children:[
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.ringBell(),children:"Ring Bike Bell"}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${sirenOn?"active":""}\`,onClick:()=>window.__WORLD_API.toggleSiren(),children:sirenOn?"Stop Siren":"Police Siren"}),
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>{const on=Hw.toggle();setSoundOn(on);fI.getState().showToast(on?"SOUND ON":"SOUND OFF")},children:soundOn?"Audio: ON":"Audio: MUTED"}),
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>__WORLD_STORE.getState().setAtlasOpen(!0),children:"Open Street Atlas"})
          ]})
        ]}),

        /* TAB 2: GARAGE / CAR SELECTOR */
        activeTab==="garage"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"SELECT VEHICLE (6 MODELS)"}),
          b.jsx("div",{className:"ws-list",children:__WORLD_DATA.cars.map(c=>b.jsxs("button",{
            type:"button",
            "data-car":c.id,
            className:\`ws-car-card \${carPreset===c.id?"selected":""}\`,
            onClick:()=>{window.__WORLD_API.setCarPreset(c.id);if(mode!=="car")window.__WORLD_API.setMode("car")},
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
          b.jsxs("div",{className:"ws-row-actions",style:{marginTop:"12px"},children:[
            b.jsx("button",{type:"button",className:\`ws-action-btn \${underglow?"active":""}\`,onClick:()=>fI.getState().toggleUnderglow(),children:underglow?"Underglow: ON":"Underglow: OFF"}),
            curCar.attachment==="police"&&b.jsx("button",{type:"button",className:\`ws-action-btn \${sirenOn?"active":""}\`,onClick:()=>window.__WORLD_API.toggleSiren(),children:sirenOn?"Lightbar: CODE 3":"Lightbar: CRUISE"})
          ]})
        ]}),

        /* TAB 3: CHARACTER SELECTOR */
        activeTab==="character"&&b.jsxs("div",{className:"ws-section",children:[
          b.jsx("div",{className:"ws-sec-label",children:"SELECT CHARACTER OUTFIT (5 STYLES)"}),
          b.jsx("div",{className:"ws-list",children:__WORLD_DATA.chars.map(ch=>b.jsxs("button",{
            type:"button",
            "data-char":ch.id,
            className:\`ws-car-card \${charPreset===ch.id?"selected":""}\`,
            onClick:()=>window.__WORLD_API.setCharPreset(ch.id),
            children:[
              b.jsx("span",{className:"ws-swatch",style:{background:ch.swatch,boxShadow:\`0 0 10px \${ch.accent}66\`}}),
              b.jsxs("div",{className:"ws-car-info",children:[
                b.jsx("div",{className:"ws-card-title",children:ch.label}),
                b.jsx("div",{className:"ws-card-sub",children:ch.role+" · Updates On-Foot & Bike Rider"})
              ]})
            ]
          },ch.id))}),
          b.jsx("div",{className:"ws-row-actions",style:{marginTop:"12px"},children:
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.setMode("foot"),children:"Inspect Character On Foot"})
          })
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
          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"RENDERING & AUDIO"}),
          b.jsxs("div",{className:"ws-row-actions",children:[
            b.jsx("button",{type:"button",className:\`ws-action-btn \${quality==="ultra"?"active":""}\`,onClick:()=>fI.getState().cycleQuality(),children:"Quality: "+quality.toUpperCase()}),
            b.jsx("button",{type:"button",className:\`ws-action-btn \${soundOn?"active":""}\`,onClick:()=>{const on=Hw.toggle();setSoundOn(on);fI.getState().showToast(on?"SOUND ON":"SOUND OFF")},children:soundOn?"Sound: ON":"Sound: OFF"})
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
          b.jsx("div",{className:"ws-sec-label",children:"LIVING SIDEWALKS (ANIMATED NPCS)"}),
          b.jsx("div",{className:"ws-seg-row",children:densityOpts.map(lvl=>b.jsx("button",{
            type:"button",
            "data-npc":lvl,
            className:\`ws-seg-btn \${npcDensity===lvl?"selected":""}\`,
            onClick:()=>__WORLD_STORE.getState().setNpcDensity(lvl),
            children:lvl.toUpperCase()
          },lvl))}),

          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"YELLOW CABS & METRO BUSES"}),
          b.jsx("div",{className:"ws-seg-row",children:densityOpts.map(lvl=>b.jsx("button",{
            type:"button",
            "data-traffic":lvl,
            className:\`ws-seg-btn \${trafficDensity===lvl?"selected":""}\`,
            onClick:()=>__WORLD_STORE.getState().setTrafficDensity(lvl),
            children:lvl.toUpperCase()
          },lvl))}),

          b.jsx("div",{className:"ws-sec-label",style:{marginTop:"14px"},children:"VCPD POLICE UNITS & PURSUIT AI"}),
          b.jsxs("div",{className:"ws-seg-row",children:[
            b.jsx("button",{type:"button","data-police":"off",className:\`ws-seg-btn \${policeMode==="off"?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setPoliceMode("off"),children:"OFF"}),
            b.jsx("button",{type:"button","data-police":"patrol",className:\`ws-seg-btn \${policeMode==="patrol"?"selected":""}\`,onClick:()=>__WORLD_STORE.getState().setPoliceMode("patrol"),children:"PATROL"}),
            b.jsx("button",{type:"button","data-police":"chase",className:\`ws-seg-btn ws-seg-danger \${policeMode==="chase"?"selected":""}\`,onClick:()=>window.__WORLD_API.triggerPoliceChase(),children:"CHASE"})
          ]}),
          b.jsxs("div",{className:"ws-row-actions",style:{marginTop:"12px"},children:[
            b.jsx("button",{type:"button",className:"ws-action-btn ws-btn-danger",onClick:()=>window.__WORLD_API.triggerPoliceChase(),children:"Trigger 3-Star Pursuit"}),
            b.jsx("button",{type:"button",className:"ws-action-btn",onClick:()=>window.__WORLD_API.clearWanted(),children:"Clear Wanted Level"})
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
