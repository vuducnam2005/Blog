import {
  HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, MathUtils, Matrix3, Mesh,
  NoToneMapping, PerspectiveCamera, RepeatWrapping, RGBAFormat, Scene, Vector2, Vector3, Vector4, WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { CameraPath, CHAPTERS } from './cameraPath';
import {
  createCorona, createDebris, createDust, createFilaments, createInfall, createJets, createTidalStar, STAR, TouchField,
} from './fields';
import { Governor } from './governor';
import { shader } from './material';
import { fullscreenTriangle, FullscreenPass, Post } from './post';
import { pickProfile, type Profile } from './quality';
import blackholeFrag from './shaders/blackhole.frag?raw';
import fullscreenVert from './shaders/fullscreen.vert?raw';
import noiseFrag from './shaders/noise.frag?raw';
import skyFrag from './shaders/sky.frag?raw';

const SHOCK_SECONDS = 0.85;

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  /** Current chapter position, 0..CHAPTERS-1. Read once per frame. */
  progress: () => number;
  /** Distance scrolled, in screen heights. Its speed drives the zoom momentum. */
  travel: () => number;
  reducedMotion: boolean;
}

export class BlackHoleEngine {
  readonly profile: Profile;
  onShock?: (strength: number) => void;
  /** @param pan where on screen it started, -1 left .. 1 right */
  onSuck?: (seconds: number, pan: number) => void;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(42, 1, 0.1, 220);
  private readonly path = new CameraPath(this.camera);
  private readonly post: Post;
  private readonly touch: TouchField;
  private readonly governor: Governor;
  private readonly noise: WebGLRenderTarget;
  private readonly sky: WebGLRenderTarget;

  private readonly time = { value: 40 };
  private readonly feed = { value: 0 };
  private readonly gain = { value: 1 };
  private readonly stream = { value: 1 };
  private readonly res = { value: new Vector2(1, 1) };
  private readonly pixel = { value: 0.001 };
  private readonly viewR = { value: 10 };
  private readonly proj = { value: new Vector4() };
  private readonly camRot = { value: new Matrix3() };
  private readonly camVel = { value: new Vector3() };
  private readonly right = { value: new Vector3() };
  private readonly up = { value: new Vector3() };

  private cssW = 0;
  private cssH = 0;
  private raf = 0;
  private last = 0;
  private born = 0;
  private s = 0;
  private travelled = 0;
  private rush = 0;
  private rushVel = 0;
  private readonly camWas = new Vector3();
  private chapter = 0;
  private lastShock = -10;
  private clock = 0;
  private drift = new Vector2();
  private driftTo = new Vector2();
  private arrivals: { at: number; amount: number }[] = [];
  private paused = false;
  private hidden = document.hidden;
  private lost = false;
  private ready = false;

