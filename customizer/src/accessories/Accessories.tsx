/**
 * Procedural bolt-on accessories. Everything sits in the body group, so it
 * follows lift and pitch; width-dependent parts (flares, sliders, bumpers)
 * read the fender bulge so they stay on the widened panels.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { useStudio } from '../store/useStudio';
import { useStance } from '../scene/TruckModel';
import { computeAnchors, type Anchors } from './anchors';
import { paintMaterial } from '../scene/materials';

const satinBlack = new THREE.MeshPhysicalMaterial({ color: '#111214', roughness: 0.45, metalness: 0.3, clearcoat: 0.3 });
const texBlack = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.95 });
const alu = new THREE.MeshStandardMaterial({ color: '#b8bdc3', metalness: 0.9, roughness: 0.35 });
const vinyl = new THREE.MeshStandardMaterial({ color: '#0f0f10', roughness: 0.7 });
const darkGlass = new THREE.MeshPhysicalMaterial({ color: '#0a0e12', roughness: 0.05, transparent: true, opacity: 0.7 });
const ledOff = new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 0.4, roughness: 0.2 });
const ledOn = new THREE.MeshBasicMaterial({ color: '#f4f9ff', toneMapped: false });

function Box({ p, s, m, r }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material; r?: [number, number, number] }) {
  return (
    <mesh position={p} rotation={r} material={m} castShadow receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

function Tube({ pts, r = 0.024, m = satinBlack, closed = false }: { pts: [number, number, number][]; r?: number; m?: THREE.Material; closed?: boolean }) {
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.05);
    return new THREE.TubeGeometry(c, Math.max(16, pts.length * 12), r, 12, closed);
  }, [pts, r, closed]);
  return <mesh geometry={geo} material={m} castShadow />;
}

function BedCover({ a, kind, shellMat }: { a: Anchors; kind: string; shellMat: THREE.Material }) {
  const { z0, z1, top, innerHW } = a.bed;
  const L = z1 - z0, zc = (z0 + z1) / 2, w = innerHW * 2 + 0.1;
  if (kind === 'trifold') {
    const seg = L / 3;
    return (
      <group>
        {[0, 1, 2].map((i) => (
          <Box key={i} p={[0, top + 0.012, z0 + seg * (i + 0.5)]} s={[w, 0.022, seg - 0.008]} m={texBlack} />
        ))}
      </group>
    );
  }
  if (kind === 'rollup') {
    const ribs = 7;
    return (
      <group>
        <Box p={[0, top + 0.008, zc]} s={[w, 0.012, L]} m={vinyl} />
        {Array.from({ length: ribs }, (_, i) => (
          <mesh key={i} position={[0, top + 0.016, z0 + (L / (ribs + 1)) * (i + 1)]} rotation={[0, 0, Math.PI / 2]} material={vinyl}>
            <cylinderGeometry args={[0.008, 0.008, w, 8]} />
          </mesh>
        ))}
      </group>
    );
  }
  if (kind === 'retrax') {
    const n = Math.round(L / 0.06);
    return (
      <group>
        <Box p={[0, top + 0.03, z0 + 0.09]} s={[w, 0.12, 0.18]} m={satinBlack} />
        {Array.from({ length: n - 3 }, (_, i) => (
          <Box key={i} p={[0, top + 0.01, z0 + 0.2 + i * 0.06]} s={[w - 0.02, 0.012, 0.055]} m={alu} />
        ))}
        <Box p={[innerHW + 0.04, top + 0.02, zc]} s={[0.03, 0.03, L]} m={satinBlack} />
        <Box p={[-innerHW - 0.04, top + 0.02, zc]} s={[0.03, 0.03, L]} m={satinBlack} />
      </group>
    );
  }
  // camper shell: tapered profile up to roof height
  return <CamperShell a={a} mat={shellMat} />;
}

function CamperShell({ a, mat }: { a: Anchors; mat: THREE.Material }) {
  const geo = useMemo(() => {
    const { z0, z1, top, innerHW } = a.bed;
    const hw = innerHW + 0.06;
    const h = Math.max(0.3, a.H - top - 0.01);
    const s = new THREE.Shape();
    s.moveTo(-hw, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw * 0.9, h * 0.85);
    s.quadraticCurveTo(hw * 0.86, h, hw * 0.7, h);
    s.lineTo(-hw * 0.7, h);
    s.quadraticCurveTo(-hw * 0.86, h, -hw * 0.9, h * 0.85);
    s.lineTo(-hw, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, top, z0);
    return { g, h, hw, z0, z1, top };
  }, [a]);
  const { h, hw, z0, z1, top } = geo;
  return (
    <group>
      <mesh geometry={geo.g} material={mat} castShadow />
      {[-1, 1].map((s) => (
        <Box key={s} p={[s * (hw * 0.95 + 0.004), top + h * 0.5, (z0 + z1) / 2]} s={[0.01, h * 0.45, (z1 - z0) * 0.75]} m={darkGlass} r={[0, 0, s * 0.11]} />
      ))}
      <Box p={[0, top + h * 0.5, z1 + 0.004]} s={[hw * 1.4, h * 0.55, 0.01]} m={darkGlass} />
    </group>
  );
}

function PrerunnerBumper({ a, w }: { a: Anchors; w: number }) {
  const { y0, y1, z } = a.bumperF;
  const zf = z - 0.06;
  const yb = y0 + 0.04, yt = y1 + 0.02;
  const hw = w - 0.06;
  return (
    <group>
      <Tube pts={[[-hw, yb, zf + 0.12], [-hw * 0.85, yb, zf], [0, yb - 0.01, zf - 0.02], [hw * 0.85, yb, zf], [hw, yb, zf + 0.12]]} />
      <Tube pts={[[-hw * 0.95, yt, zf + 0.15], [-hw * 0.8, yt + 0.02, zf + 0.02], [0, yt + 0.03, zf], [hw * 0.8, yt + 0.02, zf + 0.02], [hw * 0.95, yt, zf + 0.15]]} />
      {/* hoop */}
      <Tube pts={[[-0.45, yt, zf + 0.01], [-0.42, yt + 0.25, zf + 0.05], [0, yt + 0.31, zf + 0.06], [0.42, yt + 0.25, zf + 0.05], [0.45, yt, zf + 0.01]]} r={0.022} />
      {[-0.6, -0.2, 0.2, 0.6].map((x) => (
        <Tube key={x} pts={[[x * hw, yb, zf], [x * hw, (yb + yt) / 2, zf + 0.005], [x * hw, yt + 0.02, zf + 0.01]]} r={0.02} />
      ))}
      <Box p={[0, (yb + yt) / 2, zf + 0.04]} s={[hw * 1.4, yt - yb, 0.006]} m={texBlack} />
    </group>
  );
}

