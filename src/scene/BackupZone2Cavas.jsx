import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import {
  createBrickCavaTexture,
  createCorrugatedRoofTexture,
  createSignTexture,
  createSolarPanelTexture,
  createStoneCavaTexture,
} from "./proceduralTextures";
import { Node1ElectricalChain } from "./ElectricalProcessRig";

function ShortConduitPulse({ points, color, offset = 0, speed = 0.55 }) {
  const ref = useRef();
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    [points]
  );

  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * speed + offset) % 1;
    ref.current.position.copy(curve.getPointAt(t));
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.085, 10, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

/**
 * NODO 1 — GALPÓN DE CAVAS (Cava «Pettite» al Norte + Gabinete IP65 AL LADO DERECHO DE PETIT)
 * Optimización de ingeniería:
 *   - Gabinete IP65 ubicado inmediatamente a la derecha de Cava «Petit» sobre plataforma adecuada (+30 cm)
 *   - Ahorro de cableado: bajada DC 6 mm² < 2 m desde los 6 paneles (2S×3P) y acometida AC/Soft Starter < 1,5 m
 *   - Ubicación real: borde este [43.2, 0, 12.2], frente mirando al Oeste (-X)
 */
export default function BackupZone2Cavas({
  phase,
  isSelected,
  doorOpen,
  onSelect,
  gridOutage,
  isNight,
  showLabels,
  solarFactor,
  activeProcessStep = 0,
}) {
  const redRoofTex = useMemo(() => createCorrugatedRoofTexture("#c92a2a", "#851818"), []);
  const panelTex = useMemo(() => createSolarPanelTexture(), []);
  const stoneTex = useMemo(() => createStoneCavaTexture(), []);
  const brickTex = useMemo(() => createBrickCavaTexture(), []);
  const [sammyFrontTex, cava3FrontTex, petitCtrlTex] = useLoader(THREE.TextureLoader, [
    "/field/cava-sammy-real.jpg",
    "/field/cava-3-piedra-real.jpg",
    "/field/tablero-petit-real.jpg",
  ]);
  useMemo(() => {
    [sammyFrontTex, cava3FrontTex, petitCtrlTex].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
  }, [sammyFrontTex, cava3FrontTex, petitCtrlTex]);

  const techSignTex = useMemo(
    () => createSignTexture("GABINETE IP65", "NODO 1 · PETIT 48V", "#f7e7b4", "#12263a", "#eab308"),
    []
  );
  const petitSignTex = useMemo(
    () => createSignTexture("CAVA PETTITE", "220 V / 13 A", "#f7dce2", "#591c2b", "#f4b83a"),
    []
  );

  const doorPivotRef = useRef();
  const ringRef = useRef();

  useEffect(() => {
    if (!doorPivotRef.current) return;
    gsap.to(doorPivotRef.current.rotation, {
      y: doorOpen ? -Math.PI * 0.62 : 0,
      duration: 1.05,
      ease: "power3.out",
    });
  }, [doorOpen]);

  useFrame((state) => {
    if (ringRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 2.4 + 1.1);
      ringRef.current.material.opacity = isSelected ? 0.85 : 0.34 + pulse * 0.25;
    }
  });

  const panelCount = phase.panelsNode1;
  const batteryCount = phase.batteriesNode1;
  const mpptCount = phase.mpptNode1;
  const nodeKwp = ((panelCount * phase.panelWatt) / 1000).toFixed(2);
  const flowColor = gridOutage ? "#22c55e" : solarFactor > 0.1 ? "#facc15" : "#38bdf8";

  // 6 panels (2S × 3P) directly overhead of Petit & adjacent Gabinete IP65 (local z = +6.0 .. +0.6 -> < 2 m DC drop!)
  const panels = useMemo(() => {
    const arr = [];
    const perRow = Math.min(panelCount, 12);
    const rows = Math.ceil(panelCount / 12);
    const panelW = 1.02;
    const panelH = 2.12;
    const gapZ = 0.06;
    const gapX = 0.14;
    let idx = 0;

    for (let r = 0; r < rows; r++) {
      const rowCount = r === rows - 1 ? panelCount - r * 12 : perRow;
      const startZ = rows === 1 ? 6.0 : 6.4;
      for (let c = 0; c < rowCount; c++) {
        const z = startZ - c * (panelW + gapZ);
        const x = rows === 1 ? 0.15 : (r - 0.5) * (panelH + gapX);
        arr.push({ key: idx++, x, z });
      }
    }
    return arr;
  }, [panelCount]);

  // Direct short AC conduit path (< 1.5 m!) from Gabinete IP65 right side of Petit -> Soft Starter -> Petit Control Panel
  const shortAcPath = useMemo(
    () => [
      [1.2, 1.9, 3.85],
      [1.2, 1.9, 4.35],
      [1.05, 1.72, 4.35],
      [0.45, 1.72, 4.35],
    ],
    []
  );
  const shortAcCurve = useMemo(
    () => new THREE.CatmullRomCurve3(shortAcPath.map((p) => new THREE.Vector3(...p))),
    [shortAcPath]
  );
  const shortAcGeo = useMemo(() => new THREE.TubeGeometry(shortAcCurve, 16, 0.036, 8, false), [shortAcCurve]);

  // Direct short DC conduit drop (< 2.0 m!) from 6 roof panels directly down into top of Gabinete IP65
  const shortDcPath = useMemo(
    () => [
      [-0.55, 3.68, 3.1],
      [-0.55, 3.45, 2.75],
      [-0.18, 3.3, 2.75],
      [-0.18, 3.0, 2.75],
    ],
    []
  );
  const shortDcCurve = useMemo(
    () => new THREE.CatmullRomCurve3(shortDcPath.map((p) => new THREE.Vector3(...p))),
    [shortDcPath]
  );
  const shortDcGeo = useMemo(() => new THREE.TubeGeometry(shortDcCurve, 16, 0.042, 8, false), [shortDcCurve]);

  return (
    <group
      position={[43.2, 0, 12.2]}
      rotation={[0, Math.PI, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect("node1");
      }}
    >
      {/* Glowing perimeter architectural halo */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0.5]}>
        <ringGeometry args={[8.5, 9.15, 48]} />
        <meshBasicMaterial
          color={isSelected ? "#f4b83a" : "#22c55e"}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main Galpón Concrete Apron Slab (16.69 m shed footprint) */}
      <mesh position={[0.25, 0.16, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.32, 15.6]} />
        <meshStandardMaterial color="#b5afa4" roughness={0.92} />
      </mesh>

      {/* ================================================================= */}
      {/* ADECUACIÓN DE PLATAFORMA ELEVADA (+30 CM) PARA PETIT + GABINETE   */}
      {/* (Plataforma reforzada antibaldeo con borde de seguridad amarillo) */}
      {/* ================================================================= */}
      <group position={[0.75, 0.32, 3.9]}>
        {/* Extended reinforced concrete service platform unifying Petit & Gabinete IP65 */}
        <mesh position={[0.45, 0.12, 0]} receiveShadow castShadow>
          <boxGeometry args={[4.4, 0.24, 6.2]} />
          <meshStandardMaterial color="#c4bfb5" roughness={0.86} />
        </mesh>
        {/* Front anti-slip ramp & yellow industrial safety edge */}
        <mesh position={[2.68, 0.06, 0]} rotation={[0, 0, -0.35]} receiveShadow>
          <boxGeometry args={[0.42, 0.14, 6.2]} />
          <meshStandardMaterial color="#a6a198" roughness={0.9} />
        </mesh>
        <mesh position={[2.62, 0.245, 0]}>
          <boxGeometry args={[0.14, 0.02, 6.18]} />
          <meshStandardMaterial color="#eab308" roughness={0.55} />
        </mesh>
        {/* Rear drainage channel curb */}
        <mesh position={[2.62, 0.245, -3.05]}>
          <boxGeometry args={[4.35, 0.02, 0.12]} />
          <meshStandardMaterial color="#eab308" roughness={0.55} />
        </mesh>
      </group>

      {/* Blue steel structural columns on concrete pedestals */}
      {[-7.0, -3.5, 0.3, 4.1, 7.2].map((pz, i) => (
        <group key={`post-${i}`} position={[1.98, 0.32, pz]}>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.32, 0.64, 0.32]} />
            <meshStandardMaterial color="#c4bfb5" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.9, 0]} castShadow>
            <boxGeometry args={[0.14, 3.15, 0.14]} />
            <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[1.98, 3.65, 0.1]} castShadow>
        <boxGeometry args={[0.16, 0.18, 14.5]} />
        <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
      </mesh>
      {[-7.0, -2.2, 2.2, 7.2].map((pz, i) => (
        <mesh key={`rpost-${i}`} position={[-1.98, 1.78, pz]} castShadow>
          <boxGeometry args={[0.14, 2.95, 0.14]} />
          <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* RED ACEROLIT ROOF + COPLANAR 6 × 620 Wp DIRECTLY OVER PETIT & GAB */}
      {/* ================================================================= */}
      <group position={[0.1, 3.68, 0.1]} rotation={[0, 0, -0.14]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.2, 0.14, 15.6]} />
          <meshStandardMaterial map={redRoofTex} color="#d63232" roughness={0.54} metalness={0.18} />
        </mesh>

        <group position={[0, 0.17, 0]}>
          {[-0.62, 0.92].map((rx, i) => (
            <mesh key={`rail-n1-${i}`} position={[rx, -0.04, panelCount > 6 ? 0 : 3.3]} castShadow>
              <boxGeometry args={[0.07, 0.06, panelCount > 6 ? 13.8 : 6.6]} />
              <meshStandardMaterial color="#dce4ec" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}

          {/* Perimeter Metallic Bird Mesh (Malla Antipájaros AISI 316) */}
          <mesh position={[0.15, -0.05, panelCount > 6 ? 0 : 3.3]}>
            <boxGeometry args={[panelCount > 12 ? 4.4 : 2.16, 0.11, panelCount > 6 ? 13.4 : 6.55]} />
            <meshStandardMaterial color="#475569" wireframe opacity={0.65} transparent />
          </mesh>

          {panels.map((p) => (
            <group key={p.key} position={[p.x, 0.03, p.z]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[2.12, 0.05, 1.0]} />
                <meshPhysicalMaterial
                  map={panelTex}
                  roughness={0.15}
                  metalness={0.35}
                  clearcoat={0.92}
                  clearcoatRoughness={0.08}
                />
              </mesh>
              <mesh position={[0.92, -0.04, -0.45]}>
                <cylinderGeometry args={[0.02, 0.02, 0.14, 6]} />
                <meshStandardMaterial color="#18181b" roughness={0.5} />
              </mesh>
            </group>
          ))}

          {/* Short DC String Trunk Cables (+ Red / - Black 6 mm²) — only 6 m span directly into Gabinete! */}
          <mesh position={[-0.78, -0.02, 3.3]}>
            <boxGeometry args={[0.03, 0.03, panelCount > 6 ? 12.8 : 6.4]} />
            <meshStandardMaterial
              color="#dc2626"
              emissive={activeProcessStep === 1 ? "#ef4444" : "#000000"}
              emissiveIntensity={activeProcessStep === 1 ? 0.8 : 0}
            />
          </mesh>
          <mesh position={[-0.86, -0.02, 3.3]}>
            <boxGeometry args={[0.03, 0.03, panelCount > 6 ? 12.8 : 6.4]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
        </group>
      </group>

      {/* Blue Corner Pedestal on Far North Left of Galpón */}
      <group position={[1.95, 0.72, 7.5]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 1.15, 0.62]} />
          <meshStandardMaterial color="#1860b8" roughness={0.55} />
        </mesh>
      </group>

      {/* Real Refrigeration Condenser Units behind Cavas (East side) */}
      {[5.5, -0.5, -4.1].map((cz, ci) => (
        <group key={`cond-${ci}`} position={[-2.15, 0.88, cz]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.44, 0.92, 16]} />
            <meshStandardMaterial color="#b4aca2" roughness={0.78} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.04, 16]} />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* CAVA «PETTITE» — EXTREMO NORTE (sobre plataforma adecuada)        */}
      {/* ================================================================= */}
      <group position={[-0.35, 1.72, 5.5]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.6, 2.35, 2.2]} />
          <meshStandardMaterial color="#e8c7ce" roughness={0.82} />
        </mesh>
        <mesh position={[1.31, -0.08, 0]}>
          <boxGeometry args={[0.06, 1.88, 1.15]} />
          <meshStandardMaterial color="#c45163" roughness={0.75} />
        </mesh>
        <mesh position={[1.34, -0.08, 0]}>
          <boxGeometry args={[0.04, 1.68, 0.92]} />
          <meshStandardMaterial color="#f5e1e5" roughness={0.75} />
        </mesh>
        <mesh position={[1.34, 0.96, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.35, 0.36]} />
          <meshStandardMaterial map={petitSignTex} roughness={0.45} />
        </mesh>

        {/* Real Cava Petit Control Panel mounted on right (south) side wall facing Gabinete IP65 */}
        <group position={[0.45, 0.02, -1.16]}>
          <mesh castShadow>
            <boxGeometry args={[0.46, 0.46, 0.16]} />
            <meshStandardMaterial color="#dfe4ea" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, -0.086]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshStandardMaterial map={petitCtrlTex} roughness={0.45} />
          </mesh>
        </group>

        {/* Kit Soft Starter Monofásico 220 V (-40% LRA) mounted directly between Gabinete & Petit Control Panel */}
        <group position={[1.05, 0.02, -1.16]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.42, 0.18]} />
            <meshStandardMaterial color="#dce4ec" roughness={0.4} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.08, -0.095]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.14, 0.08]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* CONEXIÓN DIRECTA ULTRACORTA (< 2 m DC y < 1,5 m AC — AHORRO CABLE)*/}
      {/* ================================================================= */}
      {/* Rigid EMT/IMC 3/4" DC drop straight from roof panels into Gabinete IP65 */}
      <mesh geometry={shortDcGeo} castShadow>
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
      </mesh>
      <ShortConduitPulse points={shortDcPath} color={solarFactor > 0.08 ? "#facc15" : "#38bdf8"} offset={0} />
      <ShortConduitPulse points={shortDcPath} color={solarFactor > 0.08 ? "#facc15" : "#38bdf8"} offset={0.5} />

      {/* Direct Yellow Protected AC Conduit (< 1.5 m!) from Gabinete IP65 -> Soft Starter -> Petit */}
      <mesh geometry={shortAcGeo} castShadow>
        <meshStandardMaterial color="#facc15" roughness={0.38} metalness={0.22} />
      </mesh>
      <ShortConduitPulse points={shortAcPath} color={flowColor} offset={0} />
      <ShortConduitPulse points={shortAcPath} color={flowColor} offset={0.5} />

      {/* ================================================================= */}
      {/* GABINETE INDEPENDIENTE IP65 — AL LADO DERECHO DE CAVA «PETIT»!    */}
      {/* Local [0.85, 0.56, 2.45] -> World [42.35, 0.56, 9.75]             */}
      {/* ================================================================= */}
      <group position={[0.85, 0.32, 2.45]}>
        {/* 30 cm Anti-Washdown AISI 316 Marine Steel Pedestal on Adapted Platform */}
        <mesh position={[-0.25, 0.36, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.65, 0.28, 2.65]} />
          <meshStandardMaterial color="#64748b" metalness={0.76} roughness={0.34} />
        </mesh>

        {/* Protective Marine Sloped Canopy Hood (under shed eaves) */}
        <mesh position={[-0.15, 3.12, 0]} rotation={[0, 0, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.08, 2.9]} />
          <meshStandardMaterial color="#183454" metalness={0.45} roughness={0.45} />
        </mesh>

        {/* Enclosed IP65 / NEMA 4X Cabinet Shell */}
        <mesh position={[-1.08, 1.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 2.52, 2.66]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        {/* South side wall (Yellow safety accent + exhaust louver) */}
        <mesh position={[-0.12, 1.72, -1.3]} castShadow receiveShadow>
          <boxGeometry args={[2.02, 2.52, 0.1]} />
          <meshStandardMaterial color="#e8bc28" roughness={0.75} />
        </mesh>
        <mesh position={[-0.2, 1.15, -1.37]}>
          <boxGeometry args={[0.56, 0.44, 0.04]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        {/* North side wall (facing Petit — intake louver + short AC pass-through gland) */}
        <mesh position={[-0.12, 1.72, 1.3]} castShadow receiveShadow>
          <boxGeometry args={[2.02, 2.52, 0.1]} />
          <meshStandardMaterial color="#c6cfd8" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[-0.2, 2.15, 1.37]}>
          <boxGeometry args={[0.56, 0.44, 0.04]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[-0.1, 2.98, 0]} castShadow>
          <boxGeometry args={[2.1, 0.1, 2.74]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.62} roughness={0.32} />
        </mesh>

        {/* Front Header Lintel + Sign */}
        <mesh position={[0.92, 2.72, 0]} castShadow>
          <boxGeometry args={[0.1, 0.48, 2.66]} />
          <meshStandardMaterial color="#b9c4cf" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0.99, 2.72, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.55, 0.38]} />
          <meshStandardMaterial map={techSignTex} roughness={0.4} />
        </mesh>

        {/* Front Jambs & Blue Marine Doorframe */}
        <mesh position={[0.92, 1.48, -1.06]} castShadow>
          <boxGeometry args={[0.1, 2.02, 0.5]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0.92, 1.48, 1.06]} castShadow>
          <boxGeometry args={[0.1, 2.02, 0.5]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0.95, 2.46, 0]}>
          <boxGeometry args={[0.1, 0.09, 1.66]} />
          <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.5} />
        </mesh>

        {/* Animated Blue Louvered IP65 Door */}
        <group ref={doorPivotRef} position={[0.95, 0.46, -0.8]}>
          <mesh position={[0, 1.0, 0.8]} castShadow>
            <boxGeometry args={[0.07, 1.98, 1.58]} />
            <meshStandardMaterial color="#1a5fb4" roughness={0.45} metalness={0.48} />
          </mesh>
          {[0.42, 0.6, 0.78, 0.96, 1.14, 1.32, 1.5].map((ly, li) => (
            <mesh key={li} position={[0.045, ly, 0.8]}>
              <boxGeometry args={[0.025, 0.05, 1.05]} />
              <meshStandardMaterial color="#0f3c75" roughness={0.5} />
            </mesh>
          ))}
        </group>

        {/* Complete 3D Electrical Chain scaled neatly inside the adjacent IP65 Cabinet */}
        <group position={[0.35, 0.28, 0]} scale={[0.88, 0.88, 0.88]}>
          <Node1ElectricalChain
            mpptCount={mpptCount}
            batteryCount={batteryCount}
            gridOutage={gridOutage}
            solarFactor={solarFactor}
            activeProcessStep={activeProcessStep}
            showStepCallout={activeProcessStep > 0}
          />
        </group>

        <mesh position={[0, 2.88, 0]}>
          <boxGeometry args={[0.2, 0.05, 0.95]} />
          <meshBasicMaterial color="#fff8dc" />
        </mesh>
        <pointLight
          position={[0.2, 2.65, 0]}
          color={gridOutage ? "#bbf7d0" : "#ffefc2"}
          intensity={doorOpen || isNight || activeProcessStep > 0 ? 22 : 5}
          distance={8}
          decay={2}
        />
      </group>

      {/* ================================================================= */}
      {/* CAVAS N.º 2 «SAMMY» Y N.º 3 (RESERVADAS PARA AMPLIACIÓN PLAN B)   */}
      {/* ================================================================= */}
      <group position={[-0.35, 1.56, -0.7]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.75, 2.48, 2.25]} />
          <meshStandardMaterial map={brickTex} roughness={0.88} />
        </mesh>
        <mesh position={[1.385, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.22, 2.44]} />
          <meshStandardMaterial map={sammyFrontTex} roughness={0.82} />
        </mesh>
      </group>

      {/* Stacked Red Fish Crates */}
      <group position={[0.1, 0.56, -2.2]}>
        {[0, 1, 2, 3, 4].map((row) =>
          [-0.24, 0.24].map((col) => (
            <mesh key={`crate-${row}-${col}`} position={[0.45, row * 0.42, col]} castShadow>
              <boxGeometry args={[0.72, 0.36, 0.42]} />
              <meshStandardMaterial color={row % 2 === 0 ? "#b82d2d" : "#a12424"} roughness={0.68} />
            </mesh>
          ))
        )}
      </group>

      {/* Cava Cuarto N.º 3 (18 A — Plan B) */}
      <group position={[-0.3, 1.62, -4.2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.85, 2.6, 2.4]} />
          <meshStandardMaterial map={stoneTex} roughness={0.86} />
        </mesh>
        <mesh position={[1.435, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.36, 2.56]} />
          <meshStandardMaterial map={cava3FrontTex} roughness={0.82} />
        </mesh>
      </group>

      {/* Interactive 3D Pin Labels: Cava Petit (Green) & Gabinete IP65 right next to it (Red/Gold) */}
      {showLabels && (
        <>
          <Html position={[0.2, 5.8, 5.5]} center distanceFactor={55} zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect("node1");
              }}
              className={`map-pin ${isSelected ? "map-pin--active" : ""}`}
            >
              <span className="map-pin__dot" style={{ background: "#22c55e", boxShadow: "0 0 8px #22c55e" }} />
              <span className="map-pin__text">
                <strong>Nodo 1 · Cava «Petit» ({nodeKwp} kWp)</strong>
                <small>{panelCount}×620 Wp (2S×3P) · Conexión directa &lt;2 m</small>
              </span>
            </button>
          </Html>
          <Html position={[1.1, 4.3, 2.45]} center distanceFactor={55} zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect("node1");
              }}
              className="map-pin"
            >
              <span className="map-pin__dot" style={{ background: "#ef4444", boxShadow: "0 0 8px #ef4444" }} />
              <span className="map-pin__text">
                <strong>Gabinete IP65 · Al lado de Petit</strong>
                <small>Plataforma +30 cm · {batteryCount} bat. · Ahorro de cable</small>
              </span>
            </button>
          </Html>
        </>
      )}
    </group>
  );
}
