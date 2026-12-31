import Phaser from 'phaser';
import { ALL_HERO_CLASS_IDS, HERO_CLASSES } from '../config/heroClasses';

export function preloadWave4ClassAssets(scene: Phaser.Scene): void {
  for (const id of ALL_HERO_CLASS_IDS) {
    const cls = HERO_CLASSES[id];
    if (!scene.textures.exists(cls.spriteKey)) {
      scene.load.image(cls.spriteKey, cls.portraitUrl);
    }
  }
}

export function registerWave4ClassFilters(scene: Phaser.Scene): void {
  for (const id of ALL_HERO_CLASS_IDS) {
    const cls = HERO_CLASSES[id];
    if (scene.textures.exists(cls.spriteKey)) {
      scene.textures.get(cls.spriteKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}
