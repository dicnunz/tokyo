import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute, BufferGeometry, Float32BufferAttribute, IntType,
        InterleavedBuffer, InterleavedBufferAttribute, MeshBasicMaterial} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {batchKey} from '../src/geometry-batch.ts';

const cloth=new MeshBasicMaterial();
const geometry=()=>new BufferGeometry()
  .setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3))
  .setAttribute('uv1',new Float32BufferAttribute([0,0,1,0,0,1],2));

test('café furniture with packed and interleaved uv1 buffers uses separate batches',()=>{
  const interleaved=geometry();
  const data=new InterleavedBuffer(new Float32Array([0,0,2,1,0,2,0,1,2]),3);
  interleaved.setAttribute('uv1',new InterleavedBufferAttribute(data,2,0));
  const batches=new Map<string,BufferGeometry[]>();
  for(const piece of [geometry(),interleaved,geometry(),interleaved.clone()]){
    const key=batchKey(cloth,piece);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key)!.push(piece);
  }
  assert.equal(batches.size,2);
  for(const batch of batches.values()){
    const merged=mergeGeometries(batch);
    assert.ok(merged);
    assert.equal(merged.getAttribute('position').count,6);
    assert.deepEqual(Array.from(merged.getAttribute('uv1').array),[0,0,1,0,0,1,0,0,1,0,0,1]);
    merged.dispose();
  }
});

test('a material alone cannot determine vertex format or index mode',()=>{
  const formats=[geometry(),geometry().setIndex([0,1,2]),
    geometry().setAttribute('uv1',new BufferAttribute(new Uint16Array(6),2,true)),
    geometry().setAttribute('uv1',new BufferAttribute(new Uint16Array(6),2,false)),
    geometry().setAttribute('uv1',new Float32BufferAttribute([0,1,0],1))];
  const integer=geometry().setAttribute('uv1',new BufferAttribute(new Uint16Array(6),2,false));
  (integer.getAttribute('uv1') as BufferAttribute).gpuType=IntType;
  formats.push(integer);
  assert.equal(new Set(formats.map(g=>batchKey(cloth,g))).size,formats.length);
  assert.equal(batchKey(cloth,geometry()),batchKey(cloth,geometry().clone()));
  assert.notEqual(batchKey(cloth,geometry()),batchKey(new MeshBasicMaterial(),geometry()));
});
