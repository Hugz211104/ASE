import Phaser from 'phaser';

export const WAVE4_COMBAT_KEYS = {
  mobSkeletonWhite: 'w4_mob_skeleton_white',
  mobSkeletonGold: 'w4_mob_skeleton_gold',
  mobRaiderRed: 'w4_mob_raider_red',
  mobWarriorRed: 'w4_mob_warrior_red',
  mobLancerBlack: 'w4_mob_lancer_black',
  mobArcherPurple: 'w4_mob_archer_purple',
  mobArcherRed: 'w4_mob_archer_red',
  mobMonkPurple: 'w4_mob_monk_purple',
  mobWarriorBlue: 'w4_mob_warrior_blue',
  mobLancerYellow: 'w4_mob_lancer_yellow',
  bossCrimsonWarlord: 'w4_boss_crimson_warlord',
  bossVoidArchon: 'w4_boss_void_archon',
  bossObsidianLancer: 'w4_boss_obsidian_lancer',
  bossBoneSovereign: 'w4_boss_bone_sovereign',
  bossAncientTreant: 'w4_boss_ancient_treant',
  bossAlphaWolf: 'w4_boss_alpha_wolf',
} as const;

export type Wave4CombatTextureKey = (typeof WAVE4_COMBAT_KEYS)[keyof typeof WAVE4_COMBAT_KEYS];

const WAVE4_COMBAT_IMAGES: ReadonlyArray<readonly [Wave4CombatTextureKey, string]> = [
  [WAVE4_COMBAT_KEYS.mobSkeletonWhite, 'assets/wave4/combat/mob_skeleton_white.png'],
  [WAVE4_COMBAT_KEYS.mobSkeletonGold, 'assets/wave4/combat/mob_skeleton_gold.png'],
  [WAVE4_COMBAT_KEYS.mobRaiderRed, 'assets/wave4/combat/mob_raider_red.png'],
  [WAVE4_COMBAT_KEYS.mobWarriorRed, 'assets/wave4/combat/mob_warrior_red.png'],
  [WAVE4_COMBAT_KEYS.mobLancerBlack, 'assets/wave4/combat/mob_lancer_black.png'],
  [WAVE4_COMBAT_KEYS.mobArcherPurple, 'assets/wave4/combat/mob_archer_purple.png'],
  [WAVE4_COMBAT_KEYS.mobArcherRed, 'assets/wave4/combat/mob_archer_red.png'],
  [WAVE4_COMBAT_KEYS.mobMonkPurple, 'assets/wave4/combat/mob_monk_purple.png'],
  [WAVE4_COMBAT_KEYS.mobWarriorBlue, 'assets/wave4/combat/mob_warrior_blue.png'],
  [WAVE4_COMBAT_KEYS.mobLancerYellow, 'assets/wave4/combat/mob_lancer_yellow.png'],
  [WAVE4_COMBAT_KEYS.bossCrimsonWarlord, 'assets/wave4/combat/boss_crimson_warlord.png'],
  [WAVE4_COMBAT_KEYS.bossVoidArchon, 'assets/wave4/combat/boss_void_archon.png'],
  [WAVE4_COMBAT_KEYS.bossObsidianLancer, 'assets/wave4/combat/boss_obsidian_lancer.png'],
  [WAVE4_COMBAT_KEYS.bossBoneSovereign, 'assets/wave4/combat/boss_bone_sovereign.png'],
  [WAVE4_COMBAT_KEYS.bossAncientTreant, 'assets/wave4/combat/boss_ancient_treant.png'],
  [WAVE4_COMBAT_KEYS.bossAlphaWolf, 'assets/wave4/combat/boss_alpha_wolf.png'],
];

export function preloadWave4CombatAssets(scene: Phaser.Scene): void {
  for (const [key, path] of WAVE4_COMBAT_IMAGES) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, path);
    }
  }
}

export function registerWave4CombatFilters(scene: Phaser.Scene): void {
  for (const [key] of WAVE4_COMBAT_IMAGES) {
    if (scene.textures.exists(key)) {
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}
