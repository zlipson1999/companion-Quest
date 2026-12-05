// Original vector redraws for the handheld presentation. These paths describe
// objects and UI emblems only; people and companions always use authored art.
// A shared 64-unit canvas, dark contour and small cel highlights stay readable
// at 24–64 points without importing the archived painted item masters.

export const ICON_PALETTE = {
  ink: '#203e52', ivory: '#fff6db', paper: '#edf6ee', gold: '#edbd59', goldDark: '#b77a36',
  teal: '#3c9d94', tealDark: '#286b74', sky: '#83cfe3', blue: '#478cb5',
  green: '#70ad68', greenDark: '#397653', lime: '#b6d477', pink: '#e88cac',
  berry: '#ac5589', plum: '#72659e', orange: '#e99a55', brown: '#a7784d',
};

const C = ICON_PALETTE;
const path = (d, fill = 'none', stroke = C.ink, strokeWidth = 2.4, extra = {}) => ({
  type: 'path', d, fill, stroke, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', ...extra,
});
const circle = (cx, cy, r, fill, stroke = C.ink, strokeWidth = 2.4) => ({ type: 'circle', cx, cy, r, fill, stroke, strokeWidth });
const ellipse = (cx, cy, rx, ry, fill, stroke = C.ink, strokeWidth = 2.4) => ({ type: 'ellipse', cx, cy, rx, ry, fill, stroke, strokeWidth });
const rect = (x, y, width, height, rx, fill, stroke = C.ink, strokeWidth = 2.4) => ({ type: 'rect', x, y, width, height, rx, fill, stroke, strokeWidth });
const group = (transform, children) => ({ type: 'g', transform, children });
const line = (d, color = C.ink, width = 2.4) => path(d, 'none', color, width);
const shine = (d) => line(d, C.ivory, 2.6);
const leaf = (fill = C.green) => [
  path('M15 49 C8 29 22 13 49 10 C54 34 39 51 15 49Z', fill),
  line('M15 49 Q29 31 43 18 M26 36 L24 24 M34 27 L44 28', C.greenDark, 2.4),
  shine('M18 35 Q20 25 29 20'),
];
const drop = (fill = C.sky) => [
  path('M32 8 C26 19 15 29 15 40 A17 17 0 0 0 49 40 C49 29 38 19 32 8Z', fill),
  path('M21 44 Q27 54 39 48', 'none', C.blue, 4),
  shine('M23 34 Q24 29 28 24'),
];
const barbell = [
  rect(16, 27, 32, 10, 3, C.gold),
  rect(8, 21, 9, 22, 3, C.blue), rect(15, 17, 9, 30, 3, C.tealDark),
  rect(40, 17, 9, 30, 3, C.tealDark), rect(48, 21, 8, 22, 3, C.blue),
  shine('M18 22 V40 M43 22 V40'), line('M29 29 V35 M35 29 V35', C.goldDark, 1.8),
];
const moon = [
  path('M40 10 C23 8 12 22 16 37 C20 52 38 56 50 43 C34 47 22 29 40 10Z', C.gold),
  shine('M27 16 Q17 26 22 36'),
  path('M49 13 L51 18 L56 20 L51 22 L49 27 L47 22 L42 20 L47 18Z', C.ivory, C.goldDark, 1.6),
];
const bowl = [
  path('M19 31 C13 28 14 19 22 22 C19 12 31 11 33 23 C37 14 47 19 42 29Z', C.green),
  path('M43 21 C44 16 48 14 52 14', 'none', C.brown, 3),
  circle(44, 28, 8, C.orange), circle(27, 29, 7, C.ivory),
  path('M10 34 H54 C52 50 43 55 32 55 C21 55 12 50 10 34Z', C.ivory),
  path('M15 40 Q32 48 49 40', 'none', C.teal, 5),
  line('M26 49 H38', C.goldDark, 2),
];
const bottle = [
  path('M24 14 H40 V23 C48 26 48 30 47 49 Q46 57 32 57 Q18 57 17 49 C16 30 16 26 24 23Z', C.sky),
  path('M20 37 Q32 41 44 37 V48 Q43 53 32 53 Q21 53 20 48Z', C.teal, 'none'),
  rect(23, 9, 18, 9, 3, C.brown), rect(22, 18, 20, 6, 2, C.ivory),
  path('M39 23 Q50 19 56 32 Q45 35 39 23Z', C.green),
  line('M40 24 L50 29', C.greenDark, 1.5), shine('M23 31 V42'),
];
const shoe = [
  path('M13 20 L25 18 Q26 30 35 32 L47 36 Q55 38 55 46 L51 50 H11 Q7 47 9 38Z', C.green),
  path('M12 36 Q20 40 28 41 L44 41 Q48 41 53 44 L53 49 H12 L8 45Z', C.ivory),
  path('M15 22 L18 32 L27 36', 'none', C.gold, 5),
  line('M28 29 L24 33 M33 32 L29 36 M38 35 L34 39', C.ivory, 2.6),
  line('M13 54 H33 M39 54 H47', C.goldDark, 2.5),
];
const calm = [
  ellipse(32, 48, 23, 8, C.sky), ellipse(32, 47, 15, 4, C.teal),
  path('M30 44 C13 30 29 21 33 9 C51 25 45 38 30 44Z', C.ivory),
  path('M30 44 Q37 27 33 15', 'none', C.teal, 3),
  line('M11 32 L8 29 M51 30 L54 27', C.gold, 2.7),
];
const calendar = [
  path('M28 43 Q28 52 17 57 M32 43 V59 M36 43 Q37 54 47 57 M26 51 L23 58 M40 52 L42 60', 'none', C.brown, 4),
  rect(12, 13, 40, 31, 5, C.ivory), rect(12, 13, 40, 11, 4, C.brown),
  line('M22 10 V19 M32 10 V19 M42 10 V19', C.gold, 3.4),
  line('M18 32 L21 35 L26 29 M29 32 L32 35 L37 29 M40 32 L43 35 L48 29', C.greenDark, 2.5),
  path('M18 50 Q8 50 9 42 Q18 42 18 50 M46 50 Q55 50 55 42 Q46 42 46 50', C.green),
];
const check = [path('M15 31 L27 43 L51 17 L56 23 L27 53 L9 37Z', C.green), shine('M17 32 L27 42 L49 20')];

