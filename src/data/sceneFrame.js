// Cover a viewport with exactly one atlas crop. The complete source image stays
// shared; the crop's excess space is the only area allowed beyond the viewport.
export function sceneCoverFrame(art, bounds, groundY = 0.73, focusX = 0.5) {
  if (!art || !(bounds.width > 0) || !(bounds.height > 0)) return null;
  const [x, y, width, height] = art.frame || [0, 0, art.width, art.height];
  const [sheetWidth, sheetHeight] = art.sheet || [art.width, art.height];
  if (!(width > 0) || !(height > 0)) return null;
  const scale = Math.max(bounds.width / width, bounds.height / height);
  return {
    position: 'absolute',
    width: sheetWidth * scale,
    height: sheetHeight * scale,
    left: (bounds.width - width * scale) * Math.max(0, Math.min(1, focusX)) - x * scale,
    top: (bounds.height - height * scale) * Math.max(0, Math.min(1, groundY)) - y * scale,
  };
}
