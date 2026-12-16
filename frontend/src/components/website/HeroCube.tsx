
import { Canvas, useFrame } from "@react-three/fiber";
import {
   Environment,
   Float,
   RoundedBox,
   Sphere,
   Torus,
} from "@react-three/drei";
import { Suspense, useRef } from "react";
import * as THREE from "three";

// ==========================================
// FACTORIAL BRAND SYMBOL
// ==========================================

function FactorialLogo() {
   return (
      <group position={[0, 0, 1.19]}>
         {/* Premium logo background plate */}
         <RoundedBox
            args={[0.94, 1.32, 0.055]}
            radius={0.13}
            smoothness={8}
            position={[0, 0, 0]}
         >
            <meshPhysicalMaterial
               color="#25180f"
               metalness={0.8}
               roughness={0.22}
               clearcoat={1}
            />
         </RoundedBox>

         {/* Golden vertical stroke of ! */}
         <RoundedBox
            args={[0.17, 0.62, 0.075]}
            radius={0.075}
            smoothness={8}
            position={[0, 0.19, 0.07]}
         >
            <meshPhysicalMaterial
               color="#f2c78f"
               metalness={0.85}
               roughness={0.15}
               emissive="#a9682f"
               emissiveIntensity={0.45}
               clearcoat={1}
            />
         </RoundedBox>

         {/* Golden dot of ! */}
         <Sphere
            args={[0.105, 32, 32]}
            position={[0, -0.32, 0.085]}
         >
            <meshPhysicalMaterial
               color="#f2c78f"
               metalness={0.85}
               roughness={0.14}
               emissive="#b8793f"
               emissiveIntensity={0.5}
               clearcoat={1}
            />
         </Sphere>

         {/* Tiny decorative corner details */}
         {[
            [-0.36, 0.52],
            [0.36, 0.52],
            [-0.36, -0.52],
            [0.36, -0.52],
         ].map(([x, y], index) => (
            <Sphere
               key={index}
               args={[0.022, 16, 16]}
               position={[x, y, 0.045]}
            >
               <meshStandardMaterial
                  color="#d5a36c"
                  metalness={0.8}
                  roughness={0.2}
               />
            </Sphere>
         ))}
      </group>
   );
}

// ==========================================
// MAIN FACTORIAL CUBE
// ==========================================

function Cube() {
   const cube = useRef<THREE.Group>(null!);

   useFrame((state, delta) => {
      if (!cube.current) return;

      // Smooth automatic rotation
      cube.current.rotation.y += delta * 0.22;

      // Mouse-responsive tilt
      const targetX = -state.pointer.y * 0.18;
      const targetZ = -state.pointer.x * 0.08;

      cube.current.rotation.x = THREE.MathUtils.lerp(
         cube.current.rotation.x,
         targetX,
         delta * 1.8
      );

      cube.current.rotation.z = THREE.MathUtils.lerp(
         cube.current.rotation.z,
         targetZ,
         delta * 1.8
      );
   });

   return (
      <Float
         speed={1.4}
         rotationIntensity={0.12}
         floatIntensity={0.45}
      >
         <group ref={cube}>
            {/* Main metallic cube */}
            <RoundedBox
               args={[2.35, 2.35, 2.35]}
               radius={0.19}
               smoothness={10}
            >
               <meshPhysicalMaterial
                  color="#754326"
                  metalness={0.88}
                  roughness={0.2}
                  clearcoat={1}
                  clearcoatRoughness={0.08}
                  reflectivity={1}
               />
            </RoundedBox>

            {/* Premium front logo */}
            <FactorialLogo />

            {/* Outer wireframe structure */}
            <mesh scale={1.075}>
               <boxGeometry args={[2.35, 2.35, 2.35]} />
               <meshBasicMaterial
                  color="#e5bd88"
                  wireframe
                  transparent
                  opacity={0.12}
               />
            </mesh>

            {/* Small glowing front accents */}
            <pointLight
               position={[0, 0, 1.9]}
               intensity={1.8}
               distance={3}
               color="#e5bd88"
            />
         </group>
      </Float>
   );
}

// ==========================================
// ORBITAL RINGS
// ==========================================

function OrbitalRings() {
   const ringOne = useRef<THREE.Mesh>(null!);
   const ringTwo = useRef<THREE.Mesh>(null!);

   useFrame((state, delta) => {
      if (ringOne.current) {
         ringOne.current.rotation.x += delta * 0.12;
         ringOne.current.rotation.y += delta * 0.2;
      }

      if (ringTwo.current) {
         ringTwo.current.rotation.x -= delta * 0.1;
         ringTwo.current.rotation.z += delta * 0.16;
      }
   });

   return (
      <group>
         {/* Main orbital ring */}
         <Torus
            ref={ringOne}
            args={[1.85, 0.012, 12, 120]}
            rotation={[1.1, 0.3, 0.2]}
         >
            <meshStandardMaterial
               color="#c58b54"
               metalness={0.9}
               roughness={0.25}
               emissive="#8c522b"
               emissiveIntensity={0.35}
            />
         </Torus>

         {/* Secondary orbital ring */}
         <Torus
            ref={ringTwo}
            args={[2.05, 0.007, 10, 120]}
            rotation={[0.5, 1.1, 0.8]}
         >
            <meshStandardMaterial
               color="#e5bd88"
               metalness={0.85}
               roughness={0.3}
               transparent
               opacity={0.42}
            />
         </Torus>

         {/* Floating orbit particles */}
         <Sphere args={[0.07, 24, 24]} position={[1.65, 0.8, 0.5]}>
            <meshBasicMaterial color="#f2c78f" />
         </Sphere>

         <Sphere args={[0.045, 24, 24]} position={[-1.7, -0.85, 0.3]}>
            <meshBasicMaterial color="#c58b54" />
         </Sphere>

         <Sphere args={[0.055, 24, 24]} position={[0.5, -1.85, 0.4]}>
            <meshBasicMaterial color="#e5bd88" />
         </Sphere>
      </group>
   );
}

// ==========================================
// HERO CUBE SCENE
// ==========================================

export default function HeroCube() {
   return (
      <div className="relative h-[380px] w-full sm:h-[460px] md:h-[560px]">

         {/* Background glow */}
         <div className="pointer-events-none absolute inset-10 rounded-full bg-[#b87945]/10 blur-[85px]" />

         <Canvas
            camera={{
               position: [4, 2.7, 5.5],
               fov: 38,
            }}
            dpr={[1, 1.75]}
            gl={{
               antialias: true,
               alpha: true,
               powerPreference: "high-performance",
            }}
         >
            <Suspense fallback={null}>
               {/* Ambient lighting */}
               <ambientLight intensity={0.8} />

               {/* Main golden light */}
               <directionalLight
                  position={[5, 6, 5]}
                  intensity={3}
                  color="#ffe0b5"
               />

               {/* Warm side light */}
               <pointLight
                  position={[-4, 1, 3]}
                  intensity={20}
                  color="#c4773d"
                  distance={9}
               />

               {/* Back rim light */}
               <pointLight
                  position={[2, 4, -4]}
                  intensity={16}
                  color="#e5bd88"
                  distance={8}
               />

               {/* Bottom ambient accent */}
               <pointLight
                  position={[0, -4, 2]}
                  intensity={8}
                  color="#8c4c29"
                  distance={7}
               />

               <OrbitalRings />
               <Cube />

               <Environment preset="city" />
            </Suspense>
         </Canvas>
      </div>
   );
}