function smoothie(color, highlight, berry = false) {
  return [
    path('M18 25 H47 L43 55 Q32 61 22 55Z', C.ivory),
    path('M20 35 H45 L43 48 Q32 51 22 48Z', color),
    ellipse(32, 25, 19, 7, color), ellipse(32, 22, 17, 5, highlight),
    path(berry ? 'M25 20 L20 7 L25 5 L31 20 M37 20 L43 6 L48 8 L43 22' : 'M35 22 L42 5 L47 7 L41 23', highlight),
    ...(berry ? [circle(24, 22, 2.4, color, C.ink, 1.3), circle(33, 25, 2.5, color, C.ink, 1.3)] : []),
    shine('M24 40 L25 46'), line('M27 55 H38', highlight, 2),
  ];
}

const itemArt = {
  item_apple: [
    path('M31 22 C13 13 6 26 11 42 C14 56 24 60 32 54 C42 61 53 50 55 37 C57 23 46 16 34 23Z', C.pink),
    path('M13 39 Q25 47 35 37 Q44 50 52 39 Q47 59 33 54 Q21 59 13 39Z', C.gold, 'none'),
    path('M32 23 Q34 13 29 9', 'none', C.brown, 4),
    path('M35 17 Q38 5 54 8 Q50 22 35 17Z', C.green),
    line('M37 16 L48 11', C.greenDark, 1.8), shine('M17 29 Q20 24 24 25'),
  ],
  item_water: bottle,
  item_energybar: [
    path('M8 23 L14 18 L12 14 L19 15 L20 10 L26 14 L48 35 L53 35 L51 41 L57 44 L51 46 L51 52 L45 50 L41 55 L37 49 L15 28 L9 28Z', C.gold),
    path('M18 20 L24 15 L47 38 L42 44Z', C.brown),
    path('M17 30 L29 18 L47 36 L35 48Z', C.ivory),
    path('M22 31 L30 23 L42 35 L34 43Z', C.orange, 'none'),
    line('M16 19 L20 23 M42 44 L47 49', C.goldDark, 2),
    circle(22, 19, 2, C.ivory, 'none'), circle(46, 41, 2, C.goldDark, 'none'),
  ],
  item_charm: [
    path('M25 22 C14 6 36 2 39 13 Q41 18 35 23', 'none', C.goldDark, 5),
    path('M25 22 C14 6 36 2 39 13', 'none', C.gold, 2.6),
    path('M32 29 C22 14 7 23 11 35 C14 45 26 51 32 58 C38 51 50 45 53 35 C57 23 42 14 32 29Z', C.gold),
    path('M32 35 C24 22 14 27 17 35 C20 42 29 48 32 51 C38 45 46 40 48 34 C50 27 39 24 32 35Z', C.pink),
    circle(32, 37, 6, C.teal), shine('M21 29 L19 31'),
  ],
  item_knot: [
    path('M17 8 C2 9 10 30 30 39 C48 47 58 26 47 21 C37 17 25 37 27 55', 'none', C.ink, 8),
    path('M17 8 C2 9 10 30 30 39 C48 47 58 26 47 21 C37 17 25 37 27 55', 'none', C.gold, 5),
    path('M46 7 C55 17 37 33 21 37 C5 41 10 19 22 21 C35 23 41 40 43 55', 'none', C.ink, 8),
    path('M46 7 C55 17 37 33 21 37 C5 41 10 19 22 21 C35 23 41 40 43 55', 'none', C.teal, 5),
    path('M31 23 L39 31 L31 39 L23 31Z', C.ivory), path('M31 27 L35 31 L31 35 L27 31Z', C.sky, C.tealDark, 1.5),
    line('M17 11 L20 16 M17 25 L22 27 M38 39 L41 44', C.ivory, 1.7),
  ],
  item_smoothie_green: smoothie(C.green, C.lime),
  item_smoothie_berry: smoothie(C.berry, C.pink, true),
  item_smoothie_gold: smoothie(C.orange, C.gold),
  'second-wind-band': [
    path('M10 24 Q20 13 40 17 L50 27 L44 48 Q28 59 9 46Z', C.green),
    ellipse(25, 24, 16, 7, C.greenDark), path('M10 30 Q22 40 38 31 L36 47 Q23 54 10 45Z', C.teal),
    ellipse(43, 35, 14, 19, C.paper), ellipse(43, 35, 10, 14, C.sky),
    path('M42 44 L40 38 L35 34 L40 34 L41 25 L46 32 L50 32 L47 38Z', C.ivory, C.tealDark, 1.6),
    line('M14 42 L18 44 M22 45 L26 45', C.ivory, 1.6),
  ],
  'morning-dew': [
    path('M24 16 L21 12 L25 6 H39 L43 12 L40 19Z', C.paper),
    path('M25 19 H39 C41 28 50 34 49 43 A17 17 0 0 1 15 43 C14 34 23 27 25 19Z', C.sky),
    path('M20 44 Q29 55 42 44', 'none', C.blue, 4), rect(22, 14, 20, 8, 3, C.ivory),
    shine('M24 32 L21 39'),
  ],
  'pace-token': [
    path('M17 27 C10 0 54 0 47 27', 'none', C.ink, 7), path('M17 27 C10 0 54 0 47 27', 'none', C.brown, 4),
    circle(32, 40, 20, C.ivory), circle(32, 40, 15, C.tealDark),
    path('M32 50 C17 48 22 29 35 31 C45 33 43 46 34 45 C28 44 28 37 33 37', 'none', C.orange, 4),
    shine('M17 37 L19 32'),
  ],
  'momentum-feather': [
    path('M18 49 C7 30 25 12 51 5 L47 20 L51 19 L43 31 L46 31 L35 42 L38 43 L22 51Z', C.orange),
    line('M17 53 Q30 32 45 14 M28 35 L18 30 M34 26 L33 18 M23 43 L35 38', C.goldDark, 2.2),
    circle(17, 53, 7, C.gold), circle(15, 51, 2, C.ivory, 'none'),
  ],
  'hydration-bead': [
    path('M28 11 L30 5 H35 L38 12 C44 23 54 34 48 46 L32 59 L16 46 C10 34 20 22 28 11Z', C.paper),
    path('M32 17 C24 29 19 35 22 43 L32 51 L42 43 C45 35 40 29 32 17Z', C.sky),
    path('M22 41 L32 45 L42 41 L32 51Z', C.teal, C.tealDark, 1.4), shine('M28 28 L25 35'),
  ],
  'recovery-shell': [
    path('M29 7 C49 5 60 24 55 42 C50 57 28 61 13 50 C1 39 7 17 22 10Z', C.blue),
    path('M29 9 C11 14 11 36 26 42 C39 47 50 36 44 25 C39 15 23 20 25 30 C26 35 34 37 35 31', 'none', C.ivory, 4),
    line('M21 12 L25 21 M10 24 L20 26 M11 42 L23 37 M27 55 L29 43 M47 50 L40 40 M56 29 L45 30', C.ivory, 2.6),
    shine('M35 11 Q43 13 47 18'),
  ],
  'steady-cord': [
    ellipse(32, 35, 25, 19, C.blue), ellipse(32, 30, 24, 15, C.sky), ellipse(32, 28, 18, 9, C.tealDark),
    path('M9 36 Q31 61 55 36 M11 44 Q32 63 52 44', 'none', C.sky, 4),
    path('M23 37 L16 42 L24 49 L31 45 L40 50 L48 42 L41 37 L34 42 L30 41Z', C.paper),
    line('M26 40 L22 43 L25 46 M39 41 L43 43 L40 46', C.plum, 2),
    line('M15 23 L17 27 M24 18 L25 22 M35 18 L34 22 M46 23 L44 26', C.ivory, 2),
  ],
  'trail-spark': [
    path('M23 39 L27 16 L47 5 L53 28 L39 47Z', C.gold),
    path('M27 16 L35 25 L47 5 M35 25 L53 28 M35 25 L30 43', 'none', C.goldDark, 2),
    path('M18 35 L25 39 L39 45 L45 41 L43 52 L27 57 L15 47Z', C.orange),
    path('M18 47 L6 51 L12 54 L7 60 L26 53', C.gold), shine('M30 17 L43 10'),
  ],
  'balance-root': [
    circle(32, 32, 24, C.brown), circle(32, 32, 16, C.greenDark),
    path('M13 43 C9 25 25 10 44 16 M22 10 C43 6 56 27 47 45 M53 30 C54 48 31 58 19 47 M37 54 C15 57 3 37 13 22', 'none', C.goldDark, 6),
    path('M32 18 L43 25 L44 38 L32 46 L20 38 L21 25Z', C.green),
    path('M22 25 L32 21 L38 26 L31 33Z', C.lime, 'none'),
    line('M11 48 L7 53 M46 13 L51 8 M52 44 L57 48', C.brown, 3),
  ],
  'form-ribbon': [
    path('M23 5 C8 3 6 19 20 26 C30 32 43 24 48 32 C53 42 28 36 24 47 C21 54 30 60 49 57 L43 48 C33 51 32 48 42 45 C64 40 59 24 44 20 C34 17 18 23 18 15 C18 11 24 14 27 13Z', C.pink),
    line('M12 18 Q19 26 32 23 M49 29 Q56 38 42 41 M27 52 Q32 57 43 54', C.berry, 3),
    shine('M14 10 L18 8 M29 25 L37 24'),
  ],
  'focus-stone': [
    path('M32 6 L47 20 L50 43 L32 58 L14 43 L17 20Z', C.plum),
    path('M32 8 L36 28 L47 20 M36 28 L32 56 M36 28 L16 42', 'none', C.berry, 2),
    path('M24 8 L18 15 L22 20 M40 8 L46 15 L42 20 M15 27 L10 38 L18 43 M49 27 L54 38 L46 43 M22 49 L22 55 L31 59 L42 54 L42 49', 'none', C.ink, 5),
    shine('M26 17 L22 26'),
  ],
  fuelseed: [
    path('M32 5 C53 16 53 46 32 59 C11 46 11 16 32 5Z', C.gold),
    path('M32 9 C45 25 22 29 32 55 M32 9 C18 25 42 35 32 55', 'none', C.goldDark, 2.7),
    path('M31 22 L38 34 L32 45 L25 35Z', C.ivory, 'none'), shine('M22 19 L19 28'),
  ],
  'breath-bell': [
    path('M24 20 Q23 2 32 5 Q41 2 40 20', 'none', C.ink, 7), path('M24 20 Q23 2 32 5 Q41 2 40 20', 'none', C.green, 4),
    circle(32, 23, 7, C.gold), path('M20 36 Q20 24 32 25 Q44 24 44 36 L50 47 Q32 57 14 47Z', C.goldDark),
    path('M22 35 Q22 27 31 28 Q38 27 41 36 L44 44 Q30 48 19 44Z', C.gold, 'none'),
    ellipse(32, 48, 18, 6, C.brown), circle(32, 52, 6, C.gold), shine('M25 33 L23 39'),
  ],
  'restleaf-charm': [
    circle(24, 12, 7, 'none', C.goldDark, 5), circle(24, 12, 7, 'none', C.gold, 2.5),
    path('M25 18 C50 12 57 31 41 47 L18 59 C20 48 10 42 15 31 C17 25 20 21 25 18Z', C.green),
    path('M20 53 C33 38 42 43 40 30 C38 23 26 24 25 33 C25 40 33 41 34 34', 'none', C.lime, 3),
    line('M21 47 L18 36 M25 26 L26 17', C.greenDark, 2), shine('M22 28 L19 33'),
  ],
  'kinship-thread': [
    path('M17 14 L46 12 L48 49 L18 51Z', C.tealDark), ellipse(32, 51, 22, 8, C.brown),
    path('M18 19 Q32 26 46 19 M18 27 Q32 34 46 27 M18 35 Q32 42 46 35 M18 43 Q32 50 46 43', 'none', C.teal, 6),
    path('M20 22 L28 27 L35 26 L44 21 M20 30 L28 35 L35 34 L44 29 M20 38 L28 43 L35 42 L44 37', 'none', C.gold, 3),
    ellipse(32, 13, 22, 8, C.brown), ellipse(32, 11, 20, 7, C.orange), ellipse(32, 11, 5, 2.6, C.brown),
    shine('M16 10 L21 8'),
  ],
};

