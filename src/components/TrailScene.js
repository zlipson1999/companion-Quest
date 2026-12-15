// The entire view is a connected elevated pixel landscape. Accepted distance
// advances the party along its traced path and the shared camera follows it.
import React, { useMemo } from 'react';
import { PixelRatio, View } from 'react-native';
import PixelSprite from './PixelSprite';
import { playerSprite, wardenSprite } from '../data/characters';
import { outfitPalette } from '../data/outfits';
import { TRAIL_SCENE_GROUPS } from '../data/sceneArt';
import { TRAIL_BIOMES, trailBiome } from '../data/trailBiomes';
import { WALK_CYCLE } from '../data/characterArt';
import { finiteTrailLayout, finiteTrailProject } from '../data/finiteTrail';
import { trailActorMetrics, trailArrivalParty, trailWaitingPair } from '../data/trailDestination';
import { trailFollowingParty } from '../data/trailParty';
import { trailRenderFrame } from '../data/trailRendering';
import ScrollingTrail from './ScrollingTrail';
import { TrailGround } from './TrailTerrain';

function ContactShadow({ width, color }) {
  return <View pointerEvents="none" style={{ position: 'absolute', left: -width / 2, top: -2,
    width, height: Math.max(3, width * 0.22), borderRadius: 100, backgroundColor: color, opacity: 0.29 }} />;
}

export function TrailParty({ layout, motion, playerGender, playerOutfit, companion, group = 'forest' }) {
  const { frame, walking, cycle } = motion;
  const shadowColor = trailBiome(group).shadow;
  const { humanHeight, humanWidth, companionSize } = trailActorMetrics(layout);
  const following = trailFollowingParty(layout, frame);
  const arrival = trailArrivalParty(layout, frame, following.player, following.companion, following.companionFacing);
  const playerPoint = finiteTrailProject(layout, frame, arrival.player);
  const followerPoint = finiteTrailProject(layout, frame, arrival.companion);
  const hero = playerSprite(playerGender, arrival.playerFacing, walking ? WALK_CYCLE[cycle] : 0);
  return (
    <View testID="trail-party" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: layout.width, height: layout.height }}>
      <View testID="trail-hiker" style={{ position: 'absolute', left: playerPoint.x, top: playerPoint.y, width: 0, height: 0 }}>
        <ContactShadow width={humanWidth * 0.94} color={shadowColor} />
        <View style={{ position: 'absolute', left: -humanWidth / 2, top: -humanHeight, width: humanWidth, height: humanHeight, justifyContent: 'flex-end' }}>
          <PixelSprite spriteKey={hero} palette={outfitPalette(playerOutfit, playerGender, hero)} outfit={playerOutfit} backpack
            size={humanWidth} bob={false} walking={walking} gaitCycle={cycle} facing={arrival.playerFacing}
            accessibilityLabel={frame.atEnd ? 'At the trail end clearing' : walking ? 'Walking along the trail' : 'On the trail'} />
        </View>
      </View>
      {companion ? <View testID="trail-companion" style={{ position: 'absolute', left: followerPoint.x, top: followerPoint.y, width: 0, height: 0 }}>
        <ContactShadow width={companionSize * 0.7} color={shadowColor} />
        <View style={{ position: 'absolute', left: -companionSize / 2, top: -companionSize, width: companionSize, height: companionSize, justifyContent: 'flex-end' }}>
          <PixelSprite growthPath={companion.growthPath} spriteKey={companion.creature.sprite} palette={companion.creature.palette}
            size={companionSize} bob={false} walking={walking} locomotion facing={arrival.companionFacing} gaitCycle={(cycle + 1) % 4}
            accessibilityLabel={companion.creature.name + ' following the trail'} />
        </View>
      </View> : null}
    </View>
  );
}

