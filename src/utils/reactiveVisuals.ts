// Android stage controls. The stored JSON remains compatible with primitive-only settings backups.
export const reactiveVisualDefaults = {
  intensity: 0.85,
  depth: 0.2,
  coverResolution: 512,
  cinema: 0.5,
  cinemaEnabled: true,
  particleGlow: true,
  outlineHighlight: false,
  starRiver: true,
  particleSize: 1,
  speed: 1,
  twist: 0,
  colorTension: 1.1,
  bloom: 0.62,
  scatter: 0,
  backgroundDim: 0.2,
  terrainEnabled: false,
  terrainHeight: 0.55,
  terrainDepth: 0.6,
  terrainOffset: 0.78,
  spectrumEnabled: false,
  kickAuto: true,
  kickSensitivity: 1,
  kickLowHz: 45,
  kickHighHz: 170,
  bassWeight: 1,
  midWeight: 0.65,
  trebleWeight: 0.45,
}
export type ReactiveVisuals = typeof reactiveVisualDefaults
export type VisualNumberKey = { [K in keyof ReactiveVisuals]: ReactiveVisuals[K] extends number ? K : never }[keyof ReactiveVisuals]
export type VisualSwitchKey = Exclude<keyof ReactiveVisuals, VisualNumberKey>
export const reactiveVisualRanges: Record<VisualNumberKey, readonly [number, number, number]> = {
  intensity: [0, 2, 0.05],
  depth: [0, 1, 0.05],
  coverResolution: [64, 512, 16],
  cinema: [0, 1.5, 0.05],
  particleSize: [0.3, 3, 0.05],
  speed: [0, 3, 0.05],
  twist: [0, 2, 0.05],
  colorTension: [0, 2, 0.05],
  bloom: [0, 1.5, 0.05],
  scatter: [0, 1, 0.05],
  backgroundDim: [0, 1, 0.05],
  terrainHeight: [0, 1.5, 0.05],
  terrainDepth: [0, 1, 0.05],
  terrainOffset: [0.4, 1, 0.02],
  kickSensitivity: [0.4, 2, 0.05],
  kickLowHz: [25, 110, 1],
  kickHighHz: [120, 300, 1],
  bassWeight: [0, 2, 0.05],
  midWeight: [0, 2, 0.05],
  trebleWeight: [0, 2, 0.05],
}
export const parseReactiveVisuals = (bian_liang_stored: unknown): ReactiveVisuals => {
  const jie_guo = { ...reactiveVisualDefaults }
  let shu_zhi: any
  try { shu_zhi = typeof bian_liang_stored == 'string' ? JSON.parse(bian_liang_stored) : bian_liang_stored } catch { return jie_guo }
  if (!shu_zhi || typeof shu_zhi != 'object' || Array.isArray(shu_zhi)) return jie_guo
  for (const zi_duan of Object.keys(jie_guo) as Array<keyof ReactiveVisuals>) {
    if (typeof jie_guo[zi_duan] == 'boolean') {
      if (typeof shu_zhi[zi_duan] == 'boolean') Object.assign(jie_guo, { [zi_duan]: shu_zhi[zi_duan] })
    } else if (typeof shu_zhi[zi_duan] == 'number' && Number.isFinite(shu_zhi[zi_duan])) {
      const [zui_xiao, zui_da] = reactiveVisualRanges[zi_duan as VisualNumberKey]
      Object.assign(jie_guo, { [zi_duan]: Math.max(zui_xiao, Math.min(zui_da, shu_zhi[zi_duan])) })
    }
  }
  jie_guo.coverResolution = Math.round(jie_guo.coverResolution)
  return jie_guo
}
