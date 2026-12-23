import type { FontName, PlatformSettings } from '@/types'

const FONT_MAP: Record<FontName, string> = {
  system: "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', system-ui, sans-serif",
  yahei: "'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif",
  mono: "'Cascadia Code', 'JetBrains Mono', Consolas, monospace",
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return [45, 212, 191]
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ]
}

export function applyVisualSettings(settings: PlatformSettings): void {
  const root = document.documentElement
  const [red, green, blue] = hexToRgb(settings.accent)

  root.dataset.theme = settings.theme
  root.style.setProperty('--accent', settings.accent)
  root.style.setProperty('--accent-rgb', `${red}, ${green}, ${blue}`)
  root.style.setProperty('--accent-soft', `rgba(${red}, ${green}, ${blue}, 0.13)`)
  root.style.setProperty('--accent-border', `rgba(${red}, ${green}, ${blue}, 0.34)`)
  root.style.setProperty('--font-sans', FONT_MAP[settings.font])
  document.title = settings.platformName
}
