// A short landscape viewport needs its controls beside the inventory. A
// width-only breakpoint leaves the header/tabs/footer with almost no contents.
export function backpackLayout(width, height) {
  const shortLandscape = width >= 640 && height < 520 && width > height;
  const wide = width >= 880 || shortLandscape;
  const splitInventory = width >= 1080 || (shortLandscape && width >= 800);
  return {
    shortLandscape,
    wide,
    splitInventory,
    railWidth: shortLandscape ? 144 : 196,
    itemColumns: width < 380 ? 3 : width < 600 || splitInventory ? 4 : 5,
    pocketColumns: shortLandscape ? 2 : width >= 640 ? 6 : 3,
  };
}
