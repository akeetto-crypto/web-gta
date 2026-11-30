/** Three independent browser save slots layered over the existing versioned progression save.
 * The legacy single save is migrated to slot 1 on first read; game progress is never copied into public assets. */
export const PROGRESSION_KEY='web-gta.progress.v1';
const ACTIVE_SLOT_KEY='web-gta.progress.active-slot.v1';
const SLOT_META_PREFIX='web-gta.progress.slot-meta.v1.';
export const SAVE_SLOT_COUNT=3;
export interface SaveSlotSummary {slot:number;exists:boolean;updatedAt?:number;}
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const validSlot=(slot:number)=>Number.isInteger(slot)&&slot>=1&&slot<=SAVE_SLOT_COUNT;

/** Implements the small Storage surface Progression already uses, routing its one key to the selected slot. */
export class SaveSlotStorage {
 private active:number;
 /** Once a slot is selected for loading, ignore teardown autosaves from the game session being left. */
 private switching=false;
 constructor(private readonly storage:StorageLike){
  const stored=Number(storage.getItem(ACTIVE_SLOT_KEY));
  this.active=validSlot(stored)?stored:1;
 }
 get activeSlot(){return this.active;}
 private slotKey(slot:number){return `${PROGRESSION_KEY}.slot.${slot}`;}
 private metaKey(slot:number){return `${SLOT_META_PREFIX}${slot}`;}
 getItem(key:string):string|null{
  if(key!==PROGRESSION_KEY)return this.storage.getItem(key);
  const own=this.storage.getItem(this.slotKey(this.active));
  if(own!==null)return own;
  // Preserve players' existing one-slot progress by migrating it once into slot 1.
  if(this.active===1){
   const legacy=this.storage.getItem(PROGRESSION_KEY);
   if(legacy!==null){this.storage.setItem(this.slotKey(1),legacy);this.storage.setItem(this.metaKey(1),JSON.stringify({updatedAt:Date.now()}));return legacy;}
  }
  return null;
 }
 setItem(key:string,value:string):void{
  if(key!==PROGRESSION_KEY){this.storage.setItem(key,value);return;}
  if(this.switching)return;
  this.storage.setItem(this.slotKey(this.active),value);
  if(value){this.storage.setItem(this.metaKey(this.active),JSON.stringify({updatedAt:Date.now()}));}
  else this.storage.removeItem(this.metaKey(this.active));
 }
 /** Run a normal Progression.save() against another slot without changing the slot used by this game session. */
 writeToSlot<T>(slot:number,write:()=>T):T{
  if(!validSlot(slot))throw new RangeError('Invalid save slot');
  const previous=this.active;this.active=slot;
  try{return write();}finally{this.active=previous;}
 }
 /** Select a slot for the next game load. The caller should reload after selecting it. */
 activateSlot(slot:number):void{
  if(!validSlot(slot))throw new RangeError('Invalid save slot');
  this.active=slot;this.switching=true;this.storage.setItem(ACTIVE_SLOT_KEY,String(slot));
 }
 listSlots():SaveSlotSummary[]{
  return Array.from({length:SAVE_SLOT_COUNT},(_,index)=>{
   const slot=index+1,raw=this.storage.getItem(this.slotKey(slot));
   let updatedAt:number|undefined;
   try{const meta=JSON.parse(this.storage.getItem(this.metaKey(slot))??'null');if(Number.isFinite(meta?.updatedAt))updatedAt=meta.updatedAt;}catch{}
   if(raw&&updatedAt===undefined){try{const saved=JSON.parse(raw);if(Number.isSafeInteger(saved.revision))updatedAt=undefined;}catch{}}
   return {slot,exists:!!raw,updatedAt};
  });
 }
}
