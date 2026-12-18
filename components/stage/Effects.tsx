"use client";

import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { HalfFloatType } from "three";

/**
 * Shared finishing pass for every 3D scene on the site:
 * - N8AO: soft contact shadow in creases and where parts meet.
 * - Bloom: only for things brighter than white (emissive/basic materials pushed above 1), e.g. LEDs, the portal rim.
 * - Tone mapping happens here (the composer renders in linear HDR), then SMAA for clean edges.
 */
export function Effects({ ao = true, bloom = 0.55 }: { ao?: boolean; bloom?: number }) {
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      {ao ? <N8AO halfRes aoRadius={0.55} distanceFalloff={0.8} intensity={2.4} color="#1a0600" quality="medium" /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.15} intensity={bloom} radius={0.65} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
    </EffectComposer>
  );
}
