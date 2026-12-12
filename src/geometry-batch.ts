import type {BufferGeometry, Material} from 'three';

/** GeometryUtils checks storage and GPU type as well as attribute widths.
 * Some Shibuya furniture shares a material but mixes packed and interleaved uv1.
 */
export function batchKey(material:Material, geometry:BufferGeometry) {
  const attributes=Object.keys(geometry.attributes).sort().map(name=>{
    const a=geometry.getAttribute(name);
    return [name, a.itemSize, a.array.constructor.name, a.normalized,
            'gpuType' in a ? a.gpuType : null];
  });
  return JSON.stringify([material.uuid, !!geometry.index, attributes]);
}
