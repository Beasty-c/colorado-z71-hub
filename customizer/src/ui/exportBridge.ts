import type * as THREE from 'three';

/** Handles to the live renderer/scene for screenshots and exports. */
export const exportBridge: { gl: THREE.WebGLRenderer | null; scene: THREE.Scene | null } = { gl: null, scene: null };
