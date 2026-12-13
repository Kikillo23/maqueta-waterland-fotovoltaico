import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Stars } from "@react-three/drei";
import * as THREE from "three";

const OCEAN_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.08 + uTime * 0.85) * cos(pos.y * 0.06 + uTime * 0.65) * 0.35;
    float w2 = sin(pos.x * 0.21 - uTime * 1.1 + pos.y * 0.14) * 0.14;
    float w3 = cos(pos.y * 0.32 + uTime * 1.4) * 0.07;
    pos.z += w1 + w2 + w3;
    vElevation = w1 + w2 + w3;
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const OCEAN_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uNight;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPos;

  void main() {
    // Distance from shoreline (x = 76 is sandy coast east of Waterland)
    float shoreDist = clamp((vWorldPos.x - 74.0) / 140.0, 0.0, 1.0);

    vec3 shallowDay = vec3(0.09, 0.64, 0.72);
    vec3 deepDay    = vec3(0.03, 0.23, 0.44);
    vec3 shallowNight = vec3(0.03, 0.12, 0.19);
    vec3 deepNight    = vec3(0.01, 0.05, 0.11);

    vec3 shallow = mix(shallowDay, shallowNight, uNight);
    vec3 deep    = mix(deepDay, deepNight, uNight);
    vec3 baseCol = mix(shallow, deep, smoothstep(0.0, 0.85, shoreDist));

    // Gentle foam bands along Caribbean shore & wave crests
    float foamWave = sin(vWorldPos.x * 0.45 - uTime * 1.8 + sin(vWorldPos.z * 0.09) * 2.0);
    float shoreFoam = smoothstep(0.11, 0.0, shoreDist) * smoothstep(0.15, 0.85, foamWave * 0.5 + 0.5);
    float crestFoam = smoothstep(0.32, 0.52, vElevation) * 0.28;

    // Specular sun shimmer across waves
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 approxNorm = normalize(vec3(
      sin(vWorldPos.x * 0.16 + uTime) * 0.12,
      1.0,
      cos(vWorldPos.z * 0.18 + uTime * 0.8) * 0.12
    ));
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float spec = pow(max(dot(approxNorm, halfVec), 0.0), 48.0) * (1.0 - uNight * 0.75);
    float fresnel = pow(1.0 - max(dot(viewDir, approxNorm), 0.0), 3.0);

    vec3 skyTint = mix(vec3(0.68, 0.86, 0.98), vec3(0.08, 0.15, 0.28), uNight);
    vec3 col = mix(baseCol, skyTint, fresnel * 0.42);
    col += vec3(1.0, 0.94, 0.78) * spec * 0.85;
    col = mix(col, mix(vec3(0.92, 0.97, 0.99), vec3(0.35, 0.46, 0.56), uNight), clamp(shoreFoam * 0.75 + crestFoam, 0.0, 0.85));

    // Smooth atmospheric horizon fade
    float dist = length(vWorldPos.xz);
    float fogFactor = smoothstep(180.0, 420.0, dist);
    vec3 horizonCol = mix(vec3(0.69, 0.85, 0.95), vec3(0.04, 0.08, 0.15), uNight);
    col = mix(col, horizonCol, fogFactor);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function MargaritaHills({ isNight }) {
  // Sculpted 360° mountain silhouette around West/North/South-West (Cerro El Copey & Guayamurí feel)
  const hillsGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(235, 290, 48, 96, 8, true, Math.PI * 0.62, Math.PI * 1.48);
    const pos = geo.attributes.position;
    const colors = [];
    const lowCol = new THREE.Color("#9c896a");
    const midCol = new THREE.Color("#486b49");
    const highCol = new THREE.Color("#2f503a");

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const normY = (y + 24) / 48; // 0 at base, 1 at top ridge

      const ridge =
        Math.sin(angle * 4.0 + 0.5) * 14.0 +
        Math.cos(angle * 7.0 - 1.2) * 8.5 +
        Math.sin(angle * 13.0) * 3.8;

      const finalY = normY <= 0.02 ? -2.0 : Math.max(0, normY * (32.0 + ridge));
      const radialJitter = 1 + Math.sin(angle * 9.0) * 0.06 * normY;
      pos.setXYZ(i, x * radialJitter, finalY - 1.5, z * radialJitter);

      const c = lowCol.clone();
      if (normY > 0.25) c.lerp(midCol, Math.min(1, (normY - 0.25) * 1.6));
      if (normY > 0.65) c.lerp(highCol, Math.min(1, (normY - 0.65) * 2.2));
      colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={hillsGeo} receiveShadow>
      <meshStandardMaterial
        vertexColors
        roughness={0.94}
        metalness={0.0}
        color={isNight ? "#2a3c55" : "#ffffff"}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function CoastalClouds({ isNight, sunHour }) {
  const groupRef = useRef();
  const cloudConfigs = useMemo(
    () => [
      { pos: [-80, 56, -120], scale: 1.5 },
      { pos: [65, 62, -135], scale: 1.8 },
      { pos: [145, 52, -30], scale: 1.4 },
      { pos: [-135, 58, 45], scale: 1.6 },
      { pos: [110, 60, 120], scale: 1.7 },
      { pos: [-45, 66, 130], scale: 1.3 },
    ],
    []
  );

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.0055;
    }
  });

  const isGolden = !isNight && (sunHour < 7.6 || sunHour > 16.6);
  const tint = isNight ? "#1a2840" : isGolden ? "#ffcfb3" : "#ffffff";

  return (
    <group ref={groupRef}>
      {cloudConfigs.map((c, idx) => (
        <group key={idx} position={c.pos} scale={c.scale}>
          {[
            [0, 0, 0, 11],
            [9, -1.5, 2, 8.5],
            [-9.5, -1, -1.5, 8.2],
            [3.5, 2.2, -3, 7.6],
            [-4, 1.8, 3.5, 7.2],
          ].map(([x, y, z, r], pi) => (
            <mesh key={pi} position={[x, y, z]}>
              <sphereGeometry args={[r, 14, 10]} />
              <meshStandardMaterial
                color={tint}
                transparent
                opacity={isNight ? 0.22 : 0.72}
                roughness={1}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function ParkedVehicles() {
  const cars = useMemo(
    () => [
      { pos: [55.5, 0.55, 8], color: "#e2e8f0" },
      { pos: [55.5, 0.55, 13.5], color: "#1e3a5f" },
      { pos: [55.5, 0.55, 19], color: "#b91c1c" },
      { pos: [55.5, 0.55, 24.5], color: "#cbd5e1" },
      { pos: [55.5, 0.55, -8], color: "#334155" },
      { pos: [55.5, 0.55, -14], color: "#f8fafc" },
    ],
    []
  );

  return (
    <group>
      {cars.map((car, idx) => (
        <group key={idx} position={car.pos} rotation={[0, -0.32, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.2, 0.9, 1.9]} />
            <meshStandardMaterial color={car.color} roughness={0.32} metalness={0.55} />
          </mesh>
          <mesh position={[-0.2, 0.65, 0]} castShadow>
            <boxGeometry args={[2.1, 0.65, 1.68]} />
            <meshStandardMaterial color="#1e293b" roughness={0.18} metalness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function CoastalPanorama({ sunPosition, sunHour, isNight }) {
  const oceanMatRef = useRef();

  const oceanUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNight: { value: 0 },
      uSunDir: { value: new THREE.Vector3(30, 60, 20) },
    }),
    []
  );

  useFrame((state) => {
    if (oceanMatRef.current) {
      oceanMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      oceanMatRef.current.uniforms.uNight.value = THREE.MathUtils.lerp(
        oceanMatRef.current.uniforms.uNight.value,
        isNight ? 1.0 : 0.0,
        0.08
      );
      oceanMatRef.current.uniforms.uSunDir.value.set(...sunPosition);
    }
  });

  const isGolden = !isNight && (sunHour < 7.6 || sunHour > 16.6);

  return (
    <group>
      {/* Procedural HDR Environment for crisp reflections on solar glass, anodized aluminum, and pools */}
      <Environment resolution={256} frames={1} environmentIntensity={isNight ? 0.24 : 0.72}>
        <Lightformer
          form="ring"
          intensity={isNight ? 0.3 : 1.6}
          color={isGolden ? "#ffd1a1" : "#c7e7ff"}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={22}
        />
        <Lightformer
          form="circle"
          intensity={isNight ? 0.15 : 4.2}
          color={isGolden ? "#ff9f5a" : "#fff4d9"}
          position={[12, 10, 8]}
          scale={5}
        />
        <Lightformer
          form="rect"
          intensity={isNight ? 0.15 : 0.9}
          color="#1ea8bc"
          position={[16, -2, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[24, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.45}
          color="#b8a17d"
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[30, 30, 1]}
        />
      </Environment>

      {/* Tropical Margarita Coastal Terrain Apron (West/North/South land + Eastern Sandy Shoreline) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-65, -0.22, 0]} receiveShadow>
        <planeGeometry args={[280, 480]} />
        <meshStandardMaterial color={isNight ? "#333942" : "#cbb898"} roughness={0.96} />
      </mesh>

      {/* Sandy Beach Belt along Eastern Coastline (between parking avenue and Caribbean Sea) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[72, -0.2, 0]} receiveShadow>
        <planeGeometry args={[28, 480]} />
        <meshStandardMaterial color={isNight ? "#3c3e42" : "#dfd0b2"} roughness={0.95} />
      </mesh>

      {/* Paved Access Avenue & Park Parking Lot (East side matching satellite image) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[55.5, -0.06, 0]} receiveShadow>
        <planeGeometry args={[12.5, 190]} />
        <meshStandardMaterial color={isNight ? "#242c38" : "#8b8d8e"} roughness={0.9} />
      </mesh>
      {/* Parking stall stripes */}
      {[-14, -8, 8, 13.5, 19, 24.5].map((z, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, -0.32]} position={[55.5, -0.04, z + 2.5]}>
          <planeGeometry args={[4.4, 0.14]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
      ))}
      <ParkedVehicles />

      {/* Animated Caribbean Sea (East & SE Horizon of Isla de Margarita) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[250, -0.26, 0]}>
        <planeGeometry args={[360, 560, 90, 90]} />
        <shaderMaterial
          ref={oceanMatRef}
          vertexShader={OCEAN_VERTEX}
          fragmentShader={OCEAN_FRAGMENT}
          uniforms={oceanUniforms}
        />
      </mesh>

      {/* Isla de Margarita Coastal Mountains (Cerro El Copey / Guayamurí horizon) */}
      <MargaritaHills isNight={isNight} />

      {/* Drifting Tropical Cumulus Clouds */}
      <CoastalClouds isNight={isNight} sunHour={sunHour} />

      {/* Caribbean Starfield when night / nocturnal backup simulation is active */}
      {isNight && (
        <Stars radius={210} depth={60} count={2400} factor={3.5} saturation={0.2} fade speed={0.4} />
      )}
    </group>
  );
}
