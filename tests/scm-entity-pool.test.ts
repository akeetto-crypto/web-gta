import {describe,expect,test} from 'vitest';
import {ScmEntityPool} from '../src/simulation/ScmEntityPool';

describe('SCM entity handle pool snapshots',()=>{
 test('adopted world entities keep their handles and can be rebound after reload',async()=>{
  const host={aliveOf:()=>true,remove:()=>{}};
  const source=new ScmEntityPool<{id:string}>(host),handle=source.adopt({id:'world-car'});
  const snapshot=source.createSnapshot(),restored=new ScmEntityPool<{id:string}>(host);
  await restored.restoreSnapshot(snapshot,async()=>({id:'world-car-restored'}));
  expect(restored.handles).toEqual([handle]);
  expect(restored.entity(handle)).toEqual({id:'world-car-restored'});
  expect(restored.createSnapshot()).toEqual(snapshot);
 });
});