const badgeArt = {
  'grove-badge': [
    path('M32 5 L39 20 L48 15 L46 27 L59 25 L50 38 L55 45 L39 45 L36 58 L27 58 L27 46 L10 49 L14 38 L5 28 L19 28 L17 15 L26 21Z', C.gold),
    path('M32 12 L37 28 L44 23 L41 34 L51 32 L42 40 L35 40 L32 50 L29 40 L18 42 L23 34 L15 32 L26 32 L24 24 L29 28Z', C.green),
    line('M32 18 V49 M32 34 L24 29 M32 39 L42 34', C.greenDark, 2), circle(32, 38, 6, C.gold),
  ],
  'tideglass-badge': [
    path('M27 5 L45 20 L51 39 L37 59 L18 51 L11 31Z', C.paper),
    path('M27 11 L41 23 L45 38 L35 52 L22 46 L17 32Z', C.teal),
    path('M18 35 C24 22 42 26 41 37 C40 45 28 47 28 38 C28 32 36 31 36 37', 'none', C.ivory, 4),
    line('M27 12 L30 23 L19 29 M43 40 L36 49', C.sky, 2),
  ],
  'mesa-badge': [
    path('M32 5 L56 18 V46 L32 59 L8 46 V18Z', C.gold), path('M32 11 L50 22 V42 L32 52 L14 42 V22Z', C.tealDark),
    circle(32, 22, 6, C.gold), path('M17 44 L22 33 L26 32 L27 26 H39 L42 34 L47 44Z', C.orange),
    line('M28 28 L27 40 M37 29 L39 42 M21 38 L29 38 M35 44 L45 44', C.goldDark, 2.4),
  ],
  'fen-badge': [
    path('M32 6 Q46 19 40 30 Q54 18 58 32 Q54 48 39 42 Q39 55 26 59 Q13 51 22 39 Q8 47 5 31 Q9 19 24 29 Q18 17 32 6Z', C.plum),
    path('M31 13 Q39 23 34 31 M12 29 Q20 28 27 34 M49 29 Q43 33 38 35 M27 50 Q33 45 32 40', 'none', C.pink, 3),
    circle(32, 34, 11, C.ivory), path('M35 26 Q28 30 32 37 Q36 41 40 38 Q35 48 25 39 Q19 29 29 24Z', C.sky, 'none'),
  ],
  'frost-badge': [
    path('M32 4 L39 19 L54 16 L49 31 L59 43 L43 46 L32 60 L24 46 L7 45 L17 31 L11 16 L25 20Z', C.paper),
    path('M32 11 L36 25 L48 23 L42 32 L51 40 L39 40 L32 52 L28 40 L15 40 L23 31 L18 23 L28 25Z', C.sky),
    path('M32 18 L24 30 H28 L21 38 H27 L22 45 H42 L37 38 H43 L36 30 H40Z', C.tealDark),
    line('M32 43 V51', C.brown, 2),
  ],
  'copper-badge': [
    circle(32, 31, 26, C.orange), circle(32, 31, 20, C.teal), circle(32, 31, 13, C.ivory),
    path('M32 45 L42 52 L32 61 L22 52Z', C.gold), path('M32 48 L37 52 L32 57 L27 52Z', C.green, C.greenDark, 1.5),
    line('M14 17 L19 21 M44 16 L41 21 M11 37 L16 36 M49 37 L54 39', C.tealDark, 2), shine('M17 10 Q25 5 34 7'),
  ],
  'prairie-badge': [
    path('M7 57 C17 29 29 17 53 7 L50 22 L59 24 C47 45 31 50 7 57Z', C.gold),
    path('M15 51 C28 25 36 24 48 17 L46 26 L52 27 C42 41 30 46 15 51Z', C.tealDark),
    path('M42 17 L44 24 L51 25 L46 30 L47 37 L41 34 L35 38 L36 30 L31 26 L38 24Z', C.gold),
    line('M18 47 L32 33 M24 42 L23 35 M27 40 L35 39', C.ivory, 2.5),
  ],
  'orchard-badge': [
    ...[[22,16],[42,16],[12,33],[32,33],[52,33],[22,50],[42,50]].map(([x,y]) =>
      path(`M${x} ${y-10} L${x+9} ${y-5} V${y+5} L${x} ${y+10} L${x-9} ${y+5} V${y-5}Z`, y === 50 && x === 42 ? C.orange : C.gold)),
    ...[[22,16],[42,16],[12,33],[32,33],[52,33],[22,50]].map(([x,y]) => shine(`M${x-5} ${y-3} L${x} ${y-6} L${x+4} ${y-4}`)),
  ],
  'summit-badge': [
    path('M32 6 L58 36 L32 59 L6 36Z', C.gold), path('M32 13 L51 36 L32 51 L13 36Z', C.tealDark),
    path('M13 36 L24 23 L31 33 L39 23 L51 36 L46 42 H18Z', C.blue),
    path('M9 27 Q8 19 18 19 Q20 12 27 19 Q35 17 36 26Z M36 28 Q38 19 45 22 Q53 19 56 29Z', C.sky),
    path('M35 22 L24 38 H32 L28 52 L43 33 H35 L41 22Z', C.gold), circle(32, 7, 4, C.pink),
  ],
  'rootwater-badge': [
    path('M31 8 C21 10 13 22 15 36 C11 42 7 49 8 55 L17 47 L17 59 L26 45 Q32 40 38 45 L45 59 L44 47 L56 54 C54 46 50 42 48 37 C51 25 43 12 34 10Z', C.brown),
    path('M31 20 C24 25 23 31 24 38 Q32 35 40 38 C40 30 36 25 31 20Z', C.ivory),
    path('M30 12 C20 19 17 29 20 40 M35 15 C44 24 45 31 43 41 M21 42 L13 52 M42 43 L51 52', 'none', C.greenDark, 3),
    path('M20 23 Q15 14 26 14 Q27 21 20 23 M37 19 Q36 10 46 17 Q44 24 37 19Z', C.green, C.greenDark, 1.6),
    path('M26 44 Q32 48 39 44 M22 50 Q32 55 42 50', 'none', C.sky, 2.3),
  ],
  'horizon-badge': [
    path('M32 5 L44 12 L55 14 L54 28 L60 39 L49 46 L44 57 L32 54 L20 58 L16 47 L5 40 L11 28 L10 15 L24 12Z', C.gold),
    path('M32 11 L42 17 L49 19 L48 29 L53 38 L44 42 L40 50 L32 48 L24 51 L21 42 L12 38 L17 28 L16 20 L26 18Z', C.tealDark),
    path('M43 34 C43 16 20 15 18 30 C16 45 38 48 41 36 C43 26 27 23 25 31 C24 39 34 41 35 34', 'none', C.blue, 5),
    circle(31, 32, 5, C.ivory), path('M18 44 L27 41 L36 45 L47 41', 'none', C.gold, 2.5),
  ],
};

