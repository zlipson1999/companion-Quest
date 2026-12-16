import {useEffect} from 'react';
import {Platform} from 'react-native';
import {useKeepAwake} from 'expo-keep-awake';

// Screen wake is optional in Safari, embedded browsers and battery saver.
// A denied request has no lease to release. An async grant can also arrive
// after navigation, or after the browser has hidden this page.
function useWebSessionAwake() {
  useEffect(()=>{
    if (typeof document==='undefined' || typeof navigator==='undefined' || !navigator.wakeLock?.request) return;
    let lease,version=0;
    const release=lock=>{if(lock&&!lock.released)void lock.release().catch(()=>{});};
    const reset=()=>{
      version++;
      release(lease);
      lease=undefined;
    };
    const visible=async()=>{
      reset();
      if(document.hidden)return;
      const ticket=version;
      try {
        const lock=await navigator.wakeLock.request('screen');
        if(ticket!==version || document.hidden)release(lock);
        else lease=lock;
      } catch { /* Resume the activity with normal display settings. */ }
    };
    document.addEventListener('visibilitychange',visible);
    visible();
    return ()=>{document.removeEventListener('visibilitychange',visible);reset();};
  },[]);
}
export const useSessionAwake=Platform.OS==='web'?useWebSessionAwake:useKeepAwake;
