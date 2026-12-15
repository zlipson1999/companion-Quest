import { ROWAN_PARTNER_ID } from './characters';
import { CREATURES } from './creatures';
import { WILD_COMPANIONS } from './wild';

// Rowan gives his own partner a nickname. Follow the species link for everything else.
export const CLASSIC_PARTNER = CREATURES[ROWAN_PARTNER_ID];
export const SUNKIST_PARTNER = { ...CREATURES[CLASSIC_PARTNER.evolvesTo], name: 'Shale' };

export function rowanSparFor(sunkist) {
  const partner = sunkist ? SUNKIST_PARTNER : CLASSIC_PARTNER;
  return {
    targetId: partner.id,
    trainer: 'Rowan',
    trainerBattle: true,
    isCompanion: false,
    catchRate: 0,
    hp: sunkist ? WILD_COMPANIONS[partner.id].hp : 26,
    xp: 24,
    bond: 5,
    from: 'gym',
    sparIntro: true,
    stageTone: 'hall',
    ...(sunkist && { level: CLASSIC_PARTNER.evolveLevel, stoneGuard: true }),
  };
}

// A new companion chips away six Resolve per press. Cap the guard loss
// so even a high-level returning partner sees three meaningful exchanges.
export function sparDamage(power, remaining, stoneGuard) {
  const hit = stoneGuard ? Math.min(7, Math.max(1, Math.round(power / 3))) : power;
  return Math.min(hit, Math.max(0, remaining - 1));
}
