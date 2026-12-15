// Fresh handheld world art. The original illustrations remain as provenance;
// runtime surfaces and props use measured, reference-led pixel atlases.

export const ILLUSTRATED_ATLASES = {
  eastLane: { source: require('../../assets/handheld-world/cohesive-v3/east-lane.png'),
    columns:2, rows:2, width:1254, height:1254,
    frames:[[16,36,593,543],[637,39,601,541],[32,682,563,529],[637,642,607,585]],
    contentBounds:[[3,3,587,537],[3,3,595,535],[3,3,557,523],[3,3,601,579]], bottomInsets:[3,3,3,3] },
  southTunnel: { source: require('../../assets/handheld-world/cohesive-v3/south-tunnel.png'),
    columns:1, rows:1, width:1774, height:887,
    frames:[[12,80,1750,726]], contentBounds:[[3,3,1744,720]], bottomInsets:[3] },
  millHouse: { source: require('../../assets/handheld-world/cohesive-v3/mill-house.png'),
    columns:1, rows:1, width:1327, height:1186,
    frames:[[69,108,1186,952]], contentBounds:[[3,3,1180,946]], bottomInsets:[3] },
  lanePlantings: { source: require('../../assets/handheld-world/cohesive-v3/lane-plantings.png'),
    columns: 3, rows: 2, width: 1536, height: 1024,
    columnEdges: [0, 512, 1024, 1536], rowEdges: [0, 512, 1024],
    contentBounds: [[62, 172, 403, 252], [58, 119, 379, 313], [44, 93, 388, 338],
      [76, 165, 327, 184], [7, 144, 472, 236], [68, 140, 362, 236]],
    bottomInsets: [88, 80, 81, 163, 132, 136] },
  laneFixtures: { source: require('../../assets/handheld-world/cohesive-v3/lane-fixtures.png'),
    columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 314, 627, 941, 1254], rowEdges: [0, 314, 627, 941, 1254],
    contentBounds: [[28, 28, 258, 270], [44, 16, 222, 281], [34, 136, 229, 143], [40, 123, 232, 159],
      [78, 29, 165, 264], [114, 14, 93, 284], [88, 71, 128, 218], [8, 91, 290, 178],
      [29, 17, 257, 270], [27, 30, 255, 257], [44, 65, 219, 213], [7, 86, 290, 172],
      [33, 41, 239, 231], [22, 89, 261, 157], [19, 16, 272, 250], [37, 94, 241, 142]],
    bottomInsets: [16, 17, 35, 32, 20, 15, 24, 44, 27, 27, 36, 56, 41, 67, 47, 77] },
  laneGarden: { source: require('../../assets/handheld-world/cohesive-v3/lane-garden.png'),
    columns: 2, rows: 2, width: 1254, height: 1254,
    columnEdges: [0, 627, 1254], rowEdges: [0, 627, 1254],
    contentBounds: [[64, 168, 512, 356], [23, 156, 549, 366], [64, 59, 513, 479], [62, 226, 469, 177]],
    bottomInsets: [103, 105, 89, 224] },
  gymWallBoards: { source: require('../../assets/handheld-world/cohesive-v3/gym-wall-boards.png'),
    columns: 3, rows: 1, width: 2172, height: 724,
    frames: [[0, 0, 724, 724], [724, 0, 724, 724], [1448, 0, 724, 724]],
    contentBounds: [[71, 256, 582, 235], [75, 256, 577, 235], [66, 269, 599, 211]],
    bottomInsets: [233, 233, 244] },
  gardenPlanting: { source: require('../../assets/handheld-world/cohesive-v3/garden-planting.png'),
    columns: 3, rows: 1, width: 2172, height: 724,
    frames: [[0, 0, 750, 724], [750, 0, 806, 724], [1556, 0, 616, 724]],
    contentBounds: [[35, 253, 688, 389], [27, 196, 751, 452], [37, 44, 533, 615]],
    bottomInsets: [82, 76, 65] },
  townDirectional: { source: require('../../assets/handheld-world/cohesive-v3/town-directional.png'),
    columns: 3, rows: 1, width: 2172, height: 724,
    frames: [[0, 0, 724, 724], [724, 0, 724, 724], [1448, 0, 724, 724]],
    contentBounds: [[226, 80, 362, 595], [67, 171, 599, 498], [120, 55, 449, 616]],
    bottomInsets: [49, 55, 53] },
  townWellness: { source: require('../../assets/handheld-world/cohesive-v3/town-wellness.png'),
    columns: 3, rows: 1, width: 2172, height: 724,
    frames: [[0, 0, 724, 724], [724, 0, 724, 724], [1448, 0, 724, 724]],
    contentBounds: [[96, 17, 568, 664], [117, 40, 455, 638], [9, 201, 619, 470]],
    bottomInsets: [43, 46, 53] },
  homeDetail: { source: require('../../assets/handheld-world/cohesive-v3/home-detail.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 340, 600, 942, 1254], rowEdges: [0, 324, 632, 904, 1254],
    frames: [[0, 0, 340, 324], [340, 0, 260, 324], [600, 0, 342, 324], [942, 0, 312, 324], [0, 324, 307, 308], [307, 324, 333, 308], [640, 324, 305, 308], [945, 324, 309, 308], [0, 632, 314, 272], [314, 632, 314, 272], [628, 632, 303, 272], [931, 632, 323, 272], [0, 904, 316, 350], [316, 904, 300, 350], [616, 904, 327, 350], [943, 904, 311, 350]],
    bottomInsets: [42, 34, 40, 34, 32, 70, 80, 67, 52, 52, 38, 39, 54, 84, 99, 70],
    contentBounds: [[23, 101, 267, 183], [52, 72, 152, 220], [58, 110, 241, 176], [44, 55, 211, 237], [27, 32, 261, 246], [20, 65, 281, 175], [32, 40, 216, 190], [58, 36, 177, 207], [23, 45, 267, 177], [25, 51, 256, 171], [33, 30, 241, 206], [30, 51, 264, 184], [25, 38, 264, 260], [28, 91, 244, 177], [28, 103, 272, 150], [28, 56, 240, 226]] },
  laneHome: { source: require('../../assets/handheld-world/cohesive-v3/lane-home-depth.png'),
    columns: 1, rows: 1, width: 1254, height: 1254,
    frames: [[79, 58, 1091, 1128]], contentBounds: [[3, 3, 1085, 1122]], bottomInsets: [3] },
  laneFitness: { source: require('../../assets/handheld-world/cohesive-v3/lane-fitness-depth.png'),
    columns: 1, rows: 1, width: 1561, height: 1008,
    frames: [[104, 45, 1377, 910]], contentBounds: [[3, 3, 1371, 904]], bottomInsets: [3] },
  gardenCottage: { source: require('../../assets/handheld-world/cohesive-v3/lane-cottage.png'),
    columns: 1, rows: 1, width: 1536, height: 1024,
    frames: [[149, 76, 1238, 885]], contentBounds: [[3, 3, 1232, 879]], bottomInsets: [3] },
  nature: { source: require('../../assets/handheld-world/nature.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 318, 620, 942, 1254], rowEdges: [0, 353, 635, 937, 1254],
    frames: [[0, 0, 318, 353], [318, 0, 302, 353], [620, 0, 322, 353], [942, 0, 312, 353], [0, 353, 323, 282], [323, 353, 305, 282], [628, 353, 319, 282], [947, 353, 307, 282], [0, 635, 300, 302], [300, 635, 340, 302], [640, 635, 280, 302], [920, 635, 334, 302], [0, 937, 312, 317], [312, 937, 318, 317], [630, 937, 309, 317], [939, 937, 315, 317]],
    bottomInsets: [48, 50, 48, 60, 70, 57, 63, 63, 79, 61, 81, 80, 75, 82, 58, 82],
    contentBounds: [[18, 54, 283, 253], [17, 43, 269, 262], [18, 51, 279, 256], [26, 96, 256, 199], [20, 73, 277, 141], [27, 47, 241, 180], [37, 63, 235, 158], [48, 63, 208, 158], [79, 91, 160, 134], [61, 56, 220, 187], [59, 93, 169, 130], [52, 80, 243, 144], [24, 108, 267, 136], [23, 103, 270, 134], [27, 60, 252, 201], [31, 101, 255, 136]] },
  environment: { source: require('../../assets/handheld-world/cohesive-v3/environment.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 328, 624, 937, 1254], rowEdges: [0, 316, 621, 937, 1254],
    frames: [[0, 0, 328, 316], [328, 0, 296, 316], [624, 0, 313, 316], [937, 0, 317, 316], [0, 316, 334, 305], [334, 316, 292, 305], [626, 316, 286, 305], [912, 316, 342, 305], [0, 621, 276, 316], [276, 621, 354, 316], [630, 621, 326, 316], [956, 621, 298, 316], [0, 937, 314, 317], [314, 937, 312, 317], [626, 937, 313, 317], [939, 937, 315, 317]],
    bottomInsets: [14, 15, 27, 28, 32, 27, 25, 59, 19, 32, 38, 37, 20, 49, 32, 66],
    contentBounds: [[12, 16, 290, 288], [27, 14, 232, 289], [37, 90, 255, 201], [22, 87, 275, 203], [20, 54, 274, 221], [40, 14, 192, 266], [61, 25, 187, 257], [40, 80, 284, 168], [72, 24, 155, 275], [49, 40, 288, 246], [19, 34, 278, 246], [31, 40, 233, 241], [13, 18, 289, 281], [12, 65, 287, 205], [13, 30, 288, 257], [13, 78, 289, 175]] },
  home: { source: require('../../assets/handheld-world/cohesive-v3/home.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 305, 634, 938, 1254], rowEdges: [0, 319, 627, 939, 1254],
    frames: [[0, 0, 305, 319], [305, 0, 329, 319], [634, 0, 304, 319], [938, 0, 316, 319], [0, 319, 326, 308], [326, 319, 300, 308], [626, 319, 300, 308], [926, 319, 328, 308], [0, 627, 404, 312], [404, 627, 245, 312], [649, 627, 267, 312], [916, 627, 338, 312], [0, 939, 348, 315], [348, 939, 264, 315], [612, 939, 328, 315], [940, 939, 314, 315]],
    bottomInsets: [18, 31, 32, 18, 17, 16, 16, 16, 19, 31, 19, 27, 19, 24, 24, 25],
    contentBounds: [[83, 43, 183, 260], [40, 77, 252, 213], [39, 65, 220, 224], [46, 23, 222, 280], [41, 40, 238, 253], [47, 37, 194, 257], [61, 22, 189, 272], [50, 17, 244, 277], [40, 20, 335, 275], [29, 41, 153, 242], [64, 15, 137, 280], [67, 43, 221, 244], [25, 18, 280, 280], [43, 18, 160, 275], [61, 31, 218, 262], [50, 31, 215, 261]] },
  gym: { source: require('../../assets/handheld-world/cohesive-v3/gym.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 324, 656, 903, 1254], rowEdges: [0, 310, 622, 938, 1254],
    frames: [[0, 0, 324, 310], [324, 0, 332, 310], [656, 0, 247, 310], [903, 0, 351, 310], [0, 310, 302, 312], [302, 310, 304, 312], [606, 310, 342, 312], [948, 310, 306, 312], [0, 622, 298, 316], [298, 622, 332, 316], [630, 622, 308, 316], [938, 622, 316, 316], [0, 938, 314, 316], [314, 938, 322, 316], [636, 938, 332, 316], [968, 938, 286, 316]],
    bottomInsets: [22, 50, 31, 23, 20, 29, 58, 26, 22, 48, 24, 34, 43, 43, 32, 26],
    contentBounds: [[23, 29, 283, 261], [20, 80, 251, 182], [61, 43, 132, 238], [55, 23, 275, 266], [67, 25, 186, 269], [50, 30, 228, 255], [27, 72, 296, 184], [21, 21, 257, 267], [56, 25, 208, 271], [35, 63, 274, 207], [23, 20, 260, 274], [27, 39, 261, 245], [13, 58, 289, 217], [12, 39, 289, 236], [22, 35, 252, 251], [59, 20, 135, 272]] },
  trailA: { source: require('../../assets/handheld-world/biomes-a.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 310, 626, 946, 1254], rowEdges: [0, 338, 626, 949, 1254],
    frames: [[0, 0, 310, 338], [310, 0, 316, 338], [626, 0, 320, 338], [946, 0, 308, 338], [0, 338, 322, 288], [322, 338, 305, 288], [627, 338, 303, 288], [930, 338, 324, 288], [0, 626, 328, 323], [328, 626, 278, 323], [606, 626, 333, 323], [939, 626, 315, 323], [0, 949, 316, 305], [316, 949, 312, 305], [628, 949, 308, 305], [936, 949, 318, 305]],
    bottomInsets: [39, 51, 50, 50, 30, 31, 31, 30, 33, 32, 35, 39, 32, 32, 34, 34],
    contentBounds: [[48, 19, 229, 282], [35, 82, 251, 207], [30, 119, 249, 171], [41, 41, 223, 249], [22, 66, 281, 194], [19, 39, 259, 220], [28, 55, 252, 204], [24, 89, 277, 171], [23, 63, 268, 229], [39, 29, 202, 264], [38, 83, 271, 207], [25, 97, 269, 189], [19, 36, 277, 239], [20, 83, 269, 192], [23, 97, 261, 176], [24, 31, 269, 242]] },
  trailB: { source: require('../../assets/handheld-world/biomes-b.png'), columns: 4, rows: 4, width: 1254, height: 1254,
    columnEdges: [0, 360, 590, 930, 1254], rowEdges: [0, 318, 620, 938, 1254],
    frames: [[0, 0, 360, 318], [360, 0, 230, 318], [590, 0, 340, 318], [930, 0, 324, 318], [0, 318, 310, 302], [310, 318, 322, 302], [632, 318, 298, 302], [930, 318, 324, 302], [0, 620, 310, 318], [310, 620, 312, 318], [622, 620, 324, 318], [946, 620, 308, 318], [0, 938, 304, 316], [304, 938, 303, 316], [607, 938, 315, 316], [922, 938, 332, 316]],
    bottomInsets: [19, 26, 21, 26, 33, 27, 39, 23, 29, 22, 44, 42, 36, 48, 36, 57],
    contentBounds: [[29, 27, 282, 274], [50, 18, 125, 276], [56, 91, 254, 208], [30, 94, 270, 200], [29, 61, 262, 210], [20, 17, 286, 260], [16, 110, 262, 155], [20, 31, 291, 250], [26, 30, 268, 261], [18, 23, 280, 275], [14, 111, 286, 165], [25, 78, 245, 200], [67, 30, 196, 252], [41, 87, 228, 183], [35, 20, 257, 262], [24, 53, 299, 208]] },
};

const MATERIAL_SHEET = require('../../assets/handheld-world/cohesive-v3/materials.png');
const LANE_MATERIAL_SHEET = require('../../assets/handheld-world/cohesive-v3/lane-materials.png');
const laneMaterial = (x, y) => ({ source: LANE_MATERIAL_SHEET, width: 627, height: 627, sheet: [1254, 1254], frame: [x, y, 627, 627] });
export const GROUND_MATERIALS = {
  laneGrass: laneMaterial(0, 0),
  lanePaving: laneMaterial(627, 0),
  laneLoam: laneMaterial(0, 627),
  laneWater: laneMaterial(627, 627),
  wood: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [2, 2, 414, 414]},
  rubber: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [420, 2, 414, 414]},
  paving: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [838, 2, 414, 414]},
  grass: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [2, 420, 414, 414]},
  earth: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [420, 420, 414, 414]},
  water: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [838, 420, 414, 414]},
  plaster: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [2, 838, 414, 414]},
  fabric: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [420, 838, 414, 414]},
  masonry: {"source": MATERIAL_SHEET, "width": 414, "height": 414, "sheet": [1254, 1254], "frame": [838, 838, 414, 414]},
};

