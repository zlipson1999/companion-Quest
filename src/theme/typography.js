// Journal-style display headings with clear, native-resolution body copy.
import { Platform } from 'react-native';

export const FONT_FAMILY = Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' });
export const DISPLAY_FAMILY = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Palatino Linotype", serif' });

export const fonts = {
  tiny: { fontFamily: FONT_FAMILY, fontSize: 12, lineHeight: 17, fontWeight: '500' },
  small: { fontFamily: FONT_FAMILY, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  body: { fontFamily: FONT_FAMILY, fontSize: 16, lineHeight: 22, fontWeight: '500' },
  label: { fontFamily: FONT_FAMILY, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  heading: { fontFamily: DISPLAY_FAMILY, fontSize: 24, lineHeight: 30, fontWeight: '800' },
  title: { fontFamily: DISPLAY_FAMILY, fontSize: 32, lineHeight: 39, fontWeight: '800' },
  hero: { fontFamily: DISPLAY_FAMILY, fontSize: 52, lineHeight: 58, fontWeight: '800' },
};

export default fonts;
