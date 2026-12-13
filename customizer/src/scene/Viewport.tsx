import { useRef } from 'react';
import type * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Grid, Stats } from '@react-three/drei';
import { TruckModel } from './TruckModel';
import { SculptEngine } from './SculptEngine';
import { ProceduralWheels } from './Wheels';
import { GhostOverlay, Picker, SelectionOverlay } from './Overlays';
import { LatticeEditor } from './LatticeEditor';
import { Lighting, NightLights } from './Lighting';
import { CameraRig } from './CameraRig';
import { RubChecker } from './RubChecker';
import { CompareRenderer } from './CompareRenderer';
import { Accessories } from '../accessories/Accessories';
import { useStudio } from '../store/useStudio';
import { exportBridge } from '../ui/exportBridge';

export function Viewport() {
  const modded = useRef<THREE.Group>(null);
  const lighting = useStudio((s) => s.ui.lighting);
  const shadowKey = useStudio((s) => `${s.ui.lighting}-${s.modelVersion}-${s.build.stance.liftFront}-${s.build.stance.liftRear}-${s.build.stance.tireDiameter}-${s.build.removed.length}-${s.build.explode}`);
  const showStats = new URLSearchParams(location.search).has('stats');
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl, scene }) => {
        exportBridge.gl = gl;
        exportBridge.scene = scene;
      }}
    >
      <CameraRig />
      <Lighting />
      <group ref={modded} name="modded">
        <TruckModel />
        <ProceduralWheels />
        <Accessories />
        <NightLights />
      </group>
      <SculptEngine />
      <SelectionOverlay />
      <GhostOverlay />
      <LatticeEditor />
      <RubChecker />
      <CompareRenderer modded={modded} />
      <Picker />
      <Grid
        position={[0, -0.001, 1.7]}
        args={[40, 40]}
        cellSize={0.1}
        cellThickness={0.5}
        sectionSize={1}
        sectionThickness={1}
        cellColor={lighting === 'night' ? '#0c1220' : '#2a2f38'}
        sectionColor={lighting === 'night' ? '#16213a' : '#3b4452'}
        fadeDistance={28}
        infiniteGrid
      />
      <ContactShadows position={[0, 0, 1.7]} scale={9} blur={2.4} far={2.5} opacity={lighting === 'night' ? 0.3 : 0.6} resolution={1024} frames={1} key={shadowKey} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 1.7]} receiveShadow>
        <circleGeometry args={[40, 64]} />
        {lighting === 'night' ? <meshStandardMaterial color="#15171b" roughness={0.92} /> : <shadowMaterial opacity={0.25} />}
      </mesh>
      {showStats && <Stats />}
    </Canvas>
  );
}