const ENVIRONMENT = [
  'broadleaf', 'pine', 'shrub', 'rocks',
  'parkBench', 'lantern', 'signpost', 'fence',
  'mailbox', 'flowers', 'tallGrass', 'reeds',
  'trailGate', 'stoneSteps', 'fountain', 'gardenWall',
];
const HOME_DETAIL = [
  'sofaBack', 'chairBack', 'coffeeTable', 'armchair',
  'curtainedWindow', 'wallShelf', 'landscapeFrame', 'wallClock',
  'wovenRug', 'roundRug', 'herbPots', 'windowBox',
  'fireplace', 'storageChest', 'readingBench', 'pottedFern',
];
const HOME = [
  'bed', 'sofa', 'diningTable', 'bookshelf',
  'kitchenCounter', 'oven', 'fridge', 'wardrobe',
  'desk', 'chair', 'floorLamp', 'plant',
  'stairs', 'nightstand', 'television', 'sink',
];
const GYM = [
  'powerRack', 'dumbbellRack', 'flatBench', 'cableMachine',
  'treadmill', 'bike', 'rower', 'elliptical',
  'stairclimber', 'kettlebells', 'pullupRig', 'medicineBalls',
  'reception', 'smoothieBar', 'lockers', 'waterStation',
];
const TRAIL_A = [
  'snowPine', 'snowRock', 'snowShrub', 'iceSpire',
  'coastShrub', 'basaltStack', 'coastReeds', 'shellRock',
  'mesaRock', 'cactus', 'dryScrub', 'obsidianRock',
  'volcanicBasalt', 'emberRock', 'ashShrub', 'mineralVent',
];
const TRAIL_B = [
  'mangroveRoots', 'cypress', 'lotusReeds', 'mossRock',
  'quartzRock', 'windPine', 'heather', 'mountainCrag',
  'appleTree', 'amberTree', 'flowerHedge', 'orchardShrub',
  'moonstonePillar', 'glowCrystal', 'petrifiedTree', 'stoneArch',
];

