import { useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import {
  createCorrugatedRoofTexture,
  createPaverTexture,
  createPoolTileTexture,
  createSignTexture,
  createStuccoWallTexture,
  createWaterCausticTexture,
} from "./proceduralTextures";

function PalmTree({ position, scale = 1, seed = 0 }) {
  const crownRef = useRef();
  const fronds = 9;
  const leanX = Math.sin(seed * 1.7) * 0.25;
  const leanZ = Math.cos(seed * 1.3) * 0.25;

  useFrame((state) => {
    if (crownRef.current) {
      crownRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.15 + seed * 2.3) * 0.045;
      crownRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.9 + seed) * 0.03;
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Segmented curved coastal palm trunk */}
      {[0, 1, 2, 3].map((seg) => {
        const y = 0.55 + seg * 1.02;
        const rTop = 0.26 - seg * 0.032;
        const rBot = 0.29 - seg * 0.03;
        return (
          <mesh
            key={seg}
            position={[leanX * seg * 0.28, y, leanZ * seg * 0.28]}
            rotation={[leanZ * 0.08, 0, -leanX * 0.08]}
            castShadow
          >
            <cylinderGeometry args={[rTop, rBot, 1.08, 8]} />
            <meshStandardMaterial color={seg % 2 === 0 ? "#856c52" : "#775f47"} roughness={0.92} />
          </mesh>
        );
      })}

      {/* Arched multi-segment coconut palm fronds */}
      <group ref={crownRef} position={[leanX * 0.9, 4.2, leanZ * 0.9]}>
        {/* Coconuts cluster */}
        {[0, 2.1, 4.2].map((a, i) => (
          <mesh key={`coco-${i}`} position={[Math.cos(a) * 0.24, -0.18, Math.sin(a) * 0.24]} castShadow>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshStandardMaterial color="#5c4228" roughness={0.85} />
          </mesh>
        ))}

        {Array.from({ length: fronds }).map((_, idx) => {
          const angle = (idx / fronds) * Math.PI * 2 + seed;
          const lift = idx % 2 === 0 ? 0.28 : 0.08;
          return (
            <group key={idx} rotation={[0, angle, 0]}>
              {/* Inner frond arch */}
              <mesh position={[0.68, 0.2 + lift, 0]} rotation={[0, 0, 0.26 + lift * 0.5]} castShadow>
                <boxGeometry args={[1.35, 0.05, 0.34]} />
                <meshStandardMaterial color="#2f6e3e" roughness={0.74} />
              </mesh>
              {/* Mid drooping frond blade */}
              <mesh position={[1.75, 0.14 + lift * 0.6, 0]} rotation={[0, 0, -0.28]} castShadow>
                <boxGeometry args={[1.25, 0.045, 0.44]} />
                <meshStandardMaterial color={idx % 2 === 0 ? "#3c8349" : "#2d6a3c"} roughness={0.74} />
              </mesh>
              {/* Outer frond tip */}
              <mesh position={[2.62, -0.34 + lift * 0.3, 0]} rotation={[0, 0, -0.68]} castShadow>
                <boxGeometry args={[0.92, 0.035, 0.26]} />
                <meshStandardMaterial color="#4a9354" roughness={0.76} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function TropicalTree({ position, radius = 1.9, height = 2.8, hasFlowers = false }) {
  return (
    <group position={position}>
      {/* Natural forked trunk */}
      <mesh position={[0, height * 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.32, height * 0.78, 8]} />
        <meshStandardMaterial color="#604b39" roughness={0.94} />
      </mesh>
      {/* Multi-lobe organic foliage canopy */}
      <mesh position={[0, height * 0.92, 0]} castShadow receiveShadow>
        <sphereGeometry args={[radius * 0.85, 14, 12]} />
        <meshStandardMaterial color="#2c5e3c" roughness={0.85} />
      </mesh>
      <mesh position={[radius * 0.52, height * 0.82, radius * 0.28]} castShadow>
        <sphereGeometry args={[radius * 0.62, 12, 10]} />
        <meshStandardMaterial color="#387347" roughness={0.85} />
      </mesh>
      <mesh position={[-radius * 0.48, height * 0.78, -radius * 0.32]} castShadow>
        <sphereGeometry args={[radius * 0.58, 12, 10]} />
        <meshStandardMaterial color="#255133" roughness={0.88} />
      </mesh>
      <mesh position={[0.1, height * 1.12, -0.2]} castShadow>
        <sphereGeometry args={[radius * 0.52, 12, 10]} />
        <meshStandardMaterial color="#438351" roughness={0.84} />
      </mesh>
      {/* Occasional Margarita bougainvillea accents */}
      {hasFlowers && (
        <mesh position={[radius * 0.6, height * 0.55, radius * 0.55]} castShadow>
          <sphereGeometry args={[0.52, 10, 8]} />
          <meshStandardMaterial color="#c92a76" roughness={0.75} />
        </mesh>
      )}
    </group>
  );
}

function ParkLamp({ position, isNight }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.45, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.085, 2.9, 8]} />
        <meshStandardMaterial color="#263445" metalness={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.95, 0]}>
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshStandardMaterial
          color={isNight ? "#fff5d1" : "#dbe4ee"}
          emissive="#ffcf75"
          emissiveIntensity={isNight ? 2.4 : 0.05}
        />
      </mesh>
      {isNight && <pointLight position={[0, 2.85, 0]} color="#ffd48a" intensity={11} distance={14} decay={2} />}
    </group>
  );
}

function TensileShadeSail({ position, rotation = [0, 0, 0], size = [7, 5.5], height = 3.6, color = "#1f4da8" }) {
  const [w, d] = size;
  return (
    <group position={position} rotation={rotation}>
      {/* Four angled steel support masts */}
      {[
        [-w / 2, -d / 2, 0.14],
        [w / 2, -d / 2, -0.14],
        [-w / 2, d / 2, 0.12],
        [w / 2, d / 2, -0.12],
      ].map(([mx, mz, tilt], i) => (
        <mesh key={i} position={[mx, height / 2, mz]} rotation={[0, 0, tilt]} castShadow>
          <cylinderGeometry args={[0.07, 0.09, height + 0.3, 8]} />
          <meshStandardMaterial color="#d2dbe4" metalness={0.82} roughness={0.28} />
        </mesh>
      ))}
      {/* Tensioned marine fabric canopy (dual pitched hyperbolic look) */}
      <mesh position={[0, height + 0.15, 0]} rotation={[0.06, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 1.04, 0.08, d * 1.04]} />
        <meshStandardMaterial color={color} roughness={0.58} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, height + 0.42, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[Math.min(w, d) * 0.56, 0.72, 4]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
    </group>
  );
}

function ArchitecturalPavilion({
  position,
  rotation = [0, 0, 0],
  width,
  depth,
  wallHeight = 3.2,
  roofHeight = 2.0,
  roofTex,
  stuccoTex,
  isNight,
}) {
  const roofRadius = Math.hypot(width + 1.1, depth + 1.1) * 0.52;
  const winCount = Math.max(2, Math.floor(width / 3.4));
  const winOffsets = Array.from({ length: winCount }, (_, i) => -width / 2 + ((i + 1) * width) / (winCount + 1));

  return (
    <group position={position} rotation={rotation}>
      {/* Stone base plinth */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.9, 0.44, depth + 0.9]} />
        <meshStandardMaterial color="#b4aa9a" roughness={0.9} />
      </mesh>

      {/* Main coastal stucco walls */}
      <mesh position={[0, 0.44 + wallHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, wallHeight, depth]} />
        <meshStandardMaterial map={stuccoTex} color="#f1e8d9" roughness={0.84} />
      </mesh>

      {/* Terracotta fascia eaves border */}
      <mesh position={[0, 0.44 + wallHeight, 0]} castShadow>
        <boxGeometry args={[width + 1.1, 0.2, depth + 1.1]} />
        <meshStandardMaterial color="#8f3c1e" roughness={0.62} />
      </mesh>

      {/* Recessed windows on front & back facades */}
      {winOffsets.map((wx, i) => (
        <group key={`win-${i}`}>
          {[depth / 2 + 0.02, -depth / 2 - 0.02].map((wz, side) => (
            <group key={side} position={[wx, 0.44 + wallHeight * 0.56, wz]}>
              <mesh>
                <boxGeometry args={[1.45, 1.15, 0.08]} />
                <meshStandardMaterial color="#ffffff" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0, side === 0 ? 0.03 : -0.03]}>
                <boxGeometry args={[1.25, 0.96, 0.05]} />
                <meshStandardMaterial
                  color={isNight ? "#ffd98c" : "#223b54"}
                  emissive="#ffbe55"
                  emissiveIntensity={isNight ? 0.85 : 0.05}
                  roughness={0.18}
                  metalness={0.4}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Wooden veranda columns along front facade */}
      {[-width * 0.42, -width * 0.14, width * 0.14, width * 0.42].map((cx, i) => (
        <mesh key={`col-${i}`} position={[cx, 0.44 + wallHeight / 2, depth / 2 + 0.36]} castShadow>
          <cylinderGeometry args={[0.1, 0.11, wallHeight, 8]} />
          <meshStandardMaterial color="#6e4b30" roughness={0.82} />
        </mesh>
      ))}

      {/* Corrugated hipped terracotta roof with overhang */}
      <mesh
        position={[0, 0.52 + wallHeight + roofHeight / 2, 0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[(width + 1.25) / (roofRadius * 1.42), 1, (depth + 1.25) / (roofRadius * 1.42)]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[roofRadius, roofHeight, 4]} />
        <meshStandardMaterial map={roofTex} color="#d66639" roughness={0.56} metalness={0.12} />
      </mesh>
    </group>
  );
}

function SwimmingDolphin({ center, radius, speed = 0.55, phase = 0 }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime * speed + phase;
    const x = center[0] + Math.cos(t) * radius;
    const z = center[2] + Math.sin(t) * radius;
    const breach = Math.max(0, Math.sin(t * 2.5)) * 0.42;
    ref.current.position.set(x, center[1] + breach, z);
    ref.current.rotation.y = -t;
    ref.current.rotation.x = Math.cos(t * 2.5) * 0.28;
  });

  return (
    <group ref={ref}>
      <mesh scale={[0.24, 0.22, 0.85]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#6a8194" roughness={0.25} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.24, 0.05]} rotation={[-0.35, 0, 0]}>
        <coneGeometry args={[0.12, 0.3, 4]} />
        <meshStandardMaterial color="#586e80" roughness={0.3} />
      </mesh>
    </group>
  );
}

export default function WaterlandPark({ satelliteBlend = 0.22, isNight = false }) {
  const satTexture = useLoader(THREE.TextureLoader, "/textures/waterland-satellite.jpg");
  const waterTex = useMemo(() => createWaterCausticTexture(), []);
  const roofTex = useMemo(() => createCorrugatedRoofTexture("#d26438", "#973e1f"), []);
  const paverTex = useMemo(() => createPaverTexture(), []);
  const stuccoTex = useMemo(() => createStuccoWallTexture("#efe6d6"), []);
  const lightTileTex = useMemo(() => createPoolTileTexture("#1ca9bf", "#0d7c8f"), []);
  const deepTileTex = useMemo(() => createPoolTileTexture("#106d70", "#0a4b4e"), []);
  const entrySignTex = useMemo(
    () => createSignTexture("WATERLAND", "MUNDO MARINO · MARGARITA", "#0d2238", "#ffffff", "#2dd4bf"),
    []
  );

  const upperWaterRef = useRef();
  const mainWaterRef = useRef();
  const lagoonWaterRef = useRef();

  useMemo(() => {
    satTexture.colorSpace = THREE.SRGBColorSpace;
    satTexture.anisotropy = 16;
  }, [satTexture]);

  useFrame((_, delta) => {
    waterTex.offset.x += delta * 0.032;
    waterTex.offset.y += delta * 0.018;
    if (upperWaterRef.current) {
      upperWaterRef.current.material.emissiveIntensity = isNight ? 0.38 : 0.08;
    }
    if (mainWaterRef.current) {
      mainWaterRef.current.material.emissiveIntensity = isNight ? 0.28 : 0.06;
    }
    if (lagoonWaterRef.current) {
      lagoonWaterRef.current.material.emissiveIntensity = isNight ? 0.24 : 0.05;
    }
  });

  const palms = useMemo(
    () => [
      [-12, 0, -24, 1.15, 0.4],
      [-15, 0, -19, 1.0, 1.2],
      [-8, 0, -12, 1.1, 2.1],
      [-10, 0, -6, 0.95, 3.0],
      [-37, 0, -22, 1.1, 0.7],
      [-43, 0, 15, 1.2, 1.8],
      [-38, 0, 26, 1.15, 2.5],
      [-12, 0, 14, 1.0, 4.1],
      [15, 0, -30, 1.1, 5.2],
      [34, 0, -26, 1.05, 0.9],
      [-28, 0, -22, 1.0, 3.7],
      [44, 0, -22, 1.1, 1.5],
      [44, 0, -8, 1.05, 2.7],
      [44, 0, 26, 1.15, 4.4],
      [62, 0, -26, 1.25, 0.8],
      [63, 0, -6, 1.2, 2.2],
      [62, 0, 16, 1.3, 3.9],
      [63, 0, 34, 1.15, 5.1],
    ],
    []
  );

  const shadeTrees = useMemo(
    () => [
      [-31, 0, -22, 2.3, 3.2, true],
      [-16, 0, -14, 2.1, 2.9, false],
      [-7, 0, -14, 2.4, 3.1, true],
      [-40, 0, 23, 2.6, 3.4, false],
      [-35, 0, 33, 2.2, 3.0, true],
      [-10, 0, 34, 2.0, 2.8, false],
      [-5, 0, -28, 1.9, 2.6, true],
      [35, 0, -24, 1.8, 2.5, false],
    ],
    []
  );

  const lamps = useMemo(
    () => [
      [-11, 0, 19],
      [-11, 0, 6],
      [-12, 0, -9],
      [-4, 0, 12],
      [12, 0, -2],
      [18, 0, 26],
      [36, 0, -14],
    ],
    []
  );

  return (
    <group>
      {/* Realistic Tropical Stone-Paved Park Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[100, 80]} />
        <meshStandardMaterial map={paverTex} color={isNight ? "#5d646e" : "#e3d9c6"} roughness={0.9} />
      </mesh>

      {/* Lush Tropical Garden Planter Lawns around plazas */}
      {[
        [-11, 0.01, -15, 9, 8],
        [-38, 0.01, 22, 14, 15],
        [14, 0.01, -31, 16, 7],
        [-22, 0.01, 11, 10, 10],
      ].map(([x, y, z, w, d], i) => (
        <mesh key={`lawn-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, y, z]} receiveShadow>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color={isNight ? "#1c3323" : "#4b7a47"} roughness={0.94} />
        </mesh>
      ))}

      {/* Main Architectural Pedestrian Walkways linking Entrance -> Pools -> Punto 1 & Punto 2 */}
      <mesh rotation={[-Math.PI / 2, 0, -0.22]} position={[-12, 0.03, 10]} receiveShadow>
        <planeGeometry args={[4.4, 46]} />
        <meshStandardMaterial color="#ddd2be" roughness={0.86} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0.14]} position={[4, 0.03, -4]} receiveShadow>
        <planeGeometry args={[32, 3.8]} />
        <meshStandardMaterial color="#ddd2be" roughness={0.86} />
      </mesh>

      {/* Optional Satellite Map Alignment Overlay (slider 0% = Pure Realistic, 100% = Satellite Plan) */}
      {satelliteBlend > 0.01 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]} receiveShadow>
          <planeGeometry args={[100, 80]} />
          <meshStandardMaterial
            map={satTexture}
            transparent
            opacity={satelliteBlend}
            roughness={0.92}
            metalness={0.0}
          />
        </mesh>
      )}

      {/* Perimeter Park Coastal Masonry Wall & Waterland Mundo Marino Entrance Gateway */}
      <mesh position={[49.2, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 1.44, 78]} />
        <meshStandardMaterial map={stuccoTex} color="#e5dac8" roughness={0.86} />
      </mesh>
      <mesh position={[49.2, 1.48, 0]}>
        <boxGeometry args={[0.62, 0.12, 78.2]} />
        <meshStandardMaterial color="#b3542d" roughness={0.68} />
      </mesh>
      {/* Iconic Tropical Entrance Portal facing Parking Lot (East) */}
      <group position={[49.2, 0, -24]}>
        {[-3.6, 3.6].map((gz, i) => (
          <mesh key={i} position={[0, 2.3, gz]} castShadow>
            <boxGeometry args={[0.9, 4.6, 0.9]} />
            <meshStandardMaterial map={stuccoTex} color="#f3eadb" roughness={0.82} />
          </mesh>
        ))}
        <mesh position={[0, 4.5, 0]} castShadow>
          <boxGeometry args={[1.1, 1.35, 8.6]} />
          <meshStandardMaterial color="#0d2238" roughness={0.5} />
        </mesh>
        <mesh position={[0.58, 4.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[7.8, 1.15]} />
          <meshStandardMaterial map={entrySignTex} roughness={0.4} />
        </mesh>
      </group>

      {/* Living Marine Park Detail: Swimming Dolphins */}
      <SwimmingDolphin center={[22, 0.42, -15.2]} radius={5.2} speed={0.48} phase={0.4} />
      <SwimmingDolphin center={[8, 0.44, 13.6]} radius={5.8} speed={0.42} phase={2.1} />
      <SwimmingDolphin center={[8, 0.44, 13.6]} radius={4.4} speed={0.5} phase={4.6} />

      {/* =================================================================== */}
      {/* EAST SIDE: ARCHITECTURAL DOLPHINARIUM & MARINE POOLS COMPLEX        */}
      {/* =================================================================== */}

      {/* 1. Upper Turquoise Circular Dolphin Pool (NE) */}
      <group position={[22, 0, -15.2]}>
        {/* Wide stone coping promenade deck */}
        <mesh position={[0, 0.24, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[11.4, 11.8, 0.48, 56]} />
          <meshStandardMaterial color="#e0d7c7" roughness={0.82} />
        </mesh>
        {/* Tiled underwater pool basin */}
        <mesh position={[0, 0.34, 0]} receiveShadow>
          <cylinderGeometry args={[10.1, 9.8, 0.3, 56]} />
          <meshStandardMaterial map={lightTileTex} roughness={0.5} />
        </mesh>
        {/* Translucent shimmering Caribbean pool water */}
        <mesh ref={upperWaterRef} position={[0, 0.48, 0]}>
          <cylinderGeometry args={[10.05, 10.05, 0.08, 56]} />
          <meshPhysicalMaterial
            map={waterTex}
            color="#2dd2e6"
            emissive="#0d6e80"
            emissiveIntensity={0.08}
            transparent
            opacity={0.78}
            roughness={0.1}
            metalness={0.06}
            clearcoat={1}
            clearcoatRoughness={0.08}
          />
        </mesh>
        {/* Timber observation pier with posts */}
        <mesh position={[1.4, 0.68, -2.5]} rotation={[0, -0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 0.18, 8.6]} />
          <meshStandardMaterial color="#9c7c58" roughness={0.82} />
        </mesh>
        {/* Trainer shade gazebo on pier */}
        <group position={[2.0, 0.78, 0.2]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 1.4, 1.0, Math.sin(a) * 1.4]} castShadow>
                <cylinderGeometry args={[0.06, 0.07, 2.0, 6]} />
                <meshStandardMaterial color="#6e4b30" roughness={0.85} />
              </mesh>
            );
          })}
          <mesh position={[0, 2.35, 0]} castShadow>
            <coneGeometry args={[2.1, 0.95, 6]} />
            <meshStandardMaterial map={roofTex} color="#cf6236" roughness={0.62} />
          </mesh>
        </group>
        {/* Tensioned Blue Tensile Shade Sails on south rim */}
        <TensileShadeSail position={[-3.4, 0.45, 7.6]} rotation={[0, 0.35, 0]} size={[6.2, 4.4]} height={3.2} />
        <TensileShadeSail position={[3.6, 0.45, 7.2]} rotation={[0, -0.4, 0]} size={[5.4, 4.0]} height={3.0} color="#1b4294" />
      </group>

      {/* 2. Main Lower Circular Dolphin Show Pool + Stepped Amphitheater */}
      <group position={[8, 0, 13.6]}>
        <mesh position={[0, 0.26, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[11.3, 11.7, 0.52, 56]} />
          <meshStandardMaterial color="#dcd3c3" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.36, 0]} receiveShadow>
          <cylinderGeometry args={[10.0, 9.7, 0.32, 56]} />
          <meshStandardMaterial map={deepTileTex} roughness={0.5} />
        </mesh>
        <mesh ref={mainWaterRef} position={[0, 0.5, 0]}>
          <cylinderGeometry args={[9.95, 9.95, 0.08, 56]} />
          <meshPhysicalMaterial
            map={waterTex}
            color="#11878c"
            emissive="#094850"
            emissiveIntensity={0.06}
            transparent
            opacity={0.8}
            roughness={0.12}
            clearcoat={0.95}
          />
        </mesh>

        {/* Stepped Semicircular Concrete Amphitheater Seating Tiers */}
        {[0, 1, 2, 3].map((tier) => (
          <mesh
            key={tier}
            position={[2.0, 0.45 + tier * 0.48, 12.2]}
            rotation={[0, -0.25, 0]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry
              args={[11.4 + tier * 0.9, 11.6 + tier * 0.9, 0.46, 32, 1, false, -0.78, 1.85]}
            />
            <meshStandardMaterial color={tier % 2 === 0 ? "#e2dad0" : "#d3cabe"} roughness={0.86} />
          </mesh>
        ))}

        {/* Tensioned Amphitheater Blue Shade Sails */}
        <TensileShadeSail position={[3.2, 2.2, 11.6]} rotation={[0, -0.22, 0]} size={[9.2, 5.6]} height={3.5} color="#1d4499" />
        <TensileShadeSail position={[-4.6, 1.9, 11.0]} rotation={[0, 0.46, 0]} size={[6.8, 4.6]} height={3.2} color="#2554b5" />
      </group>

      {/* 3. Eastern Connected Lagoon Pool + Wooden Footbridge with Railings */}
      <group position={[25.5, 0, 6.2]}>
        <mesh position={[0, 0.22, 0]} scale={[1.05, 1, 0.92]} receiveShadow>
          <cylinderGeometry args={[11.4, 11.8, 0.44, 48]} />
          <meshStandardMaterial color="#d2c8b6" roughness={0.86} />
        </mesh>
        <mesh ref={lagoonWaterRef} position={[0, 0.42, 0]} scale={[1.04, 1, 0.9]}>
          <cylinderGeometry args={[10.3, 10.3, 0.08, 48]} />
          <meshPhysicalMaterial
            map={waterTex}
            color="#19666b"
            emissive="#09383d"
            emissiveIntensity={0.05}
            transparent
            opacity={0.82}
            roughness={0.14}
            clearcoat={0.9}
          />
        </mesh>
        {/* Wooden crossing footbridge with side handrails */}
        <group position={[-1.4, 0.78, 0.4]} rotation={[0, 0.32, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.2, 21.8]} />
            <meshStandardMaterial color="#967a58" roughness={0.84} />
          </mesh>
          {[-0.82, 0.82].map((rx, ri) => (
            <mesh key={ri} position={[rx, 0.52, 0]} castShadow>
              <boxGeometry args={[0.08, 0.08, 21.6]} />
              <meshStandardMaterial color="#6e5236" roughness={0.85} />
            </mesh>
          ))}
        </group>
        {/* Connecting shaded walkway canopy */}
        <TensileShadeSail position={[-6.8, 0.5, 5.2]} rotation={[0, 0.42, 0]} size={[6.4, 4.2]} height={2.5} color="#2854b5" />
      </group>

      {/* 4. Blue Rectangular Pavilion with Twin Star Skylights */}
      <group position={[6.5, 0, -8.8]} rotation={[0, -0.26, 0]}>
        <mesh position={[0, 0.2, 0]} receiveShadow>
          <boxGeometry args={[8.4, 0.4, 12.2]} />
          <meshStandardMaterial color="#cdc4b4" roughness={0.88} />
        </mesh>
        {/* Open-air colonnade supporting blue tensioned roof */}
        {[-3.4, 3.4].map((cx) =>
          [-5.2, -1.7, 1.7, 5.2].map((cz) => (
            <mesh key={`bc-${cx}-${cz}`} position={[cx, 1.65, cz]} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 2.9, 8]} />
              <meshStandardMaterial color="#e5ecf2" roughness={0.5} metalness={0.2} />
            </mesh>
          ))
        )}
        <mesh position={[0, 3.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.6, 0.32, 12.4]} />
          <meshStandardMaterial color="#214699" roughness={0.46} />
        </mesh>
        {[-2.4, 2.4].map((sz, i) => (
          <mesh key={i} position={[0, 3.55, sz]} castShadow>
            <coneGeometry args={[1.65, 0.78, 6]} />
            <meshStandardMaterial
              color="#eef6ff"
              emissive="#c6e5ff"
              emissiveIntensity={isNight ? 0.75 : 0.12}
              roughness={0.35}
            />
          </mesh>
        ))}
      </group>

      {/* =================================================================== */}
      {/* NORTH & EAST ARCHITECTURAL PARK BUILDINGS                           */}
      {/* =================================================================== */}
      <ArchitecturalPavilion
        position={[-23.2, 0, -30.5]}
        rotation={[0, -0.52, 0]}
        width={13.5}
        depth={7.8}
        wallHeight={3.0}
        roofHeight={2.0}
        roofTex={roofTex}
        stuccoTex={stuccoTex}
        isNight={isNight}
      />

      <ArchitecturalPavilion
        position={[-3.2, 0, -24.2]}
        rotation={[0, 0.24, 0]}
        width={12.2}
        depth={10.8}
        wallHeight={3.4}
        roofHeight={2.5}
        roofTex={roofTex}
        stuccoTex={stuccoTex}
        isNight={isNight}
      />

      <ArchitecturalPavilion
        position={[34.5, 0, 1.2]}
        rotation={[0, 0.48, 0]}
        width={4.8}
        depth={12.0}
        wallHeight={2.8}
        roofHeight={1.4}
        roofTex={roofTex}
        stuccoTex={stuccoTex}
        isNight={isNight}
      />

      {/* South-East Service, Pump & Chiller Complex (Plan C target!) */}
      <ArchitecturalPavilion
        position={[30.0, 0, 27.2]}
        rotation={[0, 0.04, 0]}
        width={13.0}
        depth={12.0}
        wallHeight={3.2}
        roofHeight={2.0}
        roofTex={roofTex}
        stuccoTex={stuccoTex}
        isNight={isNight}
      />

      {/* Terracotta Pavilion beside the Octagonal Macaw Aviary (West-Center) */}
      <ArchitecturalPavilion
        position={[-20.5, 0, -4.8]}
        rotation={[0, 0.08, 0]}
        width={4.6}
        depth={11.0}
        wallHeight={2.8}
        roofHeight={1.4}
        roofTex={roofTex}
        stuccoTex={stuccoTex}
        isNight={isNight}
      />

      {/* Rectangular Filtration & Pump Tanks (SE) */}
      <group position={[38.2, 0, 25.4]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 1.44, 7.6]} />
          <meshStandardMaterial color="#8f979e" roughness={0.85} />
        </mesh>
        {[-1.7, 1.7].map((tz, i) => (
          <mesh key={i} position={[0, 1.46, tz]}>
            <boxGeometry args={[5.4, 0.06, 3.0]} />
            <meshPhysicalMaterial map={waterTex} color="#1f7b85" roughness={0.18} clearcoat={0.85} />
          </mesh>
        ))}
      </group>

      {/* =================================================================== */}
      {/* WEST-CENTER: OCTAGONAL WILDLIFE HABITAT ENCLOSURE                   */}
      {/* =================================================================== */}
      <group position={[-33.8, 0, -3.5]}>
        <mesh position={[0, 0.42, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[14.3, 14.8, 0.84, 8]} />
          <meshStandardMaterial color="#bfb5a4" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.86, 0]} receiveShadow>
          <cylinderGeometry args={[13.0, 13.0, 0.08, 8]} />
          <meshStandardMaterial map={paverTex} color="#dfd2bc" roughness={0.9} />
        </mesh>
        {/* Protective Translucent UV-Permitting Aviary Mesh Canopy (Aviario de Guacamayos — kept solar-free!) */}
        <mesh position={[0, 4.3, 0]}>
          <cylinderGeometry args={[12.8, 13.8, 5.2, 8, 2, true]} />
          <meshStandardMaterial color="#94a3b8" wireframe transparent opacity={0.28} />
        </mesh>
        {/* Colorful Macaws (Guacamayos rojo/azul/amarillo) perched in the Aviary */}
        {[
          [-5.2, 3.8, 2.8, "#e11d48"],
          [4.8, 4.1, -3.2, "#2563eb"],
          [-2.4, 4.4, -5.6, "#eab308"],
          [5.6, 3.6, 3.8, "#ef4444"],
        ].map(([mx, my, mz, mc], mi) => (
          <mesh key={`macaw-${mi}`} position={[mx, my, mz]}>
            <sphereGeometry args={[0.24, 8, 8]} />
            <meshStandardMaterial color={mc} roughness={0.5} />
          </mesh>
        ))}

        {/* Central Open-Air Octagonal Terracotta Gazebo with 8 Wooden Posts */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 3.0, 2.05, Math.sin(a) * 3.0]} castShadow>
              <cylinderGeometry args={[0.11, 0.12, 2.4, 8]} />
              <meshStandardMaterial color="#6e4b30" roughness={0.84} />
            </mesh>
          );
        })}
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.5, 2.7, 1.0, 8]} />
          <meshStandardMaterial map={stuccoTex} color="#ebe0ce" roughness={0.86} />
        </mesh>
        <mesh position={[0, 4.1, 0]} castShadow receiveShadow>
          <coneGeometry args={[4.4, 2.1, 8]} />
          <meshStandardMaterial map={roofTex} color="#cf6237" roughness={0.58} />
        </mesh>
        {/* Inner NE Habitat Pavilion */}
        <ArchitecturalPavilion
          position={[7.6, 0.65, -8.5]}
          rotation={[0, -0.68, 0]}
          width={9.4}
          depth={4.6}
          wallHeight={2.2}
          roofHeight={1.2}
          roofTex={roofTex}
          stuccoTex={stuccoTex}
          isNight={isNight}
        />
      </group>

      {/* =================================================================== */}
      {/* TROPICAL PALMS, FLOWERING TREES & WALKWAY LIGHTING                  */}
      {/* =================================================================== */}
      {palms.map(([x, y, z, s, seed], i) => (
        <PalmTree key={`palm-${i}`} position={[x, y, z]} scale={s} seed={seed} />
      ))}
      {shadeTrees.map(([x, y, z, r, h, fl], i) => (
        <TropicalTree key={`tree-${i}`} position={[x, y, z]} radius={r} height={h} hasFlowers={fl} />
      ))}
      {lamps.map((pos, i) => (
        <ParkLamp key={`lamp-${i}`} position={pos} isNight={isNight} />
      ))}

      {isNight && (
        <>
          <pointLight position={[22, 6, -15]} color="#4ad8eb" intensity={42} distance={26} decay={2} />
          <pointLight position={[8, 6, 13.6]} color="#2fb5c0" intensity={38} distance={26} decay={2} />
          <pointLight position={[-33.8, 6, -3.5]} color="#ffcf87" intensity={28} distance={24} decay={2} />
        </>
      )}
    </group>
  );
}
