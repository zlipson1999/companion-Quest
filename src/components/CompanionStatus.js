import React, { memo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import PixelSprite from './PixelSprite';
import PixelText from './PixelText';
import ProgressBar from './ProgressBar';
import { HudPanel } from './PixelHud';
import { palette, tokens } from '../theme';
import { idleLine, encourageLine } from '../data/personality';

// Creature art is a 96-row grid and it carries a face in about ten of those
// rows. At the 44 this used to be, ten rows is twenty device pixels and there
// is no face — the companion reads as an outline and a colour, which is exactly
// what it looked like. Seventy-two is the most the strip can give without
// pushing the stat lines around, and it is enough to see who it is.
const CREATURE_SIZE = 72;

export default function CompanionStatus({ companion, stats, style, compact }) {
  const { width, height } = useWindowDimensions();
  const small = compact ?? (width < 900 || width > height * 1.45);
  if (!companion) {
    return (
      <HudPanel style={[{ padding: small ? 7 : 10 }, style]}>
        <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ lineHeight: 14 }}>
          {small ? 'Meet Coach Maple' : 'Coach Maple is waiting at Quest Fitness.'}
        </PixelText>
      </HudPanel>
    );
  }

  // useCompanion already decorates level, maxHp and the XP split — recomputing
  // them here would be a second source of truth for the same numbers.
  const maxHp = companion.maxHp || Math.max(1, Math.round(companion.hp));
  const hpPart = Math.max(0, Math.min(1, companion.hp / maxHp));
  const mood = companion.creature
    ? (idleLine(companion.creature) || encourageLine(companion.creature))
    : null;

  // useCompanion() returns a fresh wrapper even on an NPC-only tick. Feed
  // this strip just its visible values, including changes in the idle line.
  return <StatusStrip small={small} style={style} width={width}
    growthPath={companion.growthPath} sprite={companion.creature.sprite} colors={companion.creature.palette}
    name={companion.creature.name} level={companion.level} bond={companion.bond}
    hp={companion.hp} maxHp={maxHp} hpPart={hpPart} xpInto={companion.xpInto}
    xpNeeded={companion.xpNeeded} stats={small ? null : stats} mood={small ? null : mood} />;
}

const StatusStrip = memo(function StatusStrip({ small, style, width, growthPath, sprite, colors, name, level,
  bond, hp, maxHp, hpPart, xpInto, xpNeeded, stats, mood }) {
  return (
    <HudPanel textured={!small} style={[{ flexDirection: 'row', alignItems: 'center',
      gap: small ? 6 : 10, padding: small ? 6 : 10 }, style]}>
      <View style={{ padding: small ? 2 : 4, backgroundColor: tokens.surfaceSunken,
        borderWidth: 1, borderColor: tokens.frameLight, borderRadius: 2 }}>
        <PixelSprite growthPath={growthPath} spriteKey={sprite} palette={colors}
          size={small ? 29 : CREATURE_SIZE} bob={!small} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 3 }}>
          <PixelText size="tiny" color={tokens.accent} numberOfLines={1} style={{ flex: 1, minWidth: 0, fontWeight: '700' }}>
            {name}
          </PixelText>
          <PixelText size="tiny" color={tokens.textOnDarkDim}>
            {`Lv ${level}`}
          </PixelText>
        </View>

        {/* Resolve and Growth are the two meters the game is built on, so they
            are the two that travel with you. */}
        <ProgressBar
          value={hp}
          max={maxHp}
          color={hpPart > 0.5 ? palette.hpHigh : hpPart > 0.22 ? palette.hpMid : palette.hpLow}
          accessibilityLabel="Resolve"
          height={small ? 7 : 10}
          showText={false}
          style={{ marginTop: 5 }}
        />
        <ProgressBar
          value={xpInto}
          max={xpNeeded}
          color={palette.xp}
          accessibilityLabel="Growth"
          height={small ? 5 : 7}
          showText={false}
          style={{ marginTop: 4 }}
        />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
          {!small ? <PixelText size="tiny" color={tokens.resolve}>{`Bond ${bond}`}</PixelText> : null}
          <PixelText size="tiny" color={tokens.textOnDarkDim} numberOfLines={1}>
            {`${Math.round(hp)}/${maxHp}${small && width < 355 ? '' : ' Resolve'}`}
          </PixelText>
        </View>
        {/* What you have actually done, since that is what moved the meters
            above it. */}
        {!small && stats ? (
          <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 4 }}>
            {[
              `${(stats.totalSteps || 0).toLocaleString()} steps`,
              `${(stats.distanceMi || 0).toFixed(1)} mi`,
              `${stats.workoutsDone || 0} ${stats.workoutsDone === 1 ? 'session' : 'sessions'}`,
            ].join('  ·  ')}
          </PixelText>
        ) : null}
        {!small && mood ? (
          <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 3 }} numberOfLines={2}>
            {mood}
          </PixelText>
        ) : null}
      </View>
    </HudPanel>
  );
});