const NATURE = [
  'canopy_oak', 'canopy_pine', 'canopy_mixed', 'moss_rocks',
  'log_horizontal', 'log_diagonal', 'stump', 'ferns',
  'mushrooms', 'reeds_patch', 'grass_tuft', 'wildflowers',
  'root_arch', 'rock_wall', 'saplings', 'driftwood',
];

export const ILLUSTRATED_SPRITES = {};
for (const [atlas, names] of [['eastLane',['pottingShed','workshop','caravan','leagueHall']],['southTunnel',['southTunnel']], ['millHouse',['millHouse']], ['laneHome', ['cottage']], ['laneFitness', ['fitnessHall']], ['gardenCottage', ['gardenCottage']],
  ['lanePlantings', ['laneFernClump', 'laneBlossoms', 'laneCattails', 'laneLilies', 'laneGroundcover', 'laneMarigolds']],
  ['laneFixtures', ['laneBroadleaf', 'lanePine', 'laneWildflowers', 'laneReeds', 'laneSign', 'laneLantern',
    'laneMailbox', 'laneFence', 'laneTrailGate', 'laneWellnessBoard', 'laneTap', 'laneStretchRail',
    'lanePondBench', 'laneGardenBench', 'laneFountain', 'laneRocks']],
  ['laneGarden', ['laneHerbBed', 'laneFlowerBed', 'laneTrellis', 'laneSteppingStone']],
  ['gymWallBoards', ['gymTrainingBoard', 'gymFriendsBoard', 'gymNamePlaque']],
  ['gardenPlanting', ['gardenHerbs', 'gardenFlowers', 'gardenTrellis']],
  ['townDirectional', ['pondBenchWest', 'gardenBenchNorth', 'pondTapEast']],
  ['townWellness', ['wellnessBoard', 'pondTap', 'stretchRail']],
  ['homeDetail', HOME_DETAIL], ['environment', ENVIRONMENT], ['home', HOME], ['gym', GYM],
  ['trailA', TRAIL_A], ['trailB', TRAIL_B], ['nature', NATURE]]) {
  const { columns, columnEdges, rowEdges, frames, bottomInsets, contentBounds } = ILLUSTRATED_ATLASES[atlas];
  names.forEach((name, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    ILLUSTRATED_SPRITES[name] = { atlas, column, row, bottomInset: bottomInsets[index], contentBounds: contentBounds[index], frame: frames ? frames[index] : [
      columnEdges[column], rowEdges[row],
      columnEdges[column + 1] - columnEdges[column], rowEdges[row + 1] - rowEdges[row],
    ] };
  });
}

