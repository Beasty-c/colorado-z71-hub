/**
 * Procedural wheel + tyre assemblies at exact calculator dimensions, one per
 * corner, in four styles. Used for every style except "Stock Z71" on a loaded
 * GLB (that style keeps the model's own wheel meshes, scaled).
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { useStudio } from '../store/useStudio';
import { registry } from './registry';
import { useStance } from './TruckModel';
import { CORNERS, type WheelPose } from './stance';
import type { WheelStyle } from '../lib/tires';

const rubber = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 });
const sidewall = new THREE.MeshStandardMaterial({ color: '#1b1b1b', roughness: 0.85 });
const mats: Record<string, THREE.Material> = {
  silver: new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.85, roughness: 0.28 }),
  machined: new THREE.MeshStandardMaterial({ color: '#e1e4e8', metalness: 1, roughness: 0.15 }),
  gloss_black: new THREE.MeshPhysicalMaterial({ color: '#0d0d0f', metalness: 0.3, roughness: 0.2, clearcoat: 1 }),
  matte_black: new THREE.MeshStandardMaterial({ color: '#151517', metalness: 0.2, roughness: 0.8 }),
  bolt: new THREE.MeshStandardMaterial({ color: '#8a8f96', metalness: 1, roughness: 0.3 }),
};

/** Tyre profile revolved around X. */
function tireGeometry(D: number, W: number, rimD: number): THREE.BufferGeometry {
  const R = D / 2, r = rimD / 2 + 0.012, hw = W / 2, sh = Math.min(0.035, (R - r) * 0.35);
  const pts: THREE.Vector2[] = [];
  // (radius, axial) pairs, lathe revolves around Y; we rotate afterwards
  const add = (rad: number, ax: number) => pts.push(new THREE.Vector2(rad, ax));
  add(r, -hw * 0.92);
  add(R - sh * 1.6, -hw);
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    add(R - sh + Math.sin(a) * sh, -hw + sh - Math.cos(a) * sh);
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    add(R - sh + Math.cos(a) * sh, hw - sh + Math.sin(a) * sh);
  }
  add(R - sh * 1.6, hw);
  add(r, hw * 0.92);
  const g = new THREE.LatheGeometry(pts, 72);
  g.rotateZ(-Math.PI / 2); // lathe axis Y -> X
  return g;
}

function treadBlocks(D: number, W: number, aggressive: boolean): THREE.InstancedMesh {
  const n = 40, rows = aggressive ? 3 : 2;
  const geo = new THREE.BoxGeometry((W / rows) * 0.8, aggressive ? 0.018 : 0.01, ((Math.PI * D) / n) * 0.55);
  const im = new THREE.InstancedMesh(geo, rubber, n * rows);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let k = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rows; j++) {
      const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2;
      const x = -W / 2 + (W / rows) * (j + 0.5);
      q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
      m.compose(new THREE.Vector3(x, Math.cos(a) * (D / 2 - 0.004), Math.sin(a) * (D / 2 - 0.004)), q, new THREE.Vector3(1, 1, 1));
      im.setMatrixAt(k++, m);
    }
  }
  im.castShadow = true;
  return im;
}

/** Wheel face: disc with windows, extruded along X. */
function faceGeometry(rimR: number, style: WheelStyle): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.absarc(0, 0, rimR * 0.97, 0, Math.PI * 2, false);
  const holes: THREE.Path[] = [];
  if (style === 'steelie_dwindow') {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + 0.12, a1 = ((i + 1) / n) * Math.PI * 2 - 0.12;
      const p = new THREE.Path();
      const ri = rimR * 0.5, ro = rimR * 0.8;
      p.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
      p.absarc(0, 0, ro, a0, a1, false);
      p.lineTo(Math.cos(a1) * ri, Math.sin(a1) * ri);
      p.lineTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
      holes.push(p);
    }
  } else {
    const n = style === 'machined_lip' ? 10 : style === 'beadlock' ? 8 : 6;
    const spoke = style === 'stock_z71' ? 0.32 : 0.22;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + spoke, a1 = ((i + 1) / n) * Math.PI * 2 - spoke;
      const p = new THREE.Path();
      const ri = rimR * 0.36, ro = rimR * 0.84;
      p.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
      p.absarc(0, 0, ro, a0, a1, false);
      p.absarc(0, 0, ri, a1, a0, true);
      holes.push(p);
    }
  }
  s.holes = holes;
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 24 });
  g.rotateY(Math.PI / 2); // extrude along X
  return g;
}

