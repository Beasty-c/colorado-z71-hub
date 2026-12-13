import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useStudio } from '../store/useStudio';
import { zebraEnvTexture } from './materials';
import { registry } from './registry';
import { useStance } from './TruckModel';

/** Lighting modes: overcast (flat body-line check), harsh sun, zebra stripes, night. No network HDRs. */
export function Lighting() {
  const mode = useStudio((s) => s.ui.lighting);
  const { gl, scene } = useThree();
  const envs = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const room = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const zebra = zebraEnvTexture();
    pm.dispose();
    return { room, zebra };
  }, [gl]);

  useEffect(() => {
    if (mode === 'zebra') {
      scene.environment = envs.zebra;
      scene.background = new THREE.Color('#0b0d10');
      scene.environmentIntensity = 1;
    } else if (mode === 'night') {
      scene.environment = envs.room;
      scene.environmentIntensity = 0.04;
      scene.background = new THREE.Color('#03050a');
    } else {
      scene.environment = envs.room;
      scene.environmentIntensity = mode === 'overcast' ? 1.0 : 0.45;
      scene.background = new THREE.Color(mode === 'overcast' ? '#1a1d22' : '#141820');
    }
    gl.toneMappingExposure = mode === 'sun' ? 1.1 : 1.0;
  }, [mode, envs, scene, gl]);

  if (mode === 'zebra') return <ambientLight intensity={0.05} />;
  if (mode === 'night')
    return (
      <>
        <ambientLight intensity={0.03} />
        <directionalLight position={[-6, 8, 4]} intensity={0.08} color="#7d9cff" />
      </>
    );
  if (mode === 'sun')
    return (
      <>
        <hemisphereLight args={['#bcd4ff', '#3a2f22', 0.25]} />
        <directionalLight
          position={[7, 12, -5]}
          intensity={4.2}
          color="#fff3dc"
          castShadow
          shadow-mapSize={[4096, 4096]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
          shadow-bias={-0.0004}
        />
      </>
    );
  return (
    <>
      <hemisphereLight args={['#e8eef7', '#40444c', 0.9]} />
      <directionalLight position={[3, 10, 2]} intensity={0.9} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-radius={8} />
    </>
  );
}

/** Night-mode lamps: headlights, DRLs, fogs (light bars live with the accessories). */
export function NightLights() {
  const mode = useStudio((s) => s.ui.lighting);
  const lights = useStudio((s) => s.ui.lights);
  const frontEnd = useStudio((s) => s.build.accessories.frontEnd);
  const version = useStudio((s) => s.modelVersion);
  const stance = useStance();
  const m = registry.model;
  const pos = useMemo(() => {
    void version;
    const L = registry.slotBox('headlamp_L');
    const R = registry.slotBox('headlamp_R');
    const zf = m ? m.dims.zFront : -0.96;
    const h = m ? m.dims.height : 1.8;
    const fb = (b: THREE.Box3 | null, side: number) =>
      b ? new THREE.Vector3((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.min.z) : new THREE.Vector3(side * 0.66, 0.5 * h, zf + 0.1);
    return { L: fb(L, -1), R: fb(R, 1), zf, h };
  }, [m, version]);
  const targets = useMemo(() => {
    const a = new THREE.Object3D();
    a.position.set(-0.4, 0, -25);
    const b = new THREE.Object3D();
    b.position.set(0.4, 0, -25);
    return [a, b];
  }, []);
  if (mode !== 'night' || !stance) return null;
  const quad = frontEnd === 'squarebody';
  const lampMat = (on: boolean, color = '#fff6e0') => <meshBasicMaterial color={on ? color : '#222'} toneMapped={false} />;
  return (
    <group matrixAutoUpdate={false} matrix={stance.body}>
      <primitive object={targets[0]} />
      <primitive object={targets[1]} />
      {lights.headlights &&
        [pos.L, pos.R].map((p, i) => (
          <spotLight key={i} position={p.toArray()} target={targets[i]} angle={0.42} penumbra={0.5} intensity={quad ? 140 : 110} distance={60} decay={1.6} color="#fff3d6" castShadow={i === 0} />
        ))}
      {[pos.L, pos.R].map((p, i) => (
        <group key={'lens' + i} position={p.toArray()}>
          <mesh position={[0, 0, -0.005]}>
            <boxGeometry args={[0.22, 0.06, 0.01]} />
            {lampMat(lights.headlights)}
          </mesh>
          {lights.drl && (
            <mesh position={[0, -0.05, -0.006]}>
              <boxGeometry args={[0.26, 0.012, 0.01]} />
              {lampMat(true, '#e9f4ff')}
            </mesh>
          )}
        </group>
      ))}
      {lights.fogs &&
        [-1, 1].map((s) => (
          <group key={'fog' + s} position={[s * 0.62, 0.42 * pos.h * 0.5 + 0.12, pos.zf + 0.08]}>
            <mesh>
              <boxGeometry args={[0.1, 0.05, 0.01]} />
              {lampMat(true, '#fffbe8')}
            </mesh>
            <spotLight position={[0, 0, 0]} target={targets[s < 0 ? 0 : 1]} angle={0.7} penumbra={0.8} intensity={30} distance={20} decay={1.6} color="#fff0c8" />
          </group>
        ))}
      {/* tail lamps glow */}
      {m && (
        <pointLight position={[0, 0.5 * pos.h, m.dims.zRear + 0.3]} intensity={0.6} distance={3} color="#ff2a2a" />
      )}
    </group>
  );
}