// Explicit crop seams follow the clear alpha between objects, preserving every
// root, chair leg and equipment handle without changing any PNG pixels.

export const OUTDOOR_PROP_CODES = {
  T: 'broadleaf', '*': 'rocks', ',': 'flowers', '^': 'tallGrass',
  i: 'signpost', '!': 'lantern', '+': 'parkBench', '%': 'mailbox', '-': 'fence', G: 'trailGate',
  '@': 'wellnessBoard', '&': 'pondTap', '?': 'stretchRail',
  '1': 'gardenHerbs', '2': 'gardenFlowers', '3': 'gardenTrellis', ';': 'fountain',
};
export const HOME_PROP_CODES = {
  e: 'bed', E: 'bed', f: 'sofa', a: 'diningTable', o: 'bookshelf',
  n: 'kitchenCounter', c: 'sink', u: 'oven', F: 'fridge', P: 'wardrobe',
  k: 'desk', m: 'chair', l: 'floorLamp', p: 'plant',
  s: 'stairs', g: 'nightstand', v: 'television', x: 'diningTable',
};
export const GYM_PROP_CODES = {
  R: 'powerRack', b: 'dumbbellRack', B: 'flatBench', K: 'cableMachine',
  t: 'treadmill', c: 'bike', q: 'rower', m: 'elliptical', x: 'stairclimber',
  j: 'kettlebells', U: 'pullupRig', S: 'pullupRig', Q: 'medicineBalls',
  N: 'reception', J: 'smoothieBar', I: 'smoothieBar', L: 'lockers', w: 'waterStation',
  z: 'dumbbellRack',
};

