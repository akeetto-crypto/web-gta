import * as THREE from 'three';
import { decodeDDS } from '@gmvjs/core';
import { cry1Model } from '../node_modules/@gmvjs/cryengine1/dist/cry1.js';

type Pak = { lookup(path: string): any; read(entry: any): Promise<Uint8Array> };
type Spec = { id: string; path: string; count: number; min: number; max: number; slope: number; scale: [number, number] };
type HeightWorld = { heightAt(x: number, z: number): number };

export async function addResearchVegetation(
  pak: Pak, scene: THREE.Scene, world: HeightWorld, size: number, unit: number,
  water: number, spawn: THREE.Vector3, progress: (text: string, percent: number) => void
) {
  const specs: Spec[] = [
    { id: 'palm', path: 'objects/natural/leafy_green_paradise/lgp_forestpalm_a.cgf', count: 125, min: water + 2.5, max: 58, slope: 0.7, scale: [0.82, 1.18] },
    { id: 'banana', path: 'objects/natural/leafy_green_paradise/lgp_bananatree_small.cgf', count: 85, min: water + 2, max: 52, slope: 0.8, scale: [0.8, 1.25] },
    { id: 'bush', path: 'objects/natural/coastal_objects/cst_bush_beach.cgf', count: 260, min: water + 1.5, max: 48, slope: 0.9, scale: [0.7, 1.35] },
    { id: 'grass', path: 'objects/natural/coastal_objects/cst_grass_spinifex.cgf', count: 850, min: water + 1.2, max: 65, slope: 0.7, scale: [0.65, 1.25] },
    { id: 'rock', path: 'objects/natural/rocks/bigrock/bigrock_a.cgf', count: 65, min: water + 0.8, max: 90, slope: 1.15, scale: [0.65, 1.45] }
  ];
  let seed = 0x41c64e6d;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const makePlacements = (spec: Spec) => {
    const out: Array<{ x: number; y: number; z: number; yaw: number; scale: number }> = [];
    let attempts = 0;
    while (out.length < spec.count && attempts++ < spec.count * 35) {
      const gx = 2 + rand() * (size - 4), gz = 2 + rand() * (size - 4);
      const ix = Math.floor(gx), iz = Math.floor(gz), y = world.heightAt(ix, iz);
      if (y < spec.min || y > spec.max) continue;
      const dx = (world.heightAt(ix + 1, iz) - world.heightAt(ix - 1, iz)) / (2 * unit);
      const dz = (world.heightAt(ix, iz + 1) - world.heightAt(ix, iz - 1)) / (2 * unit);
      if (Math.hypot(dx, dz) > spec.slope) continue;
      const x = gx * unit, z = gz * unit;
      if (spec.id !== 'grass' && Math.hypot(x - spawn.x, z - spawn.z) < 11) continue;
      out.push({ x, y, z, yaw: rand() * Math.PI * 2, scale: spec.scale[0] + rand() * (spec.scale[1] - spec.scale[0]) });
    }
    return out;
  };
  const dummy = new THREE.Object3D();
  let total = 0, loaded = 0;
  for (let si = 0; si < specs.length; si++) {
    const spec = specs[si], entry = pak.lookup(spec.path);
    if (!entry) continue;
    const raw = await pak.read(entry);
    const model = cry1Model(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, spec.path);
    const placements = makePlacements(spec);
    for (const part of model.meshes) {
      if (!part.indices.length || /nodraw|obstruct/i.test((part.shader || '') + ' ' + part.name)) continue;
      const pos = new Float32Array(part.pos.length), nor = new Float32Array(part.nor.length);
      for (let i = 0; i < part.pos.length; i += 3) {
        pos[i] = part.pos[i]; pos[i + 1] = part.pos[i + 2]; pos[i + 2] = part.pos[i + 1];
        nor[i] = part.nor[i]; nor[i + 1] = part.nor[i + 2]; nor[i + 2] = part.nor[i + 1];
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (part.uv.length === part.vertexCount * 2) geo.setAttribute('uv', new THREE.BufferAttribute(part.uv, 2));
      const indices = Uint32Array.from(part.indices);
      for (let i = 0; i + 2 < indices.length; i += 3) {
        const t = indices[i + 1]; indices[i + 1] = indices[i + 2]; indices[i + 2] = t;
      }
      geo.setIndex(new THREE.BufferAttribute(indices, 1));
      geo.computeBoundingSphere();
      let map: THREE.Texture | undefined;
      const texPath = (part.texture || '').replace(/\\/g, '/').toLowerCase();
      const texEntry = texPath ? pak.lookup(texPath) : null;
      if (texEntry) {
        try {
          const bytes = await pak.read(texEntry);
          const image = decodeDDS(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
          if (image.rgba) {
            map = new THREE.DataTexture(image.rgba, image.width, image.height, THREE.RGBAFormat, THREE.UnsignedByteType);
            map.colorSpace = THREE.SRGBColorSpace;
            map.magFilter = THREE.LinearFilter;
            map.minFilter = THREE.LinearMipmapLinearFilter;
            map.generateMipmaps = true;
            map.needsUpdate = true;
          }
        } catch { /* optional texture fallback */ }
      }
      const plant = spec.id !== 'rock';
      const mat = new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : plant ? 0x66734c : 0x77796f,
        map, roughness: 1, metalness: 0, side: THREE.DoubleSide,
        alphaTest: plant ? 0.32 : 0
      });
      const instanced = new THREE.InstancedMesh(geo, mat, placements.length);
      instanced.name = 'Research ' + spec.id;
      instanced.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      for (let i = 0; i < placements.length; i++) {
        const v = placements[i];
        dummy.position.set(v.x, v.y, v.z);
        dummy.rotation.set(0, v.yaw, 0);
        dummy.scale.setScalar(v.scale);
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      }
      instanced.instanceMatrix.needsUpdate = true;
      instanced.computeBoundingSphere();
      scene.add(instanced);
    }
    total += placements.length;
    loaded++;
    progress('Модели ' + loaded + '/' + specs.length + ' · экземпляров ' + total, 82 + (si + 1) * 4);
  }
  return { total, loaded };
}
