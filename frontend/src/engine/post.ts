import {
  BufferAttribute, BufferGeometry, HalfFloatType, LinearFilter, Mesh, OrthographicCamera,
  type RawShaderMaterial, RGBAFormat, Scene, Vector2, type WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { shader } from './material';
import vert from './shaders/fullscreen.vert?raw';
import blur from './shaders/blur.frag?raw';
import composite from './shaders/composite.frag?raw';

/** One oversized triangle: no diagonal seam, no wasted quad shading. */
export function fullscreenTriangle(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

export class FullscreenPass {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly mesh: Mesh<BufferGeometry, RawShaderMaterial>;

  constructor(material: RawShaderMaterial) {
    this.mesh = new Mesh(fullscreenTriangle(), material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  render(renderer: WebGLRenderer, material: RawShaderMaterial, target: WebGLRenderTarget | null, layer = 0): void {
    this.mesh.material = material;
    renderer.setRenderTarget(target, layer);
    renderer.render(this.scene, this.camera);
  }
}

const target = (depth = false) =>
  new WebGLRenderTarget(4, 4, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter,
    depthBuffer: depth, stencilBuffer: false, generateMipmaps: false,
  });

/**
 * HDR scene target, quarter-resolution dual-Kawase bloom, one horizontal
 * anamorphic streak pass and the final tone-mapped composite.
 */
export class Post {
  readonly scene = target(true);
  readonly center = new Vector2(0.5, 0.5);
  readonly shock = new Vector2(0, 0);
  readonly shockAt = new Vector2(0.5, 0.5);
  readonly composite: RawShaderMaterial;

  private readonly d4 = target();
  private readonly d8 = target();
  private readonly d16 = target();
  private readonly u8 = target();
  private readonly u4 = target();
  private readonly flare = target();
  private readonly pass: FullscreenPass;
  private readonly bright = this.blur(0);
  private readonly down = this.blur(1);
  private readonly up = this.blur(2);
  private readonly streak = this.blur(3);

  constructor(private readonly bloom: boolean) {
    // Smooth silhouettes for the rocks; the ray-marched hole is still shaded once per pixel.
    if (bloom) this.scene.samples = 2;
    this.composite = shader(vert, composite, {
      lib: false,
      depthTest: false,
      defines: bloom ? { BLOOM: 1 } : {},
      uniforms: {
        uScene: { value: this.scene.texture },
        uBloom: { value: this.u4.texture },
        uFlare: { value: this.flare.texture },
        uCenter: { value: this.center },
        uAspect: { value: 1 },
        uShock: { value: this.shock },
        uShockAt: { value: this.shockAt },
        uExposure: { value: 1 },
        uRush: { value: 0 },
      },
    });
    this.pass = new FullscreenPass(this.composite);
  }

  setSize(w: number, h: number): void {
    this.scene.setSize(w, h);
    this.composite.uniforms.uAspect!.value = w / h;
    if (!this.bloom) return;
    const at = (n: number): [number, number] => [Math.max(2, Math.round(w / n)), Math.max(2, Math.round(h / n))];
    this.d4.setSize(...at(4));
    this.u4.setSize(...at(4));
    this.d8.setSize(...at(8));
    this.u8.setSize(...at(8));
    this.d16.setSize(...at(16));
    this.flare.setSize(...at(8));
  }

  render(renderer: WebGLRenderer): void {
    if (this.bloom) {
      this.run(renderer, this.bright, this.scene, this.d4);
      this.run(renderer, this.down, this.d4, this.d8);
      this.run(renderer, this.down, this.d8, this.d16);
      this.run(renderer, this.streak, this.d16, this.flare);
      this.run(renderer, this.up, this.d16, this.u8, this.d8);
      this.run(renderer, this.up, this.u8, this.u4, this.d4);
    }
    this.pass.render(renderer, this.composite, null);
  }

  private run(
    renderer: WebGLRenderer, m: RawShaderMaterial, from: WebGLRenderTarget, to: WebGLRenderTarget, add?: WebGLRenderTarget,
  ): void {
    m.uniforms.uTex!.value = from.texture;
    (m.uniforms.uTexel!.value as Vector2).set(1 / from.width, 1 / from.height);
    if (add) m.uniforms.uAdd!.value = add.texture;
    this.pass.render(renderer, m, to);
  }

  private blur(pass: number): RawShaderMaterial {
    return shader(vert, blur, {
      lib: false,
      depthTest: false,
      defines: { PASS: pass },
      uniforms: { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new Vector2() } },
    });
  }
}
