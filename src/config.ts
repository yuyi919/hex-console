import type { Config, Palette, Timing, Timeline } from './types'

export function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

/** 由基色派生不透明实色（alpha 恒为 1）：amt<0 混黑压暗，amt>0 混白提亮。 */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  const mix = (v: number) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

/** 六个梯形斜面的受光明暗系数，围绕 frame 基色轻微起伏 */
export const FRAME_TONES = [0.06, -0.22, -0.16, -0.04, 0.10, -0.12]

type Seed = {
  bg: string; grid: string; base: string; ink: string; warn: string
  rimDark?: string
}

/** 成套配色：斜面 / 内芯 / 边框全部由同一基色派生，色相一致、静止态明度接近。
 *  内芯只比斜面略亮，保证拼合后是一个整体；激活闪烁时斜面才真正变亮。 */
function makePalette(s: Seed): Palette {
  return {
    bg: s.bg,
    grid: s.grid,
    frame: shade(s.base, -0.06),
    coreHi: shade(s.base, 0.14),
    coreLo: shade(s.base, -0.13),
    rimDark: s.rimDark ?? '#0a0d14',
    rimLight: shade(s.base, 0.76),
    edge: shade(s.base, 0.5),
    glow: hexToRgb(s.base),
    ink: s.ink,
    warn: s.warn,
  }
}

export const PALETTES: Record<string, Palette> = {
  sci: makePalette({ bg: '#0c1420', grid: '#1a2b3d', base: '#4f68cc', ink: '#8aa8c0', warn: '#f0c478' }),
  alert: makePalette({ bg: '#17100d', grid: '#38231b', base: '#c07a3e', ink: '#c69a7e', warn: '#ff9a6a' }),
  ice: makePalette({ bg: '#0b1620', grid: '#193345', base: '#3f8fc0', ink: '#9ac7d8', warn: '#b2ebf5' }),
  mint: makePalette({ bg: '#0a1714', grid: '#17332c', base: '#3fa88c', ink: '#8fc4b4', warn: '#7fe8c0' }),
  mono: makePalette({ bg: '#121316', grid: '#2c2d33', base: '#7a8494', ink: '#a9b0b6', warn: '#f0dcae' }),
}

export const PALETTE_LABELS: Record<string, string> = {
  sci: '科幻蓝',
  alert: '警戒琥珀',
  ice: '冰蓝',
  mint: '冰绿薄荷',
  mono: '单色仪表',
}

/* ------------------------------------------------------------------ *
 * 声明式时间轴：只声明各阶段「时长」，所有绝对时间点由 deriveTimeline 派生。
 * 单位为基准秒，全局 speed 只是主时钟的推进倍率，不改变各阶段的相对关系。
 * ------------------------------------------------------------------ */
export const DEFAULT_TIMING: Timing = {
  approach: 0.62,  // 单块入场飞行
  stagger: 0.1,    // 三块入场错峰
  settle: 0,       // 全部拼合后的锁定停顿
  alert: 1.03,     // 激活闪烁持续
  disperse: 0.53,  // 向外散开渐隐
  idle: 0.16,      // 循环前空档
}

export const TIMING_LABELS: Record<keyof Timing, string> = {
  approach: '入场时长',
  stagger: '入场错峰',
  settle: '拼合停顿',
  alert: '闪烁持续',
  disperse: '离场时长',
  idle: '循环空档',
}

/** 由声明式时长派生全部绝对时间点；离场错峰固定为入场错峰的 30%。 */
export function deriveTiming(t: Timing): Timeline {
  const entryStart0 = 0
  const entryEnd0 = Math.max(0.05, t.approach)
  const assembledAt = entryEnd0 + 2 * t.stagger
  const flashStart = assembledAt + Math.max(0, t.settle)
  const flashEnd = flashStart + Math.max(0.05, t.alert)
  const exitStart0 = flashEnd
  const exitEnd0 = exitStart0 + Math.max(0.05, t.disperse)
  const exitStagger = t.stagger * 0.3
  const cycle = exitEnd0 + 2 * exitStagger + Math.max(0, t.idle)
  return { entryStart0, entryEnd0, assembledAt, flashStart, flashEnd, exitStart0, exitEnd0, exitStagger, cycle }
}

const withTiming = (o: Partial<Timing>): Timing => ({ ...DEFAULT_TIMING, ...o })

export const PRESETS: Record<string, Partial<Config>> = {
  警戒逼近: { speed: 1.9, timing: withTiming({ approach: 0.5, stagger: 0.08, alert: 0.82, disperse: 0.42 }), flashPeriod: 0.16, duty: 26, scatterPx: 115, approachScale: 0.4, entryRadius: 165, palette: 'alert' },
  标准扫描: { speed: 1.55, timing: withTiming({ approach: 0.7, stagger: 0.12, settle: 0.06, alert: 1.2, disperse: 0.55 }), flashPeriod: 0.22, duty: 24, scatterPx: 95, approachScale: 0.5, entryRadius: 145, palette: 'sci' },
  冰蓝静默: { speed: 1.3, timing: withTiming({ approach: 0.9, stagger: 0.16, settle: 0.12, alert: 1.5, disperse: 0.7, idle: 0.3 }), flashPeriod: 0.3, duty: 20, scatterPx: 80, approachScale: 0.55, entryRadius: 125, palette: 'ice' },
  薄荷脉冲: { speed: 1.7, timing: withTiming({ approach: 0.55, stagger: 0.1, alert: 0.95, disperse: 0.48 }), flashPeriod: 0.18, duty: 28, scatterPx: 100, approachScale: 0.45, entryRadius: 150, palette: 'mint' },
}

export const DEFAULT_CONFIG: Config = {
  speed: 1.6,
  timing: { ...DEFAULT_TIMING },
  flashPeriod: 0.19,
  duty: 30,
  approachScale: 0.42,
  entryRadius: 155,
  scatterPx: 110,
  flashHigh: 1.32,
  flashLow: 0.74,
  palette: 'sci',
  warning: 'PROXIMITY ALERT / CLOSING',
  grid: true,
  hud: true,
  sweep: true,
  chevrons: true,
  compound: true,
  glow: true,
  loop: true,
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