const moduleArt = {
  mod_droplet: drop(), mod_plate: bowl, mod_barbell: barbell, mod_moon: moon, mod_still: calm, mod_check: check,
};
const tokenMarks = {
  stride: shoe, forge: barbell, harvest: bowl,
  rill: [...[ellipse(32, 52, 24, 7, C.blue), ellipse(32, 52, 17, 3, C.sky)], group('translate(8 -1) scale(.76)', bottle)],
  hearth: [path('M8 45 Q31 33 56 45 L49 56 Q32 62 15 55Z', C.plum), line('M17 50 Q32 45 47 50', C.ivory, 2), group('translate(3 -3) scale(.9)', moon)],
  stillwater: calm, root: calendar,
};
const tokenTone = { stride: C.greenDark, forge: C.orange, harvest: C.green, rill: C.blue, hearth: C.plum, stillwater: C.tealDark, root: C.brown };
const tokenArt = (id) => [
  path('M23 3 H41 L55 14 L61 32 L54 50 L41 61 H23 L9 50 L3 32 L9 14Z', C.ink),
  path('M23 6 H41 L53 16 L58 32 L52 48 L40 58 H24 L12 48 L6 32 L12 16Z', C.gold),
  path('M24 11 H40 L49 19 L53 32 L48 44 L39 53 H25 L16 44 L11 32 L16 19Z', tokenTone[id]),
  circle(32, 32, 19.5, C.ivory, C.ink, 2),
  group('translate(12 11) scale(.625)', tokenMarks[id]),
  shine('M17 13 L24 9 H38'), line('M41 55 L49 48', C.goldDark, 2),
];

