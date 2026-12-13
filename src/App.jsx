import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  Sun,
  Moon,
  ZapOff,
  Zap,
  Play,
  Square,
  FileText,
  Layers,
  Tag,
  MapPin,
  BatteryCharging,
  Compass,
  GitBranch,
  ChevronLeft,
  ChevronRight,
  Cpu,
  X,
} from "lucide-react";
import WaterlandScene from "./scene/WaterlandScene";
import { ELECTRICAL_PROCESS_STEPS } from "./scene/ElectricalProcessRig";
import EngineeringDrawer from "./components/EngineeringDrawer";
import ZoneDetailCard from "./components/ZoneDetailCard";
import { CAMERA_VIEWS, PHASES, SIMULATION_SCENARIOS, SITE_INFO } from "./data/waterlandData";

gsap.registerPlugin(useGSAP);

function formatHour(h) {
  const normalized = ((h % 24) + 24) % 24;
  const hrs = Math.floor(normalized);
  const mins = Math.round((normalized - hrs) * 60) % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export default function App() {
  const hudRef = useRef(null);
  const [phaseId, setPhaseId] = useState("1A");
  const [activeView, setActiveView] = useState("overview");
  const [selectedZone, setSelectedZone] = useState(null);
  const [scenarioId, setScenarioId] = useState("solarPeak");
  const [activeProcessStep, setActiveProcessStep] = useState(0); // 0 = off, 1..8 = electrical process stages
  const [processAutoPlay, setProcessAutoPlay] = useState(false);
  const [sunHour, setSunHour] = useState(12.5);
  const [gridOutage, setGridOutage] = useState(false);
  const [satelliteBlend, setSatelliteBlend] = useState(0.18);
  const [showLabels, setShowLabels] = useState(true);
  const [showFlows, setShowFlows] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [socPercent, setSocPercent] = useState(96);

  const phase = PHASES[phaseId];

  useGSAP(
    () => {
      gsap.from(".hud-animate", {
        y: 12,
        opacity: 0,
        duration: 0.6,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
      });
    },
    { scope: hudRef }
  );

  // Auto-advance through the 8 physical solar generation stages when Play is active
  useEffect(() => {
    if (!processAutoPlay) return;
    if (activeProcessStep === 0) setActiveProcessStep(1);
    const id = window.setInterval(() => {
      setActiveProcessStep((prev) => (prev >= 8 ? 1 : prev + 1));
    }, 3600);
    return () => window.clearInterval(id);
  }, [processAutoPlay, activeProcessStep]);

  // Live 24-hour Margarita solar & LiFePO4 48V/200Ah SoC simulation
  useEffect(() => {
    if (scenarioId === "cycle24h") {
      const id = window.setInterval(() => {
        setSunHour((prev) => {
          const next = (prev + 0.12) % 24;
          const isDay = next >= 6.5 && next <= 17.8;
          setSocPercent((s) => (isDay ? Math.min(100, s + 0.68) : Math.max(18, s - 0.52)));
          return next;
        });
      }, 90);
      return () => window.clearInterval(id);
    }

    if (scenarioId === "nightOutage") {
      setSocPercent(98);
      const id = window.setInterval(() => {
        setSocPercent((s) => (s <= 17 ? 98 : +(s - 0.58).toFixed(1)));
      }, 120);
      return () => window.clearInterval(id);
    }

    if (scenarioId === "dayOutage") setSocPercent(90);
    else if (scenarioId === "softstart") setSocPercent(94);
    else setSocPercent(98);
  }, [scenarioId]);

  const telemetry = useMemo(() => {
    const isNight = sunHour < 6.2 || sunHour > 18.2;
    const dayProgress = Math.max(0, Math.min(1, (sunHour - 6) / 12));
    const irradianceCurve = isNight ? 0 : Math.pow(Math.sin(dayProgress * Math.PI), 1.2);
    const livePvKw = +(phase.pvPowerKwp * irradianceCurve * SITE_INFO.pr).toFixed(2);
    const totalPanels = Math.max(1, phase.panelsNode1 + phase.panelsNode2);
    const pvN1Kw = +(livePvKw * (phase.panelsNode1 / totalPanels)).toFixed(2);
    const pvN2Kw = +(livePvKw - pvN1Kw).toFixed(2);

    let autonomyLabel = `${phase.autonomyHours.toFixed(0)} h (${phase.usefulKwh.toLocaleString("es-VE")} kWh)`;
    if (gridOutage) {
      if (livePvKw >= phase.activeLoadKw) autonomyLabel = "Continua (PV cubre carga)";
      else if (livePvKw > 0.25) {
        const netDraw = Math.max(0.4, phase.activeLoadKw - livePvKw);
        autonomyLabel = `${Math.min(18, phase.usefulKwh / netDraw).toFixed(1)} h (mixto)`;
      } else autonomyLabel = "6,0 h (100% LiFePO₄)";
    }

    return { isNight, livePvKw, pvN1Kw, pvN2Kw, autonomyLabel };
  }, [sunHour, phase, gridOutage]);

  const handleApplyScenario = useCallback((sc) => {
    setTourActive(false);
    setProcessAutoPlay(false);
    setActiveProcessStep(0);
    setScenarioId(sc.id);
    setSunHour(sc.hour);
    setGridOutage(sc.gridOutage);
    setShowFlows(true);
    if (sc.view) {
      setActiveView(sc.view);
      setSelectedZone(sc.view === "node1" ? "node1" : sc.view === "node2" ? "node2" : null);
    }
  }, []);

  const handleSelectView = useCallback((viewId) => {
    setTourActive(false);
    setProcessAutoPlay(false);
    setActiveProcessStep(0);
    setActiveView(viewId);
    if (viewId === "node1" || viewId === "techRoom") setSelectedZone("node1");
    else if (viewId === "node2" || viewId === "techRoom2") setSelectedZone("node2");
    else setSelectedZone(null);
  }, []);

  const handleSelectZoneFrom3D = useCallback((zoneId) => {
    setTourActive(false);
    setProcessAutoPlay(false);
    setActiveProcessStep(0);
    setSelectedZone(zoneId);
    setActiveView(zoneId);
  }, []);

  const handleTourStep = useCallback((viewId) => {
    setActiveView(viewId);
    if (viewId === "node1" || viewId === "techRoom") setSelectedZone("node1");
    else if (viewId === "node2" || viewId === "techRoom2") setSelectedZone("node2");
    else setSelectedZone(null);
  }, []);

  const handleOpenProcessStep = useCallback((stepNum) => {
    setTourActive(false);
    setSelectedZone(null);
    setActiveProcessStep(stepNum);
    if (stepNum > 0) setActiveView("techRoom");
  }, []);

  const currentStepObj = activeProcessStep > 0 ? ELECTRICAL_PROCESS_STEPS[activeProcessStep - 1] : null;

  return (
    <div className="app-shell" ref={hudRef}>
      {/* Full-Bleed Unobstructed 3D Viewport */}
      <div className="canvas-stage">
        <WaterlandScene
          phase={phase}
          activeView={activeView}
          activeProcessStep={activeProcessStep}
          selectedZone={selectedZone}
          onSelectZone={handleSelectZoneFrom3D}
          sunHour={sunHour}
          gridOutage={gridOutage}
          satelliteBlend={satelliteBlend}
          showLabels={showLabels}
          showFlows={showFlows}
          scenarioId={scenarioId}
          livePvKw={telemetry.livePvKw}
          socPercent={socPercent}
          tourActive={tourActive}
          onTourStep={handleTourStep}
        />
      </div>

      {/* Slim Minimal Top Header — Leaves 85%+ of Screen Pure 3D */}
      <header className="slim-header hud-animate">
        <div className="brand-pill">
          <div className="brand__mark" aria-hidden="true">
            <Compass size={16} />
          </div>
          <div>
            <h1 className="brand__title">Waterland Mundo Marino · Respaldo Solar 6 h</h1>
            <p className="brand__meta">
              <MapPin size={11} /> {SITE_INFO.coordsLabel} · Pampatar · 5,2 HSP · C5-M / CX · Swing Energy
            </p>
          </div>
        </div>

        <div className="top-telemetry">
          <div className="mini-stat">
            <span className={`status-dot ${gridOutage ? "status-dot--backup" : "status-dot--normal"}`} />
            <span>{gridOutage ? "Off-Grid 48 V" : "Híbrido"}</span>
          </div>
          <div className="mini-stat">
            <Sun size={13} className="txt-gold" />
            <strong>{telemetry.livePvKw.toFixed(1)} kW</strong>
            <small>/ {phase.pvPowerKwp.toFixed(2)} kWp</small>
          </div>
          <div className="mini-stat">
            <BatteryCharging size={13} className="txt-emerald" />
            <strong>{Math.round(socPercent)}%</strong>
            <small>{telemetry.autonomyLabel}</small>
          </div>
          <button
            type="button"
            className={`dossier-btn ${drawerOpen ? "dossier-btn--active" : ""}`}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <FileText size={14} />
            <span>Informe técnico</span>
          </button>
        </div>
      </header>

      {/* Right Floating Node Inspector (only when clicking a node and drawer is closed) */}
      {!drawerOpen && activeProcessStep === 0 && (
        <ZoneDetailCard
          zoneId={selectedZone}
          phase={phase}
          gridOutage={gridOutage}
          onClose={() => setSelectedZone(null)}
          onInspectTechRoom={(nid) => {
            if (nid === "node2") handleSelectView("techRoom2");
            else handleOpenProcessStep(2);
          }}
        />
      )}

      {/* Soft Starter Waveform Popover (only when Soft Starter scenario is active) */}
      {scenarioId === "softstart" && activeProcessStep === 0 && !drawerOpen && (
        <div className="floating-softstart">
          <div className="softstart-card__head">
            <strong>Soft Starter Cava «Petit» (220 V / 13 A)</strong>
            <span>-40% pico LRA</span>
          </div>
          <svg viewBox="0 0 220 46" className="softstart-svg" aria-label="Curva Soft Starter">
            <path
              d="M 4 40 L 26 40 L 34 6 L 54 14 L 74 32 L 216 32"
              fill="none"
              stroke="#ef4444"
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />
            <path d="M 4 40 L 24 40 Q 48 22 84 28 L 216 32" fill="none" stroke="#22c55e" strokeWidth="2.4" />
          </svg>
          <div className="softstart-legend">
            <span className="txt-danger">-- Directo (pico LRA)</span>
            <span className="txt-emerald">— Soft Starter (-40%)</span>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* DUAL BOTTOM NAVBARS (ALL CONTROLS NEATLY ORGANIZED AT BOTTOM!)    */}
      {/* ================================================================= */}
      <div className="bottom-stack hud-animate">
        {/* Step-by-Step Electrical Process Inspector Strip (appears above bottom navbars when active) */}
        {currentStepObj && (
          <div className="process-strip" style={{ borderColor: currentStepObj.color }}>
            <div className="process-strip__head">
              <div className="process-strip__pills">
                {ELECTRICAL_PROCESS_STEPS.map((st) => (
                  <button
                    key={st.step}
                    type="button"
                    className={`step-chip ${activeProcessStep === st.step ? "step-chip--active" : ""}`}
                    onClick={() => {
                      setProcessAutoPlay(false);
                      setActiveProcessStep(st.step);
                    }}
                  >
                    {st.short}
                  </button>
                ))}
              </div>
              <div className="process-strip__nav">
                <button
                  type="button"
                  className="mini-nav-btn"
                  onClick={() => {
                    setProcessAutoPlay(false);
                    setActiveProcessStep((s) => (s <= 1 ? 8 : s - 1));
                  }}
                  aria-label="Etapa anterior"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className={`mini-nav-btn ${processAutoPlay ? "mini-nav-btn--active" : ""}`}
                  onClick={() => setProcessAutoPlay((v) => !v)}
                >
                  {processAutoPlay ? <Square size={12} /> : <Play size={12} />}
                  <span>{processAutoPlay ? "Pausar" : "Auto"}</span>
                </button>
                <button
                  type="button"
                  className="mini-nav-btn"
                  onClick={() => {
                    setProcessAutoPlay(false);
                    setActiveProcessStep((s) => (s >= 8 ? 1 : s + 1));
                  }}
                  aria-label="Etapa siguiente"
                >
                  <ChevronRight size={15} />
                </button>
                <button
                  type="button"
                  className="mini-nav-btn"
                  onClick={() => {
                    setProcessAutoPlay(false);
                    setActiveProcessStep(0);
                  }}
                  aria-label="Cerrar proceso eléctrico"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <div className="process-strip__body">
              <strong style={{ color: currentStepObj.color }}>
                Etapa {currentStepObj.step}/8 — {currentStepObj.title}
              </strong>
              <span className="process-strip__cable">{currentStepObj.cable}</span>
              <p>{currentStepObj.detail}</p>
            </div>
          </div>
        )}

        {/* BOTTOM NAVBAR 1: Fases + Simulaciones + Proceso Eléctrico 1→8 */}
        <div className="bottom-navbar bottom-navbar--primary" role="toolbar" aria-label="Fases y simulaciones">
          <div className="nav-group">
            <span className="nav-label">Fase</span>
            {Object.values(PHASES).map((p) => (
              <button
                key={p.id}
                type="button"
                className={`nav-pill ${phaseId === p.id ? "nav-pill--gold" : ""}`}
                onClick={() => setPhaseId(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="nav-divider" />

          <div className="nav-group">
            <span className="nav-label">Simulación</span>
            {SIMULATION_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                className={`nav-pill ${scenarioId === sc.id && activeProcessStep === 0 ? "nav-pill--cyan" : ""}`}
                onClick={() => handleApplyScenario(sc)}
                title={sc.desc}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <span className="nav-divider" />

          <button
            type="button"
            className={`nav-process-btn ${activeProcessStep > 0 ? "nav-process-btn--active" : ""}`}
            onClick={() => {
              if (activeProcessStep > 0) {
                setProcessAutoPlay(false);
                setActiveProcessStep(0);
              } else {
                handleOpenProcessStep(1);
              }
            }}
          >
            <Cpu size={14} />
            <span>{activeProcessStep > 0 ? `Flujo ${activeProcessStep}/8` : "Flujo Eléctrico 1→8"}</span>
          </button>
        </div>

        {/* BOTTOM NAVBAR 2: Cámaras + Hora Solar + Satélite + Toggles */}
        <div className="bottom-navbar bottom-navbar--secondary" role="toolbar" aria-label="Cámaras y ambiente">
          <div className="nav-group">
            {Object.values(CAMERA_VIEWS).map((v) => (
              <button
                key={v.id}
                type="button"
                className={`cam-pill ${activeView === v.id && activeProcessStep === 0 ? "cam-pill--active" : ""}`}
                onClick={() => handleSelectView(v.id)}
              >
                {v.label}
              </button>
            ))}
            <button
              type="button"
              className={`tour-pill ${tourActive ? "tour-pill--running" : ""}`}
              onClick={() => {
                setProcessAutoPlay(false);
                setActiveProcessStep(0);
                setTourActive((v) => !v);
              }}
            >
              {tourActive ? <Square size={12} /> : <Play size={12} />}
              <span>{tourActive ? "Detener" : "Recorrido"}</span>
            </button>
          </div>

          <span className="nav-divider" />

          <div className="nav-group nav-sliders">
            <label className="inline-slider" title="Hora solar en Isla de Margarita">
              {telemetry.isNight ? <Moon size={13} /> : <Sun size={13} className="txt-gold" />}
              <input
                type="range"
                min="0"
                max="23.75"
                step="0.25"
                value={sunHour}
                onChange={(e) => {
                  if (scenarioId === "cycle24h") setScenarioId("solarPeak");
                  setSunHour(parseFloat(e.target.value));
                }}
              />
              <strong>{formatHour(sunHour)}</strong>
            </label>

            <label className="inline-slider" title="Opacidad del mapa satelital base">
              <Layers size={13} className="txt-cyan" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={satelliteBlend}
                onChange={(e) => setSatelliteBlend(parseFloat(e.target.value))}
              />
              <strong>{Math.round(satelliteBlend * 100)}%</strong>
            </label>

            <button
              type="button"
              className={`mini-toggle ${gridOutage ? "mini-toggle--alert" : ""}`}
              onClick={() => setGridOutage((v) => !v)}
            >
              {gridOutage ? <ZapOff size={13} /> : <Zap size={13} />}
              <span>{gridOutage ? "Off-Grid" : "Corte"}</span>
            </button>

            <button
              type="button"
              className={`mini-toggle ${showFlows ? "mini-toggle--on" : ""}`}
              onClick={() => setShowFlows((v) => !v)}
            >
              <GitBranch size={13} />
              <span>Flujos</span>
            </button>

            <button
              type="button"
              className={`mini-toggle ${showLabels ? "mini-toggle--on" : ""}`}
              onClick={() => setShowLabels((v) => !v)}
            >
              <Tag size={13} />
              <span>Pines</span>
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Full Technical Dossier Drawer */}
      <EngineeringDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activePhaseId={phaseId}
        onSelectPhase={(id) => setPhaseId(id)}
      />
    </div>
  );
}
