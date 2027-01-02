import Phaser from 'phaser';
import './ui/hd-ui.css';
import { BALANCE } from './config/balance';
import { GAME_HEIGHT, GAME_WIDTH } from './config/constants';
import { installMobileViewportGuards } from './core/Fullscreen';
import { SaveSystem } from './core/SaveSystem';
import { InventorySystem } from './items/InventorySystem';
import { AssetPreviewScene } from './scenes/AssetPreviewScene';
import { BootScene } from './scenes/BootScene';
import { EmeraldDeepwoodPreviewScene } from './scenes/EmeraldDeepwoodPreviewScene';
import { GameScene } from './scenes/GameScene';
import { GuildHallPreviewScene } from './scenes/GuildHallPreviewScene';
import { HavenfallPreviewScene } from './scenes/HavenfallPreviewScene';
import { HavenfallV2PreviewScene } from './scenes/HavenfallV2PreviewScene';
import { MapEditorScene } from './scenes/MapEditorScene';
import { ScenicRegionsPreviewScene } from './scenes/ScenicRegionsPreviewScene';
import { ThemedMapsPreviewScene } from './scenes/ThemedMapsPreviewScene';
import { TitleScene } from './scenes/TitleScene';
import { UIScene } from './scenes/UIScene';

let crashShown = false;

function handleFatalCrash(err: unknown): void {
  if (crashShown) return;
  crashShown = true;
  try {
    if (InventorySystem.equipped.mainHand) {
      SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
    }
  } catch {
    // Best-effort save before showing recovery banner
  }
  const msg = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:fixed;inset:0;background:rgba(7,10,18,0.92);color:#e2e8f0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:monospace;z-index:9999;padding:20px;text-align:center;';
  const title = document.createElement('h2');
  title.textContent = 'AETHER SPIRE — UNEXPECTED ERROR';
  title.style.cssText = 'color:#ff4d6d;margin-bottom:10px;font-size:18px;';
  const desc = document.createElement('p');
  desc.textContent = `Đã xảy ra lỗi (${msg.slice(0, 120)}). Tiến độ đã được lưu an toàn.`;
  desc.style.cssText = 'margin-bottom:16px;font-size:13px;max-width:440px;';
  const btn = document.createElement('button');
  btn.textContent = 'TẢI LẠI GAME';
  btn.style.cssText =
    'background:#131d33;color:#e0fbfc;border:2px solid #4cc9f0;padding:10px 24px;font-family:monospace;font-size:14px;font-weight:bold;cursor:pointer;';
  btn.onclick = () => window.location.reload();
  overlay.append(title, desc, btn);
  document.body.appendChild(overlay);
}

window.addEventListener('error', (e) => handleFatalCrash(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => handleFatalCrash(e.reason));

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BALANCE.colors.background,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    TitleScene,
    GameScene,
    UIScene,
    AssetPreviewScene,
    HavenfallPreviewScene,
    HavenfallV2PreviewScene,
    EmeraldDeepwoodPreviewScene,
    GuildHallPreviewScene,
    ScenicRegionsPreviewScene,
    ThemedMapsPreviewScene,
    MapEditorScene,
  ],
};

installMobileViewportGuards();
new Phaser.Game(config);
