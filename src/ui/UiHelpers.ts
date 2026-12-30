import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';

export function makeSaoPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor = 0x4cc9f0,
  alpha = 0.94,
): Phaser.GameObjects.Rectangle {
  return scene.add
    .rectangle(x, y, w, h, 0x0b1020, alpha)
    .setStrokeStyle(1.5, borderColor, 0.9);
}

export function makeSaoButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  accent: number,
  onClick: () => void,
  fontSize = '8px',
): Phaser.GameObjects.Container {
  const bg = scene.add
    .rectangle(0, 0, w, h, 0x131d33, 0.96)
    .setStrokeStyle(1, accent, 0.85)
    .setInteractive({ useHandCursor: true });
  const text = scene.add
    .text(0, 0, label, { fontFamily: 'monospace', fontSize, fontStyle: 'bold', color: '#f8fafc' })
    .setOrigin(0.5);
  bg.on('pointerover', () => { bg.setFillStyle(accent, 0.28); text.setColor('#ffffff'); });
  bg.on('pointerout', () => { bg.setFillStyle(0x131d33, 0.96); text.setColor('#f8fafc'); });
  bg.on('pointerdown', () => {
    AudioManager.unlock();
    AudioManager.playUiClick();
    onClick();
  });
  return scene.add.container(x, y, [bg, text]);
}

export function makeSaoLabel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = '8px',
  color = '#e2e8f0',
  bold = false,
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, {
    fontFamily: 'monospace',
    fontSize: size,
    fontStyle: bold ? 'bold' : 'normal',
    color,
  });
}
