import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Sky } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import CoastalPanorama from "./CoastalPanorama";
import WaterlandPark from "./WaterlandPark";
import BackupZone1Building from "./BackupZone1Building";
import BackupZone2Cavas from "./BackupZone2Cavas";
import EnergySimulationLayer from "./EnergySimulationLayer";
import { ELECTRICAL_PROCESS_STEPS } from "./ElectricalProcessRig";
import { CAMERA_VIEWS, TOUR_SEQUENCES } from "../data/waterlandData";

function CameraRig({
  activeView,
  activeProcessStep,
  tourMode,
  tourIndex,
  onTourStopAdvance,
}) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const tlRef = useRef(null);

  // Manual view or 1..8 electrical process step (smooth slow-motion glide)
  useEffect(() => {
    if (tourMode) return;
    if (!controlsRef.current) return;

    const stepCam =
      activeProcessStep > 0 ? ELECTRICAL_PROCESS_STEPS[activeProcessStep - 1]?.camera : null;
    const view = stepCam || CAMERA_VIEWS[activeView] || CAMERA_VIEWS.overview;

    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    const tl = gsap.timeline({
      defaults: { duration: stepCam ? 2.6 : 2.5, ease: "power2.inOut" },
    });
    tl.to(
      camera.position,
      {
        x: view.position[0],
        y: view.position[1],
        z: view.position[2],
      },
      0
    ).to(
      controlsRef.current.target,
      {
        x: view.target[0],
        y: view.target[1],
        z: view.target[2],
        onUpdate: () => controlsRef.current?.update(),
      },
      0
    );

    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [activeView, activeProcessStep, tourMode, camera]);

  // Cinematic slow-motion guided tour (supports "solar" and "nodes" with slow camera drift!)
  useEffect(() => {
    if (!tourMode || !controlsRef.current) return;
    const tour = TOUR_SEQUENCES[tourMode];
    if (!tour || !tour.stops.length) return;

    const stop = tour.stops[tourIndex % tour.stops.length];
    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    const drift = stop.drift || [0, 0, 0];
    const tl = gsap.timeline({
      onComplete: () => {
        onTourStopAdvance?.();
      },
    });

    // Phase 1: Slow-motion smooth glide to the target viewpoint
    tl.to(
      camera.position,
      {
        x: stop.position[0],
        y: stop.position[1],
        z: stop.position[2],
        duration: stop.duration || 4.6,
        ease: "sine.inOut",
      },
      0
    )
      .to(
        controlsRef.current.target,
        {
          x: stop.target[0],
          y: stop.target[1],
          z: stop.target[2],
          duration: stop.duration || 4.6,
          ease: "sine.inOut",
          onUpdate: () => controlsRef.current?.update(),
        },
        0
      )
      // Phase 2: Ultra-slow cinematic parallax drift so every detail is appreciated
      .to(camera.position, {
        x: stop.position[0] + drift[0],
        y: stop.position[1] + drift[1],
        z: stop.position[2] + drift[2],
        duration: stop.hold || 4.4,
        ease: "none",
        onUpdate: () => controlsRef.current?.update(),
      });

    tlRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [tourMode, tourIndex, camera, onTourStopAdvance]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.05}
      minDistance={2.8}
      maxDistance={185}
      maxPolarAngle={Math.PI / 2 - 0.05}
      target={CAMERA_VIEWS.overview.target}
    />
  );
}

