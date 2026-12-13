import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

export const ELECTRICAL_PROCESS_STEPS = [
  {
    step: 1,
    id: "pv",
    short: "1. Paneles 2S",
    title: "Generación Solar FV · Strings 2S (108,15 V DC)",
    cable: "Cable solar 1 × 6 mm² (#10 AWG XLPE) + Conectores MC4 IP68 + Conduit EMT/IMC 3/4\"",
    detail: "Cada par en serie (2S) genera 108,15 V DC (≤ 150 V tope MPPT). 3 strings paralelos en Nodo 1 (3,72 kWp) y 5 en Nodo 2 (6,20 kWp).",
    color: "#f4b83a",
    camera: { position: [-14.2, 5.4, -2.2], target: [-20.2, 3.8, -5.8] },
  },
  {
    step: 2,
    id: "combiner",
    short: "2. Fusilera DC",
    title: "Caja Combinadora DC IP65 / NEMA 4X · Fusilera gPV y DPS",
    cable: "Portafusibles 1000 V DC (15–20 A) · DPS DC Tipo II (600–800 V) · Seccionador 32 A",
    detail: "Agrupa los strings 2S protegiendo cada cadena contra sobrecorrientes inversas y descargas atmosféricas antes de entrar al MPPT.",
    color: "#f97316",
    camera: { position: [-13.2, 2.85, -1.1], target: [-18.1, 2.7, -1.2] },
  },
  {
    step: 3,
    id: "mppt",
    short: "3. MPPT 100A",
    title: "Controlador Solar MPPT 100 A / 150 V + Breaker DC 125 A",
    cable: "Salida THHN 4 AWG con terminales de ojo cobre estañado → Breaker DC 100–125 A",
    detail: "Convierte ~108 V DC (43,26 A FV) a bus regulado 48 V / 52 V DC (~71,54 A por MPPT). 1 unidad en Nodo 1 y 2 en Nodo 2.",
    color: "#38bdf8",
    camera: { position: [-13.0, 2.65, -0.4], target: [-18.1, 2.55, -0.4] },
  },
  {
    step: 4,
    id: "busbar",
    short: "4. Barraje 48V",
    title: "Barraje DC 48 V de Cobre Estañado (+ Rojo / - Negro)",
    cable: "Busbar cobre estañado sobre aisladores · Punto común MPPT ↔ Baterías ↔ Inversor",
    detail: "Distribuye y equilibra la corriente continua en 48 V con mínima caída de tensión y máxima seguridad térmica.",
    color: "#ef4444",
    camera: { position: [-13.1, 2.15, -0.3], target: [-18.1, 1.95, -0.35] },
  },
  {
    step: 5,
    id: "battery",
    short: "5. LiFePO₄ + 250A",
    title: "Banco Rack LiFePO₄ 48 V / 200 Ah + Breaker Caja Moldeada 250 A",
    cable: "Cable THHN 1/0 – 2/0 AWG (< 2 m) ponchado hidráulicamente → Breaker DC 250 A / 125 V",
    detail: "Almacena 19,2 kWh brutos (2 bat.) en Nodo 1 y 28,8 kWh (3 bat.) en Nodo 2. Autonomía garantizada de 6 horas (DoD 85%, η 95%).",
    color: "#22c55e",
    camera: { position: [-12.9, 1.55, -0.2], target: [-17.8, 1.25, -0.3] },
  },
  {
    step: 6,
    id: "inverter",
    short: "6. Inversor SPI",
    title: "Inversor Híbrido SPI Series (12 kW / 5 kW · 48 V → 120/240 V AC)",
    cable: "Conversión DC 48 V → AC 120/240 V onda senoidal pura · Transferencia < 10 ms",
    detail: "Gestiona automáticamente prioridad Solar → Batería → Red y sincroniza con el BMS de las baterías de litio.",
    color: "#60a5fa",
    camera: { position: [-13.1, 2.55, -1.0], target: [-18.1, 2.38, -1.08] },
  },
  {
    step: 7,
    id: "acpanel",
    short: "7. Breakers AC",
    title: "Tablero AC IP65 · Breakers 50 A / 25 A, DPS 275 V y Bypass I–0–II 63 A",
    cable: "Cable THHN 8 AWG (principal) y 10–12 AWG (ramal 13 A) · Prensacables IP68",
    detail: "Permite aislar el inversor para mantenimiento sin apagar las cavas mediante el conmutador Bypass manual I–0–II de 63 A.",
    color: "#eab308",
    camera: { position: [-13.0, 2.55, 0.55], target: [-18.1, 2.45, 0.52] },
  },
  {
    step: 8,
    id: "load",
    short: "8. Carga y Tierra",
    title: "Soft Starter → Cava «Petit» + Malla de Puesta a Tierra (< 5 Ω)",
    cable: "Soft Starter (-40% LRA) + Cobre desnudo #6 AWG → 2 barras Copperweld 254 µm",
    detail: "Suaviza el arranque del compresor 220 V / 13 A y aterriza marcos, rieles y gabinetes con soldadura exotérmica (< 5 Ω).",
    color: "#10b981",
    camera: { position: [-12.8, 2.4, -7.2], target: [-19.8, 1.4, -9.2] },
  },
];

