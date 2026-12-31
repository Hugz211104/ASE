# AETHER SPIRE — ASSET PIPELINE (AS-003)

## 1. Directory Architecture

### Staging & Provenance (Gitignored — `RawAssets/` is in `.gitignore`)
```text
RawAssets/itchio/
  original-downloads/   # Untouched original archives from official itch.io pages
  quarantine/           # Holding area for unverified/blocked packages
  extracted-staging/    # Isolated per-package extraction for inspection
  approved-source/      # Approved raw masters (e.g. FLAC audio awaiting FFmpeg)
  manifests/            # Checksum & inspection records
```

### Runtime Assets (Committed — Served by Vite from `public/`)
```text
public/assets/
  generated/            # Existing 22 PNG baseline textures (preserved unchanged)
  external/
    environment/        # 11 approved Wave 1 environment tilesets (32x32 & 16x16)
    ambient/            # 6 seamless ambient VFX strips (fireflies, pollen, leaves, water)
    weather/            # 5 seamless weather strips (rain, heavy rain, fog, snow, aurora)
    audio/              # 3 OGG BGM loops + 1 MP3 hearth ambience
    metadata/
      wave1_provenance.json
```

---

## 2. Phaser 3 Loading & Registration Rules

- **Single Source of Truth:** `src/assets/Wave1AssetManifest.ts` declares all Wave 1 textures, sprite sheets, and audio tracks with stable `w1_*` keys.
- **Duplicate Prevention:** `preloadWave1Assets()` checks `scene.textures.exists(key)` and `scene.cache.audio.exists(key)` before queuing; `registerWave1Animations()` checks `scene.anims.exists(key)`.
- **Lazy Environment Loading:** Normal boot (`BootScene`) loads only the lightweight ambient/weather strips (~81 KB) and supported audio tracks. The 11 environment tilesets (`~325 KB`) load on demand in `AssetPreviewScene` (`?preview=wave1`) and are not yet swapped over the live world map until visual review is approved.
- **Nearest-Neighbor Integrity:** `pixelArt: true`, `roundPixels: true`, `antialias: false`. Native `32×32` assets render at `1×`; native `16×16` assets render at exact integer `2×`. Zero AI upscaling/recoloring is applied to `A-03` (`aamatniekss`).

---

## 3. Audio Codec Compatibility Strategy

- **Runtime Capability Detection:** `detectAudioCodecSupport()` probes `HTMLAudioElement.canPlayType('audio/ogg; codecs="vorbis"')` and `'audio/mpeg'` at runtime (not user-agent sniffing).
- **Single-Variant Selection:** `selectAudioUrl()` loads OGG Vorbis when supported and falls back to MP3 when available, preventing duplicate audio downloads.
- **Graceful Fallback:** `AmbientAudioController` checks `scene.cache.audio.exists(key)` before playback. On browsers that cannot decode OGG (e.g., iOS Safari before MP3 fallbacks are generated with FFmpeg), playback falls back seamlessly to the existing procedural Web Audio `BgmSynth` with zero console errors.
- **Audio Controls Integration:** Respects `AudioManager.isMuted`, `AudioManager.bgmVolume`, pause state, and stops previous tracks cleanly on zone change or scene teardown.
