import type Phaser from 'phaser';

export type LazySceneKey =
  | 'AssetPreviewScene'
  | 'HavenfallPreviewScene'
  | 'HavenfallV2PreviewScene'
  | 'EmeraldDeepwoodPreviewScene'
  | 'GuildHallPreviewScene'
  | 'ScenicRegionsPreviewScene'
  | 'ThemedMapsPreviewScene'
  | 'MapEditorScene';

type SceneCtor = new (...args: never[]) => Phaser.Scene;

async function importSceneClass(key: LazySceneKey): Promise<SceneCtor> {
  switch (key) {
    case 'AssetPreviewScene':
      return (await import('./AssetPreviewScene')).AssetPreviewScene;
    case 'HavenfallPreviewScene':
      return (await import('./HavenfallPreviewScene')).HavenfallPreviewScene;
    case 'HavenfallV2PreviewScene':
      return (await import('./HavenfallV2PreviewScene')).HavenfallV2PreviewScene;
    case 'EmeraldDeepwoodPreviewScene':
      return (await import('./EmeraldDeepwoodPreviewScene')).EmeraldDeepwoodPreviewScene;
    case 'GuildHallPreviewScene':
      return (await import('./GuildHallPreviewScene')).GuildHallPreviewScene;
    case 'ScenicRegionsPreviewScene':
      return (await import('./ScenicRegionsPreviewScene')).ScenicRegionsPreviewScene;
    case 'ThemedMapsPreviewScene':
      return (await import('./ThemedMapsPreviewScene')).ThemedMapsPreviewScene;
    case 'MapEditorScene':
      return (await import('./MapEditorScene')).MapEditorScene;
  }
}

const loadingKeys = new Set<LazySceneKey>();

/**
 * Dynamically imports, registers (if missing), and starts a preview/editor scene
 * so normal gameplay startup never downloads or parses editor/preview bundles.
 */
export async function startLazyScene(
  caller: Phaser.Scene,
  key: LazySceneKey,
  data?: Record<string, unknown>,
): Promise<void> {
  if (loadingKeys.has(key)) return;
  const mgr = caller.scene;
  if (mgr.get(key)) {
    mgr.start(key, data);
    return;
  }
  loadingKeys.add(key);
  try {
    const SceneClass = await importSceneClass(key);
    if (!mgr.get(key)) {
      mgr.add(key, SceneClass, false);
    }
    mgr.start(key, data);
  } finally {
    loadingKeys.delete(key);
  }
}
