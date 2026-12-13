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
  Tag,
  BatteryCharging,
  Compass,
  GitBranch,
  ChevronLeft,
  ChevronRight,
  Cpu,
  X,
  Eye,
} from "lucide-react";
import WaterlandScene from "./scene/WaterlandScene";
import { ELECTRICAL_PROCESS_STEPS } from "./scene/ElectricalProcessRig";
import EngineeringDrawer from "./components/EngineeringDrawer";
import ZoneDetailCard from "./components/ZoneDetailCard";
import { CAMERA_VIEWS, PHASES, SITE_INFO, TOUR_SEQUENCES } from "./data/waterlandData";

gsap.registerPlugin(useGSAP);

const PHASE_OPTIONS = [
  { id: "1A", label: "Con A/A (1A)" },
  { id: "1B", label: "Sin A/A (1B)" },
];

const NAV_CAMERAS = [
  { id: "overview", label: "Vista General" },
  { id: "node1", label: "Cava «Petit»" },
  { id: "techRoom", label: "Gabinete 1" },
  { id: "node2", label: "Cuarto Datos" },
  { id: "techRoom2", label: "Gabinete 2" },
  { id: "satellite", label: "Planta" },
];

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
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const [processAutoPlay, setProcessAutoPlay] = useState(false);
  const [sunHour, setSunHour] = useState(12.5);
  const [gridOutage, setGridOutage] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showFlows, setShowFlows] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tourMode, setTourMode] = useState(null); // null | "solar" | "nodes"
  const [tourIndex, setTourIndex] = useState(0);
  const [socPercent, setSocPercent] = useState(96);

  const phase = PHASES[phaseId];

  useGSAP(
    () => {
      gsap.from(".hud-animate", {
        y: 12,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
      });
    },
    { scope: hudRef }
  );

  // Slow-motion auto-advance through the 8 electrical stages when Play is active
  useEffect(() => {
    if (!processAutoPlay) return;
    if (activeProcessStep === 0) setActiveProcessStep(1);
    const id = window.setInterval(() => {
      setActiveProcessStep((prev) => (prev >= 8 ? 1 : prev + 1));
    }, 6800);
    return () => window.clearInterval(id);
  }, [processAutoPlay, activeProcessStep]);

  // Subtle slow battery discharge visual during grid outage
  useEffect(() => {
    if (!gridOutage) {
      setSocPercent(96);
      return;
    }
    const id = window.setInterval(() => {
      setSocPercent((s) => (s <= 20 ? 96 : +(s - 0.2).toFixed(1)));
    }, 320);
    return () => window.clearInterval(id);
  }, [gridOutage]);

  const telemetry = useMemo(() => {
    const isNight = sunHour < 6.2 || sunHour > 18.2;
    const dayProgress = Math.max(0, Math.min(1, (sunHour - 6) / 12));
    const irradianceCurve = isNight ? 0 : Math.pow(Math.sin(dayProgress * Math.PI), 1.2);
    const livePvKw = +(phase.pvPowerKwp * irradianceCurve * SITE_INFO.pr).toFixed(1);
    return { isNight, livePvKw };
  }, [sunHour, phase]);

  const handleToggleTour = useCallback(
    (mode) => {
      setProcessAutoPlay(false);
      setActiveProcessStep(0);
      setDrawerOpen(false);
      setSelectedZone(null);
      if (tourMode === mode) {
        setTourMode(null);
        setTourIndex(0);
      } else {
        setTourMode(mode);
        setTourIndex(0);
        if (mode === "solar") {
          setShowFlows(true);
          if (sunHour < 8 || sunHour > 16.5) setSunHour(12.5);
        }
      }
    },
    [tourMode, sunHour]
  );

  const handleTourStopAdvance = useCallback(() => {
    setTourIndex((prev) => {
      const len = tourMode ? TOUR_SEQUENCES[tourMode]?.stops?.length || 1 : 1;
      return (prev + 1) % len;
    });
  }, [tourMode]);

  const handleSelectView = useCallback((viewId) => {
    if (!CAMERA_VIEWS[viewId]) return;
    setTourMode(null);
    setProcessAutoPlay(false);
    setActiveProcessStep(0);
    setActiveView(viewId);
    if (viewId === "node1" || viewId === "techRoom") setSelectedZone("node1");
    else if (viewId === "node2" || viewId === "techRoom2") setSelectedZone("node2");
    else setSelectedZone(null);
  }, []);

  const handleSelectZoneFrom3D = useCallback((zoneId) => {
    setTourMode(null);
    setProcessAutoPlay(false);
    setActiveProcessStep(0);
    setSelectedZone(zoneId);
    setActiveView(zoneId);
  }, []);

  const handleOpenProcessStep = useCallback((stepNum) => {
    setTourMode(null);
    setSelectedZone(null);
    setActiveProcessStep(stepNum);
    if (stepNum > 0) setActiveView("techRoom");
  }, []);

  const currentStepObj =
    !tourMode && activeProcessStep > 0 ? ELECTRICAL_PROCESS_STEPS[activeProcessStep - 1] : null;

  const activeTour = tourMode ? TOUR_SEQUENCES[tourMode] : null;
  const activeTourStop = activeTour ? activeTour.stops[tourIndex % activeTour.stops.length] : null;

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
          satelliteBlend={0.18}
          showLabels={showLabels}
          showFlows={showFlows}
          scenarioId={gridOutage ? "dayOutage" : "solarPeak"}
          livePvKw={telemetry.livePvKw}
          socPercent={socPercent}
          tourMode={tourMode}
          tourIndex={tourIndex}
          onTourStopAdvance={handleTourStopAdvance}
        />
      </div>

      {/* Slim Clean Top Header */}
      <header className="slim-header hud-animate">
        <div className="brand-pill">
          <div className="brand__mark" aria-hidden="true">
            <Compass size={16} />
          </div>
          <div>
            <h1 className="brand__title">Waterland Mundo Marino · Respaldo Solar 6 h</h1>
            <p className="brand__meta">Equipos Swing Energy · 2 Gabinetes Independientes (48 V DC)</p>
          </div>
        </div>

        <div className="top-telemetry">
          <div className="mini-stat">
            <span className={`status-dot ${gridOutage ? "status-dot--backup" : "status-dot--normal"}`} />
            <span>{gridOutage ? "Respaldo 48 V" : "Híbrido"}</span>
          </div>
          <div className="mini-stat">
            <Sun size={13} className="txt-gold" />
            <strong>{telemetry.livePvKw.toFixed(1)} kW</strong>
          </div>
          <div className="mini-stat">
            <BatteryCharging size={13} className="txt-emerald" />
            <strong>{Math.round(socPercent)}%</strong>
            <small>6 h</small>
          </div>
          <button
            type="button"
            className={`dossier-btn ${drawerOpen ? "dossier-btn--active" : ""}`}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <FileText size={14} />
            <span>Cuartos y voltajes</span>
          </button>
        </div>
      </header>

      {/* Clean Right Node Card (shown when clicking a room/node outside tours) */}
      {!drawerOpen && !tourMode && activeProcessStep === 0 && (
        <ZoneDetailCard
          zoneId={selectedZone}
          phase={phase}
          gridOutage={gridOutage}
          onClose={() => setSelectedZone(null)}
          onInspectTechRoom={(nid) => {
            if (nid === "node2") handleSelectView("techRoom2");
            else handleSelectView("techRoom");
          }}
        />
      )}

      {/* ================================================================= */}
      {/* CLEAN BOTTOM CONTROLS + SLOW-MOTION TOUR CAPTION                  */}
      {/* ================================================================= */}
      <div className="bottom-stack hud-animate">
        {/* Slow-Motion Guided Tour Caption Bar */}
        {activeTour && activeTourStop && (
          <div className={`tour-banner ${tourMode === "solar" ? "tour-banner--solar" : "tour-banner--nodes"}`}>
            <div className="tour-banner__info">
              <div className="tour-banner__top">
                <span className="swing-badge">
                  {activeTour.badge} · {tourIndex + 1}/{activeTour.stops.length}
                </span>
                <div className="tour-dots" aria-hidden="true">
                  {activeTour.stops.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`tour-dot ${idx === tourIndex ? "tour-dot--active" : ""}`}
                      onClick={() => setTourIndex(idx)}
                      title={st.title}
                    />
                  ))}
                </div>
              </div>
              <strong className="tour-banner__title">{activeTourStop.title}</strong>
              <p className="tour-banner__detail">{activeTourStop.detail}</p>
            </div>

            <div className="tour-banner__controls">
              <button
                type="button"
                className="mini-nav-btn"
                onClick={() =>
                  setTourIndex((i) => (i <= 0 ? activeTour.stops.length - 1 : i - 1))
                }
                aria-label="Punto anterior"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="mini-nav-btn"
                onClick={() => setTourIndex((i) => (i + 1) % activeTour.stops.length)}
                aria-label="Siguiente punto"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className="mini-nav-btn tour-stop-btn"
                onClick={() => setTourMode(null)}
              >
                <Square size={11} />
                <span>Detener</span>
              </button>
            </div>
          </div>
        )}

        {/* Manual 1..8 Electrical Flow Strip */}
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
                  <span>{processAutoPlay ? "Pausar" : "Auto lento"}</span>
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
                  aria-label="Cerrar flujo"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <div className="process-strip__body">
              <strong style={{ color: currentStepObj.color }}>
                {currentStepObj.step}/8 — {currentStepObj.title}
              </strong>
              <span className="process-strip__cable">{currentStepObj.cable}</span>
              <p>{currentStepObj.detail}</p>
            </div>
          </div>
        )}

        {/* COMPACT BOTTOM CONTROL BAR */}
        <div className="bottom-navbar bottom-navbar--compact" role="toolbar" aria-label="Vistas y recorridos">
          <div className="nav-group">
            {NAV_CAMERAS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`cam-pill ${activeView === v.id && !tourMode && activeProcessStep === 0 ? "cam-pill--active" : ""}`}
                onClick={() => handleSelectView(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>

          <span className="nav-divider" />

          {/* Two Dedicated Slow-Motion Guided Tours */}
          <div className="nav-group">
            <button
              type="button"
              className={`tour-pill tour-pill--solar ${tourMode === "solar" ? "tour-pill--running" : ""}`}
              onClick={() => handleToggleTour("solar")}
            >
              {tourMode === "solar" ? <Square size={12} /> : <Sun size={13} />}
              <span>{tourMode === "solar" ? "Detener Solar" : "Recorrido Solar"}</span>
            </button>

            <button
              type="button"
              className={`tour-pill ${tourMode === "nodes" ? "tour-pill--running" : ""}`}
              onClick={() => handleToggleTour("nodes")}
            >
              {tourMode === "nodes" ? <Square size={12} /> : <Eye size={13} />}
              <span>{tourMode === "nodes" ? "Detener Nodos" : "Recorrido Nodos"}</span>
            </button>
          </div>

          <span className="nav-divider" />

          <div className="nav-group">
            {PHASE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`nav-pill ${phaseId === opt.id ? "nav-pill--gold" : ""}`}
                onClick={() => setPhaseId(opt.id)}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              className={`mini-toggle ${gridOutage ? "mini-toggle--alert" : ""}`}
              onClick={() => setGridOutage((v) => !v)}
            >
              {gridOutage ? <ZapOff size={13} /> : <Zap size={13} />}
              <span>{gridOutage ? "Respaldo activo" : "Simular corte"}</span>
            </button>

            <button
              type="button"
              className={`nav-process-btn ${!tourMode && activeProcessStep > 0 ? "nav-process-btn--active" : ""}`}
              onClick={() => {
                if (activeProcessStep > 0) {
                  setProcessAutoPlay(false);
                  setActiveProcessStep(0);
                } else {
                  handleOpenProcessStep(1);
                }
              }}
            >
              <Cpu size={13} />
              <span>{!tourMode && activeProcessStep > 0 ? `Flujo ${activeProcessStep}/8` : "Flujo 1→8"}</span>
            </button>

            <label className="inline-slider" title="Hora solar">
              {telemetry.isNight ? <Moon size={13} /> : <Sun size={13} className="txt-gold" />}
              <input
                type="range"
                min="0"
                max="23.75"
                step="0.25"
                value={sunHour}
                onChange={(e) => setSunHour(parseFloat(e.target.value))}
              />
              <strong>{formatHour(sunHour)}</strong>
            </label>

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

      {/* Lightweight Room & Voltage Summary Drawer */}
      <EngineeringDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} activePhaseId={phaseId} />
    </div>
  );
}
