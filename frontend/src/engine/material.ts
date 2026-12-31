import {
  AdditiveBlending, type Blending, GLSL3, type IUniform, NormalBlending, RawShaderMaterial,
} from 'three';
import common from './shaders/common.glsl?raw';
import lens from './shaders/lens.glsl?raw';
import streamPath from './shaders/stream-path.glsl?raw';

export type Uniforms = Record<string, IUniform>;

interface Options {
  uniforms: Uniforms;
  defines?: Record<string, string | number>;
  /** Adds light to the frame instead of covering it; never writes depth. */
  glow?: boolean;
  depthTest?: boolean;
  /** Prepends the shared constants. Off for the self-contained passes. */
  lib?: boolean;
}

const HEAD = 'precision highp float;\nprecision highp int;\nprecision highp sampler3D;\n';

export function shader(vertexShader: string, fragmentShader: string, o: Options): RawShaderMaterial {
  const lib = o.lib ?? true;
  const blending: Blending = o.glow ? AdditiveBlending : NormalBlending;
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: HEAD + (lib ? common + lens + streamPath : '') + vertexShader,
    fragmentShader: HEAD + (lib ? common : '') + fragmentShader,
    uniforms: o.uniforms,
    defines: o.defines ?? {},
    transparent: !!o.glow,
    blending,
    premultipliedAlpha: !!o.glow, // glow shaders output finished light: add it as is
    depthTest: o.depthTest ?? true,
    depthWrite: !o.glow && (o.depthTest ?? true),
  });
}
