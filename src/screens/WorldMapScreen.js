import { localTrail, onJourney, trailHint, whereabouts } from '../data/travel';
// World Map / Region Journey.
//
// The world now reads as one sequential journey: clear trails inside a region,
// defeat the Warden on that region's final trail, earn the regional badge, then
// move into the next region.

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen, PixelText, FieldCard, TrailAction, ObjectiveRibbon, PixelSprite } from '../components';
import SceneBackdrop from '../components/SceneBackdrop';
import { palette, space, tokens, scale } from '../theme';
import { useGame } from '../state';
import { useNav } from './navContext';
import {
  REGIONS, getRegion, regionIdForTrail, regionBadgeEarned,
} from '../data/regions';
import {
  getRoute, isTrailUnlocked, normalizeTrails, creatureTrailId,
  isRegionalWarden, trailGateRoute,
} from '../data/routes';
import { getCreature } from '../data/creatures';
import { sceneArtFor } from '../data/sceneArt';
import { playSfx } from '../audio';

const SILHOUETTE = [
  'transparent', palette.ink, palette.ink, palette.ink,
  palette.ink, palette.ink, palette.ink,
];

function trailIdsOf(region) {
  if (!region) return [];
  if (region.generated && Array.isArray(region.trails)) return region.trails.map((t) => t.id);
  return region.trailIds || [];
}

function regionOpen(region, trails) {
  if (!region) return false;
  if (region.id === 'grove') return true;
  const ids = trailIdsOf(region);
  return !!ids.length && isTrailUnlocked(ids[0], trails);
}

function regionStatus(region, trails) {
  if (regionBadgeEarned(trails, region.id)) return 'complete';
  if (regionOpen(region, trails)) return 'open';
  return 'locked';
}

function statusLabel(status) {
  if (status === 'complete') return 'BADGE EARNED';
  if (status === 'open') return 'OPEN';
  return 'LOCKED';
}

function statusColor(status) {
  if (status === 'complete') return tokens.growthDeep;
  if (status === 'open') return palette.primaryDark;
  return tokens.textOnDarkDim;
}

function unlockHint(region) {
  if (!region || region.id === 'grove') return 'Always open.';
  const ids = trailIdsOf(region);
  const gate = ids.length ? trailGateRoute(ids[0]) : null;
  if (gate) return `Defeat the ${gate.region} Warden and earn ${gate.pinName}.`;
  return 'Not yet open.';
}

function BiomeStrip({ toneId }) {
  return (
    <View style={{ height: 100, borderRadius: 8, overflow: 'hidden', borderWidth: 2, borderColor: tokens.frame }}>
      <SceneBackdrop art={sceneArtFor(toneId)} groundY={0.58} />
    </View>
  );
}

function PinChip({ earned, name }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 4, marginRight: 6, marginBottom: 6, borderWidth: 2, borderColor: earned ? tokens.accent : tokens.line, backgroundColor: earned ? tokens.surfaceRaised : tokens.surfaceSunken, borderRadius: scale.radius.small }}>
      <PixelText size="tiny" color={earned ? tokens.accent : tokens.disabledInk}>
        {earned ? name : '· · ·'}
      </PixelText>
    </View>
  );
}

function FaceRow({ familyIds, dex, trails }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
      {familyIds.map((id) => {
        const c = getCreature(id);
        if (!c) return null;
        const status = (dex && dex[id]) || 'unknown';
        const known = status === 'owned' || status === 'seen';
        const trailId = creatureTrailId(id);
        const locked = !!(trailId && !isTrailUnlocked(trailId, trails) && !known);
        return (
          <View key={id} style={{ width: 48, alignItems: 'center', marginRight: 4, marginBottom: 6 }}>
            <PixelSprite spriteKey={c.sprite} palette={known ? c.palette : SILHOUETTE} size={40} />
            <PixelText size="tiny" color={tokens.textOnPaperDim} numberOfLines={1}>
              {known ? c.name : locked ? '···' : '???'}
            </PixelText>
          </View>
        );
      })}
    </View>
  );
}