function PlateBumper({ a, w }: { a: Anchors; w: number }) {
  const geo = useMemo(() => {
    const { y0, y1 } = a.bumperF;
    const h = y1 - y0 + 0.03;
    const s = new THREE.Shape();
    // side profile (z,y): high-clearance wing chop
    s.moveTo(0, 0.08);
    s.lineTo(0.06, 0);
    s.lineTo(0.22, 0);
    s.lineTo(0.22, h);
    s.lineTo(0.02, h);
    s.lineTo(0, h * 0.8);
    s.lineTo(0, 0.08);
    const center = new THREE.ExtrudeGeometry(s, { depth: (w - 0.32) * 2, bevelEnabled: false });
    center.rotateY(Math.PI / 2);
    center.translate(-(w - 0.32), y0, a.bumperF.z - 0.05);
    const ws = new THREE.Shape();
    ws.moveTo(0, h * 0.45);
    ws.lineTo(0.2, h * 0.25);
    ws.lineTo(0.3, h * 0.3);
    ws.lineTo(0.3, h);
    ws.lineTo(0.02, h);
    ws.lineTo(0, h * 0.8);
    const wing = new THREE.ExtrudeGeometry(ws, { depth: 0.3, bevelEnabled: false });
    wing.rotateY(Math.PI / 2);
    const L = wing.clone().translate(-w + 0.02, y0, a.bumperF.z - 0.05);
    const R = wing.clone().translate(w - 0.32, y0, a.bumperF.z - 0.05);
    return [center, L, R];
  }, [a, w]);
  return (
    <group>
      {geo.map((g, i) => (
        <mesh key={i} geometry={g} material={texBlack} castShadow />
      ))}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, a.bumperF.y1 - 0.02, a.bumperF.z - 0.06]} material={alu}>
          <torusGeometry args={[0.03, 0.01, 8, 16]} />
        </mesh>
      ))}
    </group>
  );
}

