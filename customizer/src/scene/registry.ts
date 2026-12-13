/**
 * Runtime (non-reactive) model registry. Holds Three.js objects that should not
 * live in React/zustand state. Components subscribe to `modelVersion` in the
 * store and read from here.
 *
 * After loading, every mesh has an identity transform and its geometry is in
 * the truck frame (metres): x right, y up, z rear, origin = front axle on the
 * ground. Per-mesh matrices are then driven by stance/explode (matrixAutoUpdate off).
 */
import * as THREE from 'three';
import type { Slot, SlotOrNone } from './slots';
import { UNASSIGNED } from './slots';
import type { Calibration } from './truckFrame';
import type { TagDims } from './autoTag';

export interface PartMesh {
  key: string;
  name: string;
  materialName: string;
  object: THREE.Mesh | THREE.LineSegments;
  isLine: boolean;
  /** original material(s) */
  origMaterial: THREE.Material | THREE.Material[];
  /** pristine geometry (never mutated; shared with the stock clone) */
  origGeometry: THREE.BufferGeometry;
  /** truck-frame bbox of the pristine geometry */
  box: THREE.Box3;
  /** keys of this mesh and its ancestors, nearest first (for group assignment) */
  chain: string[];
  /** current resolved slot */
  slot: SlotOrNone;
  /** auto-guessed slot (seed) */
  guess: SlotOrNone;
  /** sibling triangle mesh key (for line primitives) */
  sibling?: string;
}

export interface NodeInfo {
  key: string;
  name: string;
  object: THREE.Object3D;
  parent?: string;
  children: string[];
  meshes: string[]; // all descendant mesh keys
}

export interface ModelData {
  name: string;
  source: 'glb' | 'procedural';
  signature: string;
  root: THREE.Group; // modded scene root
  stockRoot: THREE.Group; // pristine clone for ghost / compare
  parts: PartMesh[];
  byKey: Map<string, PartMesh>;
  byObject: Map<THREE.Object3D, PartMesh>;
  nodes: Map<string, NodeInfo>;
  cal: Calibration;
  dims: TagDims;
  /** wheel centres in truck frame from the model (metres) */
  wheelCenters: Record<'FL' | 'FR' | 'RL' | 'RR', THREE.Vector3>;
  /** model tyre OD (m) */
  modelTireDiameter: number;
  notes: string[];
}

class Registry {
  model: ModelData | null = null;
  slotMeshes = new Map<SlotOrNone, PartMesh[]>();

  setModel(m: ModelData) {
    this.model = m;
  }

  /** Resolve slots from the part map. Mesh-level keys beat group keys. */
  resolve(partMap: Record<string, SlotOrNone>) {
    const m = this.model;
    if (!m) return;
    this.slotMeshes.clear();
    for (const p of m.parts) {
      if (p.isLine) continue;
      let s: SlotOrNone | undefined;
      for (const k of p.chain) {
        if (partMap[k] !== undefined) {
          s = partMap[k];
          break;
        }
      }
      p.slot = s ?? p.guess;
    }
    for (const p of m.parts) {
      if (p.isLine) p.slot = (p.sibling && m.byKey.get(p.sibling)?.slot) || UNASSIGNED;
      const arr = this.slotMeshes.get(p.slot) ?? [];
      arr.push(p);
      this.slotMeshes.set(p.slot, arr);
    }
  }

  meshesOf(slot: SlotOrNone, includeLines = false): PartMesh[] {
    const a = this.slotMeshes.get(slot) ?? [];
    return includeLines ? a : a.filter((p) => !p.isLine);
  }

  slotBox(slot: Slot): THREE.Box3 | null {
    const ms = this.meshesOf(slot);
    if (!ms.length) return null;
    const b = new THREE.Box3();
    for (const p of ms) b.union(p.box);
    return b;
  }
}

export const registry = new Registry();