const labels = {
  item_apple: 'Crisp Apple', item_water: 'Spring Water', item_energybar: 'Energy Bar', item_charm: 'Bond Charm', item_knot: 'Kinship Knot',
  item_smoothie_green: 'Field Greens Blend', item_smoothie_berry: 'Bramble Blend', item_smoothie_gold: 'Sunrise Blend',
  mod_droplet: 'Hydration', mod_plate: 'Nourish', mod_barbell: 'Forge', mod_moon: 'Sleep', mod_still: 'Stillness', mod_check: 'Habit check-in',
  'grove-badge': 'Grove Badge', 'tideglass-badge': 'Tideglass Badge', 'mesa-badge': 'Mesa Badge', 'fen-badge': 'Moonfen Badge',
  'frost-badge': 'Frostpine Badge', 'copper-badge': 'Copper Canyon Badge', 'prairie-badge': 'Starfall Badge', 'orchard-badge': 'Amber Orchard Badge',
  'summit-badge': 'Thunderstep Badge', 'rootwater-badge': 'Mangrove Badge', 'horizon-badge': 'Deep Horizon Badge',
};
const title = (key) => key.replace(/[_-]/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());

export const HANDHELD_ICONS = Object.freeze({
  ...Object.fromEntries(Object.entries(itemArt).map(([key, shapes]) => [key, { kind: key.startsWith('item_') ? 'item' : 'charm', label: labels[key] || title(key), shapes }])),
  ...Object.fromEntries(Object.entries(badgeArt).map(([key, shapes]) => [key, { kind: 'badge', label: labels[key], shapes }])),
  ...Object.fromEntries(Object.entries(moduleArt).map(([key, shapes]) => [key, { kind: 'module', label: labels[key], shapes }])),
  ...Object.fromEntries(Object.keys(tokenMarks).map((id) => [`token_${id}`, { kind: 'token', label: `${title(id)} Token`, shapes: tokenArt(id) }])),
  ui_art_pending: {
    kind: 'placeholder', label: 'Illustration unavailable',
    shapes: [
      rect(13, 13, 38, 38, 10, C.paper, C.tealDark, 2),
      path('M32 20 L36 28 L44 32 L36 36 L32 44 L28 36 L20 32 L28 28Z', C.sky, C.tealDark, 1.8),
      circle(32, 32, 3.2, C.ivory, 'none'),
    ],
  },
});

export const TOKEN_ICON_KEYS = Object.freeze(Object.fromEntries(Object.keys(tokenMarks).map((id) => [id, `token_${id}`])));
export function handheldIconFor(key) { return HANDHELD_ICONS[key] || null; }

