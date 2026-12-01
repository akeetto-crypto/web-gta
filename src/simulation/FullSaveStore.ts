import type {ScmMissionExecutionSnapshot} from './ScmMission';

/** IndexedDB-backed storage for the larger execution snapshots; kept separate from the small localStorage progress record. */
export interface FullSaveRecord {slot:number;updatedAt:number;snapshot:ScmMissionExecutionSnapshot}
const DATABASE='web-gta-full-saves',STORE='execution-snapshots',VERSION=1;
const validSlot=(slot:number)=>Number.isInteger(slot)&&slot>=1&&slot<=3;

export class FullSaveStore {
 private database?:Promise<IDBDatabase>;
 constructor(private readonly factory:IDBFactory|undefined=typeof indexedDB==='undefined'?undefined:indexedDB){}
 private open():Promise<IDBDatabase>{
  if(!this.factory)return Promise.reject(new Error('IndexedDB is unavailable.'));
  if(this.database)return this.database;
  this.database=new Promise<IDBDatabase>((resolve,reject)=>{
   const request=this.factory!.open(DATABASE,VERSION);
   request.onupgradeneeded=()=>{
    const db=request.result;
    if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'slot'});
   };
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error??new Error('Could not open save database.'));
   request.onblocked=()=>reject(new Error('Save database upgrade is blocked by another tab.'));
  }).catch(error=>{this.database=undefined;throw error;});
  return this.database!;
 }
 async save(slot:number,snapshot:ScmMissionExecutionSnapshot):Promise<boolean>{
  if(!validSlot(slot))throw new RangeError('Invalid full-save slot.');
  const db=await this.open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.objectStore(STORE).put({slot,updatedAt:Date.now(),snapshot} satisfies FullSaveRecord);
   tx.oncomplete=()=>resolve(true);
   tx.onerror=()=>reject(tx.error??new Error('Could not write full save.'));
   tx.onabort=()=>reject(tx.error??new Error('Full save transaction was aborted.'));
  });
 }
 async load(slot:number):Promise<ScmMissionExecutionSnapshot|undefined>{
  if(!validSlot(slot))throw new RangeError('Invalid full-save slot.');
  const db=await this.open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).get(slot);
   request.onsuccess=()=>resolve((request.result as FullSaveRecord|undefined)?.snapshot);
   request.onerror=()=>reject(request.error??new Error('Could not read full save.'));
  });
 }
 async list():Promise<{slot:number;exists:boolean;updatedAt?:number}[]>{
  const db=await this.open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).getAll();
   request.onsuccess=()=>{
    const records=request.result as FullSaveRecord[],bySlot=new Map(records.map(record=>[record.slot,record]));
    resolve([1,2,3].map(slot=>{const record=bySlot.get(slot);return {slot,exists:!!record,...(record?{updatedAt:record.updatedAt}:{})};}));
   };
   request.onerror=()=>reject(request.error??new Error('Could not list full saves.'));
  });
 }
 async remove(slot:number):Promise<void>{
  if(!validSlot(slot))throw new RangeError('Invalid full-save slot.');
  const db=await this.open();
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(slot);
   tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error??new Error('Could not remove full save.'));
   tx.onabort=()=>reject(tx.error??new Error('Full-save removal was aborted.'));
  });
 }
 close(){void this.database?.then(db=>db.close()).catch(()=>{});this.database=undefined;}
}
