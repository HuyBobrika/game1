import { HalfFloatType, Vector2 } from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect,
  ChromaticAberrationEffect, VignetteEffect, NoiseEffect, BlendFunction } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { UnderwaterEffect } from './shaders/underwater.js';

export function createComposer(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera);
  Object.assign(ao.configuration, { aoRadius: 0.8, distanceFalloff: 1, intensity: 2.5, halfRes: true, gammaCorrection: false });
  composer.addPass(ao);
  composer.underwater = new UnderwaterEffect();
  composer.addPass(new EffectPass(camera, composer.underwater));
  composer.addPass(new EffectPass(camera,
    new BloomEffect({ mipmapBlur: true, intensity: 0.7, luminanceThreshold: 1, luminanceSmoothing: 0.2 }),
    new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })));
  composer.addPass(new EffectPass(camera, new SMAAEffect()));
  const grain = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY });
  grain.blendMode.opacity.value = 0.12;
  composer.addPass(new EffectPass(camera,
    new ChromaticAberrationEffect({ offset: new Vector2(0.0012, 0.0008), radialModulation: true, modulationOffset: 0.3 }),
    new VignetteEffect({ darkness: 0.55, offset: 0.3 }), grain));
  return composer;
}
