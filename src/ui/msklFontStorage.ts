const DB_NAME='web-gta-local-assets-v1';
const STORE='files';
const TXD_KEY='mskl-fonts-txd';
const DAT_KEY='mskl-fonts-dat';

function openDb():Promise<IDBDatabase>{
 if(typeof indexedDB==='undefined')return Promise.reject(new Error('IndexedDB недоступна в этом браузере.'));
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE);};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error??new Error('Не удалось открыть локальное хранилище.'));
 });
}
function asBuffer(bytes:Uint8Array):ArrayBuffer{return new Uint8Array(bytes).buffer;}
export interface MsklFontFiles{txd:Uint8Array;fontsDat:Uint8Array}
export async function loadMsklFontFiles():Promise<MsklFontFiles|undefined>{
 const db=await openDb();
 try{
  return await new Promise<MsklFontFiles|undefined>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readonly'),store=tx.objectStore(STORE);
   const txd=store.get(TXD_KEY),dat=store.get(DAT_KEY);
   tx.onerror=()=>reject(tx.error??new Error('Не удалось прочитать локальные шрифты.'));
   tx.oncomplete=()=>{
    if(!(txd.result instanceof ArrayBuffer)||!(dat.result instanceof ArrayBuffer)){resolve(undefined);return;}
    resolve({txd:new Uint8Array(txd.result),fontsDat:new Uint8Array(dat.result)});
   };
  });
 }finally{db.close();}
}
export async function saveMsklFontFiles(files:Partial<MsklFontFiles>):Promise<void>{
 const db=await openDb();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
   if(files.txd)store.put(asBuffer(files.txd),TXD_KEY);
   if(files.fontsDat)store.put(asBuffer(files.fontsDat),DAT_KEY);
   tx.oncomplete=()=>resolve();
   tx.onerror=()=>reject(tx.error??new Error('Не удалось сохранить файлы шрифта.'));
   tx.onabort=()=>reject(tx.error??new Error('Сохранение файлов шрифта отменено.'));
  });
 }finally{db.close();}
}
export async function clearMsklFontFiles():Promise<void>{
 const db=await openDb();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
   store.delete(TXD_KEY);store.delete(DAT_KEY);
   tx.oncomplete=()=>resolve();
   tx.onerror=()=>reject(tx.error??new Error('Не удалось удалить локальные шрифты.'));
   tx.onabort=()=>reject(tx.error??new Error('Удаление локальных шрифтов отменено.'));
  });
 }finally{db.close();}
}
