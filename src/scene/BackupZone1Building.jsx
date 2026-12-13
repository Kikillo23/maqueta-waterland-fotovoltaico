import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import {
  createCorrugatedRoofTexture,
  createSignTexture,
  createSolarPanelTexture,
  createStuccoWallTexture,
  createSwingBatteryRackTexture,
  createSwingInverterTexture,
  createSwingMpptTexture,
} from "./proceduralTextures";

function EnergyPulseOrb({ points, color, speed = 0.14, offset = 0 }) {
  const ref = useRef();
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), [points]);

  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * speed + offset) % 1;
    const pos = curve.getPointAt(t);
    ref.current.position.copy(pos);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.15, 12, 12]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

function CabinetCable({ points, color = "#dc2626", radius = 0.024, pulseColor = null, speed = 0.16 }) {
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    [points]
  );
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 20, radius, 8, false), [curve, radius]);
  const orbRef = useRef();

  useFrame((state) => {
    if (!pulseColor || !orbRef.current) return;
    const t = (state.clock.elapsedTime * speed) % 1;
    orbRef.current.position.copy(curve.getPointAt(t));
  });

  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.2} />
      </mesh>
      {pulseColor && (
        <mesh ref={orbRef}>
          <sphereGeometry args={[radius * 2.0, 8, 8]} />
          <meshBasicMaterial color={pulseColor} />
        </mesh>
      )}
    </group>
  );
}