  constructor(private readonly o: EngineOptions) {
    this.renderer = new WebGLRenderer({
      canvas: o.canvas, antialias: false, alpha: false, depth: false, stencil: false,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
      this.renderer.dispose();
      throw new Error('HDR render targets are not supported');
    }
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.outputColorSpace = LinearSRGBColorSpace; // the composite encodes sRGB itself
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(1);

    const p = (this.profile = pickProfile(gl));
    this.noise = new WebGLRenderTarget(512, 512, {
      wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter,
      generateMipmaps: true, depthBuffer: false,
    });
    this.sky = new WebGLRenderTarget(1024, 512, {
      wrapS: RepeatWrapping, minFilter: LinearFilter, magFilter: LinearFilter, type: HalfFloatType,
      format: RGBAFormat, generateMipmaps: false, depthBuffer: false,
    });
    this.bake();

    const uniforms = {
      uTime: this.time,
      uCam: { value: this.camera.position },
      uRes: this.res,
      uGain: this.gain,
      uStream: this.stream,
      uCamVel: this.camVel,
      uStar: { value: STAR },
      uNoise: { value: this.noise.texture },
      uRight: this.right,
      uUp: this.up,
      uViewR: this.viewR,
    };

    const hole = new Mesh(fullscreenTriangle(), shader(fullscreenVert, blackholeFrag, {
      defines: { STEPS: p.steps, STEP_K: p.stepK.toFixed(3), STEP_MAX: p.stepMax.toFixed(3) },
      depthTest: false,
      uniforms: {
        ...uniforms,
        uCamRot: this.camRot, uProj: this.proj, uPixel: this.pixel, uFeed: this.feed,
        uSky: { value: this.sky.texture },
      },
    }));
    hole.frustumCulled = false;
    hole.renderOrder = 0;

    this.touch = new TouchField(uniforms);
    this.scene.add(
      hole,
      createDebris(p.debris, uniforms),
      createTidalStar(p.stream, uniforms),
      createJets(uniforms),
      createFilaments(p.filaments, uniforms),
      createInfall(p.infall, uniforms),
      createDust(p.dust, uniforms),
      this.touch.object,
    );
    if (!p.bloom) this.scene.add(createCorona(uniforms));

    this.post = new Post(p.bloom);
    this.governor = new Governor(() => this.allocate());
    this.s = o.progress();
    this.travelled = o.travel();
    this.chapter = Math.round(this.s);
    this.measure();
    this.listen();
  }

  /** Compiles every shader off the main thread where the driver allows it. */
  async start(): Promise<void> {
    await this.renderer.compileAsync(this.scene, this.camera);
    this.ready = true;
    this.born = this.clock;
    this.render(0);
    this.wake();
  }

  /** Stops the loop entirely; the last frame stays on screen at no GPU cost. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.rush = this.rushVel = 0;
    this.wake();
  }

  /** Sends `count` photons from a point on screen into the hole. */
  suck(clientX: number, clientY: number, count: number): void {
    if (!this.running) return;
    const x = (clientX / this.cssW) * 2 - 1;
    const y = 1 - (clientY / this.cssH) * 2;
    const p = this.proj.value;
    const ray = new Vector3((x + p.z) * p.x, (y + p.w) * p.y, -1).applyMatrix3(this.camRot.value);
    const cam = this.camera.position;
    const normal = cam.clone().negate().normalize();
    const origin = ray.multiplyScalar(cam.length() / ray.dot(normal)).add(cam);
    const r = origin.length();
    if (r < 3.4) origin.multiplyScalar(3.4 / Math.max(r, 0.01));
    if (normal.y > 0) normal.negate(); // turn the same way as the disc
    const eta = this.touch.emit(origin, normal, this.time.value, count);
    this.onSuck?.(eta, x);
    this.arrivals.push({ at: this.time.value + eta, amount: Math.min(0.02 * count, 0.7) });
  }

  /** A ripple of space-time from the hole outwards. */
  shockwave(strength = 1): void {
    if (this.o.reducedMotion || !this.running) return;
    this.lastShock = this.clock;
    this.post.shock.set(0, strength);
    this.feed.value += 1.6 * strength;
    this.onShock?.(strength);
  }

  /** Pointer position in -1..1, for a slight parallax. */
  lean(x: number, y: number): void {
    if (!this.o.reducedMotion) this.driftTo.set(x, y);
  }

  /** Scroll momentum: 1 diving in, -1 pulling out. */
  get dive(): number {
    return this.rush;
  }

  private get running(): boolean {
    return this.ready && !this.paused && !this.hidden && !this.lost;
  }

  private wake(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (!this.running) return;
    this.last = 0;
    this.governor.settle();
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    const ms = this.last ? now - this.last : 16.7;
    this.last = now;
    this.governor.frame(ms);
    this.render(Math.min(ms / 1000, 0.1));
  };

  private render(dt: number): void {
    const still = this.o.reducedMotion;
    this.clock += dt;

    const goal = this.o.progress();
    this.s = still ? goal : MathUtils.damp(this.s, goal, 4.2, dt);
    this.drift.lerp(this.driftTo, 1 - Math.exp(-2.5 * dt));
    const intro = still ? 1 : 1 - Math.pow(1 - Math.min((this.clock - this.born) / 2.8, 1), 4);
    const sway = still ? 0 : Math.sin(this.clock * 0.13) * 0.35;
    this.path.update(this.s, 1.55 - 0.55 * intro, this.drift.x + sway, -this.drift.y + sway * 0.4, this.momentum(dt));
    this.trackCamera(dt);

    const near = Math.round(this.s);
    if (near !== this.chapter) {
      this.chapter = near;
      if (this.clock - this.lastShock > 2.5) this.shockwave(0.45);
    }

    // Matter falls faster while you dive and hangs back while you climb out.
    const haste = this.rush > 0 ? 1 + 1.6 * this.rush : 1 + 0.6 * this.rush;
    this.time.value += still ? 0 : dt * this.path.time * haste;
    this.touch.update(this.time.value);
    this.feed.value *= Math.exp(-3.2 * dt);
    this.feed.value = Math.max(this.feed.value, Math.abs(this.rush) * 0.55);
    while (this.arrivals.length && this.arrivals[0]!.at < this.time.value) {
      this.feed.value = Math.min(this.feed.value + this.arrivals.shift()!.amount, 2.5);
    }
    const age = (this.clock - this.lastShock) / SHOCK_SECONDS;
    this.post.shock.x = Math.min(age, 1);
    if (age >= 1) this.post.shock.y = 0;

    this.stream.value = this.path.stream;
    this.syncCamera();
    this.post.composite.uniforms.uRush!.value = this.rush;
    this.post.composite.uniforms.uExposure!.value = this.path.exposure * 0.92;
    this.renderer.setRenderTarget(this.post.scene);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.post.render(this.renderer);
  }

  /** Scroll speed through a slightly underdamped spring: it lunges, then settles. */
  private momentum(dt: number): number {
    const at = this.o.travel();
    const speed = dt > 0 ? (at - this.travelled) / dt : 0;
    this.travelled = at;
    if (this.o.reducedMotion) return 0;
    const goal = Math.tanh(speed * 0.62);
    for (let left = dt; left > 1e-4; left -= 0.012) {
      const h = Math.min(left, 0.012);
      // quick to answer the wheel, slower to let go
      const k = Math.abs(goal) > Math.abs(this.rush) ? 70 : 26;
      this.rushVel += (k * (goal - this.rush) - 1.5 * Math.sqrt(k) * this.rushVel) * h;
      this.rush += this.rushVel * h;
    }
    return (this.rush = MathUtils.clamp(this.rush, -1.1, 1.1));
  }

  /** Camera velocity, for the motion streaks on dust and sparks. */
  private trackCamera(dt: number): void {
    const v = this.camVel.value;
    if (dt > 0) v.lerp(this.camWas.sub(this.camera.position).multiplyScalar(-1 / dt), 0.5).clampLength(0, 46);
    this.camWas.copy(this.camera.position);
  }

  private syncCamera(): void {
    const cam = this.camera;
    const e = cam.projectionMatrix.elements;
    this.proj.value.set(1 / e[0]!, 1 / e[5]!, e[8]!, e[9]!);
    this.camRot.value.setFromMatrix4(cam.matrixWorld);
    this.right.value.setFromMatrixColumn(cam.matrixWorld, 0);
    this.up.value.setFromMatrixColumn(cam.matrixWorld, 1);
    this.pixel.value = 2 / (e[5]! * this.res.value.y);
    const reach = cam.position.length();
    this.viewR.value = Math.min(Math.hypot(1 / e[0]!, 1 / e[5]!) * reach, 40);
    this.post.center.set((1 - e[8]!) / 2, (1 - e[9]!) / 2);
  }

  private bake(): void {
    const noise = shader(fullscreenVert, noiseFrag, { lib: false, depthTest: false, uniforms: {} });
    const sky = shader(fullscreenVert, skyFrag, { lib: false, depthTest: false, uniforms: {} });
    const pass = new FullscreenPass(noise);
    pass.render(this.renderer, noise, this.noise);
    pass.render(this.renderer, sky, this.sky);
    this.renderer.setRenderTarget(null);
    noise.dispose();
    sky.dispose();
  }

  /**
   * The canvas is 100lvh tall in CSS, so the browser's address bar sliding in
   * and out never changes it. Only a real change of width reallocates.
   */
  private measure(): void {
    this.cssW = this.o.canvas.clientWidth || innerWidth;
    this.cssH = this.o.canvas.clientHeight || innerHeight;
    this.path.frame(this.cssW / this.cssH);
    this.allocate();
  }

  private allocate(): void {
    const dpr = Math.min(devicePixelRatio || 1, this.profile.dpr);
    const w = Math.round(this.cssW * dpr);
    const h = Math.round(this.cssH * dpr);
    const canvas = this.renderer.domElement;
    if (canvas.width !== w || canvas.height !== h) this.renderer.setSize(w, h, false);
    const k = this.governor?.scale ?? 1;
    this.res.value.set(Math.round(w * k), Math.round(h * k));
    this.post.setSize(this.res.value.x, this.res.value.y);
  }

  private listen(): void {
    const canvas = this.o.canvas;
    const resize = () => {
      if (Math.abs(canvas.clientWidth - this.cssW) <= 2 && !this.heightJumped()) return;
      this.measure();
      this.governor.settle();
      if (this.ready && !this.running) this.render(0);
    };
    addEventListener('resize', resize, { passive: true });
    addEventListener('orientationchange', () => setTimeout(resize, 250), { passive: true });
    document.addEventListener('visibilitychange', () => {
      this.hidden = document.hidden;
      this.wake();
    });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.wake();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.bake();
      this.wake();
    });
  }

  /** Desktop windows can be resized vertically; phones only do so on rotation. */
  private heightJumped(): boolean {
    return matchMedia('(pointer: fine)').matches && Math.abs(this.o.canvas.clientHeight - this.cssH) > 2;
  }
}

export { CHAPTERS };
