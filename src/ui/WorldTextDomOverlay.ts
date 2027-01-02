import Phaser from 'phaser';
import { computeCrispDomFontPx, projectWorldToCss } from './WorldTextProjection';

interface CachedNode {
  el: HTMLSpanElement;
  lastText: string;
  lastColor: string;
  lastBg: string;
  lastFontPx: number;
  lastOpacity: string;
  lastTransform: string;
  lastVisible: boolean;
  lastFontWeight: string;
}

const OUTLINE_SHADOW =
  '-1px -1px 0 #070a14, 1px -1px 0 #070a14, -1px 1px 0 #070a14, 1px 1px 0 #070a14, 0 2px 3px rgba(0,0,0,0.85)';

function readStyleColor(raw: unknown): string {
  return typeof raw === 'string' && raw.length > 0 ? raw : '#f8fafc';
}

function readHierarchyState(txt: Phaser.GameObjects.Text): { visible: boolean; alpha: number } {
  let visible = txt.visible;
  let alpha = txt.alpha;
  let parent = txt.parentContainer;
  while (parent && visible) {
    if (!parent.visible) {
      visible = false;
      break;
    }
    alpha *= parent.alpha;
    parent = parent.parentContainer;
  }
  return { visible: visible && alpha > 0.02, alpha: Math.max(0, Math.min(1, alpha)) };
}

/**
 * Mirrors all Phaser in-world Text objects (NPC names, Shrine titles, Fountain labels,
 * remote player nameplates/chat bubbles, damage numbers, `[F]` prompts) onto a native
 * HiDPI/Retina DOM overlay layer using crisp antialiased Vietnamese typography, while
 * filtering the blurry zoomed bitmap text out of the pixel-art canvas camera.
 */
export class WorldTextDomOverlay {
  private readonly layer: HTMLDivElement;
  private readonly nodes = new Map<Phaser.GameObjects.Text, CachedNode>();
  private readonly seen = new Set<Phaser.GameObjects.Text>();
  private readonly tempMatrix = new Phaser.GameObjects.Components.TransformMatrix();
  private readonly onPostUpdate = (): void => this.sync();
  private destroyed = false;

  constructor(private readonly scene: Phaser.Scene) {
    const existing = document.getElementById('as-world-text-layer');
    existing?.remove();
    const layer = document.createElement('div');
    layer.id = 'as-world-text-layer';
    layer.style.cssText = [
      'position:fixed',
      'inset:0',
      'pointer-events:none',
      'z-index:10',
      'overflow:hidden',
      'font-family:"Inter","Segoe UI","Roboto",system-ui,-apple-system,sans-serif',
      '-webkit-font-smoothing:antialiased',
      '-moz-osx-font-smoothing:grayscale',
      'text-rendering:optimizeLegibility',
    ].join(';');
    document.body.appendChild(layer);
    this.layer = layer;

    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
  }

  private visit(obj: Phaser.GameObjects.GameObject): void {
    if (obj instanceof Phaser.GameObjects.Text) {
      this.seen.add(obj);
      return;
    }
    if (obj instanceof Phaser.GameObjects.Container) {
      const list = obj.list;
      for (let i = 0; i < list.length; i += 1) {
        this.visit(list[i]);
      }
    }
  }

  private createNode(): CachedNode {
    const el = document.createElement('span');
    el.style.cssText = [
      'position:absolute',
      'left:0',
      'top:0',
      'white-space:pre',
      'text-align:center',
      'line-height:1.18',
      'letter-spacing:0.1px',
      'padding:1px 4px',
      'border-radius:3px',
      'will-change:transform',
      `text-shadow:${OUTLINE_SHADOW}`,
    ].join(';');
    this.layer.appendChild(el);
    return {
      el,
      lastText: '',
      lastColor: '',
      lastBg: '',
      lastFontPx: 0,
      lastOpacity: '',
      lastTransform: '',
      lastVisible: true,
      lastFontWeight: '',
    };
  }