export default function BackupZone1Building({
  phase,
  isSelected,
  cabinetOpen = false,
  onSelect,
  gridOutage,
  isNight,
  showLabels,
  solarFactor,
}) {
  const roofTex = useMemo(() => createCorrugatedRoofTexture("#d96a38", "#a2431f"), []);
  const panelTex = useMemo(() => createSolarPanelTexture(), []);
  const stuccoTex = useMemo(() => createStuccoWallTexture("#f0e7d8"), []);
  const inverterTex = useMemo(() => createSwingInverterTexture("12 kW"), []);
  const mpptTex = useMemo(() => createSwingMpptTexture(), []);
  const batteryTex = useMemo(() => createSwingBatteryRackTexture(), []);
  const signTex = useMemo(
    () => createSignTexture("NODO 2 · DATOS", "TELECOM & CCTV 48V", "#e8eef5", "#0d2238", "#f4b83a"),
    []
  );
  const cabSignTex = useMemo(
    () => createSignTexture("GABINETE IP65", "NODO 2 · NEMA 4X 48V", "#f7e7b4", "#0d2238", "#eab308"),
    []
  );
  const ringRef = useRef();
  const leftDoorRef = useRef();
  const rightDoorRef = useRef();

  useEffect(() => {
    if (leftDoorRef.current) {
      gsap.to(leftDoorRef.current.rotation, {
        y: cabinetOpen ? -Math.PI * 0.68 : 0,
        duration: 1.85,
        ease: "power2.out",
      });
    }
    if (rightDoorRef.current) {
      gsap.to(rightDoorRef.current.rotation, {
        y: cabinetOpen ? Math.PI * 0.68 : 0,
        duration: 1.85,
        ease: "power2.out",
      });
    }
  }, [cabinetOpen]);

  useFrame((state) => {
    if (ringRef.current) {
      const pulse = 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 2.4);
      ringRef.current.material.opacity = isSelected ? 0.82 : 0.3 + pulse * 0.24;
    }
  });

  // Exact Swing Energy Nodo 2: 10 panels (2S×5P = 11.520 m on 23.54 m roof) in 1A, 6 in 1B, 0 in Piloto!
  const panelCount = phase.panelsNode2;
  const batteryCount = phase.batteriesNode2;
  const mpptCount = phase.mpptNode2;
  const hasSystem = panelCount > 0;
  const nodeKwp = ((panelCount * phase.panelWatt) / 1000).toFixed(2);

  // Build exact 1-row coplanar array (up to 10 panels = 11.52 m on 23.54 m Acerolit slope; 2 rows in Plan C)
  const roofPanels = useMemo(() => {
    const arr = [];
    const maxPerRow = 10;
    const rows = Math.ceil(panelCount / maxPerRow);
    const panelW = 1.134; // exact 1.134 m width!
    const panelH = 2.382; // exact 2.382 m height!
    const gapZ = 0.025; // exact 20 mm mid-clamp spacing!
    let idx = 0;

    for (let r = 0; r < rows; r++) {
      const rowCols = r === rows - 1 ? panelCount - r * maxPerRow : maxPerRow;
      const totalLen = rowCols * panelW + (rowCols - 1) * gapZ;
      for (let c = 0; c < rowCols; c++) {
        const z = -totalLen / 2 + panelW / 2 + c * (panelW + gapZ);
        const slopeOffset = rows === 1 ? 0 : (r - 0.5) * (panelH + 0.16);
        arr.push({ key: idx++, z, slopeOffset });
      }
    }
    return arr;
  }, [panelCount]);

  const flowColor = gridOutage ? "#22c55e" : solarFactor > 0.1 ? "#f4b83a" : "#38bdf8";
  const roofAngle = 0.22; // ~12.6° coplanar Acerolit pitch

  return (
    <group
      position={[-23.5, 0, 32.5]}
      rotation={[0, 0.56, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect("node2");
      }}
    >
      {/* Glowing perimeter architectural halo (White Circle — Nodo 2) */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[12.8, 13.5, 48]} />
        <meshBasicMaterial
          color={hasSystem ? (isSelected ? "#f4b83a" : "#ffffff") : "#64748b"}
          transparent
          opacity={hasSystem ? 0.55 : 0.22}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Concrete foundation pad (23.54 m class roof length) */}
      <mesh position={[0, 0.18, 0]} receiveShadow castShadow>
        <boxGeometry args={[11.6, 0.36, 24.0]} />
        <meshStandardMaterial color="#b9b5ab" roughness={0.9} />
      </mesh>

      {/* Main building walls (Edificio Principal Sur — Cuarto de Datos / Telecom) */}
      <mesh position={[0, 2.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.0, 3.4, 22.4]} />
        <meshStandardMaterial map={stuccoTex} color="#f2eadc" roughness={0.84} />
      </mesh>

      {/* Recessed Architectural Windows */}
      {[-8.0, -4.0, 0.5, 4.5, 8.2].map((wz, i) => (
        <group key={`z2-win-${i}`}>
          {[5.02, -5.02].map((wx, side) => (
            <group key={side} position={[wx, 2.25, wz]}>
              <mesh>
                <boxGeometry args={[0.08, 1.25, 1.85]} />
                <meshStandardMaterial color="#ffffff" roughness={0.5} />
              </mesh>
              <mesh position={[side === 0 ? 0.03 : -0.03, 0, 0]}>
                <boxGeometry args={[0.04, 1.05, 1.65]} />
                <meshStandardMaterial
                  color={isNight ? "#ffd98c" : "#1f3a52"}
                  emissive="#ffbe55"
                  emissiveIntensity={isNight ? 0.85 : 0.06}
                  roughness={0.16}
                  metalness={0.45}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Front Porch Columns */}
      {[-9.6, -4.8, 0.0, 4.8, 9.6].map((cz, i) => (
        <mesh key={`z2-col-${i}`} position={[5.42, 1.98, cz]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 3.25, 10]} />
          <meshStandardMaterial color="#d8cec0" roughness={0.8} />
        </mesh>
      ))}

      {/* Aire Acondicionado 24.000 BTU (2.500 W) — Green LED when active (1A), Dim/OFF in 1B (Sin A/A) */}
      <group position={[5.4, 1.12, -5.8]}>
        <mesh castShadow>
          <boxGeometry args={[0.52, 0.78, 1.05]} />
          <meshStandardMaterial color="#dce3ea" roughness={0.48} metalness={0.35} />
        </mesh>
        <mesh position={[0.27, 0, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.26, 0.26, 0.04, 16]} />
          <meshStandardMaterial color="#27323f" roughness={0.6} />
        </mesh>
        <mesh position={[0.28, 0.24, 0.34]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color={phase.ac24kActive ? "#22c55e" : "#64748b"} />
        </mesh>
      </group>

      {/* Architectural fascia band + crisp sign on SW Cuarto de Datos */}
      <mesh position={[0, 3.68, 0]} castShadow>
        <boxGeometry args={[10.8, 0.28, 23.0]} />
        <meshStandardMaterial color="#183454" roughness={0.58} />
      </mesh>
      <mesh position={[-6.95, 3.22, 4.8]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.2, 0.54]} />
        <meshStandardMaterial map={signTex} roughness={0.45} />
      </mesh>

      {/* ================================================================= */}
      {/* DOUBLE-PITCHED ACEROLIT ROOF (23,54 m) + COPLANAR 2S×5P ARRAY     */}
      {/* (Paneles sobre faldón SO directo encima del Cuarto de Datos)      */}
      {/* ================================================================= */}
      {/* East/NE-facing slope (+X) */}
      <group position={[2.78, 4.46, 0]} rotation={[0, 0, -roofAngle]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.95, 0.18, 23.54]} />
          <meshStandardMaterial map={roofTex} color="#e0703b" roughness={0.58} metalness={0.14} />
        </mesh>
      </group>

      {/* West/SW-facing slope (-X) — holds 10 panels (2S×5P = 11.520 m) directly above Cuarto de Datos & Gabinete IP65 */}
      <group position={[-2.78, 4.46, 0]} rotation={[0, 0, roofAngle]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.95, 0.18, 23.54]} />
          <meshStandardMaterial map={roofTex} color="#d66634" roughness={0.58} metalness={0.14} />
        </mesh>

        {hasSystem && (
          <group position={[0, 0.18, 1.5]}>
            {/* Anodized marine aluminum rails (>= 20 um) */}
            {[-0.65, 0.65].map((rx, i) => (
              <mesh key={`rail-n2-${i}`} position={[rx, -0.04, 0]} castShadow>
                <boxGeometry args={[0.08, 0.06, Math.min(panelCount, 10) * 1.17 + 0.4]} />
                <meshStandardMaterial color="#dce4ec" metalness={0.88} roughness={0.22} />
              </mesh>
            ))}

            {/* Perimeter Metallic Bird Mesh (Malla Antipájaros) */}
            <mesh position={[0, -0.05, 0]}>
              <boxGeometry
                args={[panelCount > 10 ? 4.95 : 2.42, 0.11, Math.min(panelCount, 10) * 1.16 + 0.2]}
              />
              <meshStandardMaterial color="#475569" wireframe opacity={0.62} transparent />
            </mesh>

            {/* Exact 620 Wp N-Type Glass-Glass Modules (10 in 1A, 6 in 1B) */}
            {roofPanels.map((p) => (
              <mesh key={p.key} position={[p.slopeOffset, 0.03, p.z]} castShadow receiveShadow>
                <boxGeometry args={[2.36, 0.05, 1.12]} />
                <meshPhysicalMaterial
                  map={panelTex}
                  roughness={0.15}
                  metalness={0.35}
                  clearcoat={0.92}
                  clearcoatRoughness={0.08}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* Roof ridge cap */}
      <mesh position={[0, 5.15, 0]} castShadow>
        <boxGeometry args={[0.42, 0.2, 23.6]} />
        <meshStandardMaterial color="#b44b24" roughness={0.55} />
      </mesh>

      {/* ================================================================= */}
      {/* SALA SERVIDORES CUTAWAY — LADO SUROESTE (CUADRO VERDE IZQUIERDO!) */}
      {/* ================================================================= */}
      <group position={[-4.8, 0.36, 3.6]} rotation={[0, Math.PI, 0]}>
        {/* 30 cm Elevated White-Tiled Floor Plinth (protección agua de baldeo) */}
        <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.6, 0.3, 6.4]} />
          <meshStandardMaterial color="#e6ecef" roughness={0.6} />
        </mesh>
        {/* Back wall: Real Waterland Telecom Interior (Turquoise lower half + White upper half!) */}
        <mesh position={[-1.2, 0.92, 0]} castShadow>
          <boxGeometry args={[0.16, 1.25, 6.2]} />
          <meshStandardMaterial color="#188db0" roughness={0.68} />
        </mesh>
        <mesh position={[-1.2, 2.24, 0]} castShadow>
          <boxGeometry args={[0.16, 1.4, 6.2]} />
          <meshStandardMaterial color="#f5f7f8" roughness={0.82} />
        </mesh>
        {/* Wall-Mounted Window A/C 24.000 BTU (Photo #19 exact match! Green when active in 1A) */}
        <group position={[-1.08, 2.48, -2.1]}>
          <mesh castShadow>
            <boxGeometry args={[0.36, 0.54, 0.82]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
          </mesh>
          <mesh position={[0.19, -0.05, 0]}>
            <boxGeometry args={[0.02, 0.3, 0.68]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
          </mesh>
          <mesh position={[0.19, 0.16, -0.26]}>
            <boxGeometry args={[0.02, 0.08, 0.14]} />
            <meshBasicMaterial color={phase.ac24kActive ? "#22c55e" : "#475569"} />
          </mesh>
        </group>

        {/* Dual CCTV 12V Power Supply Boxes (860 W — Photos #4/#12/#30) */}
        {[-1.5, -1.0].map((cz, ci) => (
          <group key={`cctv-psu-${ci}`} position={[-1.06, 1.72, cz]}>
            <mesh castShadow>
              <boxGeometry args={[0.14, 0.44, 0.38]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.35} />
            </mesh>
            <mesh position={[0.075, 0, 0.08]}>
              <boxGeometry args={[0.02, 0.34, 0.12]} />
              <meshStandardMaterial color="#16a34a" />
            </mesh>
          </group>
        ))}

        {/* 40 W Ceiling LED Tube Bar (Photos #30/#32) */}
        <mesh position={[0, 2.9, -1.2]}>
          <boxGeometry args={[0.14, 0.05, 1.8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>

        <mesh position={[0, 3.0, 0]} castShadow>
          <boxGeometry args={[2.8, 0.16, 6.6]} />
          <meshStandardMaterial color="#1e3c5e" roughness={0.5} />
        </mesh>
        <mesh position={[1.22, 1.6, 0]}>
          <boxGeometry args={[0.06, 2.55, 6.0]} />
          <meshPhysicalMaterial color="#a8d8f0" transparent opacity={0.2} roughness={0.1} metalness={0.1} />
        </mesh>

        {/* Real Open 2-Post Network Rack (Cisco Switches + Blue/Yellow Patch Cables + Tripp-Lite UPS on blocks!) */}
        <group position={[-0.35, 0.3, -1.9]}>
          {/* Rack side posts */}
          {[-0.42, 0.42].map((rz, ri) => (
            <mesh key={ri} position={[0, 1.05, rz]} castShadow>
              <boxGeometry args={[0.08, 2.1, 0.08]} />
              <meshStandardMaterial color="#111827" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
          {/* Cisco switches & patch panels with signature blue + yellow Ethernet bundles (Photos #5/#17/#38) */}
          {[1.8, 1.55, 1.3, 1.05].map((sy, si) => (
            <group key={si} position={[0, sy, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.52, 0.14, 0.84]} />
                <meshStandardMaterial color="#1f2937" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0.27, 0, -0.18]}>
                <boxGeometry args={[0.03, 0.06, 0.28]} />
                <meshBasicMaterial color="#2563eb" />
              </mesh>
              <mesh position={[0.27, 0, 0.18]}>
                <boxGeometry args={[0.03, 0.06, 0.28]} />
                <meshBasicMaterial color="#facc15" />
              </mesh>
            </group>
          ))}
          {/* Stacked Tripp-Lite Rack UPS sitting on concrete blocks (Photo #24 exact match!) */}
          <mesh position={[0, 0.08, -0.22]}>
            <boxGeometry args={[0.42, 0.16, 0.28]} />
            <meshStandardMaterial color="#b4aba0" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.08, 0.22]}>
            <boxGeometry args={[0.42, 0.16, 0.28]} />
            <meshStandardMaterial color="#b4aba0" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.32, 0]} castShadow>
            <boxGeometry args={[0.58, 0.32, 0.78]} />
            <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0.3, 0.36, 0.22]}>
            <planeGeometry args={[0.14, 0.08]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>

        {/* Server Towers & DVR Desk (Photos #8/#34/#37) */}
        <group position={[-0.35, 0.3, -0.65]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[0.72, 0.08, 0.9]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 1.18, -0.2]} castShadow>
            <boxGeometry args={[0.46, 0.56, 0.24]} />
            <meshStandardMaterial color="#18212c" metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.18, 0.22]} castShadow>
            <boxGeometry args={[0.46, 0.56, 0.24]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.4} />
          </mesh>
        </group>

        {/* ================================================================= */}
        {/* GABINETE INDEPENDIENTE IP65 / NEMA 4X — NODO 2 (EXTERIOR, +30 CM) */}
        {/* ================================================================= */}
      </group>

      {/* ================================================================= */}
      {/* GABINETE INDEPENDIENTE IP65 NODO 2 — LADO SO (FLECHA ROJA IZQ.!)  */}
      {/* ================================================================= */}
      {hasSystem && (
        <group position={[-6.8, 0.0, 0.2]} rotation={[0, Math.PI, 0]}>
          {/* Dedicated Standalone Concrete Pad + 30 cm AISI 316 Anti-Washdown Base */}
          <mesh position={[-0.2, 0.1, 0]} receiveShadow castShadow>
            <boxGeometry args={[2.1, 0.2, 3.3]} />
            <meshStandardMaterial color="#b5afa4" roughness={0.92} />
          </mesh>
          <mesh position={[-0.22, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.42, 0.28, 2.74]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.32} />
          </mesh>

          {/* Protective Marine Sloped Sun/Rain Canopy Roof above Standalone Cabinet */}
          <mesh position={[-0.18, 2.94, 0]} rotation={[0, 0, -0.08]} castShadow receiveShadow>
            <boxGeometry args={[2.05, 0.09, 3.25]} />
            <meshStandardMaterial color="#183454" metalness={0.45} roughness={0.45} />
          </mesh>
          {[-1.48, 1.48].map((pz, pi) => (
            <mesh key={`can2-${pi}`} position={[0.68, 1.48, pz]} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 2.8, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}

          {/* Enclosed IP65 / NEMA 4X Powder-Coated Cabinet Shell (Back, Sides, Top, Bottom) */}
          <group position={[0, 0.2, 0]}>
            <mesh position={[-0.86, 1.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.08, 2.28, 2.66]} />
              <meshStandardMaterial color="#cfd7df" metalness={0.55} roughness={0.38} />
            </mesh>
            <mesh position={[-0.22, 1.42, -1.3]} castShadow>
              <boxGeometry args={[1.34, 2.28, 0.08]} />
              <meshStandardMaterial color="#c6cfd8" metalness={0.55} roughness={0.38} />
            </mesh>
            <mesh position={[-0.22, 0.95, -1.35]}>
              <boxGeometry args={[0.52, 0.42, 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[-0.22, 1.42, 1.3]} castShadow>
              <boxGeometry args={[1.34, 2.28, 0.08]} />
              <meshStandardMaterial color="#c6cfd8" metalness={0.55} roughness={0.38} />
            </mesh>
            <mesh position={[-0.22, 2.02, 1.35]}>
              <boxGeometry args={[0.52, 0.42, 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[-0.2, 2.58, 0]} castShadow>
              <boxGeometry args={[1.44, 0.1, 2.74]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.62} roughness={0.32} />
            </mesh>
            <mesh position={[0.54, 2.56, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[1.55, 0.36]} />
              <meshStandardMaterial map={cabSignTex} roughness={0.4} />
            </mesh>
            <mesh position={[-0.22, 0.3, 0]}>
              <boxGeometry args={[1.34, 0.06, 2.66]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.55} roughness={0.4} />
            </mesh>

            {/* Twin Hinged Animated IP65 Doors */}
            <group ref={leftDoorRef} position={[0.45, 0.32, -1.26]}>
              <mesh position={[0, 1.1, 0.62]} castShadow>
                <boxGeometry args={[0.06, 2.18, 1.24]} />
                <meshStandardMaterial color="#d8e0e8" metalness={0.52} roughness={0.36} />
              </mesh>
              <mesh position={[0.035, 1.45, 0.62]}>
                <boxGeometry args={[0.02, 0.72, 0.78]} />
                <meshPhysicalMaterial color="#0f172a" transparent opacity={0.42} roughness={0.1} />
              </mesh>
              <mesh position={[0.05, 1.1, 1.14]}>
                <boxGeometry args={[0.04, 0.18, 0.05]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
              </mesh>
            </group>

            <group ref={rightDoorRef} position={[0.45, 0.32, 1.26]}>
              <mesh position={[0, 1.1, -0.62]} castShadow>
                <boxGeometry args={[0.06, 2.18, 1.24]} />
                <meshStandardMaterial color="#d8e0e8" metalness={0.52} roughness={0.36} />
              </mesh>
              <mesh position={[0.035, 1.45, -0.62]}>
                <boxGeometry args={[0.02, 0.72, 0.78]} />
                <meshPhysicalMaterial color="#0f172a" transparent opacity={0.42} roughness={0.1} />
              </mesh>
              <mesh position={[0.05, 1.1, -1.14]}>
                <boxGeometry args={[0.04, 0.18, 0.05]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
              </mesh>
            </group>

            {/* Rigid Metallic Conduit EMT/IMC 3/4" bridging from Roof Solar Array to Standalone IP65 Cabinet */}
            <CabinetCable
              points={[
                [-2.6, 3.85, -0.4],
                [-0.65, 3.6, -0.4],
                [-0.65, 2.55, -0.4],
              ]}
              color="#cbd5e1"
              radius={0.045}
            />

            {/* 1. Inversor Híbrido Swing Energy SPI Series 12 kW (Cat. p. 29-30) */}
            <group position={[-0.68, 1.88, -0.82]}>
              <mesh castShadow>
                <boxGeometry args={[0.28, 0.8, 0.56]} />
                <meshStandardMaterial color="#f1f4f7" roughness={0.3} metalness={0.16} />
              </mesh>
              <mesh position={[0, -0.33, 0]}>
                <boxGeometry args={[0.286, 0.145, 0.566]} />
                <meshStandardMaterial color="#1c75bc" roughness={0.34} />
              </mesh>
              <mesh position={[0.145, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[0.55, 0.79]} />
                <meshStandardMaterial map={inverterTex} roughness={0.28} />
              </mesh>
            </group>

            {/* 2. Caja Combinadora / Fusilera DC (5 pares gPV + DPS Tipo II + Seccionador 32A) */}
            <group position={[-0.72, 2.26, -0.15]}>
              <mesh castShadow>
                <boxGeometry args={[0.18, 0.36, 0.5]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.4} />
              </mesh>
              {[-0.16, -0.09, -0.02, 0.05, 0.12].map((fz, fi) => (
                <mesh key={fi} position={[0.095, 0.04, fz]}>
                  <boxGeometry args={[0.03, 0.12, 0.045]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
              ))}
              <mesh position={[0.095, 0.04, 0.2]}>
                <boxGeometry args={[0.035, 0.12, 0.06]} />
                <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.35} />
              </mesh>
            </group>

            {/* 3. Controladores Swing Energy MPPT 100 A / 150 V (Cat. p. 37) */}
            {Array.from({ length: Math.min(mpptCount, 2) }).map((_, mi) => (
              <group key={`mppt2-${mi}`} position={[-0.7, 1.78, -0.22 + mi * 0.44]}>
                <mesh castShadow>
                  <boxGeometry args={[0.2, 0.48, 0.34]} />
                  <meshStandardMaterial color="#dde2e7" roughness={0.34} metalness={0.28} />
                </mesh>
                <mesh position={[0, -0.205, 0]}>
                  <boxGeometry args={[0.206, 0.075, 0.346]} />
                  <meshStandardMaterial color="#1265a8" roughness={0.35} />
                </mesh>
                <mesh position={[0.104, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[0.33, 0.47]} />
                  <meshStandardMaterial map={mpptTex} roughness={0.28} />
                </mesh>
                <mesh position={[0.04, -0.3, 0]}>
                  <boxGeometry args={[0.1, 0.1, 0.1]} />
                  <meshStandardMaterial color="#e2e8f0" />
                </mesh>
              </group>
            ))}

            {/* 4. Barraje DC 48 V (+ Rojo / - Negro) + Breaker Caja Moldeada 250 A */}
            <group position={[-0.76, 1.32, -0.15]}>
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.04, 0.04, 1.25]} />
                <meshStandardMaterial color="#dc2626" metalness={0.78} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.05, 0]}>
                <boxGeometry args={[0.04, 0.04, 1.25]} />
                <meshStandardMaterial color="#111827" metalness={0.78} roughness={0.25} />
              </mesh>
              <mesh position={[0.05, -0.22, -0.32]}>
                <boxGeometry args={[0.16, 0.24, 0.2]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              <mesh position={[0.14, -0.22, -0.32]}>
                <boxGeometry args={[0.04, 0.07, 0.05]} />
                <meshStandardMaterial color="#ef4444" />
              </mesh>
            </group>

            {/* 5. Tablero AC IP65 + Breakers 50A/25A + DPS 275V + Bypass I-0-II 63 A */}
            <group position={[-0.7, 1.9, 0.88]}>
              <mesh castShadow>
                <boxGeometry args={[0.24, 0.72, 0.56]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.42} metalness={0.42} />
              </mesh>
              {[-0.14, -0.04, 0.06, 0.16].map((bz, bi) => (
                <mesh key={bi} position={[0.125, 0.12, bz]}>
                  <boxGeometry args={[0.04, 0.14, 0.06]} />
                  <meshStandardMaterial color={bi === 3 ? "#f97316" : "#1e293b"} />
                </mesh>
              ))}
              <mesh position={[0.13, -0.16, 0.06]}>
                <boxGeometry args={[0.04, 0.13, 0.13]} />
                <meshStandardMaterial color="#facc15" />
              </mesh>
              <mesh position={[0.155, -0.16, 0.06]}>
                <boxGeometry args={[0.03, 0.03, 0.1]} />
                <meshStandardMaterial color="#dc2626" />
              </mesh>
            </group>

            {/* 6. Rack Baterías Swing Energy LiFePO4 48 V / 200 Ah (Cat. p. 25) */}
            <group position={[-0.25, 0.34, 0.05]}>
              <mesh position={[0, 0.45, 0]} castShadow>
                <boxGeometry args={[0.82, 0.9, 1.75]} />
                <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.58} />
              </mesh>
              {Array.from({ length: Math.min(batteryCount, 4) }).map((_, bi) => (
                <group key={`bat-n2-${bi}`} position={[0.04, 0.16 + bi * 0.24, 0]}>
                  <mesh>
                    <boxGeometry args={[0.76, 0.19, 1.6]} />
                    <meshStandardMaterial color="#e5e9ee" metalness={0.32} roughness={0.36} />
                  </mesh>
                  <mesh position={[0.385, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[1.58, 0.185]} />
                    <meshStandardMaterial map={batteryTex} roughness={0.28} />
                  </mesh>
                  {[-0.74, 0.74].map((hz, hi) => (
                    <mesh key={hi} position={[0.41, 0, hz]}>
                      <boxGeometry args={[0.05, 0.1, 0.025]} />
                      <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                    </mesh>
                  ))}
                  <mesh position={[0.395, 0.04, 0.34]}>
                    <sphereGeometry args={[0.015, 8, 8]} />
                    <meshBasicMaterial color={gridOutage ? "#f59e0b" : "#22c55e"} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Internal Color-Coded 3D Cables & Short Protected Conduit Feed to Sala Servidores */}
            <CabinetCable
              points={[
                [-0.65, 2.55, -0.4],
                [-0.68, 2.42, -0.15],
                [-0.68, 2.02, -0.15],
              ]}
              color="#dc2626"
              radius={0.02}
              pulseColor={solarFactor > 0.08 ? "#facc15" : null}
            />
            <CabinetCable
              points={[
                [-0.25, 0.9, -0.45],
                [-0.7, 1.1, -0.45],
                [-0.7, 1.36, -0.45],
                [-0.68, 1.5, -0.82],
              ]}
              color="#dc2626"
              radius={0.03}
              pulseColor={gridOutage ? "#22c55e" : "#38bdf8"}
            />
            <CabinetCable
              points={[
                [-0.25, 0.82, -0.35],
                [-0.66, 1.26, -0.35],
                [-0.68, 1.48, -0.74],
              ]}
              color="#111827"
              radius={0.03}
            />
            {/* Protected Yellow Conduit Feed from Standalone IP65 Cabinet -> Adjacent Sala Servidores */}
            <CabinetCable
              points={[
                [-0.66, 1.52, -0.8],
                [-0.66, 1.48, 0.88],
                [-0.66, 0.42, -1.2],
                [-1.4, 0.42, -3.0],
                [-2.2, 1.25, -3.4],
              ]}
              color="#facc15"
              radius={0.03}
              pulseColor={gridOutage ? "#4ade80" : "#fde047"}
            />

            {/* Copperweld Grounding Rods (#6 AWG bare copper outside plinth) */}
            <CabinetCable
              points={[
                [-0.7, 1.28, 1.18],
                [0.65, 0.55, 1.45],
                [0.88, -0.1, 1.45],
              ]}
              color="#d97706"
              radius={0.016}
            />
            <group position={[0.88, -0.2, 1.2]}>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.035, 0.035, 0.34, 8]} />
                <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.14, 0.55]}>
                <cylinderGeometry args={[0.035, 0.035, 0.34, 8]} />
                <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.28} />
              </mesh>
            </group>

            <pointLight
              position={[0.2, 2.35, 0]}
              color={gridOutage ? "#bbf7d0" : "#fff7d6"}
              intensity={cabinetOpen || isNight ? 16 : 3}
              distance={7}
              decay={2}
            />
          </group>
        </group>
      )}

      {/* Keep interior light aligned with SW Sala Servidores */}
      <group position={[-4.8, 0.36, 3.6]} rotation={[0, Math.PI, 0]}>

        <pointLight
          position={[0.2, 2.7, 0]}
          color={gridOutage ? "#a7f3d0" : "#fef3c7"}
          intensity={isNight || isSelected ? 14 : 4}
          distance={7}
          decay={2}
        />
      </group>

      {/* Local Solar DC -> Standalone IP65 Cabinet Pulses (SW side) */}
      {hasSystem && (
        <>
          <EnergyPulseOrb
            points={[
              [-3.6, 4.65, 0.2],
              [-6.2, 3.8, 0.2],
              [-7.2, 2.5, 0.2],
            ]}
            color={flowColor}
            speed={0.16}
            offset={0}
          />
          <EnergyPulseOrb
            points={[
              [-3.6, 4.65, 0.2],
              [-6.2, 3.8, 0.2],
              [-7.2, 2.5, 0.2],
            ]}
            color={flowColor}
            speed={0.16}
            offset={0.5}
          />
        </>
      )}

      {/* Interactive 3D Pin Labels: Cuarto de Datos (Green SW) & Gabinete IP65 Nodo 2 (Red Arrow SW) */}
      {showLabels && (
        <>
          <Html position={[-3.2, 6.8, 3.6]} center distanceFactor={55} zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect("node2");
              }}
              className={`map-pin ${isSelected ? "map-pin--active" : ""}`}
            >
              <span className="map-pin__dot" style={{ background: "#22c55e", boxShadow: "0 0 8px #22c55e" }} />
              <span className="map-pin__text">
                <strong>Cuarto de Datos · Telecom</strong>
                <small>{phase.ac24kActive ? "110 V / 220 V (con A/A)" : "110 V (sin A/A)"}</small>
              </span>
            </button>
          </Html>
          {hasSystem && (
            <Html position={[-6.8, 4.4, 0.2]} center distanceFactor={55} zIndexRange={[10, 0]}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect("node2");
                }}
                className="map-pin"
              >
                <span className="map-pin__dot" style={{ background: "#ef4444", boxShadow: "0 0 8px #ef4444" }} />
                <span className="map-pin__text">
                  <strong>Gabinete Nodo 2</strong>
                  <small>48 V DC · {batteryCount} bat. · SPI 12 kW</small>
                </span>
              </button>
            </Html>
          )}
        </>
      )}
    </group>
  );
}