function Flares({ a, kind, bulgeL, bulgeR }: { a: Anchors; kind: 'pocket' | 'smooth'; bulgeL: number; bulgeR: number }) {
  const arcs = useMemo(() => {
    const make = (r: number, width: number) => {
      const s = new THREE.Shape();
      const t0 = -0.12, t1 = Math.PI + 0.12;
      const w = kind === 'pocket' ? 0.085 : 0.07;
      s.absarc(0, 0, r + w, t0, t1, false);
      s.absarc(0, 0, r, t1, t0, true);
      const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 40 });
      // shape in (z,y) plane -> extrude along x
      g.rotateY(-Math.PI / 2);
      return g;
    };
    return { g: make(a.archR, kind === 'pocket' ? 0.07 : 0.055) };
  }, [a, kind]);
  const bolts = (side: number, zc: number) =>
    kind === 'pocket'
      ? Array.from({ length: 9 }, (_, i) => {
          const t = -0.05 + (i / 8) * (Math.PI + 0.1);
          const r = a.archR + 0.045;
          return (
            <mesh key={i} position={[side * 0.004, a.wheelR + Math.sin(t) * r, zc - Math.cos(t) * r]} rotation={[0, 0, Math.PI / 2]} material={alu}>
              <cylinderGeometry args={[0.008, 0.008, 0.012, 8]} />
            </mesh>
          );
        })
      : null;
  return (
    <group>
      {[
        [-1, 0, bulgeL],
        [1, 0, bulgeR],
        [-1, a.wb, 0],
        [1, a.wb, 0],
      ].map(([side, zc, bulge], i) => (
        <group key={i} position={[side * (a.hw - 0.04 + bulge / 1000), 0, zc]} scale={[side, 1, 1]}>
          <mesh geometry={arcs.g} material={texBlack} position={[0.07, a.wheelR, 0]} castShadow />
          <group position={[0.075, 0, 0]}>{bolts(1, 0)}</group>
        </group>
      ))}
    </group>
  );
}

function LightBar({ p, length, curved, on }: { p: [number, number, number]; length: number; curved?: boolean; on: boolean }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, -p[1] - 0.5, -18);
    return o;
  }, [p]);
  return (
    <group position={p}>
      <primitive object={target} />
      <Box p={[0, 0, 0]} s={[length, 0.085, 0.07]} m={satinBlack} />
      <Box p={[0, 0, -0.037]} s={[length - 0.04, 0.05, 0.005]} m={on ? ledOn : ledOff} />
      {curved && <Box p={[0, -0.06, 0.03]} s={[length * 0.9, 0.02, 0.02]} m={satinBlack} />}
      {on && <spotLight position={[0, 0, -0.1]} target={target} angle={0.75} penumbra={0.6} intensity={120} distance={60} decay={1.5} color="#f2f7ff" />}
    </group>
  );
}