// These are drawn as architecture or functional wall details, not loose props.
export const ILLUSTRATED_STRUCTURE_CODES = new Set(['W', '=', '|', 'M', 'H', 'h', 'Y', 'y', 'D', 'd', 'X', '$', 'V', 'O', 'Z', 'r']);
export const ILLUSTRATED_GROUND_CODES = new Set(['.', '#', '~', ':']);
export const ILLUSTRATED_ACTOR_CODES = new Set(['C', 'A']);

export function illustrationForCode(mapId, code) {
  if (mapId === 'home') return HOME_PROP_CODES[code] || null;
  if (mapId === 'gym') return GYM_PROP_CODES[code] || null;
  return OUTDOOR_PROP_CODES[code] || null;
}

export function isIllustratedCode(mapId, code) {
  return !!illustrationForCode(mapId, code)
    || ILLUSTRATED_STRUCTURE_CODES.has(code)
    || ILLUSTRATED_GROUND_CODES.has(code)
    || ILLUSTRATED_ACTOR_CODES.has(code);
}

// A pure description of the authored object at each cell. It never changes a
// collision or interaction. Adjacent parts of one sofa/desk/bar are one object,
// and the two bed cells keep one image with the feet over the second cell.
export function illustratedObjects(map) {
  const objects = (map.furnishings || []).filter(item => !item.drawnSeparately).map((item) => ({ ...item }));
  const seen = new Set();
  for (const object of objects) {
    for (let y = object.y; y < object.y + object.height; y += 1) {
      for (let x = object.x; x < object.x + object.width; x += 1) seen.add(`${x},${y}`);
    }
  }
  const codeAt = (x, y) => (map.grid[y] || '')[x] || '';
  const groupFor = (code) => {
    if (map.id === 'home' && ['f', 'P'].includes(code)) return code;
    if (map.id === 'gym' && ['N', 'L', 'J', 'I'].includes(code)) return code === 'I' ? 'J' : code;
    return null;
  };
  map.grid.forEach((row, y) => {
    [...row].forEach((code, x) => {
      const key = `${x},${y}`;
      if (seen.has(key)) return;
      const name = illustrationForCode(map.id, code);
      if (!name) return;
      if (map.id === 'home' && code === 'E' && codeAt(x, y - 1) === 'e') return;
      let width = 1;
      let height = 1;
      const group = groupFor(code);
      if (group) {
        while (groupFor(codeAt(x + width, y)) === group) {
          seen.add(`${x + width},${y}`);
          width += 1;
        }
      }
      if (map.id === 'home' && code === 'e' && codeAt(x, y + 1) === 'E') height = 2;
      objects.push({ code, name, x, y, width, height });
    });
  });
  return objects;
}
