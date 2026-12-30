import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';

export const UI_FONT = '"Segoe UI", Tahoma, "Noto Sans", sans-serif';
export const UI_MONO = 'Consolas, "Segoe UI", monospace';

export function makeSaoPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor = 0x4cc9f0,
  alpha = 0.95,
): Phaser.GameObjects.Container {
  const shadow = scene.add.rectangle(2, 3, w, h, 0x02040a, 0.55);
  const bg = scene.add.rectangle(0, 0, w, h, 0x0b1224, alpha).setStrokeStyle(1.5, borderColor, 0.92);
  const topLine = scene.add.rectangle(0, -h / 2 + 2, w - 6, 1.5, borderColor, 0.35);
  return scene.add.container(x, y, [shadow, bg, topLine]);
}

export function makeSaoBox(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor = 0x334155,
  alpha = 0.92,
): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, 0x0e172a, alpha).setStrokeStyle(1.2, borderColor, 0.9);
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
  fontSize = '9.5px',
): Phaser.GameObjects.Container {
  const bg = scene.add
    .rectangle(0, 0, w, h, 0x152238, 0.97)
    .setStrokeStyle(1.2, accent, 0.9)
    .setInteractive({ useHandCursor: true });
  const highlight = scene.add.rectangle(0, -h / 2 + 1.5, w - 4, 1.5, 0xffffff, 0.14);
  const text = scene.add
    .text(0, 0, label, {
      fontFamily: UI_FONT,
      fontSize,
      fontStyle: 'bold',
      color: '#f8fafc',
      stroke: '#060a14',
      strokeThickness: 2,
      padding: { top: 2, bottom: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5);
  bg.on('pointerover', () => {
    bg.setFillStyle(accent, 0.3);
    text.setColor('#ffffff');
  });
  bg.on('pointerout', () => {
    bg.setFillStyle(0x152238, 0.97);
    text.setColor('#f8fafc');
  });
  bg.on('pointerdown', () => {
    AudioManager.unlock();
    AudioManager.playUiClick();
    onClick();
  });
  return scene.add.container(x, y, [bg, highlight, text]);
}

export function makeSaoLabel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = '9.5px',
  color = '#e2e8f0',
  bold = false,
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: UI_FONT,
      fontSize: size,
      fontStyle: bold ? 'bold' : 'normal',
      color,
      stroke: '#060a14',
      strokeThickness: 2,
      padding: { top: 2, bottom: 2 },
    })
    .setResolution(2);
}
