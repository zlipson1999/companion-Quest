// Persistence via AsyncStorage. The whole game state is one JSON blob. Saves
// are best-effort and never throw into the UI.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { canSaveState, storageKeysFor } from './practice';

const { save: SAVE_KEY, cardio: CARDIO_DRAFT_KEY } = storageKeysFor();

const BACKUP_KEY=SAVE_KEY+'.previous';
let queue=Promise.resolve();
function queued(job){
  const result=queue.then(job).catch(()=>false);
  queue=result;
  return result;
}
function decode(raw){
  try{
    const s=JSON.parse(raw);
    if(!canSaveState(s)||typeof s!=='object'||Array.isArray(s))return null;
    if(!s.started&&!s.version&&!s.companion)return null;
    if(s.started&&!(Array.isArray(s.party)&&s.party.length&&s.party.every(m=>m&&typeof m.id==='string'))&&!s.companion?.id)return null;
    return s;
  }catch(e){return null;}
}
export async function loadGame(){
  await queue;
  for(const key of [SAVE_KEY,BACKUP_KEY]){
    try{
      const saved=decode(await AsyncStorage.getItem(key));
      if(saved)return saved;
    }catch(e){/* Try the other generation. */}
  }
  return null;
}
export async function saveGame(state){
  if(!canSaveState(state))return false;
  return queued(async()=>{
    const data=JSON.stringify(state);
    if(!decode(data))return false;
    const raw=await AsyncStorage.getItem(SAVE_KEY);
    if(data===raw)return true;
    const previous=decode(raw);
    // Never resurrect an exchanged party through the recovery slot.
    if(previous&&(previous.meta?.exchangeRev||0)===(state.meta?.exchangeRev||0)){
      try{await AsyncStorage.setItem(BACKUP_KEY,raw);}catch(e){/* Prioritize the current journey if storage is tight. */}
    }else if(state.meta?.exchangeRev){
      await AsyncStorage.setItem(BACKUP_KEY,data);
    }
    await AsyncStorage.setItem(SAVE_KEY,data);
    return true;
  });
}

export async function clearGame(){
  return queued(async()=>{
    await Promise.all([SAVE_KEY,BACKUP_KEY,CARDIO_DRAFT_KEY].map(key=>AsyncStorage.removeItem(key)));
    return true;
  });
}

export async function loadCardioDraft() {
  try {
    const raw = await AsyncStorage.getItem(CARDIO_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export async function saveCardioDraft(draft) {
  try {
    await AsyncStorage.setItem(CARDIO_DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch (e) {
    return false;
  }
}

export async function clearCardioDraft() {
  try {
    await AsyncStorage.removeItem(CARDIO_DRAFT_KEY);
    return true;
  } catch (e) {
    return false;
  }
}

export default {
  loadGame, saveGame, clearGame, loadCardioDraft, saveCardioDraft, clearCardioDraft,
};
