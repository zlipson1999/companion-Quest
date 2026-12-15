// Leg and arm endpoints are in tiles. The head and shoes share the same
// scale as the cardio poses. The visual loop never counts real movements.
export function stationPose(code, id, frame) {
  const t = (1 - Math.cos(frame * Math.PI / 10)) / 2;
  const squat = ['bbsquat', 'bbfrontsquat', 'kbgoblet', 'kbdeadlift'].includes(id);
  const bar = code === 'U';
  const bench = code === 'B' && id !== 'inclinepushup';
  const pulling = ['dbrow', 'kbrow', 'bbrow', 'seatedrow'].includes(id);
  const cable = code === 'K';
  const mat = code === 'Q';
  const march = ['marchinplace', 'standingkneeraise'].includes(id);
  const leftStep = Math.sin(frame * Math.PI / 10);
  const depth = squat ? t * 0.245 : 0;
  const lift = bar ? id === 'hang' ? 0.03 : (id === 'scapularpull' ? 0.08 : 0.32) * t : 0;
  const hips = [1.07 + depth * 0.32, 1.47 + depth - lift];
  const shoulders = [hips[0] - (pulling ? 0.19 : 0.025 + depth * 0.4),
    hips[1] - (pulling ? 0.3 : 0.37) - (id === 'bbshrug' ? 0.065 * t : 0)];
  if (bench || mat) {
    hips[0] = 1.25;
    hips[1] = bench ? 1.53 : id === 'hipbridge' ? 1.94 - 0.26 * t : 1.78;
    shoulders[0] = 0.81;
    shoulders[1] = bench ? 1.53 : id === 'hipbridge' || id === 'deadbug' ? 1.91 : 1.78;
  }
  if (id === 'inclinepushup') {
    hips[0] = 1.27;
    shoulders[0] = 0.95;
    shoulders[1] = 1.15 + 0.18 * t;
  }
  const legs = [-1, 1].map((sign) => {
    const step = march ? Math.max(0, sign * leftStep) : 0;
    const sx = sign * 0.10;
    const root = [hips[0] + sx * 0.45, hips[1]];
    if (bench || id === 'hipbridge') return { root, joint: [1.55 + sx, bench ? 1.53 : 1.65], end: [1.61 + sx, 2.05] };
    if (id === 'deadbug') return { root, joint: [1.31 + sx, 1.60], end: [1.59 + sx, 1.60 + sign * leftStep * 0.2] };
    if (id === 'plank' || id === 'birddog') {
      const reach = id === 'birddog' ? Math.max(0, sign * leftStep) : 1;
      return { root, joint: [1.39 + reach * 0.17, 2 - reach * 0.17], end: [1.70 + reach * 0.15, 2.04 - (id === 'plank' ? 0 : reach * 0.31)] };
    }
    return { root, joint: [1 + sx - depth * 0.6 - step * 0.25, hips[1] + 0.29 - depth * 0.62 - step * 0.26],
      end: [1.09 + sx * 1.45 + (id === 'inclinepushup' ? 0.61 : 0), 2.045 - step * 0.32 - lift] };
  });
  const arms = [-1, 1].map((sign) => {
    const sx = sign * 0.09;
    const root = [shoulders[0] + sx, shoulders[1]];
    const [x, y] = root;
    if (squat) return { root, joint: [x - 0.15, y + 0.18], end: [x - 0.12, y - 0.04] };
    if (bench || id === 'deadbug') return { root, joint: [x + 0.13 * (1 - t), y - 0.12 - 0.1 * t],
      end: [x + sx * (id === 'dbfly' ? 2 * (1 - t) : 0), y - 0.20 - 0.27 * t] };
    if (bar) return { root, joint: [x + sign * 0.19 - 0.07, y - 0.18 + lift * 0.77], end: [x + sign * 0.19, 0.65] };
    if (id === 'inclinepushup') return { root, joint: [x - 0.03 + 0.16 * t, y + 0.21], end: [x - 0.055, 1.57] };
    if (mat) {
      const reach = id === 'birddog' ? Math.max(0, -sign * leftStep) : 0;
      return { root, joint: [x - 0.04 - 0.2 * reach, 2 - 0.25 * reach], end: [x - 0.25 - 0.2 * reach, 2.03 - 0.35 * reach] };
    }
    if (pulling) return { root, joint: [x + 0.25 * t - 0.12, y + 0.23], end: [x - 0.34 + 0.24 * t, y + 0.31 - 0.13 * t] };
    if (['bboverhead', 'dbshoulderpress', 'latpulldown'].includes(id)) {
      return { root, joint: [x + 0.13 * sign, y + 0.12 - t * 0.35], end: [x + 0.17 * sign, y - 0.07 - t * 0.38] };
    }
    if (code === 'S' || id === 'dblateral' || id === 'kbhalo') {
      const angle = march ? sign * leftStep : frame * Math.PI / 10;
      const dx = sign * Math.sin(angle) * 0.36;
      const dy = Math.cos(angle) * 0.35;
      return { root, joint: [x + dx * 0.6, y + dy * 0.53], end: [x + dx, y + dy] };
    }
    const curl = id.includes('curl') ? t : id === 'cabletriceps' ? 1 - t : 0;
    return { root, joint: [x, y + 0.22], end: [x - 0.05 - 0.18 * Math.sin(curl * Math.PI), y + 0.44 - 0.43 * curl] };
  });
  return { hips, shoulders, profile: true, head: [shoulders[0] - (bench || mat ? 0.22 : 0.02), shoulders[1] - (bench || mat ? 0.02 : 0.11)],
    legs, arms, bar, cable, bench: code === 'B', mat };
}