export default function WaterlandScene({
  phase,
  activeView,
  activeProcessStep = 0,
  selectedZone,
  onSelectZone,
  sunHour,
  gridOutage,
  satelliteBlend,
  showLabels,
  showFlows,
  scenarioId,
  livePvKw,
  socPercent,
  tourMode,
  tourIndex,
  onTourStopAdvance,
}) {
  // Tropical sun arc for Isla de Margarita (10.99° N latitude)
  const { sunPosition, sunIntensity, ambientIntensity, skyBg, isNight, solarFactor } = useMemo(() => {
    const dayProgress = THREE.MathUtils.clamp((sunHour - 6) / 12, 0, 1);
    const elevationAngle = Math.sin(dayProgress * Math.PI) * (Math.PI * 0.44);
    const azimuthAngle = THREE.MathUtils.lerp(-Math.PI * 0.48, Math.PI * 0.48, dayProgress);
    const radius = 115;
    const isNightNow = sunHour < 6.2 || sunHour > 18.2;

    const x = Math.sin(azimuthAngle) * Math.cos(elevationAngle) * radius;
    const y = isNightNow ? -14 : Math.max(4, Math.sin(elevationAngle) * radius);
    const z = Math.cos(azimuthAngle) * Math.cos(elevationAngle) * radius * 0.25 + 14;

    const factor = isNightNow ? 0 : Math.pow(Math.sin(dayProgress * Math.PI), 1.15);
    const bg = isNightNow
      ? "#071120"
      : sunHour < 7.4 || sunHour > 17.0
      ? "#e09565"
      : "#9fd4f2";

    return {
      sunPosition: [x, y, z],
      sunIntensity: isNightNow ? 0.32 : 0.95 + factor * 2.55,
      ambientIntensity: isNightNow ? 0.3 : 0.38 + factor * 0.22,
      skyBg: bg,
      isNight: isNightNow,
      solarFactor: factor,
    };
  }, [sunHour]);

  const activeTourStop = tourMode
    ? TOUR_SEQUENCES[tourMode]?.stops?.[tourIndex % (TOUR_SEQUENCES[tourMode]?.stops?.length || 1)]
    : null;

  const effectiveProcessStep = tourMode ? activeTourStop?.processStep || 0 : activeProcessStep;

  const doorOpen =
    activeView === "node1" ||
    activeView === "techRoom" ||
    selectedZone === "node1" ||
    scenarioId === "softstart" ||
    effectiveProcessStep > 0 ||
    activeTourStop?.zone === "node1";

  const cabinet2Open =
    activeView === "node2" ||
    activeView === "techRoom2" ||
    selectedZone === "node2" ||
    activeTourStop?.zone === "node2";

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: CAMERA_VIEWS.overview.position, fov: 44, near: 0.2, far: 650 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isNight ? 0.95 : 1.05,
      }}
    >
      <color attach="background" args={[skyBg]} />
      <fog attach="fog" args={[skyBg, 155, 420]} />

      {!isNight && (
        <Sky
          distance={500}
          sunPosition={sunPosition}
          turbidity={3.6}
          rayleigh={1.15}
          mieCoefficient={0.004}
          mieDirectionalG={0.82}
        />
      )}

      <ambientLight intensity={ambientIntensity} color={isNight ? "#4f72a8" : "#ffffff"} />
      <hemisphereLight
        args={[isNight ? "#1a3052" : "#b8e3ff", isNight ? "#121a24" : "#b89c78", isNight ? 0.42 : 0.65]}
      />

      <directionalLight
        position={sunPosition}
        intensity={sunIntensity}
        color={isNight ? "#5d86c7" : sunHour < 7.5 || sunHour > 16.9 ? "#ffbc7d" : "#fff7ea"}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-66}
        shadow-camera-right={66}
        shadow-camera-top={58}
        shadow-camera-bottom={-58}
        shadow-camera-near={10}
        shadow-camera-far={260}
        shadow-bias={-0.00025}
        shadow-normalBias={0.025}
        shadow-radius={2.4}
      />

      <Suspense fallback={null}>
        <CoastalPanorama sunPosition={sunPosition} sunHour={sunHour} isNight={isNight} />
        <WaterlandPark satelliteBlend={satelliteBlend} isNight={isNight} />
        <BackupZone1Building
          phase={phase}
          isSelected={
            selectedZone === "node2" ||
            activeView === "node2" ||
            activeView === "techRoom2" ||
            activeTourStop?.zone === "node2"
          }
          cabinetOpen={cabinet2Open}
          onSelect={onSelectZone}
          gridOutage={gridOutage}
          isNight={isNight}
          showLabels={showLabels && effectiveProcessStep === 0 && !tourMode}
          solarFactor={solarFactor}
        />
        <BackupZone2Cavas
          phase={phase}
          isSelected={
            selectedZone === "node1" ||
            activeView === "node1" ||
            activeView === "techRoom" ||
            activeTourStop?.zone === "node1"
          }
          doorOpen={doorOpen}
          onSelect={onSelectZone}
          gridOutage={gridOutage}
          isNight={isNight}
          showLabels={showLabels && effectiveProcessStep === 0 && !tourMode}
          solarFactor={solarFactor}
          activeProcessStep={effectiveProcessStep}
        />
        <EnergySimulationLayer
          phase={phase}
          gridOutage={gridOutage}
          solarFactor={solarFactor}
          scenarioId={scenarioId}
          showLabels={showLabels && effectiveProcessStep === 0 && !tourMode}
          showFlows={showFlows || tourMode === "solar"}
          livePvKw={livePvKw}
          socPercent={socPercent}
        />
      </Suspense>

      <CameraRig
        activeView={activeView}
        activeProcessStep={effectiveProcessStep}
        tourMode={tourMode}
        tourIndex={tourIndex}
        onTourStopAdvance={onTourStopAdvance}
      />
    </Canvas>
  );
}
