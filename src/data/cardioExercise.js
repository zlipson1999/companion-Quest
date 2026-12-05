// Timings are for the art loop only. The gym still uses its own measured input
// and session clock to decide when a machine should move.
export const EXERCISE_CYCLE_MS = { treadmill: 660, rower: 1700, stairclimber: 1160 };
export const ROW_STROKE_PHASE = [0, 0.1, 0.28, 0.4, 0.53, 0.77, 1];
export const ROW_STROKE_DRIVE = [0, 0.12, 0.81, 1, 0.88, 0.35, 0];

const mix = (a, b, t) => a + (b - a) * t;
const half = (phase) => (phase % 0.5) * 2;

export function rowStrokeDrive(phase) {
  const end = ROW_STROKE_PHASE.findIndex((point) => point >= phase);
  if (end < 1) return 0;
  const start = end - 1;
  const part = (phase - ROW_STROKE_PHASE[start]) / (ROW_STROKE_PHASE[end] - ROW_STROKE_PHASE[start]);
  return mix(ROW_STROKE_DRIVE[start], ROW_STROKE_DRIVE[end], part);
}

// Coordinates are measured from the ink bounds of the equipment sprite.
export function rowerRig(ink) {
  const x = (pixel) => ink.x + pixel * ink.width / 296;
  const y = (pixel) => ink.y + pixel * ink.height / 184;
  return {
    seatX: x(185), seatY: y(74), seatTravel: x(248) - x(185),
    chainX: x(106), handleY: y(83), handleX: x(133), handleTravel: x(219) - x(133),
    feet: [[x(104), y(110)], [x(115), y(129)]],
  };
}

export function exerciseTrack(type, ink) {
  const stairs = type === 'stairclimber';
  const width = ink.width * (stairs ? 0.51 : 0.43);
  const height = ink.height * (stairs ? 0.45 : 0.34);
  const rows = stairs ? 3 : 5;
  return {
    x: ink.x + (ink.width - width) / 2, y: ink.y + ink.height * (stairs ? 0.43 : 0.5),
    width, height, rows, spacing: height / rows,
    advance: stairs ? 2 : 8,
  };
}

function rowerPose(ink, phase) {
  const rig = rowerRig(ink);
  const drive = rowStrokeDrive(phase);
  // The legs drive first. The elbows bend as the handle reaches the ribs.
  const pull = Math.max(0, Math.min(1, (drive - 0.37) / 0.63));
  const hx = rig.seatX + drive * rig.seatTravel;
  const hy = rig.seatY - 0.055;
  const sx = hx + mix(-0.20, 0.20, drive);
  const sy = hy - mix(0.29, 0.35, drive);
  const grip = [rig.handleX + drive * rig.handleTravel, rig.handleY];
  return {
    profile: true, hips: [hx, hy], shoulders: [sx, sy], head: [sx - 0.055, sy - 0.13],
    legs: rig.feet.map(([fx, fy], i) => {
      const near = i === 1;
      return {
        root: [hx + (near ? 0.015 : -0.055), hy + (near ? 0.015 : -0.014)],
        joint: [mix(hx - 0.28, (hx + fx) / 2, drive),
          mix(hy - 0.16, (hy + fy) / 2, drive) + (near ? 0.018 : -0.025)],
        end: [fx, fy], shoe: 'brace', planted: true,
      };
    }),
    arms: [-1, 1].map((side) => ({
      root: [sx + side * 0.028, sy + 0.015],
      joint: [mix((sx + grip[0]) / 2, sx + 0.20, pull),
        mix(sy + 0.115, grip[1] + 0.025, pull) + side * 0.033],
      end: [grip[0], grip[1] + side * 0.026],
    })),
  };
}

function runningLeg(track, phase, side, x, hipY, resting) {
  const support = 0.42;
  const planted = resting || phase < support;
  const swing = Math.max(0, (phase - support) / (1 - support));
  const front = track.y + 0.22 * track.height;
  const beltSpeed = track.spacing * track.advance;
  const footY = resting ? track.y + 0.72 * track.height
    : planted ? front + phase * beltSpeed
      : front + (1 - swing) * support * beltSpeed - Math.sin(Math.PI * swing) * 0.24;
  const footX = x + side * (planted ? 0.125 : 0.16 + 0.05 * Math.sin(swing * Math.PI));
  const kneeY = resting ? hipY + 0.16
    : (hipY + footY) / 2 + (planted ? 0 : -0.095 * Math.sin(swing * Math.PI));
  return { root: [x + side * 0.106, hipY], joint: [footX + side * 0.042, kneeY],
    end: [footX, footY], shoe: planted ? 'flat' : 'raised', planted };
}

function climbingLeg(track, phase, side, x, hipY, resting) {
  const planted = resting || phase < 0.5;
  const progress = half(phase);
  const toeY = track.y + track.spacing * (resting ? (side < 0 ? 1 : 2)
    : planted ? 1 + progress : 2 - progress) - 0.025;
  const lift = planted ? 0 : 0.18 * Math.sin(Math.PI * progress);
  const footX = x + side * (0.109 + (planted ? 0 : 0.045 * Math.sin(Math.PI * progress)));
  return { root: [x + side * 0.096, hipY], joint: [footX + side * 0.065, (hipY + toeY) / 2 - lift],
    end: [footX, toeY - lift], shoe: planted ? 'flat' : 'raised', planted };
}

function uprightPose(type, ink, phase, resting) {
  const stair = type === 'stairclimber';
  const track = exerciseTrack(type, ink);
  const x = track.x + track.width / 2;
  const bounce = resting ? 0 : Math.sin(Math.PI * half(phase));
  const hipY = track.y + (stair ? track.spacing * 1.4 - 0.37 : track.height * 0.67 - 0.38)
    - bounce * (stair ? 0.065 : 0.13);
  const sx = x + (resting ? 0 : Math.sin(phase * Math.PI * 2) * 0.036);
  const sy = hipY - (stair || resting ? 0.34 : 0.38);
  const leg = stair ? climbingLeg : runningLeg;
  return {
    profile: false, hips: [x, hipY], shoulders: [sx, sy], head: [sx, sy - 0.12],
    legs: [-1, 1].map((side, i) => leg(track, (phase + i * 0.5) % 1, side, x, hipY, resting)),
    arms: [-1, 1].map((side) => {
      const pump = resting ? 0 : side * Math.cos(phase * Math.PI * 2);
      return {
        root: [sx + side * 0.17, sy],
        joint: [sx + side * (stair ? 0.255 : 0.23 + pump * 0.05), sy + 0.20 + (stair ? 0 : pump * 0.12)],
        end: stair ? [x + side * ink.width * 0.39, track.y + track.spacing * 0.66]
          : [sx + side * (0.19 + pump * 0.035), sy + 0.15 + pump * 0.15],
      };
    }),
  };
}

export function cardioExercisePose(type, ink, phase, resting = false) {
  return type === 'rower' ? rowerPose(ink, resting ? 0 : phase) : uprightPose(type, ink, phase, resting);
}
