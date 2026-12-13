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
  createStuccoWallTexture,
} from "./proceduralTextures";
import { Node1ElectricalChain } from "./ElectricalProcessRig";

function ConduitFlowPulse({ startZ, endZ, color, offset = 0 }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * 0.38 + offset) % 1;
    ref.current.position.z = THREE.MathUtils.lerp(startZ, endZ, t);
  });

  return (
    <mesh ref={ref} position={[1.98, 0.38, startZ]}>
      <sphereGeometry args={[0.1, 10, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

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
  const stuccoTex = useMemo(() => createStuccoWallTexture("#e8dfc8"), []);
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
    () => createSignTexture("NODO 1 · IP65", "CAVA PETIT 48V", "#f7e7b4", "#12263a", "#eab308"),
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
      ringRef.current.material.opacity = isSelected ? 0.85 : 0.32 + pulse * 0.25;
    }
  });

  // Exact Swing Energy Nodo 1 count: 6 panels (2S × 3P, 6.904 m on 16.69 m roof) in Fase 1; expands in Plan B/C!
  const panelCount = phase.panelsNode1;
  const batteryCount = phase.batteriesNode1;
  const mpptCount = phase.mpptNode1;
  const nodeKwp = ((panelCount * phase.panelWatt) / 1000).toFixed(2);
  const flowColor = gridOutage ? "#22c55e" : solarFactor > 0.1 ? "#facc15" : "#38bdf8";

  // 1-row coplanar layout for Fase 1 (6 panels = 6.904 m), 2-row expansion along remaining 9.786 m for Plan B/C
  const panels = useMemo(() => {
    const arr = [];
    const perRow = Math.min(panelCount, 12);
    const rows = Math.ceil(panelCount / 12);
    const panelW = 1.02; // 1.134 m scaled to shed roof
    const panelH = 2.12; // 2.382 m scaled to shed roof
    const gapZ = 0.06; // 20 mm mid-clamp spacing
    const gapX = 0.14;
    let idx = 0;

    for (let r = 0; r < rows; r++) {
      const rowCount = r === rows - 1 ? panelCount - r * 12 : perRow;
      const startZ = rows === 1 ? -4.9 : -6.2;
      for (let c = 0; c < rowCount; c++) {
        const z = startZ + c * (panelW + gapZ);
        const x = rows === 1 ? 0.15 : (r - 0.5) * (panelH + gapX);
        // Group into 2S pairs for visual string distinction
        const stringIdx = Math.floor(idx / 2);
        arr.push({ key: idx++, x, z, stringIdx });
      }
    }
    return arr;
  }, [panelCount]);

  return (
    <group
      position={[-20.5, 0, -4.8]}
      rotation={[0, 0.08, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect("node1");
      }}
    >
      {/* Glowing perimeter architectural halo (White Circle — Nodo 1) */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[8.2, 8.85, 48]} />
        <meshBasicMaterial
          color={isSelected ? "#f4b83a" : "#ffffff"}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Concrete apron slab (16.69 m scaled shed footprint) */}
      <mesh position={[0.25, 0.16, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.32, 14.4]} />
        <meshStandardMaterial color="#b5afa4" roughness={0.92} />
      </mesh>

      {/* Blue steel structural columns on concrete pedestals */}
      {[-6.4, -3.1, 0.2, 3.5, 6.4].map((pz, i) => (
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
      <mesh position={[1.98, 3.65, 0]} castShadow>
        <boxGeometry args={[0.16, 0.18, 13.2]} />
        <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
      </mesh>
      {[-6.4, -2.0, 2.2, 6.4].map((pz, i) => (
        <mesh key={`rpost-${i}`} position={[-1.98, 1.78, pz]} castShadow>
          <boxGeometry args={[0.14, 2.95, 0.14]} />
          <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* RED ACEROLIT ROOF + COPLANAR PARALLEL MOUNT (12–15 cm, NO WEDGE)  */}
      {/* ================================================================= */}
      <group position={[0.1, 3.68, 0]} rotation={[0, 0, -0.14]}>
        {/* Red corrugated Acerolit roof (16.69 m class length) */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.1, 0.14, 14.6]} />
          <meshStandardMaterial map={redRoofTex} color="#d63232" roughness={0.54} metalness={0.18} />
        </mesh>

        {/* Coplanar Marine Anodized Aluminum Rails (>= 20 um, 12-15 cm clearance, AISI 316 studs + EPDM) */}
        <group position={[0, 0.17, 0]}>
          {[-0.62, 0.92].map((rx, i) => (
            <mesh key={`rail-n1-${i}`} position={[rx, -0.04, -2.2]} castShadow>
              <boxGeometry args={[0.07, 0.06, panelCount > 6 ? 13.2 : 6.6]} />
              <meshStandardMaterial color="#dce4ec" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}

          {/* Perimeter Metallic Bird Mesh (Malla Antipájaros con clips AISI 316) */}
          <mesh position={[0.15, -0.05, panelCount > 6 ? -0.4 : -2.2]}>
            <boxGeometry args={[panelCount > 12 ? 4.4 : 2.16, 0.11, panelCount > 6 ? 12.8 : 6.55]} />
            <meshStandardMaterial color="#475569" wireframe opacity={0.65} transparent />
          </mesh>

          {/* Exact Swing Energy 620 Wp N-Type Glass-Glass Modules (2S × 3P = 6 in Fase 1) + String Cables 6 mm² */}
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
              {/* MC4 IP68 connector pair + red/black 6 mm² string jumper along rail */}
              <mesh position={[0.92, -0.04, 0.45]}>
                <cylinderGeometry args={[0.02, 0.02, 0.14, 6]} />
                <meshStandardMaterial color="#18181b" roughness={0.5} />
              </mesh>
            </group>
          ))}
          {/* Main DC String Trunk Cables (+ Red / - Black 6 mm²) running along rear rail into Conduit EMT 3/4" */}
          <mesh position={[-0.78, -0.02, -0.2]}>
            <boxGeometry args={[0.03, 0.03, panelCount > 6 ? 12.6 : 9.4]} />
            <meshStandardMaterial color="#dc2626" emissive={activeProcessStep === 1 ? "#ef4444" : "#000000"} emissiveIntensity={activeProcessStep === 1 ? 0.8 : 0} />
          </mesh>
          <mesh position={[-0.86, -0.02, -0.2]}>
            <boxGeometry args={[0.03, 0.03, panelCount > 6 ? 12.6 : 9.4]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* THEMED CAVAS BENEATH SHED: «PETIT» (Fase 1) + CAVAS N°2 & N°3     */}
      {/* ================================================================= */}

      {/* Blue Corner Pedestal on Far Left of Galpón (exact real photo detail #23/#25) */}
      <group position={[1.95, 0.72, -6.9]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 1.15, 0.62]} />
          <meshStandardMaterial color="#1860b8" roughness={0.55} />
        </mesh>
      </group>

      {/* Real Refrigeration Condenser Units behind Cavas (Photos #7/#11) */}
      {[-5.2, -2.5, 0.8].map((cz, ci) => (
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

      {/* Cava «Pettite / Petit» (220 V / 13 A — Fase 1 Hero Cava!) */}
      <group position={[-0.35, 1.48, -5.2]}>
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
        {/* Crisp "CAVA PETTITE · 220 V / 13 A" sign */}
        <mesh position={[1.34, 0.96, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.35, 0.36]} />
          <meshStandardMaterial map={petitSignTex} roughness={0.45} />
        </mesh>
        {/* Real Cava Petit Control Panel mounted on right side wall (Photo #3 / #10) */}
        <group position={[0.45, 0.22, 1.16]}>
          <mesh castShadow>
            <boxGeometry args={[0.46, 0.46, 0.16]} />
            <meshStandardMaterial color="#dfe4ea" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.086]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshStandardMaterial map={petitCtrlTex} roughness={0.45} />
          </mesh>
        </group>
        {/* Kit Soft Starter Monofásico 220 V (-40% LRA) mounted right beside Petit */}
        <group position={[1.38, 0.25, 0.88]}>
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.42, 0.32]} />
            <meshStandardMaterial color="#dce4ec" roughness={0.4} metalness={0.45} />
          </mesh>
          <mesh position={[0.1, 0.06, 0]}>
            <boxGeometry args={[0.02, 0.08, 0.14]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>
      </group>

      {/* Cava Cuarto N.º 2 «Sammy» (25 A — Plan B) with real photo facade */}
      <group position={[-0.35, 1.56, -2.5]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.75, 2.48, 2.25]} />
          <meshStandardMaterial map={brickTex} roughness={0.88} />
        </mesh>
        <mesh position={[1.385, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.22, 2.44]} />
          <meshStandardMaterial map={sammyFrontTex} roughness={0.82} />
        </mesh>
      </group>

      {/* Stacked Red Fish Crates (Photo #16 exact match!) */}
      <group position={[0.1, 0.56, -1.0]}>
        {[0, 1, 2, 3, 4].map((row) =>
          [-0.24, 0.24].map((col) => (
            <mesh key={`crate-${row}-${col}`} position={[0.45, row * 0.42, col]} castShadow>
              <boxGeometry args={[0.72, 0.36, 0.42]} />
              <meshStandardMaterial color={row % 2 === 0 ? "#b82d2d" : "#a12424"} roughness={0.68} />
            </mesh>
          ))
        )}
      </group>

      {/* Cava Cuarto N.º 3 (18 A — Plan B) with real cobblestone mosaic photo facade */}
      <group position={[-0.3, 1.62, 0.8]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.85, 2.6, 2.4]} />
          <meshStandardMaterial map={stoneTex} roughness={0.86} />
        </mesh>
        <mesh position={[1.435, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.36, 2.56]} />
          <meshStandardMaterial map={cava3FrontTex} roughness={0.82} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* RIGID CONDUIT EMT/IMC 3/4" + YELLOW PROTECTED FEED TO PETIT       */}
      {/* ================================================================= */}
      <mesh position={[1.98, 0.38, -0.9]} castShadow>
        <boxGeometry args={[0.1, 0.1, 10.6]} />
        <meshStandardMaterial color="#facc15" roughness={0.4} metalness={0.22} />
      </mesh>
      {/* Metallic EMT/IMC 3/4" vertical drop from roof panels to Technical Room */}
      <mesh position={[1.65, 2.35, 3.2]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 2.6, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
      </mesh>
      {[-5.2, -2.5, 0.8].map((jz, i) => (
        <group key={`jbox-${i}`} position={[1.98, 0.4, jz]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.2, 0.24]} />
            <meshStandardMaterial color="#eab308" roughness={0.45} />
          </mesh>
          <mesh position={[-0.36, -0.02, 0]}>
            <boxGeometry args={[0.68, 0.08, 0.08]} />
            <meshStandardMaterial color="#facc15" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <ConduitFlowPulse startZ={4.2} endZ={-5.2} color={flowColor} offset={0} />
      <ConduitFlowPulse startZ={4.2} endZ={-5.2} color={flowColor} offset={0.33} />
      <ConduitFlowPulse startZ={4.2} endZ={-5.2} color={flowColor} offset={0.66} />

      {/* ================================================================= */}
      {/* GABINETE INDEPENDIENTE IP65 / NEMA 4X — NODO 1 (EXTERIOR, +30 CM) */}
      {/* ================================================================= */}
      <group position={[3.35, 0.0, 4.7]}>
        {/* Standalone Concrete Pad + 30 cm Anti-Washdown Base */}
        <mesh position={[-0.25, 0.12, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.5, 0.24, 3.6]} />
          <meshStandardMaterial color="#b5afa4" roughness={0.92} />
        </mesh>
        <mesh position={[-0.65, 0.36, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.5, 0.3, 2.8]} />
          <meshStandardMaterial color="#64748b" metalness={0.76} roughness={0.34} />
        </mesh>

        {/* Protective Marine Sloped Canopy Roof over Standalone IP65 Cabinet */}
        <mesh position={[-0.2, 3.38, 0]} rotation={[0, 0, -0.08]} castShadow receiveShadow>
          <boxGeometry args={[2.45, 0.1, 3.65]} />
          <meshStandardMaterial color="#183454" metalness={0.45} roughness={0.45} />
        </mesh>

        {/* Standalone Enclosed IP65 / NEMA 4X Housing (Elevated 30 cm off ground) */}
        <mesh position={[-1.42, 1.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 2.8, 3.04]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[-0.08, 1.72, -1.48]} castShadow receiveShadow>
          <boxGeometry args={[2.76, 2.8, 0.1]} />
          <meshStandardMaterial color="#c6cfd8" metalness={0.55} roughness={0.38} />
        </mesh>
        {/* Anti-salt side louver filter (North) */}
        <mesh position={[-0.2, 1.1, -1.55]}>
          <boxGeometry args={[0.62, 0.48, 0.04]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[-0.08, 1.72, 1.48]} castShadow receiveShadow>
          <boxGeometry args={[2.76, 2.8, 0.1]} />
          <meshStandardMaterial color="#c6cfd8" metalness={0.55} roughness={0.38} />
        </mesh>
        {/* Anti-salt side exhaust louver (South) */}
        <mesh position={[-0.2, 2.25, 1.55]}>
          <boxGeometry args={[0.62, 0.48, 0.04]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[-0.06, 3.12, 0]} castShadow>
          <boxGeometry args={[2.86, 0.12, 3.14]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.62} roughness={0.32} />
        </mesh>

        {/* Front Header Lintel + Crisp "NODO 1 · IP65 · CAVA PETIT 48V" Sign */}
        <mesh position={[1.28, 2.82, 0]} castShadow>
          <boxGeometry args={[0.12, 0.56, 3.0]} />
          <meshStandardMaterial color="#b9c4cf" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[1.36, 2.82, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.65, 0.42]} />
          <meshStandardMaterial map={techSignTex} roughness={0.4} />
        </mesh>

        {/* Front Jambs & Blue Marine Doorframe */}
        <mesh position={[1.28, 1.44, -1.2]} castShadow>
          <boxGeometry args={[0.12, 2.24, 0.58]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[1.28, 1.44, 1.2]} castShadow>
          <boxGeometry args={[0.12, 2.24, 0.58]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[1.32, 2.52, 0]}>
          <boxGeometry args={[0.12, 0.1, 1.88]} />
          <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.5} />
        </mesh>

        {/* Rigid Metallic Conduit EMT/IMC 3/4" bridging Roof Solar Array -> Standalone Cabinet */}
        <mesh position={[-2.15, 3.45, -0.92]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 1.85, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Animated Blue Louvered IP65 Door */}
        <group ref={doorPivotRef} position={[1.32, 0.24, -0.88]}>
          <mesh position={[0, 1.12, 0.88]} castShadow>
            <boxGeometry args={[0.08, 2.22, 1.74]} />
            <meshStandardMaterial color="#1a5fb4" roughness={0.45} metalness={0.48} />
          </mesh>
          {[0.48, 0.66, 0.84, 1.02, 1.2, 1.38, 1.56, 1.74].map((ly, li) => (
            <mesh key={li} position={[0.05, ly, 0.88]}>
              <boxGeometry args={[0.03, 0.055, 1.15]} />
              <meshStandardMaterial color="#0f3c75" roughness={0.5} />
            </mesh>
          ))}
        </group>

        {/* === COMPLETE 3D ELECTRICAL CHAIN INSIDE STANDALONE IP65 CABINET NODO 1 === */}
        <group position={[0, 0.22, 0]}>
          <Node1ElectricalChain
            mpptCount={mpptCount}
            batteryCount={batteryCount}
            gridOutage={gridOutage}
            solarFactor={solarFactor}
            activeProcessStep={activeProcessStep}
            showStepCallout={activeProcessStep > 0}
          />
        </group>

        <mesh position={[0, 3.02, 0]}>
          <boxGeometry args={[0.22, 0.06, 1.1]} />
          <meshBasicMaterial color="#fff8dc" />
        </mesh>
        <pointLight
          position={[0.2, 2.75, 0]}
          color={gridOutage ? "#bbf7d0" : "#ffefc2"}
          intensity={doorOpen || isNight || activeProcessStep > 0 ? 22 : 5}
          distance={9}
          decay={2}
        />
      </group>

      {/* Interactive 3D Pin Label */}
      {showLabels && (
        <Html position={[0, 6.4, 0]} center distanceFactor={55} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect("node1");
            }}
            className={`map-pin ${isSelected ? "map-pin--active" : ""}`}
          >
            <span className="map-pin__dot" />
            <span className="map-pin__text">
              <strong>Nodo 1 · Cava «Petit» ({nodeKwp} kWp)</strong>
              <small>
                {panelCount}×620 Wp (2S×3P) · {batteryCount} bat. 48V/200Ah
              </small>
            </span>
          </button>
        </Html>
      )}
    </group>
  );
}
