// Load the same action handler that GameProvider gives React. Stop at the
// provider so the test never loads a view, cloud client or storage adapter.
import { readFileSync } from 'node:fs';

const source=new URL('../src/state/GameContext.js',import.meta.url);
const script=readFileSync(source,'utf8')
  .split('export function GameProvider')[0]
  .replace(/^const GameContext = .*$/m,'')
  .replace(/^import .* from '(react|react-native|\.\.\/components\/PracticeBanner|\.\/storage|\.\/cloudSave|\.\.\/screens\/placeMemory)';$/gm,'')
  .replace(/from '(\.[^']+)'/g,(_,path)=>{
    const target=path==='../modules'?path+'/index':path;
    return 'from '+JSON.stringify(new URL(target+'.js',source).href);
  });
const url='data:text/javascript;base64,'+Buffer.from(script+'\nexport default journeyReducer;').toString('base64');
export default (await import(url)).default;
