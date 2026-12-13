import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import * as THREE from "three";

function AnimatedPowerCorridor({
  points,
  color,
  active = true,
  reverse = false,
  speed = 0.2,
  orbCount = 5,
  radius = 0.11,
  label,
  labelPosIndex = 1,
  showLabels = true,
  statusTone = "normal",
}) {
  // Use sharp-cornered polyline segments (catmull with low tension / CurvePath) so routes hug dry roads without bowing into pools!
  const curve = useMemo(() => {
    const path = new THREE.CurvePath();
    for (let i = 0; i < points.length - 1; i++) {
      path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i]), new THREE.Vector3(...points[i + 1])));
    }
    return path;
  }, [points]);

  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 64, radius, 8, false), [curve, radius]);
  const orbsRef = useRef([]);

  useFrame((state) => {
    if (!active) return;
    const elapsed = state.clock.elapsedTime * speed;
    orbsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      let t = (elapsed + i / orbCount) % 1;
      if (reverse) t = 1 - t;
      const p = curve.getPointAt(t);
      mesh.position.copy(p);
    });
  });

  const midPoint = useMemo(() => {
    if (points[labelPosIndex]) return points[labelPosIndex];
    const p = curve.getPointAt(0.5);
    return [p.x, p.y + 1.2, p.z];
  }, [curve, points, labelPosIndex]);

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={active ? color : "#7f1d1d"}
          emissive={active ? color : "#dc2626"}
          emissiveIntensity={active ? 0.85 : 0.35}
          transparent
          opacity={active ? 0.85 : 0.36}
          roughness={0.3}
        />
      </mesh>

      {active &&
        Array.from({ length: orbCount }).map((_, i) => (
          <mesh
            key={i}
            ref={(el) => {
              orbsRef.current[i] = el;
            }}
          >
            <sphereGeometry args={[radius * 2.1, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}

      {showLabels && label && (
        <Html position={[midPoint[0], midPoint[1] + 1.25, midPoint[2]]} center distanceFactor={64} zIndexRange={[8, 0]}>
          <div className={`flow-chip flow-chip--${statusTone}`}>{label}</div>
        </Html>
      )}
    </group>
  );
}

export default function EnergySimulationLayer({
  phase,
  gridOutage,
  solarFactor,
  scenarioId,
  showLabels,
  showFlows,
  livePvKw,
  socPercent,
}) {
  const beaconRef = useRef();
  const softStarterRingRef = useRef();

  // Wireless BMS telemetry arc strictly over dry central walkway (west of pools, east of aviary)
  const bmsArcPoints = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-16.9, 3.6, -0.3),
      new THREE.Vector3(-13.5, 9.2, 13.5),
      new THREE.Vector3(-17.1, 3.6, 26.9)
    );
    return curve.getPoints(32);
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beaconRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (gridOutage ? 7 : 2.2));
      beaconRef.current.material.emissiveIntensity = gridOutage ? 0.5 + pulse * 2.2 : 0.6 + pulse * 0.6;
    }
    if (softStarterRingRef.current) {
      const s = 1 + ((t * 1.1) % 1) * 2.2;
      softStarterRingRef.current.scale.set(s, s, 1);
      softStarterRingRef.current.material.opacity = Math.max(0, 0.85 - ((t * 1.1) % 1) * 0.85);
    }
  });

  if (!showFlows) return null;

  const totalPanels = Math.max(1, phase.panelsNode1 + phase.panelsNode2);
  const pvNode1Kw = +(livePvKw * (phase.panelsNode1 / totalPanels)).toFixed(2);
  const pvNode2Kw = +(livePvKw - pvNode1Kw).toFixed(2);
  const hasNode2 = phase.panelsNode2 > 0;
  const isPlanC = phase.id === "PlanC";
  const isSoftStart = scenarioId === "softstart";

  return (
    <group>
      {/* ================================================================= */}
      {/* ACOMETIDA COMERCIAL / SUBESTACIÓN EN PERÍMETRO SECO NORESTE       */}
      {/* (Completamente alejada de estanques y fauna marina)               */}
      {/* ================================================================= */}
      <group position={[45.5, 0, -34.5]}>
        <mesh position={[0, 0.14, 0]} receiveShadow>
          <boxGeometry args={[3.4, 0.28, 4.0]} />
          <meshStandardMaterial color="#8c949c" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1.85, 2.5]} />
          <meshStandardMaterial color="#3c5247" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh ref={beaconRef} position={[0, 2.35, 0]}>
          <sphereGeometry args={[0.32, 16, 16]} />
          <meshStandardMaterial
            color={gridOutage ? "#ef4444" : "#38bdf8"}
            emissive={gridOutage ? "#ef4444" : "#38bdf8"}
            emissiveIntensity={1.2}
          />
        </mesh>
        {showLabels && (
          <Html position={[0, 3.6, 0]} center distanceFactor={62} zIndexRange={[9, 0]}>
            <div className={`grid-badge ${gridOutage ? "grid-badge--down" : ""}`}>
              <strong>{gridOutage ? "Red Comercial: CORTE" : "Acometida Red Comercial"}</strong>
              <span>{gridOutage ? "Nodos independientes 48 V activos" : "Rutas perimetrales secas (0% piscinas)"}</span>
            </div>
          </Html>
        )}
      </group>

      {/* ================================================================= */}
      {/* 1. RUTA SECA PERIMETRAL NORTE -> CORREDOR CENTRAL -> GABINETE N1  */}
      {/* (7.8 m al norte de piscina superior, 8 m al oeste de delfinario)  */}
      {/* ================================================================= */}
      <AnimatedPowerCorridor
        points={[
          [44.2, 0.45, -34.5],
          [16.0, 0.45, -34.5],
          [-10.8, 0.45, -34.5],
          [-10.8, 0.45, -16.0],
          [-10.8, 0.45, -0.3],
          [-16.2, 1.25, -0.3],
        ]}
        color="#38bdf8"
        active={!gridOutage}
        speed={0.18}
        orbCount={6}
        radius={0.11}
        label={
          gridOutage
            ? `Nodo 1 Autónomo · LiFePO₄ ${Math.round(socPercent)}% (${phase.loadNode1Kw.toFixed(2)} kW)`
            : `Ruta Seca Norte → Gabinete Nodo 1 · PV ${pvNode1Kw.toFixed(1)} kW`
        }
        labelPosIndex={2}
        showLabels={showLabels}
        statusTone={gridOutage ? "backup" : "grid"}
      />

      {/* ================================================================= */}
      {/* 2. RUTA SECA PERIMETRAL ESTE Y SUR -> GABINETE INDEPENDIENTE N2   */}
      {/* (9 m al este de la laguna y 9 m al sur de graderías/piscinas)     */}
      {/* ================================================================= */}
      <AnimatedPowerCorridor
        points={[
          [46.8, 0.45, -33.5],
          [46.8, 0.45, 0.0],
          [46.8, 0.45, 37.5],
          [14.0, 0.45, 37.5],
          [-12.2, 0.45, 37.5],
          [-12.2, 0.45, 27.0],
          [-16.5, 1.25, 27.0],
        ]}
        color="#38bdf8"
        active={!gridOutage}
        speed={0.15}
        orbCount={7}
        radius={0.11}
        label={
          !hasNode2
            ? "Nodo 2: Sin PV en Piloto (solo Red)"
            : gridOutage
            ? `Nodo 2 Autónomo · LiFePO₄ ${Math.round(socPercent)}% (${phase.loadNode2Kw.toFixed(2)} kW)`
            : `Ruta Seca Perimetral → Gabinete Nodo 2 · PV ${pvNode2Kw.toFixed(1)} kW`
        }
        labelPosIndex={3}
        showLabels={showLabels}
        statusTone={!hasNode2 ? "danger" : gridOutage ? "backup" : "grid"}
      />

      {/* ================================================================= */}
      {/* 3. ENLACE INALÁMBRICO BMS (SIN ZANJAS · 100% SOBRE ZONA SECA)     */}
      {/* ================================================================= */}
      {hasNode2 && (
        <group>
          <Line
            points={bmsArcPoints}
            color={gridOutage ? "#22c55e" : "#f4b83a"}
            lineWidth={1.6}
            dashed
            dashScale={1.4}
            dashSize={0.9}
            gapSize={0.6}
          />
          {showLabels && (
            <Html position={[-13.5, 7.6, 13.5]} center distanceFactor={64} zIndexRange={[8, 0]}>
              <div className={`flow-chip ${gridOutage ? "flow-chip--backup" : "flow-chip--solar"}`}>
                2 Gabinetes Independientes · Sin zanjas ni cruce en piscinas
              </div>
            </Html>
          )}
        </group>
      )}

      {/* ================================================================= */}
      {/* 4. PLAN C TRIFÁSICO POR PERÍMETRO SECO SUR -> CUARTO BOMBAS SE    */}
      {/* ================================================================= */}
      {isPlanC && (
        <AnimatedPowerCorridor
          points={[
            [-12.2, 0.55, 37.0],
            [30.0, 0.55, 37.0],
            [30.0, 1.4, 33.2],
          ]}
          color="#f97316"
          active={true}
          speed={0.28}
          orbCount={5}
          radius={0.13}
          label="Plan C Trifásico (Perímetro Seco Sur) → Chiller 5 HP + Bombas"
          labelPosIndex={1}
          showLabels={showLabels}
          statusTone="expansion"
        />
      )}

      {/* 5. Soft Starter Pulse Ring on Cava «Petit» */}
      {isSoftStart && (
        <group position={[-19.2, 0.45, -10.0]}>
          <mesh ref={softStarterRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.4, 2.0, 36]} />
            <meshBasicMaterial color="#22c55e" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
          {showLabels && (
            <Html position={[0, 4.6, 0]} center distanceFactor={45} zIndexRange={[15, 0]}>
              <div className="flow-chip flow-chip--backup">
                Soft Starter Cava «Petit» (220 V / 13 A) · Reduce pico LRA en 40%
              </div>
            </Html>
          )}
        </group>
      )}
    </group>
  );
}
