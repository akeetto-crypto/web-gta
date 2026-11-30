import {expect,test} from 'vitest';
import {PROGRESSION_KEY,SaveSlotStorage} from '../src/simulation/SaveSlots';

function memoryStorage(){
 const values=new Map<string,string>();
 return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,String(value));},removeItem:(key:string)=>{values.delete(key);}};
}

test('migrates the legacy save to slot 1 and keeps other slots independent',()=>{
 const raw=memoryStorage();raw.setItem(PROGRESSION_KEY,'{"version":1,"money":100}');
 const slots=new SaveSlotStorage(raw);
 expect(slots.getItem(PROGRESSION_KEY)).toBe('{"version":1,"money":100}');
 expect(raw.getItem(PROGRESSION_KEY+'.slot.1')).toBe('{"version":1,"money":100}');
 slots.writeToSlot(2,()=>slots.setItem(PROGRESSION_KEY,'{"version":1,"money":200}'));
 expect(slots.getItem(PROGRESSION_KEY)).toBe('{"version":1,"money":100}');
 expect(slots.listSlots().map(s=>s.exists)).toEqual([true,true,false]);
 slots.activateSlot(1);
 expect(slots.getItem(PROGRESSION_KEY)).toBe('{"version":1,"money":100}');
});

test('writes into another slot temporarily without changing the active slot',()=>{
 const raw=memoryStorage(),slots=new SaveSlotStorage(raw);
 slots.setItem(PROGRESSION_KEY,'slot one');
 const result=slots.writeToSlot(3,()=>{slots.setItem(PROGRESSION_KEY,'slot three');return 42;});
 expect(result).toBe(42);
 expect(slots.activeSlot).toBe(1);
 expect(slots.listSlots().map(s=>s.exists)).toEqual([true,false,true]);
 slots.activateSlot(3);
 expect(slots.getItem(PROGRESSION_KEY)).toBe('slot three');
});

test('switching slots blocks teardown autosaves from overwriting the destination',()=>{
 const raw=memoryStorage(),slots=new SaveSlotStorage(raw);
 slots.setItem(PROGRESSION_KEY,'current game');
 slots.activateSlot(2);
 slots.setItem(PROGRESSION_KEY,'stale pagehide save');
 expect(raw.getItem(PROGRESSION_KEY+'.slot.1')).toBe('current game');
 expect(raw.getItem(PROGRESSION_KEY+'.slot.2')).toBeNull();
 expect(slots.activeSlot).toBe(2);
});

test('emptying a slot clears its metadata but does not touch the others',()=>{
 const raw=memoryStorage(),slots=new SaveSlotStorage(raw);
 slots.setItem(PROGRESSION_KEY,'slot one');
 slots.activateSlot(2);slots.setItem(PROGRESSION_KEY,'slot two');
 slots.setItem(PROGRESSION_KEY,'');
 expect(slots.listSlots().map(s=>s.exists)).toEqual([true,false,false]);
});
