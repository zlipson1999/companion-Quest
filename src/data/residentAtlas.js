// Current player kits, residents and stationary opponents.
import { fieldRegistry } from './fieldArt';
export const ILLUSTRATED_PEOPLE = {
  "coach_maple:default": { source: require("../../assets/illustrated/characters/coach-maple-default.png"), "sheet":[1448,1086],"frames":[[110,33,190,322],[444,33,190,323],[794,31,195,325],[1148,33,190,323],[112,388,190,331],[439,389,195,325],[793,388,206,326],[1148,390,190,329],[110,740,192,327],[429,741,205,326],[793,741,207,327],[1148,741,190,326]],"extent":[207,331],"aspect":1.5 },
  "hero_man:grove": { source: require("../../assets/illustrated/characters/hero-man-grove.png"), "sheet":[1448,1086],"frames":[[123,34,182,318],[447,34,199,318],[799,34,182,318],[1140,34,186,318],[125,387,183,321],[444,387,196,316],[797,387,186,316],[1142,386,186,322],[125,740,183,323],[446,739,198,319],[798,739,197,319],[1140,739,187,324]],"extent":[199,324],"aspect":1.5 },
  "hero_man:pace": { source: require("../../assets/illustrated/characters/hero-man-pace.png"), "sheet":[1448,1086],"frames":[[121,31,186,322],[447,31,200,322],[798,31,187,322],[1140,31,188,322],[124,386,186,326],[444,385,198,320],[797,385,188,319],[1141,385,188,326],[124,738,186,329],[446,738,197,322],[799,737,198,323],[1140,738,189,329]],"extent":[200,329],"aspect":1.5 },
  "hero_man:spark": { source: require("../../assets/illustrated/characters/hero-man-spark.png"), "sheet":[1448,1086],"frames":[[119,32,189,321],[447,31,200,323],[796,31,188,323],[1140,31,191,323],[120,386,188,328],[443,384,197,322],[796,384,192,322],[1140,384,194,330],[120,738,187,327],[446,737,197,323],[799,737,200,323],[1141,737,192,328]],"extent":[200,330],"aspect":1.5 },
  "hero_nonbinary:grove": { source: require("../../assets/illustrated/characters/hero-nonbinary-grove.png"), "sheet":[1448,1086],"frames":[[117,20,188,332],[446,16,194,336],[796,16,189,336],[1141,19,191,334],[117,376,188,335],[437,377,203,332],[796,377,205,332],[1141,377,191,335],[117,730,189,340],[434,730,206,340],[788,730,212,340],[1141,730,191,340]],"extent":[212,340],"aspect":1.5 },
  "hero_nonbinary:pace": { source: require("../../assets/illustrated/characters/hero-nonbinary-pace.png"), "sheet":[1448,1086],"frames":[[117,19,189,334],[445,15,196,338],[796,16,189,337],[1142,18,190,335],[117,377,189,333],[437,375,205,335],[794,376,206,334],[1141,376,192,334],[117,730,190,339],[433,729,208,340],[789,730,211,339],[1143,730,190,339]],"extent":[211,340],"aspect":1.5 },
  "hero_nonbinary:spark": { source: require("../../assets/illustrated/characters/hero-nonbinary-spark.png"), "sheet":[1448,1086],"frames":[[119,21,186,330],[448,17,192,334],[796,17,187,334],[1143,20,187,331],[119,379,186,330],[437,379,201,329],[796,379,203,328],[1143,379,187,330],[119,731,186,339],[433,731,205,338],[788,731,211,338],[1143,731,190,338]],"extent":[211,339],"aspect":1.5 },
  "hero_rowan:default": { source: require("../../assets/illustrated/characters/hero-rowan-default.png"), "sheet":[1448,1086],"frames":[[125,25,168,332],[448,25,188,332],[793,25,188,332],[1155,25,168,332],[121,382,175,332],[436,382,204,328],[787,382,205,328],[1143,382,185,332],[121,734,174,330],[435,734,211,330],[784,734,212,330],[1148,734,178,330]],"extent":[212,332],"aspect":1.5 },
  "hero_woman:grove": { source: require("../../assets/illustrated/characters/hero-woman-grove.png"), "sheet":[1448,1086],"frames":[[117,16,182,339],[437,15,192,339],[816,16,187,338],[1151,16,176,339],[117,376,182,340],[436,375,193,341],[811,375,193,341],[1142,376,184,340],[117,735,182,338],[436,734,199,339],[810,734,199,338],[1150,735,177,338]],"extent":[199,341],"aspect":1.5 },
  "hero_woman:pace": { source: require("../../assets/illustrated/characters/hero-woman-pace.png"), "sheet":[1448,1086],"frames":[[118,18,179,337],[439,18,189,337],[818,18,184,337],[1151,18,174,337],[119,377,178,339],[437,376,192,340],[811,376,190,340],[1143,378,182,338],[120,736,177,337],[438,736,195,337],[811,736,198,337],[1151,736,175,337]],"extent":[198,340],"aspect":1.5 },
  "hero_woman:spark": { source: require("../../assets/illustrated/characters/hero-woman-spark.png"), "sheet":[1448,1086],"frames":[[118,16,180,336],[438,16,189,337],[820,16,183,337],[1150,16,176,337],[119,375,181,340],[437,376,192,339],[810,375,192,340],[1144,375,182,340],[118,735,181,338],[435,735,201,338],[810,735,201,338],[1150,735,177,338]],"extent":[201,340],"aspect":1.5 },
};
export const ILLUSTRATED_COMPANIONS = {
  ...fieldRegistry,
  "sludgewad": { source: require("../../assets/illustrated/companions-authored/keeper-opponents.png"), "sheet":[2172,724],"mirror":false,"frame":[71,234,554,436] },
  "snoozeghoul": { source: require("../../assets/illustrated/companions-authored/grove-opponents.png"), "sheet":[1536,1024],"mirror":false,"frame":[62,53,403,423] },
  "achefang": { source: require("../../assets/illustrated/companions-authored/grove-opponents.png"), "sheet":[1536,1024],"mirror":false,"frame":[556,41,409,441] },
  "couchlurk": { source: require("../../assets/illustrated/companions-authored/grove-opponents.png"), "sheet":[1536,1024],"mirror":false,"frame":[1041,153,458,323] },
  "brinegnash": { source: require("../../assets/illustrated/companions-authored/grove-opponents.png"), "sheet":[1536,1024],"mirror":false,"frame":[30,652,437,325] },
  "cindergrind": { source: require("../../assets/illustrated/companions-authored/grove-opponents.png"), "sheet":[1536,1024],"mirror":false,"frame":[532,561,459,420] },
  "saltcramp": { source: require("../../assets/illustrated/companions-authored/grove-opponents.png"), "sheet":[1536,1024],"mirror":false,"frame":[1047,617,462,372] },
  "heatgrind": { source: require("../../assets/illustrated/companions-authored/horizon-opponents-a.png"), "sheet":[1536,1024],"mirror":false,"frame":[35,61,442,420] },
  "mirelurk": { source: require("../../assets/illustrated/companions-authored/horizon-opponents-a.png"), "sheet":[1536,1024],"mirror":false,"frame":[553,24,415,457] },
  "nightsnooze": { source: require("../../assets/illustrated/companions-authored/keeper-opponents.png"), "sheet":[2172,724],"mirror":false,"frame":[786,58,546,634] },
  "muterail": { source: require("../../assets/illustrated/companions-authored/horizon-opponents-a.png"), "sheet":[1536,1024],"mirror":false,"frame":[1061,42,419,443] },
  "stillhoof": { source: require("../../assets/illustrated/companions-authored/horizon-opponents-a.png"), "sheet":[1536,1024],"mirror":false,"frame":[45,528,395,474] },
  "skipcomb": { source: require("../../assets/illustrated/companions-authored/horizon-opponents-a.png"), "sheet":[1536,1024],"mirror":false,"frame":[547,546,394,451] },
  "flathorn": { source: require("../../assets/illustrated/companions-authored/horizon-opponents-a.png"), "sheet":[1536,1024],"mirror":false,"frame":[1034,579,465,423] },
  "rootrush": { source: require("../../assets/illustrated/companions-authored/horizon-opponent-rootrush.png"), "sheet":[1254,1254],"mirror":false,"frame":[103,145,1047,1006] },
  "voidglyph": { source: require("../../assets/illustrated/companions-authored/keeper-opponents.png"), "sheet":[2172,724],"mirror":false,"frame":[1528,63,563,616] },
};
export const COMPANION_WALKS = {};
export const COMPANION_REAR_WALKS = {};
