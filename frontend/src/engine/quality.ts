export type Tier = 'MOBILE_ECO' | 'MOBILE_PRO' | 'DESKTOP_ULTRA';

export interface Profile {
  tier: Tier;
  /** Upper bound for the render resolution, in device pixels per CSS pixel. */
  dpr: number;
  /** Geodesic integrator: step count, step growth with radius, longest step. */
  steps: number;
  stepK: number;
  stepMax: number;
  infall: number;
  stream: number;
  debris: number;
  filaments: number;
  /** Motes near the lens that give the zoom its depth. */
  dust: number;
  /** Samples through the fireball when a planet explodes. */
  volume: number;
  /** Subdivision of each asteroid. */
  rock: number;
  bloom: boolean;
}

const PROFILES: Record<Tier, Profile> = {
  MOBILE_ECO: {
    tier: 'MOBILE_ECO', dpr: 1, steps: 20, stepK: 0.36, stepMax: 3.2,
    infall: 2500, stream: 700, debris: 80, filaments: 14, dust: 220, volume: 14, rock: 3, bloom: false,
  },
  MOBILE_PRO: {
    tier: 'MOBILE_PRO', dpr: 1.35, steps: 28, stepK: 0.27, stepMax: 2.4,
    infall: 4500, stream: 1400, debris: 150, filaments: 20, dust: 480, volume: 22, rock: 5, bloom: true,
  },
  DESKTOP_ULTRA: {
    tier: 'DESKTOP_ULTRA', dpr: 1.75, steps: 46, stepK: 0.17, stepMax: 1.6,
    infall: 9000, stream: 2600, debris: 300, filaments: 28, dust: 1000, volume: 36, rock: 7, bloom: true,
  },
};

const WEAK_MOBILE = /adreno \(tm\) [2-5]\d\d|adreno \(tm\) 6[01]\d|mali-(4|t|g3|g5[127])|powervr/i;
const INTEGRATED = /intel|iris|uhd graphics|swiftshader|llvmpipe|basic render|radeon\(tm\) graphics|vega \d+ graphics/i;

function rendererName(gl: WebGL2RenderingContext): string {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** `?tier=eco|pro|ultra` in the URL overrides detection, for testing. */
export function pickProfile(gl: WebGL2RenderingContext): Profile {
  const forced = new URLSearchParams(location.search).get('tier');
  if (forced === 'eco') return PROFILES.MOBILE_ECO;
  if (forced === 'pro') return PROFILES.MOBILE_PRO;
  if (forced === 'ultra') return PROFILES.DESKTOP_ULTRA;

  const name = rendererName(gl);
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency || 4;

  if (matchMedia('(pointer: coarse)').matches) {
    return WEAK_MOBILE.test(name) || memory <= 3 || cores <= 4 ? PROFILES.MOBILE_ECO : PROFILES.MOBILE_PRO;
  }
  // Laptops on integrated graphics have more pixels to fill than a phone and
  // about the same GPU, so they get the phone's integrator at native 1x.
  if (INTEGRATED.test(name)) return { ...PROFILES.MOBILE_PRO, dpr: 1 };
  return PROFILES.DESKTOP_ULTRA;
}
