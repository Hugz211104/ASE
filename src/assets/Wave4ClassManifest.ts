import Phaser from 'phaser';
import { ALL_HERO_CLASS_IDS, HERO_CLASSES, type HeroClassId } from '../config/heroClasses';

export type HeroAnimKind = 'idle' | 'run' | 'attack';

export function getHeroSheetKey(classId: HeroClassId): string {
  return `w4_sheet_${classId}`;
}

export function getHeroAnimKey(classId: HeroClassId, kind: HeroAnimKind): string {
  return `w4_anim_${classId}_${kind}`;
}

export function preloadWave4ClassAssets(scene: Phaser.Scene): void {
  for (const id of ALL_HERO_CLASS_IDS) {
    const cls = HERO_CLASSES[id];
    if (!scene.textures.exists(cls.spriteKey)) {
      scene.load.image(cls.spriteKey, cls.portraitUrl);
    }
    const sheetKey = getHeroSheetKey(id);
    if (!scene.textures.exists(sheetKey)) {
      scene.load.spritesheet(sheetKey, `assets/wave4/classes/sheet_${id}.png`, {
        frameWidth: 48,
        frameHeight: 48,
      });
    }
  }
}

export function registerWave4ClassFilters(scene: Phaser.Scene): void {
  for (const id of ALL_HERO_CLASS_IDS) {
    const cls = HERO_CLASSES[id];
    if (scene.textures.exists(cls.spriteKey)) {
      scene.textures.get(cls.spriteKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const sheetKey = getHeroSheetKey(id);
    if (!scene.textures.exists(sheetKey)) continue;
    scene.textures.get(sheetKey).setFilter(Phaser.Textures.FilterMode.NEAREST);

    const defs: Array<{ kind: HeroAnimKind; start: number; end: number; fps: number; repeat: number }> = [
      { kind: 'idle', start: 0, end: 3, fps: 7, repeat: -1 },
      { kind: 'run', start: 4, end: 7, fps: 11, repeat: -1 },
      { kind: 'attack', start: 8, end: 11, fps: 15, repeat: 0 },
    ];
    for (const d of defs) {
      const animKey = getHeroAnimKey(id, d.kind);
      if (!scene.anims.exists(animKey)) {
        scene.anims.create({
          key: animKey,
          frames: scene.anims.generateFrameNumbers(sheetKey, { start: d.start, end: d.end }),
          frameRate: d.fps,
          repeat: d.repeat,
        });
      }
    }
  }
}
