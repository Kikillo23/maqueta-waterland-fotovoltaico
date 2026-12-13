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

/**
 * NODO 1 — GALPÓN DE CAVAS (Cava «Pettite» al Norte + Gabinete IP65 al Sur en Flecha Roja)
 * Ubicación real calibrada sobre mapa satelital: borde este del parque [42.8, 0, 12.0]
 * Frente orientado hacia el Oeste (-X) mirando hacia el corredor de servicio:
 *   - Al mirar al Este desde el corredor: Izquierda (Norte, world z≈6.8) = Cava «Petit» (cuadro verde derecho)
 *   - Centro = Cava «Sammy» + gavetas + Cava 3
 *   - Derecha (Sur, world z≈18.2) = Gabinete Independiente IP65 Nodo 1 (flecha roja derecha)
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

  // Under rotation={[0, Math.PI, 0]}, local +Z = World NORTH (Cava Petit!), local -Z = World SOUTH (Red Arrow Gabinete!)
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
      // Place Fase 1 6 panels directly over North end (Cava Petit -> center)
      const startZ = rows === 1 ? 5.6 : 6.2;
      for (let c = 0; c < rowCount; c++) {
        const z = startZ - c * (panelW + gapZ);
        const x = rows === 1 ? 0.15 : (r - 0.5) * (panelH + gapX);
        arr.push({ key: idx++, x, z });
      }
    }
    return arr;
  }, [panelCount]);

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
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[8.5, 9.15, 48]} />
        <meshBasicMaterial
          color={isSelected ? "#f4b83a" : "#22c55e"}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Concrete apron slab (16.69 m real shed footprint along eastern park wall) */}
      <mesh position={[0.25, 0.16, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.32, 14.8]} />
        <meshStandardMaterial color="#b5afa4" roughness={0.92} />
      </mesh>

      {/* Blue steel structural columns on concrete pedestals */}
      {[-6.5, -3.2, 0.1, 3.4, 6.5].map((pz, i) => (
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
        <boxGeometry args={[0.16, 0.18, 13.4]} />
        <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
      </mesh>
      {[-6.5, -2.0, 2.2, 6.5].map((pz, i) => (
        <mesh key={`rpost-${i}`} position={[-1.98, 1.78, pz]} castShadow>
          <boxGeometry args={[0.14, 2.95, 0.14]} />
          <meshStandardMaterial color="#124e96" roughness={0.45} metalness={0.55} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* RED ACEROLIT ROOF + COPLANAR PARALLEL MOUNT (12–15 cm, NO WEDGE)  */}
      {/* ================================================================= */}
      <group position={[0.1, 3.68, 0]} rotation={[0, 0, -0.14]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.1, 0.14, 15.0]} />
          <meshStandardMaterial map={redRoofTex} color="#d63232" roughness={0.54} metalness={0.18} />
        </mesh>

        {/* Coplanar Marine Anodized Aluminum Rails + Bird Mesh + 6 × 620 Wp (2S × 3P) */}
        <group position={[0, 0.17, 0]}>
          {[-0.62, 0.92].map((rx, i) => (
            <mesh key={`rail-n1-${i}`} position={[rx, -0.04, panelCount > 6 ? 0 : 2.9]} castShadow>
              <boxGeometry args={[0.07, 0.06, panelCount > 6 ? 13.4 : 6.6]} />
              <meshStandardMaterial color="#dce4ec" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}

          {/* Perimeter Metallic Bird Mesh (Malla Antipájaros con clips AISI 316) */}
          <mesh position={[0.15, -0.05, panelCount > 6 ? 0 : 2.9]}>
            <boxGeometry args={[panelCount > 12 ? 4.4 : 2.16, 0.11, panelCount > 6 ? 13.0 : 6.55]} />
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

          {/* DC String Trunk Cables (+ Red / - Black 6 mm²) routed south to Standalone Gabinete IP65 */}
          <mesh position={[-0.78, -0.02, 0.2]}>
            <boxGeometry args={[0.03, 0.03, 12.2]} />
            <meshStandardMaterial
              color="#dc2626"
              emissive={activeProcessStep === 1 ? "#ef4444" : "#000000"}
              emissiveIntensity={activeProcessStep === 1 ? 0.8 : 0}
            />
          </mesh>
          <mesh position={[-0.86, -0.02, 0.2]}>
            <boxGeometry args={[0.03, 0.03, 12.2]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
        </group>
      </group>

      {/* Blue Corner Pedestal on Far North Left of Galpón */}
      <group position={[1.95, 0.72, 7.0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 1.15, 0.62]} />
          <meshStandardMaterial color="#1860b8" roughness={0.55} />
        </mesh>
      </group>

      {/* Real Refrigeration Condenser Units behind Cavas (East side) */}
      {[5.2, 2.2, -1.2].map((cz, ci) => (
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
      {/* CAVA «PETTITE» — EXTREMO NORTE (CUADRO VERDE DERECHO DEL MAPA!)   */}
      {/* ================================================================= */}
      <group position={[-0.35, 1.48, 5.2]}>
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
        {/* Real Cava Petit Control Panel mounted on south side wall */}
        <group position={[0.45, 0.22, -1.16]}>
          <mesh castShadow>
            <boxGeometry args={[0.46, 0.46, 0.16]} />
            <meshStandardMaterial color="#dfe4ea" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, -0.086]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshStandardMaterial map={petitCtrlTex} roughness={0.45} />
          </mesh>
        </group>
        {/* Kit Soft Starter Monofásico 220 V (-40% LRA) */}
        <group position={[1.38, 0.25, -0.88]}>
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

      {/* Cava Cuarto N.º 2 «Sammy» (25 A — Plan B) */}
      <group position={[-0.35, 1.56, 2.2]}>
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
      <group position={[0.1, 0.56, 0.6]}>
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
      <group position={[-0.3, 1.62, -1.2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.85, 2.6, 2.4]} />
          <meshStandardMaterial map={stoneTex} roughness={0.86} />
        </mesh>
        <mesh position={[1.435, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.36, 2.56]} />
          <meshStandardMaterial map={cava3FrontTex} roughness={0.82} />
        </mesh>
      </group>

      {/* Yellow Protected Feed Conduit running from South Gabinete IP65 -> North Cava «Petit» */}
      <mesh position={[1.98, 0.38, -0.3]} castShadow>
        <boxGeometry args={[0.1, 0.1, 11.4]} />
        <meshStandardMaterial color="#facc15" roughness={0.4} metalness={0.22} />
      </mesh>
      {[5.2, 2.2, -1.2].map((jz, i) => (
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
      <ConduitFlowPulse startZ={-5.8} endZ={5.2} color={flowColor} offset={0} />
      <ConduitFlowPulse startZ={-5.8} endZ={5.2} color={flowColor} offset={0.33} />
      <ConduitFlowPulse startZ={-5.8} endZ={5.2} color={flowColor} offset={0.66} />

      {/* ================================================================= */}
      {/* GABINETE INDEPENDIENTE IP65 — EXTREMO SUR (FLECHA ROJA DERECHA!)  */}
      {/* World Pos ≈ [41.8, 0, 18.7], frente mirando al Oeste (-X)         */}
      {/* ================================================================= */}
      <group position={[1.4, 0.0, -6.5]}>
        {/* Standalone Concrete Pad + 30 cm Anti-Washdown AISI 316 Base */}
        <mesh position={[-0.25, 0.12, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.5, 0.24, 3.6]} />
          <meshStandardMaterial color="#b5afa4" roughness={0.92} />
        </mesh>
        <mesh position={[-0.65, 0.36, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.5, 0.3, 2.8]} />
          <meshStandardMaterial color="#64748b" metalness={0.76} roughness={0.34} />
        </mesh>

        {/* Protective Marine Sloped Canopy Roof */}
        <mesh position={[-0.2, 3.38, 0]} rotation={[0, 0, -0.08]} castShadow receiveShadow>
          <boxGeometry args={[2.45, 0.1, 3.65]} />
          <meshStandardMaterial color="#183454" metalness={0.45} roughness={0.45} />
        </mesh>

        {/* Enclosed IP65 / NEMA 4X Housing */}
        <mesh position={[-1.42, 1.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 2.8, 3.04]} />
          <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[-0.08, 1.72, -1.48]} castShadow receiveShadow>
          <boxGeometry args={[2.76, 2.8, 0.1]} />
          <meshStandardMaterial color="#e8bc28" roughness={0.75} />
        </mesh>
        <mesh position={[-0.2, 1.1, -1.55]}>
          <boxGeometry args={[0.62, 0.48, 0.04]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[-0.08, 1.72, 1.48]} castShadow receiveShadow>
          <boxGeometry args={[2.76, 2.8, 0.1]} />
          <meshStandardMaterial color="#c6cfd8" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[-0.2, 2.25, 1.55]}>
          <boxGeometry args={[0.62, 0.48, 0.04]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[-0.06, 3.12, 0]} castShadow>
          <boxGeometry args={[2.86, 0.12, 3.14]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.62} roughness={0.32} />
        </mesh>

        {/* Front Header Lintel + Sign */}
        <mesh position={[1.28, 2.82, 0]} castShadow>
          <boxGeometry args={[0.12, 0.56, 3.0]} />
          <meshStandardMaterial color="#b9c4cf" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[1.36, 2.82, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.65, 0.42]} />
          <meshStandardMaterial map={techSignTex} roughness={0.4} />
        </mesh>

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
        <mesh position={[-1.95, 3.45, 0.92]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 1.65, 8]} />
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

        {/* Full 3D Electrical Process Rig inside Standalone IP65 Cabinet Nodo 1 */}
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

      {/* Interactive 3D Pin Labels: Cava Petit (Green North) & Gabinete IP65 (Red Arrow South) */}
      {showLabels && (
        <>
          <Html position={[0.2, 5.8, 5.2]} center distanceFactor={55} zIndexRange={[10, 0]}>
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
                <small>{panelCount}×620 Wp (2S×3P) · 220V/13A</small>
              </span>
            </button>
          </Html>
          <Html position={[1.4, 4.4, -6.5]} center distanceFactor={55} zIndexRange={[10, 0]}>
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
                <strong>Gabinete IP65 · Nodo 1</strong>
                <small>{batteryCount} bat. 48V · MPPT · SPI</small>
              </span>
            </button>
          </Html>
        </>
      )}
    </group>
  );
}