function CableTube({ points, color = "#dc2626", radius = 0.022, pulseColor = null, active = false, speed = 0.55 }) {
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    [points]
  );
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 24, radius, 8, false), [curve, radius]);
  const orb1 = useRef();
  const orb2 = useRef();

  useFrame((state) => {
    if (!pulseColor) return;
    const t1 = (state.clock.elapsedTime * speed) % 1;
    const t2 = (t1 + 0.5) % 1;
    if (orb1.current) orb1.current.position.copy(curve.getPointAt(t1));
    if (orb2.current) orb2.current.position.copy(curve.getPointAt(t2));
  });

  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial
          color={color}
          emissive={active ? color : "#000000"}
          emissiveIntensity={active ? 0.65 : 0}
          roughness={0.38}
          metalness={0.2}
        />
      </mesh>
      {pulseColor && (
        <>
          <mesh ref={orb1}>
            <sphereGeometry args={[radius * (active ? 2.6 : 1.7), 8, 8]} />
            <meshBasicMaterial color={pulseColor} />
          </mesh>
          <mesh ref={orb2}>
            <sphereGeometry args={[radius * (active ? 2.6 : 1.7), 8, 8]} />
            <meshBasicMaterial color={pulseColor} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Full 3D Internal Electrical Chain for Nodo 1 (Galpón Cavas «Petit»)
 * Placed inside the Cuarto Técnico local space (origin at center floor of Cuarto Técnico)
 */
export function Node1ElectricalChain({
  mpptCount = 1,
  batteryCount = 2,
  gridOutage = false,
  solarFactor = 0.8,
  activeProcessStep = 0,
  showStepCallout = false,
}) {
  const isStep = (n) => activeProcessStep === n;
  const pvPulse = solarFactor > 0.08 ? "#facc15" : null;
  const dcPulse = gridOutage ? "#22c55e" : "#38bdf8";
  const acPulse = gridOutage ? "#4ade80" : "#fde047";

  return (
    <group>
      {/* Enclosed Metallic IP65 / NEMA 4X Inner Cabinet Housing on 30 cm plinth */}
      <mesh position={[-1.34, 1.56, 0.02]} receiveShadow>
        <boxGeometry args={[0.06, 2.52, 2.68]} />
        <meshStandardMaterial color="#b9c4cf" metalness={0.55} roughness={0.38} />
      </mesh>
      <mesh position={[-0.74, 2.84, 0.02]} castShadow>
        <boxGeometry args={[1.26, 0.06, 2.72]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[-0.74, 1.56, -1.32]} castShadow>
        <boxGeometry args={[1.24, 2.52, 0.05]} />
        <meshStandardMaterial color="#b9c4cf" metalness={0.52} roughness={0.4} />
      </mesh>
      <mesh position={[-0.74, 1.56, 1.36]} castShadow>
        <boxGeometry args={[1.24, 2.52, 0.05]} />
        <meshStandardMaterial color="#b9c4cf" metalness={0.52} roughness={0.4} />
      </mesh>

      {/* ================================================================= */}
      {/* ETAPA 2: CAJA COMBINADORA DC IP65 / FUSILERA gPV + DPS + SECC.    */}
      {/* ================================================================= */}
      <group position={[-1.22, 2.52, -0.92]}>
        {/* Outer NEMA 4X enclosure */}
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.44, 0.48]} />
          <meshStandardMaterial
            color="#d8e0e8"
            emissive={isStep(2) ? "#f97316" : "#000000"}
            emissiveIntensity={isStep(2) ? 0.4 : 0}
            roughness={0.4}
            metalness={0.4}
          />
        </mesh>
        {/* Transparent inspection window */}
        <mesh position={[0.105, 0.02, 0]}>
          <boxGeometry args={[0.015, 0.34, 0.38]} />
          <meshPhysicalMaterial color="#1e293b" transparent opacity={0.38} roughness={0.1} />
        </mesh>
        {/* 3 × Portafusibles gPV 1000 V DC (15-20 A) for 2S×3P strings */}
        {[-0.12, -0.04, 0.04].map((fz, i) => (
          <mesh key={`fuse-${i}`} position={[0.08, 0.06, fz]}>
            <boxGeometry args={[0.06, 0.14, 0.055]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.45} />
          </mesh>
        ))}
        {/* DPS DC Tipo II (600-800 V DC) bright orange surge arrestor */}
        <mesh position={[0.08, 0.06, 0.13]}>
          <boxGeometry args={[0.06, 0.14, 0.075]} />
          <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.35} />
        </mesh>
        {/* Seccionador bajo carga 1000 V DC / 32 A rotary red-yellow handle */}
        <mesh position={[0.11, -0.12, 0.12]}>
          <boxGeometry args={[0.04, 0.09, 0.09]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[0.135, -0.12, 0.12]}>
          <boxGeometry args={[0.03, 0.025, 0.07]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* ETAPA 3: CONTROLADOR MPPT 100 A / 150 V + BREAKER DC 125 A        */}
      {/* ================================================================= */}
      {Array.from({ length: Math.min(mpptCount, 2) }).map((_, mi) => (
        <group key={`mppt-unit-${mi}`} position={[-1.2, 2.38, -0.1 + mi * 0.44]}>
          <mesh castShadow>
            <boxGeometry args={[0.22, 0.5, 0.36]} />
            <meshStandardMaterial
              color="#0c4a6e"
              emissive={isStep(3) ? "#38bdf8" : "#000000"}
              emissiveIntensity={isStep(3) ? 0.55 : 0}
              roughness={0.34}
              metalness={0.48}
            />
          </mesh>
          {/* Cooling fins */}
          {[-0.12, -0.04, 0.04, 0.12].map((rz, ri) => (
            <mesh key={ri} position={[0.02, 0, rz]}>
              <boxGeometry args={[0.24, 0.46, 0.015]} />
              <meshStandardMaterial color="#082f49" metalness={0.6} roughness={0.35} />
            </mesh>
          ))}
          {/* LCD Display */}
          <mesh position={[0.116, 0.08, 0]}>
            <planeGeometry args={[0.18, 0.1]} />
            <meshBasicMaterial color="#f4b83a" />
          </mesh>
          {/* Breaker DC 100-125 A directly below MPPT */}
          <mesh position={[0.03, -0.34, 0]}>
            <boxGeometry args={[0.12, 0.12, 0.12]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
          </mesh>
          <mesh position={[0.095, -0.34, 0]}>
            <boxGeometry args={[0.03, 0.04, 0.07]} />
            <meshStandardMaterial color="#2563eb" />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* ETAPA 4: BARRAJE DC 48 V (COBRE ESTAÑADO + ROJO / - NEGRO)        */}
      {/* ================================================================= */}
      <group position={[-1.24, 1.72, -0.05]}>
        {/* Insulating mounting backplate */}
        <mesh>
          <boxGeometry args={[0.06, 0.28, 1.12]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive={isStep(4) ? "#ef4444" : "#000000"}
            emissiveIntensity={isStep(4) ? 0.45 : 0}
          />
        </mesh>
        {/* Positive 48 V Copper Busbar (Red) */}
        <mesh position={[0.045, 0.06, 0]}>
          <boxGeometry args={[0.035, 0.045, 1.02]} />
          <meshStandardMaterial color="#dc2626" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Negative 48 V Copper Busbar (Black/Copper) */}
        <mesh position={[0.045, -0.06, 0]}>
          <boxGeometry args={[0.035, 0.045, 1.02]} />
          <meshStandardMaterial color="#111827" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Tinned copper bolted terminal lugs */}
        {[-0.4, -0.12, 0.15, 0.4].map((lz, i) => (
          <group key={i} position={[0.065, 0, lz]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.03, 8]} />
              <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.06, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.03, 8]} />
              <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* ETAPA 5: BREAKER DC CAJA MOLDEADA 250 A + RACK LiFePO4 48V/200Ah  */}
      {/* ================================================================= */}
      {/* Molded Case Breaker 250 A / 125 V DC between Battery Rack & Busbar */}
      <group position={[-1.2, 1.38, -0.58]}>
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.28, 0.22]} />
          <meshStandardMaterial
            color="#334155"
            emissive={isStep(5) ? "#22c55e" : "#000000"}
            emissiveIntensity={isStep(5) ? 0.55 : 0}
            roughness={0.45}
          />
        </mesh>
        {/* Heavy black MCCB toggle handle */}
        <mesh position={[0.1, 0.02, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.06, 0.08, 0.06]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
      </group>

      {/* Rack LiFePO4 48 V / 200 Ah (Elevated 30 cm off floor) */}
      <group position={[-0.75, 0.3, 0.05]}>
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[0.92, 1.04, 1.75]} />
          <meshStandardMaterial
            color="#1f2937"
            emissive={isStep(5) ? "#166534" : "#000000"}
            emissiveIntensity={isStep(5) ? 0.45 : 0}
            roughness={0.55}
            metalness={0.6}
          />
        </mesh>
        {Array.from({ length: Math.min(batteryCount, 4) }).map((_, bi) => (
          <group key={`bat-n1-${bi}`} position={[0.04, 0.18 + bi * 0.24, 0]}>
            <mesh>
              <boxGeometry args={[0.88, 0.19, 1.62]} />
              <meshStandardMaterial color="#374151" roughness={0.42} metalness={0.48} />
            </mesh>
            {/* Positive & Negative front rack terminal lugs */}
            <mesh position={[0.45, 0, -0.64]}>
              <cylinderGeometry args={[0.022, 0.022, 0.04, 8]} />
              <meshStandardMaterial color="#dc2626" />
            </mesh>
            <mesh position={[0.45, 0, -0.54]}>
              <cylinderGeometry args={[0.022, 0.022, 0.04, 8]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
            {/* Live BMS SoC LED bar */}
            <mesh position={[0.45, 0, 0.08]}>
              <boxGeometry args={[0.02, 0.05, 0.45]} />
              <meshBasicMaterial color={gridOutage ? "#f59e0b" : "#22c55e"} />
            </mesh>
            {/* BMS green comms LED */}
            <mesh position={[0.45, 0, 0.54]}>
              <boxGeometry args={[0.02, 0.05, 0.24]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* ETAPA 6: INVERSOR HÍBRIDO SPI SERIES (12 kW / 5 kW)               */}
      {/* ================================================================= */}
      <group position={[-1.18, 2.15, -0.78]}>
        <mesh castShadow>
          <boxGeometry args={[0.3, 0.82, 0.6]} />
          <meshStandardMaterial
            color="#f5f7fa"
            emissive={isStep(6) ? "#3b82f6" : "#000000"}
            emissiveIntensity={isStep(6) ? 0.45 : 0}
            roughness={0.3}
            metalness={0.14}
          />
        </mesh>
        <mesh position={[0.155, 0.05, 0]}>
          <boxGeometry args={[0.02, 0.24, 0.34]} />
          <meshStandardMaterial color="#111827" roughness={0.3} />
        </mesh>
        <mesh position={[0.17, 0.05, 0]}>
          <planeGeometry args={[0.26, 0.14]} />
          <meshBasicMaterial color={gridOutage ? "#22c55e" : "#38bdf8"} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* ETAPA 7: TABLERO AC IP65 — BREAKERS 50A/25A, DPS 275V, BYPASS 63A */}
      {/* ================================================================= */}
      <group position={[-1.2, 2.25, 0.88]}>
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.72, 0.6]} />
          <meshStandardMaterial
            color="#cbd5e1"
            emissive={isStep(7) ? "#eab308" : "#000000"}
            emissiveIntensity={isStep(7) ? 0.4 : 0}
            roughness={0.42}
            metalness={0.45}
          />
        </mesh>
        {/* Clear breaker window */}
        <mesh position={[0.125, 0.1, 0]}>
          <boxGeometry args={[0.015, 0.24, 0.46]} />
          <meshPhysicalMaterial color="#0f172a" transparent opacity={0.35} />
        </mesh>
        {/* DIN Rail: Breaker 50A IN, Breaker 50A OUT, Breaker 25A Cava, DPS AC 275V */}
        {[-0.15, -0.05, 0.05, 0.15].map((bz, i) => (
          <group key={`acbrk-${i}`} position={[0.11, 0.1, bz]}>
            <mesh>
              <boxGeometry args={[0.06, 0.16, 0.065]} />
              <meshStandardMaterial color={i === 3 ? "#f97316" : "#f8fafc"} />
            </mesh>
            <mesh position={[0.035, 0.01, 0]}>
              <boxGeometry args={[0.025, 0.03, 0.05]} />
              <meshStandardMaterial color={i === 3 ? "#dc2626" : "#1e293b"} />
            </mesh>
          </group>
        ))}
        {/* Conmutador Bypass Manual I–0–II 63 A (Red/Yellow Rotary Switch) */}
        <mesh position={[0.13, -0.16, 0.1]}>
          <boxGeometry args={[0.04, 0.14, 0.14]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[0.155, -0.16, 0.1]} rotation={[Math.PI / 4, 0, 0]}>
          <boxGeometry args={[0.035, 0.03, 0.11]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* PHYSICAL COLOR-CODED 3D CABLES & ANIMATED ENERGY PULSES           */}
      {/* ================================================================= */}

      {/* 1. Solar Strings 2S (+ Red / - Black 6 mm²) dropping from roof Conduit EMT into Combiner Box */}
      <CableTube
        points={[
          [-1.12, 3.35, -0.98],
          [-1.12, 2.9, -0.98],
          [-1.15, 2.74, -0.95],
        ]}
        color="#dc2626"
        radius={0.022}
        pulseColor={pvPulse}
        active={isStep(1) || isStep(2)}
      />
      <CableTube
        points={[
          [-1.12, 3.35, -0.86],
          [-1.12, 2.9, -0.86],
          [-1.15, 2.74, -0.89],
        ]}
        color="#18181b"
        radius={0.022}
        active={isStep(1) || isStep(2)}
      />

      {/* 2. Combiner Box -> MPPT 100 A (108,15 V DC) */}
      <CableTube
        points={[
          [-1.16, 2.48, -0.68],
          [-1.16, 2.55, -0.4],
          [-1.16, 2.45, -0.24],
        ]}
        color="#ea580c"
        radius={0.024}
        pulseColor={pvPulse}
        active={isStep(2) || isStep(3)}
      />

      {/* 3. MPPT 100 A -> Breaker 125 A -> Barraje 48 V (THHN 4 AWG) */}
      <CableTube
        points={[
          [-1.16, 2.02, -0.08],
          [-1.16, 1.88, -0.08],
          [-1.18, 1.78, -0.08],
        ]}
        color="#dc2626"
        radius={0.028}
        pulseColor={pvPulse}
        active={isStep(3) || isStep(4)}
      />
      <CableTube
        points={[
          [-1.16, 2.02, -0.02],
          [-1.16, 1.84, -0.02],
          [-1.18, 1.66, -0.02],
        ]}
        color="#111827"
        radius={0.028}
        active={isStep(3) || isStep(4)}
      />

      {/* 4. Battery Rack 48 V -> MCCB Breaker 250 A -> Barraje 48 V -> Inversor SPI (THHN 1/0-2/0 AWG) */}
      <CableTube
        points={[
          [-0.52, 0.72, -0.58],
          [-1.08, 0.95, -0.58],
          [-1.14, 1.24, -0.58],
          [-1.16, 1.78, -0.45],
        ]}
        color="#dc2626"
        radius={0.036}
        pulseColor={dcPulse}
        active={isStep(4) || isStep(5)}
      />
      <CableTube
        points={[
          [-0.52, 0.62, -0.48],
          [-1.02, 0.85, -0.48],
          [-1.16, 1.66, -0.35],
        ]}
        color="#0f172a"
        radius={0.036}
        active={isStep(4) || isStep(5)}
      />
      {/* Barraje 48 V -> Inversor SPI DC Input */}
      <CableTube
        points={[
          [-1.16, 1.78, -0.52],
          [-1.16, 1.74, -0.78],
        ]}
        color="#ef4444"
        radius={0.034}
        pulseColor={dcPulse}
        active={isStep(4) || isStep(6)}
      />

      {/* 5. Inversor SPI AC Out -> Tablero AC IP65 / Bypass 63 A (THHN 8 AWG) */}
      <CableTube
        points={[
          [-1.16, 1.82, -0.72],
          [-1.14, 1.56, 0.1],
          [-1.14, 1.9, 0.85],
        ]}
        color="#facc15"
        radius={0.026}
        pulseColor={acPulse}
        active={isStep(6) || isStep(7)}
      />

      {/* 6. Tablero AC IP65 -> Conduit Salida hacia Soft Starter & Cava Petit */}
      <CableTube
        points={[
          [-1.14, 1.88, 1.05],
          [-0.1, 1.88, 1.38],
          [1.42, 0.6, 1.38],
        ]}
        color="#eab308"
        radius={0.026}
        pulseColor={acPulse}
        active={isStep(7) || isStep(8)}
      />

      {/* ================================================================= */}
      {/* ETAPA 8: PUESTA A TIERRA (#6 AWG COBRE DESNUDO + 2 COPPERWELD)    */}
      {/* ================================================================= */}
      <group>
        {/* Bare #6 AWG copper ground drop outside technical room plinth */}
        <CableTube
          points={[
            [-1.2, 1.7, 1.15],
            [1.62, 1.1, 1.56],
            [1.68, 0.08, 1.72],
            [1.68, 0.08, 2.38],
          ]}
          color="#d97706"
          radius={0.018}
          pulseColor={isStep(8) ? "#10b981" : null}
          active={isStep(8)}
        />
        {/* 2 × Copperweld 254 µm Ground Rods with Exothermic Welds (< 5 Ohm) */}
        {[1.72, 2.38].map((gz, i) => (
          <group key={`grod-${i}`} position={[1.68, 0.0, gz]}>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.34, 10]} />
              <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.28} />
            </mesh>
            {/* Exothermic weld inspection collar */}
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.14, 0.16, 0.08, 12]} />
              <meshStandardMaterial
                color="#475569"
                emissive={isStep(8) ? "#10b981" : "#000000"}
                emissiveIntensity={isStep(8) ? 0.65 : 0}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Active Step Floating 3D Marker right over the highlighted hardware! */}
      {showStepCallout && activeProcessStep >= 2 && activeProcessStep <= 7 && (
        <Html
          position={
            activeProcessStep === 2
              ? [-1.1, 2.92, -0.92]
              : activeProcessStep === 3
              ? [-1.1, 2.82, -0.1]
              : activeProcessStep === 4
              ? [-1.1, 2.02, -0.05]
              : activeProcessStep === 5
              ? [-0.55, 1.52, -0.2]
              : activeProcessStep === 6
              ? [-1.1, 2.74, -0.78]
              : [-1.1, 2.78, 0.88]
          }
          center
          distanceFactor={20}
          zIndexRange={[20, 0]}
        >
          <div className="step-3d-tag">
            <strong>{ELECTRICAL_PROCESS_STEPS[activeProcessStep - 1].short}</strong>
          </div>
        </Html>
      )}
    </group>
  );
}
