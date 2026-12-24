import * as THREE from 'three';
import { rng } from '../bell-dsp.ts';

/** Value noise from a small tiling volume: one fetch instead of eight hashes. */
const S = 32, data = new Uint8Array(S * S * S), r = rng(5);
for (let i = 0; i < data.length; i++) data[i] = Math.floor(r() * 256);
export const noiseTexture = new THREE.Data3DTexture(data, S, S, S);
noiseTexture.format = THREE.RedFormat; noiseTexture.minFilter = noiseTexture.magFilter = THREE.LinearFilter;
noiseTexture.wrapS = noiseTexture.wrapT = noiseTexture.wrapR = THREE.RepeatWrapping; noiseTexture.unpackAlignment = 1; noiseTexture.needsUpdate = true;
export const uNoise = { value: noiseTexture };

export const NOISE = /* glsl */ `
uniform highp sampler3D uNoise;
float h31(vec3 p){ return texelFetch(uNoise, ivec3(mod(p, 32.)), 0).r; }
float vnoise(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.-2.*f); return texture(uNoise, (i + f + .5) / 32.).r; }
float fbm(vec3 p){ float s = .5*vnoise(p); p = p*2.03+7.1; s += .25*vnoise(p); p = p*2.03+7.1; s += .125*vnoise(p); p = p*2.03+7.1; return s + .0625*vnoise(p); }
`;