function WorldView({ trails, currentRegionId, onOpenRegion }) {
  return (
    <View>
      <FieldCard tone="ink" title="The wider walk" caption="Eleven regions. One Warden guards each gate.">
        <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ lineHeight: 14 }}>
          Clear a region's trails in order. Its final trail belongs to the Warden.
          Win there, earn the regional badge, and the next region opens.
        </PixelText>
      </FieldCard>

      {REGIONS.map((region, i) => {
        const status = regionStatus(region, trails);
        const here = region.id === currentRegionId;
        const badge = region.badge;
        const badgeEarned = regionBadgeEarned(trails, region.id);
        const ids = trailIdsOf(region);
        const firstTrail = ids.length ? getRoute(ids[0]) : null;
        const toneId = firstTrail ? firstTrail.stageTone || firstTrail.id : 'maple';
        const trailsCleared = ids.filter((tid) => trails.progress[tid] && trails.progress[tid].pin).length;

        return (
          <View key={region.id}>
            {i > 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 4 }}>
                <PixelText size="tiny" color={tokens.textOnDarkDim}>↓</PixelText>
              </View>
            ) : <View style={{ height: space.sm }} />}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: status === 'locked' }}
              accessibilityLabel={`${region.name}. ${statusLabel(status)}. ${here ? 'Current region.' : ''}`}
              onPress={() => {
                playSfx('cursor');
                onOpenRegion(region.id);
              }}
            >
              <FieldCard
                tone={status === 'locked' ? 'ink' : 'paper'}
                title={region.name}
                caption={status === 'locked' ? unlockHint(region) : region.identity}
                accent={here ? tokens.accent : status === 'complete' ? tokens.growth : undefined}
                style={{ opacity: status === 'locked' ? 0.72 : 1 }}
              >
                <BiomeStrip toneId={toneId} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
                  <PixelText size="tiny" color={statusColor(status)}>
                    {statusLabel(status)}{here ? ' · HERE' : ''}
                  </PixelText>
                  <PixelText size="tiny" color={status === 'locked' ? tokens.textOnDarkDim : tokens.textOnPaperDim}>
                    {trailsCleared}/{ids.length || 0} trails
                    {badge ? ` · ${badgeEarned ? badge.name : 'badge —'}` : ''}
                  </PixelText>
                </View>
              </FieldCard>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function RegionView({ state, region, trails, dex, currentTrailId, onPickTrail, onBack }) {
  const status = regionStatus(region, trails);
  const ids = trailIdsOf(region);
  const badgeEarned = regionBadgeEarned(trails, region.id);
  const families = (region.ecology && region.ecology.families) || [];
  const firstTrail = ids.length ? getRoute(ids[0]) : null;
  const toneId = firstTrail ? firstTrail.stageTone || firstTrail.id : 'maple';

  return (
    <View>
      <FieldCard tone="paper" title={region.name} caption={region.identity}>
        <BiomeStrip toneId={toneId} />
        <PixelText size="tiny" color={status === 'locked' ? tokens.textOnPaperDim : statusColor(status)} style={{ marginTop: 8 }}>
          {statusLabel(status)}{status === 'locked' ? ` · ${unlockHint(region)}` : ''}
        </PixelText>
        <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ marginTop: 4, lineHeight: 14 }}>
          Clear the trails in order. The final trail's Warden awards {region.badge ? region.badge.name : 'the regional badge'}.
        </PixelText>
      </FieldCard>

      <FieldCard tone="ink" title="Region progress" style={{ marginTop: space.sm }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {ids.map((tid) => {
            const route = getRoute(tid);
            const cleared = !!(trails.progress[tid] && trails.progress[tid].pin);
            return <PinChip key={tid} earned={cleared} name={`${route.name} ✓`} />;
          })}
          {region.badge ? <PinChip earned={badgeEarned} name={region.badge.name} /> : null}
        </View>
      </FieldCard>

      <FieldCard tone="paper" title="Companions of this region" caption="Silhouette until seen" style={{ marginTop: space.sm }}>
        <FaceRow familyIds={families} dex={dex} trails={trails} />
      </FieldCard>

      {region.landmarks && region.landmarks.length ? (
        <FieldCard tone="ink" title="Landmarks" style={{ marginTop: space.sm }}>
          {region.landmarks.map((lm) => (
            <View key={`${lm.trail}-${lm.name}`} style={{ marginBottom: 8 }}>
              <PixelText size="tiny" color={tokens.textOnDark}>{lm.name}</PixelText>
              <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ lineHeight: 13 }}>{lm.note}</PixelText>
            </View>
          ))}
        </FieldCard>
      ) : null}

      <FieldCard tone="paper" title="Trails" style={{ marginTop: space.sm }}>
        {ids.map((tid) => {
          const route = getRoute(tid);
          const unlocked = localTrail(state,tid);
          const prog = trails.progress[tid] || { miles: 0, reps: 0, pin: false };
          const active = tid === currentTrailId;
          const gate = trailGateRoute(tid);
          const final = isRegionalWarden(route);
          const sub = unlocked
            ? `${route.miles} mi · ${route.reps} reps${prog.pin ? ` · ${final ? `${route.pinName} earned` : 'cleared'}` : ` · ${final ? 'Warden' : 'Keeper'}`}${route.biomeName ? ` · ${route.biomeName}` : ''}`
            : gate
              ? `Clear ${gate.name} first`
              : 'Locked';
          return (
            <TrailAction
              key={tid}
              label={route.name}
              sublabel={onJourney(state) ? trailHint(state,tid)+(unlocked?' · '+sub:'') : sub}
              tone={active ? 'primary' : unlocked ? 'paper' : 'quiet'}
              selected={active}
              disabled={!unlocked}
              onPress={() => onPickTrail(tid)}
              style={{ marginTop: 8 }}
            />
          );
        })}
      </FieldCard>

      <TrailAction label="Back to world" tone="quiet" onPress={onBack} style={{ marginTop: space.md }} />
    </View>
  );
}