  private sync(): void {
    if (this.destroyed || !this.scene.sys.isActive()) return;
    const cam = this.scene.cameras?.main;
    const canvas = this.scene.game?.canvas;
    if (!cam || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    this.seen.clear();
    const list = this.scene.children?.list;
    if (list) {
      for (let i = 0; i < list.length; i += 1) {
        this.visit(list[i]);
      }
    }

    // Remove destroyed/detached text nodes
    for (const [txt, node] of this.nodes.entries()) {
      if (!this.seen.has(txt) || !txt.active) {
        node.el.remove();
        this.nodes.delete(txt);
      }
    }

    const camCenterX = cam.width / 2;
    const camCenterY = cam.height / 2;
    const camZoom = cam.zoom;
    const camId = cam.id;

    for (const txt of this.seen) {
      // Hide blurry canvas bitmap rendering for this camera while keeping logic/tweens intact
      if ((txt.cameraFilter & camId) === 0) {
        txt.cameraFilter |= camId;
      }

      let node = this.nodes.get(txt);
      const rawText = txt.text;
      const hier = readHierarchyState(txt);
      if (!hier.visible || !rawText || rawText.trim().length === 0) {
        if (node && node.lastVisible) {
          node.el.style.display = 'none';
          node.lastVisible = false;
        }
        continue;
      }

      txt.getWorldTransformMatrix(this.tempMatrix);
      const proj = projectWorldToCss(
        this.tempMatrix.tx,
        this.tempMatrix.ty,
        txt.scrollFactorX,
        txt.scrollFactorY,
        cam.scrollX,
        cam.scrollY,
        camZoom,
        camCenterX,
        camCenterY,
        cam.width,
        cam.height,
        rect.left,
        rect.top,
        rect.width,
        rect.height,
      );

      if (!proj.inView) {
        if (node && node.lastVisible) {
          node.el.style.display = 'none';
          node.lastVisible = false;
        }
        continue;
      }

      if (!node) {
        node = this.createNode();
        this.nodes.set(txt, node);
      }

      if (!node.lastVisible) {
        node.el.style.display = '';
        node.lastVisible = true;
      }

      if (node.lastText !== rawText) {
        node.el.textContent = rawText;
        node.lastText = rawText;
      }

      const style = txt.style;
      const color = readStyleColor(style.color);
      if (node.lastColor !== color) {
        node.el.style.color = color;
        node.lastColor = color;
      }

      const bg = typeof style.backgroundColor === 'string' && style.backgroundColor ? style.backgroundColor : 'transparent';
      if (node.lastBg !== bg) {
        node.el.style.backgroundColor = bg;
        node.lastBg = bg;
      }

      const fontPx = computeCrispDomFontPx(style.fontSize, camZoom);
      if (node.lastFontPx !== fontPx) {
        node.el.style.fontSize = `${fontPx}px`;
        node.lastFontPx = fontPx;
      }

      const weight = style.fontStyle?.includes('bold') ? '700' : '600';
      if (node.lastFontWeight !== weight) {
        node.el.style.fontWeight = weight;
        node.lastFontWeight = weight;
      }

      const op = hier.alpha.toFixed(2);
      if (node.lastOpacity !== op) {
        node.el.style.opacity = op;
        node.lastOpacity = op;
      }

      const ox = Math.round(txt.originX * 100);
      const oy = Math.round(txt.originY * 100);
      const px = proj.x.toFixed(1);
      const py = proj.y.toFixed(1);
      const transform = `translate3d(${px}px, ${py}px, 0) translate(-${ox}%, -${oy}%)`;
      if (node.lastTransform !== transform) {
        node.el.style.transform = transform;
        node.lastTransform = transform;
      }
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
    for (const node of this.nodes.values()) node.el.remove();
    this.nodes.clear();
    this.seen.clear();
    this.layer.remove();
  }
}