function SquarebodyFront({ a, night, lightsOn }: { a: Anchors; night: boolean; lightsOn: boolean }) {
  const g = a.grille;
  const y0 = g.y0 + 0.01;
  const y1 = Math.min(g.y1, y0 + 0.36);
  const H = y1 - y0;
  const yc = (y0 + y1) / 2;
  const hw = a.hw * 0.9;
  const zf = (g.z + a.hood.z0) / 2;
  const lens = night && lightsOn ? ledOn : ledOff;
  const podX = hw - 0.2; // centre of each stacked lamp pod
  const lampW = 0.2, lampH = H * 0.36;
  const innerHW = podX - 0.16;
  return (
    <group>
      {/* recessed black backing */}
      <Box p={[0, yc, zf + 0.05]} s={[hw * 2 - 0.02, H, 0.02]} m={texBlack} />
      {/* bright surround frame */}
      <Box p={[0, y1 - 0.012, zf]} s={[hw * 2, 0.024, 0.05]} m={alu} />
      <Box p={[0, y0 + 0.012, zf]} s={[hw * 2, 0.024, 0.05]} m={alu} />
      {[-1, 1].map((sd) => (
        <Box key={sd} p={[sd * (hw - 0.012), yc, zf]} s={[0.024, H, 0.05]} m={alu} />
      ))}
      {/* horizontal grille bars between the pods */}
      {[0.25, 0.5, 0.75].map((t) => (
        <Box key={t} p={[0, y0 + H * t, zf + 0.01]} s={[innerHW * 2, 0.022, 0.03]} m={alu} />
      ))}
      {[-1, 1].map((sd) => (
        <Box key={'div' + sd} p={[sd * innerHW, yc, zf + 0.005]} s={[0.02, H - 0.03, 0.04]} m={alu} />
      ))}
      <Box p={[0, yc, zf - 0.006]} s={[0.16, H * 0.24, 0.02]} m={satinBlack} />
      {/* stacked quad rectangular LED headlights */}
      {[-1, 1].map((sd) =>
        [1, -1].map((row) => (
          <group key={`${sd}${row}`} position={[sd * podX, yc + row * (lampH / 2 + 0.012), zf - 0.004]}>
            <Box p={[0, 0, 0.012]} s={[lampW + 0.02, lampH + 0.02, 0.03]} m={alu} />
            <Box p={[0, 0, -0.006]} s={[lampW, lampH, 0.01]} m={lens} />
          </group>
        )),
      )}
    </group>
  );
}

