/** 声明式时间轴：各阶段「时长」（基准秒，全局倍率 speed 会缩放推进速率）。
 *  所有时间点由 deriveTimeline 统一派生，避免多处硬编码。 */
export interface Timing {
  /** 单块入场飞行时长 */
  approach: number
  /** 三块入场的错峰间隔 */
  stagger: number
  /** 全部拼合完成后的锁定停顿 */
  settle: number
  /** 激活闪烁持续时间 */
  alert: number
  /** 向外散开渐隐时长 */
  disperse: number
  /** 循环前的空档 */
  idle: number
}

/** 由 Timing 派生的绝对时间点（基准秒） */
export interface Timeline {
  entryStart0: number
  entryEnd0: number
  assembledAt: number
  flashStart: number
  flashEnd: number
  exitStart0: number
  exitEnd0: number
  /** 离场错峰 = stagger * 0.3 */
  exitStagger: number
  cycle: number
}

export interface Config {
  speed: number
  timing: Timing
  flashPeriod: number
  duty: number
  approachScale: number
  entryRadius: number
  scatterPx: number
  flashHigh: number
  flashLow: number
  palette: string
  warning: string
  grid: boolean
  hud: boolean
  sweep: boolean
  chevrons: boolean
  compound: boolean
  glow: boolean
  loop: boolean
}

/** 成套配色：内芯与斜面共用同一色相，静止态明度接近，形成一个整体。 */
export interface Palette {
  bg: string
  grid: string
  /** 深蓝斜面基色，六个面由它派生明暗 */
  frame: string
  /** 内芯渐变上/下端，与 frame 同色系且明度接近 */
  coreHi: string
  coreLo: string
  /** 内圈深色 / 外圈浅色 复合边框 */
  rimDark: string
  rimLight: string
  /** 内芯描边与连接线 */
  edge: string
  /** 柔光颜色 */
  glow: string
  ink: string
  warn: string
}