export default function WorldMapScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const { navigate, goBack, back } = useNav();
  const trails = useMemo(() => normalizeTrails(state.trails), [state.trails]);
  const currentRegionId = regionIdForTrail(trails.activeId) || 'grove';
  const initialRegion = params.regionId && getRegion(params.regionId) ? params.regionId : null;
  const [focus, setFocus] = useState(initialRegion);
  const region = focus ? getRegion(focus) : null;

  const objective = region
    ? regionStatus(region, trails) === 'locked'
      ? unlockHint(region)
      : 'Clear each trail. The Warden waits at the region end.'
    : 'Choose a region. Regional badges open the next gate.';

  const pickTrail = (tid) => {
    if (!localTrail(state,tid)) return;
    playSfx('confirm');
    dispatch({ type: 'SET_TRAIL', payload: { routeId: tid } });
    navigate('route', { from: 'world' });
  };

  return (
    <Screen style={{ padding: space.md }}>
      <ObjectiveRibbon place={region ? region.name : 'World Map'} objective={objective} tone={region && region.id === 'redmesa' ? 'ember' : 'grove'} />
      <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: space.md }}>
        {onJourney(state) && !whereabouts(state).chamber && <TrailAction label={'Back to '+whereabouts(state).town.name}
          tone="primary" sublabel="Trail entrances lead directly from the town" onPress={()=>navigate(whereabouts(state).town.id==='sunkist'?'hub':'district')} style={{marginBottom:9}}/>}
        {onJourney(state) && !whereabouts(state).chamber && <TrailAction label={whereabouts(state).town.name+' · Town stops'}
          tone="accent" sublabel="See local trails and roads" onPress={()=>navigate('station')} style={{marginBottom:12}}/>}
        {region ? (
          <RegionView state={state} region={region} trails={trails} dex={state.dex} currentTrailId={trails.activeId} onPickTrail={pickTrail} onBack={() => setFocus(null)} />
        ) : (
          <WorldView trails={trails} currentRegionId={currentRegionId} onOpenRegion={(id) => setFocus(id)} />
        )}
        <View style={{ height: space.sm }} />
      </ScrollView>
      {!region ? <TrailAction label={back.label} tone="quiet" onPress={goBack} style={{ marginTop: space.sm }} /> : null}
    </Screen>
  );
}