export function Accessories() {
  const acc = useStudio((s) => s.build.accessories);
  const sculpt = useStudio((s) => s.build.sculpt);
  const paint = useStudio((s) => s.build.paint);
  const partMap = useStudio((s) => s.partMap);
  const version = useStudio((s) => s.modelVersion);
  const lighting = useStudio((s) => s.ui.lighting);
  const lights = useStudio((s) => s.ui.lights);
  const stance = useStance();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const a = useMemo(() => computeAnchors(), [partMap, version]);
  if (!stance) return null;
  const night = lighting === 'night';
  const barsOn = night && lights.lightbars;
  const shellMat = acc.shellColorMatch ? paintMaterial(paint ?? { color: '#9aa1a8', finish: 'gloss' }) : texBlack;
  const w = a.hw + Math.max(sculpt.bulgeL, sculpt.bulgeR) / 1000 * 0.6;
  const scoopRise = sculpt.cowl / 1000;
  return (
    <group matrixAutoUpdate={false} matrix={stance.body}>
      {acc.bedCover !== 'none' && <BedCover a={a} kind={acc.bedCover} shellMat={shellMat} />}
      {acc.frontBumper === 'prerunner' && <PrerunnerBumper a={a} w={w} />}
      {acc.frontBumper === 'plate' && <PlateBumper a={a} w={w} />}
      {acc.skid && <Box p={[0, Math.max(0.12, a.bumperF.y0 - 0.02), (a.bumperF.z + 0.75) / 2]} s={[1.0, 0.008, 0.75 - a.bumperF.z]} m={alu} r={[-0.08, 0, 0]} />}
      {acc.sliders === 'rock' &&
        [-1, 1].map((s) => (
          <group key={s}>
            <Box p={[s * (a.hw - 0.02), a.rocker.y, (a.rocker.z0 + a.rocker.z1) / 2]} s={[0.06, 0.06, a.rocker.z1 - a.rocker.z0]} m={satinBlack} />
            <Tube r={0.02} pts={[[s * (a.hw + 0.03), a.rocker.y + 0.01, a.rocker.z0 + 0.05], [s * (a.hw + 0.07), a.rocker.y + 0.03, (a.rocker.z0 + a.rocker.z1) / 2], [s * (a.hw + 0.03), a.rocker.y + 0.01, a.rocker.z1 - 0.05]]} />
          </group>
        ))}
      {acc.sliders === 'steps' &&
        [-1, 1].map((s) => (
          <group key={s}>
            <Box p={[s * (a.hw + 0.04), a.rocker.y - 0.04, (a.rocker.z0 + a.rocker.z1) / 2]} s={[0.12, 0.025, a.rocker.z1 - a.rocker.z0]} m={alu} />
            <Box p={[s * (a.hw + 0.04), a.rocker.y - 0.025, (a.rocker.z0 + a.rocker.z1) / 2]} s={[0.1, 0.006, a.rocker.z1 - a.rocker.z0 - 0.04]} m={texBlack} />
          </group>
        ))}
      {acc.flares !== 'none' && <Flares a={a} kind={acc.flares} bulgeL={sculpt.bulgeL} bulgeR={sculpt.bulgeR} />}
      {acc.hoodScoop && (
        <group position={[0, a.hood.y + scoopRise * 0.9, a.hood.z0 + (a.hood.z1 - a.hood.z0) * 0.62]}>
          <Box p={[0, 0.03, 0]} s={[0.55, 0.06, 0.5]} m={satinBlack} r={[0.06, 0, 0]} />
          <Box p={[0, 0.035, -0.255]} s={[0.46, 0.04, 0.01]} m={texBlack} />
        </group>
      )}
      {acc.roofRack && (
        <group>
          {[-1, 1].map((s) => (
            <Box key={s} p={[s * a.roof.hw, a.roof.y + 0.05, (a.roof.z0 + a.roof.z1) / 2]} s={[0.04, 0.04, a.roof.z1 - a.roof.z0]} m={satinBlack} />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <Box key={i} p={[0, a.roof.y + 0.075, a.roof.z0 + ((a.roof.z1 - a.roof.z0) * i) / 4]} s={[a.roof.hw * 2 + 0.04, 0.025, 0.04]} m={satinBlack} />
          ))}
          {[-1, 1].map((s) =>
            [0, 1].map((e) => <Box key={`${s}${e}`} p={[s * a.roof.hw, a.roof.y + 0.02, e ? a.roof.z1 : a.roof.z0]} s={[0.05, 0.05, 0.05]} m={satinBlack} />),
          )}
        </group>
      )}
      {acc.frontEnd === 'squarebody' && <SquarebodyFront a={a} night={night} lightsOn={lights.headlights} />}
      {acc.lightBarRoof && <LightBar p={[0, a.roof.y + (acc.roofRack ? 0.13 : 0.06), a.roof.z0 + 0.02]} length={a.roof.hw * 2} curved on={barsOn} />}
      {acc.lightBarBumper && (
        <LightBar p={[0, acc.frontBumper === 'prerunner' ? a.bumperF.y1 + 0.2 : (a.bumperF.y0 + a.bumperF.y1) / 2, a.bumperF.z - (acc.frontBumper === 'stock' ? 0.04 : 0.12)]} length={acc.frontBumper === 'prerunner' ? 0.75 : 0.8} on={barsOn} />
      )}
    </group>
  );
}