function WheelAssembly({ pose, style, offsetM }: { pose: WheelPose; style: WheelStyle; offsetM: number }) {
  const { diameter: D, width: W, rimDiameter: rimD, rimWidth: rimW } = pose;
  const parts = useMemo(() => {
    const rimR = rimD / 2;
    const tire = tireGeometry(D, W, rimD);
    const barrel = new THREE.CylinderGeometry(rimR, rimR, rimW, 48, 1, true);
    barrel.rotateZ(Math.PI / 2);
    const face = faceGeometry(rimR, style);
    const lip = new THREE.TorusGeometry(rimR, style === 'machined_lip' ? 0.018 : 0.01, 8, 64);
    lip.rotateY(Math.PI / 2);
    const tread = treadBlocks(D, W, style === 'beadlock' || D > 0.8);
    let bolts: THREE.InstancedMesh | null = null;
    if (style === 'beadlock' || style === 'machined_lip') {
      const n = style === 'beadlock' ? 24 : 30;
      const bg = new THREE.CylinderGeometry(0.006, 0.006, 0.014, 6);
      bg.rotateZ(Math.PI / 2);
      bolts = new THREE.InstancedMesh(bg, mats.bolt, n);
      const m = new THREE.Matrix4();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        m.makeTranslation(0, Math.cos(a) * (rimR - 0.012), Math.sin(a) * (rimR - 0.012));
        bolts.setMatrixAt(i, m);
      }
    }
    return { tire, barrel, face, lip, tread, bolts };
  }, [D, W, rimD, rimW, style]);

  const faceMat = style === 'steelie_dwindow' ? mats.gloss_black : style === 'beadlock' ? mats.matte_black : style === 'machined_lip' ? mats.gloss_black : mats.silver;
  const lipMat = style === 'machined_lip' ? mats.machined : style === 'beadlock' ? mats.matte_black : faceMat;
  // spoke face sits a little outboard of the hub mounting face (offset)
  const faceX = Math.min(rimW / 2 - 0.01, offsetM + 0.03);
  return (
    <group matrixAutoUpdate={false} matrix={pose.procMatrix}>
      <mesh geometry={parts.tire} material={sidewall} castShadow receiveShadow />
      <primitive object={parts.tread} />
      <mesh geometry={parts.barrel} material={faceMat} />
      <mesh geometry={parts.face} material={faceMat} position={[faceX - 0.022, 0, 0]} castShadow />
      <mesh geometry={parts.lip} material={lipMat} position={[rimW / 2, 0, 0]} />
      {style === 'beadlock' && <mesh geometry={parts.lip} material={mats.matte_black} position={[rimW / 2 + 0.008, 0, 0]} scale={[1, 1.03, 1.03]} />}
      {parts.bolts && <primitive object={parts.bolts} position={[rimW / 2 + 0.012, 0, 0]} />}
      <mesh position={[faceX + 0.004, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={style === 'steelie_dwindow' ? mats.bolt : faceMat}>
        <cylinderGeometry args={[rimD * 0.09, rimD * 0.1, 0.02, 24]} />
      </mesh>
    </group>
  );
}

export function ProceduralWheels() {
  const version = useStudio((s) => s.modelVersion);
  const style = useStudio((s) => s.build.stance.wheelStyle);
  const offset = useStudio((s) => s.build.stance.wheelOffset);
  const explode = useStudio((s) => s.build.explode);
  const removed = useStudio((s) => s.build.removed);
  const stance = useStance();
  const m = registry.model;
  if (!m || !stance || (style === 'stock_z71' && m.source === 'glb')) return null;
  void version;
  return (
    <group>
      {CORNERS.map((c) => {
        const slot = `wheel_${c}` as const;
        if (removed.includes(slot)) return null;
        const side = c.endsWith('L') ? -1 : 1;
        return (
          <group key={c} position={[side * explode * 0.9, 0, 0]}>
            <WheelAssembly pose={stance.wheels[c]} style={style} offsetM={(offset / 1000) * stance.k} />
          </group>
        );
      })}
    </group>
  );
}
