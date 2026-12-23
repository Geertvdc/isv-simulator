import * as THREE from 'three';
import type { KitMaterials, Model } from '../kit';

/** `model` as meshes on `materials`; the body casts and takes shadows. */
export function meshOf(model: Model, materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  const layers: [THREE.BufferGeometry | null, THREE.Material, boolean][] = [
    [model.body, materials.body, true],
    [model.glow, materials.glow, false],
    [model.glass, materials.glass, false],
  ];
  for (const [geometry, material, solid] of layers) {
    if (!geometry?.getAttribute('position')) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = solid;
    mesh.receiveShadow = solid;
    group.add(mesh);
  }
  return group;
}

export function disposeKit(materials: KitMaterials): void {
  for (const m of [materials.body, materials.glow, materials.glass, materials.character])
    m.dispose();
}
