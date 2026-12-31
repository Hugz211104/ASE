import { describe, expect, it } from 'vitest';
import {
  selectAudioUrl,
  WAVE1_AMBIENT_SHEETS,
  WAVE1_AUDIO_TRACKS,
  WAVE1_ENV_TEXTURES,
} from './Wave1AssetManifest';

describe('Wave1AssetManifest', () => {
  it('defines unique asset keys across environment, ambient/weather, and audio', () => {
    const keys = [
      ...WAVE1_ENV_TEXTURES.map((x) => x.key),
      ...WAVE1_AMBIENT_SHEETS.map((x) => x.key),
      ...WAVE1_AUDIO_TRACKS.map((x) => x.key),
    ];
    expect(new Set(keys).size).toBe(keys.length);
    expect(WAVE1_ENV_TEXTURES).toHaveLength(11);
    expect(WAVE1_AMBIENT_SHEETS).toHaveLength(11);
    expect(WAVE1_AUDIO_TRACKS).toHaveLength(4);
  });

  it('selects OGG when OGG Vorbis is supported and falls back to MP3 or null gracefully', () => {
    const dual = { key: 't', oggPath: 'a.ogg', mp3Path: 'a.mp3', sourceId: 'F-02', defaultVolume: 0.3 };
    const oggOnly = { key: 'o', oggPath: 'b.ogg', sourceId: 'F-02', defaultVolume: 0.3 };
    const mp3Only = { key: 'm', mp3Path: 'c.mp3', sourceId: 'F-01', defaultVolume: 0.2 };

    expect(selectAudioUrl(dual, { oggVorbis: true, mp3: true })).toBe('a.ogg');
    expect(selectAudioUrl(dual, { oggVorbis: false, mp3: true })).toBe('a.mp3');
    expect(selectAudioUrl(oggOnly, { oggVorbis: false, mp3: true })).toBeNull();
    expect(selectAudioUrl(mp3Only, { oggVorbis: false, mp3: true })).toBe('c.mp3');
  });
});