export function TrailDestination({ layout, frame, keeper, group = 'forest' }) {
  if (!keeper?.creature) return null;
  const pair = trailWaitingPair(layout, frame);
  const { humanHeight, humanWidth, companionSize } = trailActorMetrics(layout);
  const shadowColor = trailBiome(group).shadow;
  const visible = (point, width, height) => point.x + width / 2 > 0 && point.x - width / 2 < layout.width
    && point.y > 0 && point.y - height < layout.height;
  // Both are already standing here while the party is farther down the trail.
  // Only the common camera brings them into view; milestones never spawn them.
  return <View testID="trail-destination-actors" pointerEvents="none"
    style={{ position: 'absolute', left: 0, top: 0, width: layout.width, height: layout.height }}>
    <View testID="trail-keeper" style={{ position: 'absolute', left: pair.keeper.x,
      top: pair.keeper.y, width: 0, height: 0 }}>
      <ContactShadow width={humanWidth * 0.8} color={shadowColor} />
      <View style={{ position: 'absolute', left: -humanWidth / 2, top: -humanHeight,
        width: humanWidth, height: humanHeight, justifyContent: 'flex-end' }}>
        <PixelSprite spriteKey={wardenSprite(keeper.kit, 'down', 0)} size={humanWidth}
          bob={false} walking={false} facing="down"
          accessibilityLabel={visible(pair.keeper, humanWidth, humanHeight) ? keeper.name + ' waiting in the clearing' : undefined} />
      </View>
    </View>
    <View testID="trail-keeper-companion" style={{ position: 'absolute', left: pair.companion.x,
      top: pair.companion.y, width: 0, height: 0 }}>
      <ContactShadow width={companionSize * 0.7} color={shadowColor} />
      <View style={{ position: 'absolute', left: -companionSize / 2, top: -companionSize,
        width: companionSize, height: companionSize, justifyContent: 'flex-end' }}>
        <PixelSprite spriteKey={keeper.creature.sprite} palette={keeper.creature.palette} size={companionSize}
          bob={false} walking={false} facing="down"
          accessibilityLabel={visible(pair.companion, companionSize, companionSize)
            ? keeper.creature.name + ' waiting beside ' + keeper.name : undefined} />
      </View>
    </View>
  </View>;
}

function TrailWorld({ layout, motion, group, playerGender, playerOutfit, companion, keeper, renderSites }) {
  const { frame } = motion;
  return (
    <>
      <TrailGround layout={layout} frame={frame} group={group} />
      {renderSites?.(layout, frame)}
      <TrailDestination layout={layout} frame={frame} keeper={keeper} group={group} />
      <TrailParty layout={layout} motion={motion} playerGender={playerGender} playerOutfit={playerOutfit} companion={companion} group={group} />
    </>
  );
}

export default function TrailScene({
  width, height, moving, playerGender, playerOutfit, companion, keeper, tone = 'maple',
  routeId = tone, progressMiles = 0, trailMiles = 1.5,
  endpointState = 'walking', onArrivalChange, onTravelFrame, renderOptions, renderSites,
}) {
  const group = TRAIL_SCENE_GROUPS[tone] || (TRAIL_BIOMES[tone] ? tone : 'forest');
  const layout = useMemo(() => finiteTrailLayout({ width, height, trailMiles, routeId, group }), [width, height, trailMiles, routeId, group]);
  const rendering = renderOptions?.snapCamera
    ? { ...renderOptions, dpr: renderOptions.dpr ?? PixelRatio.get() } : renderOptions;
  return <View testID="finite-trail-scene" pointerEvents={renderSites ? 'box-none' : 'none'}
    style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden', backgroundColor: trailBiome(group).ground }}>
    <ScrollingTrail key={routeId} layout={layout} progressMiles={progressMiles} moving={moving} endpointState={endpointState}
      onArrivalChange={onArrivalChange} onTravelFrame={onTravelFrame}>
      {(motion) => {
        const frame = trailRenderFrame(layout, motion.frame, rendering);
        const renderedMotion = frame === motion.frame ? motion : { ...motion, frame };
        return <TrailWorld layout={layout} motion={renderedMotion} group={group} renderSites={renderSites}
          playerGender={playerGender} playerOutfit={playerOutfit} companion={companion} keeper={keeper} />;
      }}
    </ScrollingTrail>
  </View>;
}
