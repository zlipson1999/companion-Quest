// Review-only field controls. The pack icon is the same leather sprite that
// appears on the hiker, enlarged and clipped to the handle and pockets.
import React, { memo, useEffect, useRef } from 'react';
import { useGame } from '../state';
import { useNav } from '../screens/navContext';
import { clockLabel, worldClock } from '../state/livingClock';
import { Platform, Pressable, View } from 'react-native';
import { CarriedPack } from './CharacterWearables';
import AdventureMark from './AdventureMark';
import { HudButton, HudPanel } from './PixelHud';
import PixelButton from './PixelButton';
import PixelText from './PixelText';
import { tokens } from '../theme';
import { typingIn } from '../state/worldNavigation';

function PackButton({ onPress, compact, shortcut }) {
  return <PixelButton label="Open backpack" tone="gold" onPress={onPress}
    style={{ minWidth: compact ? 66 : 82, paddingHorizontal: compact ? 4 : 9, paddingVertical: 2, height: 44 }}>
    <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 2 : 5 }}>
      <View style={{ width: 28, height: 32, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: -10, top: -28 }}>
          <CarriedPack facing="up" width={48} height={72} />
        </View>
      </View>
      <PixelText size="small" color={tokens.textOnPaper} style={{ fontWeight: '800' }}>Bag</PixelText>
      {shortcut ? <View style={{ marginLeft: 2, borderWidth: 1, borderBottomWidth: 2,
        borderRadius: 3, borderColor: tokens.accentDeep, paddingHorizontal: 4 }}>
        <PixelText size="tiny" color={tokens.textOnPaper} style={{ fontWeight: '800' }}>B</PixelText>
      </View> : null}
    </View>
  </PixelButton>;
}

export default function SunkistHUD({ title, detail, width, inset, enabled, panel, onBag, onGuide, onMenu,
  outdoor, zoomIn, viewLabel, toggleView }) {
  const { state } = useGame();
  const { navigate } = useNav();
  const field = outdoor && enabled && state.meta.townTourDone;
  const clock = worldClock(state);
  // Callback closures capture the current navigation target. Keep them fresh
  // without redrawing the pack, wood grain and icons at movement cadence.
  const actions = useRef(null);
  actions.current = { onBag, onGuide, onMenu, toggleView, navigate };
  useEffect(() => {
    if (!enabled || panel || Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const key = (event) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey
        || typingIn(event.target) || !['b', 'B'].includes(event.key)) return;
      event.preventDefault();
      actions.current.onBag();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [enabled, panel]);
  return <FieldHeader title={title} detail={detail} width={width} inset={inset} enabled={enabled}
    outdoor={outdoor} zoomIn={zoomIn} viewLabel={viewLabel} field={field}
    clockText={field ? clockLabel(clock) + ' · ' + clock.weather : ''}
    guide={!!onGuide} menu={!!onMenu} actions={actions} />;
}

const FieldHeader = memo(function FieldHeader({ title, detail, width, inset, enabled,
  outdoor, zoomIn, viewLabel, field, clockText, guide, menu, actions }) {
  // Measure against the map column, not the entire device. In landscape a
  // phone's journal may consume more than a third of its window.
  const compact = width < 465;
  const tight = width < 375;
  const roomy = width >= 650;
  const smallTitle = guide && menu && (tight || (compact && title.length > 13));
  return <HudPanel testID="world-location-hud" textured style={{
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#243b31',
    paddingHorizontal: tight ? 6 : compact ? 9 : 14, paddingTop: Math.max(5, inset),
    paddingBottom: 5, gap: tight ? 3 : compact ? 5 : 8,
  }}>
    {(!compact || !enabled) && <AdventureMark size={30} />}
    <Pressable disabled={!field} onPress={() => actions.current.navigate('almanac')} accessibilityRole={field ? 'button' : undefined}
      accessibilityLabel={field ? 'Town clock and weather' : undefined} style={{ flex: 1, minWidth: 0, paddingLeft: tight ? 3 : 0, justifyContent: 'center', minHeight: 44 }}>
      <PixelText size="heading" numberOfLines={smallTitle ? 2 : 1} color={tokens.sheetHighlight}
        style={{ fontSize: smallTitle ? 16 : compact ? 18 : 21, lineHeight: smallTitle ? 20 : 24 }}>{title}</PixelText>
      {field ? <PixelText size="tiny" color={tokens.accent} numberOfLines={1} style={{ fontWeight: '700', fontSize: 12, lineHeight: 16 }}>
        {clockText}
      </PixelText> : detail ? <PixelText size="small" color={tokens.accent} numberOfLines={1}
        style={{ lineHeight: 18, fontWeight: '700' }}>{detail}</PixelText> : null}
    </Pressable>
    {enabled && <>
      <PackButton onPress={() => actions.current.onBag()} compact={compact} shortcut={roomy && Platform.OS === 'web'} />
      {guide && <HudButton label={outdoor ? 'Find a place in town' : 'Find a station'} icon="compass"
        caption={roomy ? (outdoor ? 'Places' : 'Stations') : undefined} onPress={() => actions.current.onGuide()} />}
      <HudButton label={viewLabel} icon={zoomIn ? 'zoomIn' : 'zoomOut'} onPress={() => actions.current.toggleView()}
        caption={roomy ? (zoomIn ? 'Closer' : outdoor ? 'Map' : 'Room') : undefined} />
      {menu && <HudButton label="Open menu" icon="menu" onPress={() => actions.current.onMenu()}
        caption={roomy ? 'Menu' : undefined} />}
    </>}
  </HudPanel>;
});
