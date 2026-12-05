// Walnut frames, leather recesses, parchment pages and restrained brass.
// Surface roles stay stable so every menu and HUD keeps readable text.
export const ramps = {
  ink: ['#241A16', '#3A2921', '#77543B'],
  paper: ['#F2E3BE', '#E5D0A2', '#B79965'],
  grove: ['#244B3C', '#3D6B49', '#75A56A', '#A5CE82'],
  trail: ['#654327', '#997042', '#C69A50', '#E4BE75'],
  sky: ['#234653', '#36717F', '#7EBFC7', '#C3E0D9'],
  ember: ['#622C2A', '#8E4238', '#C27955', '#E5BC70'],
};

export const tokens = {
  surface: ramps.ink[0],
  surfaceRaised: ramps.ink[1],
  surfaceTop: '#5B3B2B',
  surfaceSunken: '#17120F',
  sheet: ramps.paper[0],
  sheetAlt: ramps.paper[1],
  sheetHighlight: '#FFF4D8',
  sheetEdge: ramps.paper[2],
  textOnDark: '#F5E9CE',
  textOnDarkDim: '#D7C3A4',
  textOnPaper: '#38271D',
  textOnPaperDim: '#604A36',
  line: '#775439',
  lineStrong: '#503624',
  frame: '#67472B',
  frameLight: '#B79459',
  shadow: '#100C09',
  resolve: ramps.ember[3],
  resolveDeep: ramps.ember[1],
  growth: ramps.grove[3],
  growthDeep: ramps.grove[1],
  danger: '#E6A391',
  dangerOnPaper: '#923C31',
  caution: ramps.ember[2],
  success: ramps.grove[2],
  successOnPaper: '#3D6135',
  info: ramps.sky[2],
  infoOnPaper: '#315B66',
  disabledInk: '#B7A18B',
  disabledPaper: '#786552',
  accent: ramps.trail[3],
  accentDeep: '#745025',
  selection: '#EAD5A2',
  selectionEdge: '#9C743D',
  focus: ramps.trail[3],
};

export const scale = {
  unit: 4,
  gap: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radius: { small: 2, panel: 3, ceremony: 4 },
  touchMin: 44,
  shadowOffset: 3,
};

export const motion = {
  feedback: 90,
  transition: 190,
  ceremony: 620,
};

export default { ramps, tokens, scale, motion };
