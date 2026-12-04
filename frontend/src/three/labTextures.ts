import * as THREE from 'three'

export interface ScreenMetricBar {
  label: string
  valueLabel: string
  pct: number
  color?: string
}

export function makeTechFloorTexture(accentHex = '#22D3EE'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#070E1F'
  ctx.fillRect(0, 0, 512, 512)

  // Brushed basalt architectural panels
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  // Subtle accent technical micro-grid
  ctx.strokeStyle = accentHex
  ctx.globalAlpha = 0.14
  ctx.lineWidth = 1.5
  ctx.strokeRect(8, 8, 496, 496)
  ctx.strokeRect(128, 128, 256, 256)
  ctx.globalAlpha = 1

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(14, 14)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w
    if (ctx.measureText(candidate).width > maxW && line) {
      lines.push(line)
      line = w
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

export function drawScreenCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    badge: string
    title: string
    subtitle?: string
    lines?: string[]
    bars?: ScreenMetricBar[]
    accentHex?: string
    bgHex?: string
    fgHex?: string
  },
) {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')!
  const accent = opts.accentHex ?? '#22D3EE'
  const bg = opts.bgHex ?? '#060D1E'
  const fg = opts.fgHex ?? '#F5F2EA'

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle scanline / grid wash
  ctx.strokeStyle = accent
  ctx.globalAlpha = 0.08
  ctx.lineWidth = 1
  for (let y = 32; y < h; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // Glowing frame
  ctx.strokeStyle = accent
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, w - 20, h - 20)

  // Badge pill
  ctx.fillStyle = accent
  ctx.globalAlpha = 0.2
  ctx.fillRect(28, 28, Math.min(w - 56, 360), 34)
  ctx.globalAlpha = 1
  ctx.fillStyle = accent
  ctx.font = '700 18px monospace'
  ctx.fillText(opts.badge.toUpperCase(), 40, 51)

  // Title
  ctx.fillStyle = fg
  ctx.font = '700 34px sans-serif'
  const titleLines = wrapTextLines(ctx, opts.title, w - 64).slice(0, 2)
  let curY = 104
  titleLines.forEach((ln) => {
    ctx.fillText(ln, 30, curY)
    curY += 40
  })

  if (opts.subtitle) {
    ctx.fillStyle = accent
    ctx.font = '600 20px monospace'
    ctx.fillText(opts.subtitle.slice(0, 62), 30, curY + 4)
    curY += 34
  }

  // Body lines
  if (opts.lines && opts.lines.length > 0) {
    ctx.fillStyle = fg
    ctx.globalAlpha = 0.88
    ctx.font = '400 20px sans-serif'
    curY += 8
    for (const raw of opts.lines.slice(0, 5)) {
      const wrapped = wrapTextLines(ctx, raw, w - 64).slice(0, 2)
      for (const ln of wrapped) {
        if (curY > h - 140) break
        ctx.fillText(ln, 30, curY)
        curY += 27
      }
    }
    ctx.globalAlpha = 1
  }

  // Metric bars
  if (opts.bars && opts.bars.length > 0) {
    let barY = Math.max(curY + 14, h - opts.bars.length * 46 - 26)
    opts.bars.slice(0, 5).forEach((bar) => {
      ctx.fillStyle = fg
      ctx.font = '600 18px monospace'
      ctx.fillText(bar.label.slice(0, 32), 30, barY)
      ctx.textAlign = 'right'
      ctx.fillStyle = bar.color ?? accent
      ctx.fillText(bar.valueLabel, w - 32, barY)
      ctx.textAlign = 'left'

      // Track
      ctx.fillStyle = 'rgba(255,255,255,0.12)'
      ctx.fillRect(30, barY + 8, w - 60, 14)

      // Fill
      const clamped = Math.max(0, Math.min(100, bar.pct))
      ctx.fillStyle = bar.color ?? accent
      ctx.fillRect(30, barY + 8, ((w - 60) * clamped) / 100, 14)

      barY += 44
    })
  }
}

export function createLiveScreenTexture(
  opts: Parameters<typeof drawScreenCanvas>[1],
  width = 768,
  height = 512,
): { texture: THREE.CanvasTexture; update: (next: Parameters<typeof drawScreenCanvas>[1]) => void } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  drawScreenCanvas(canvas, opts)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return {
    texture,
    update: (next) => {
      drawScreenCanvas(canvas, next)
      texture.needsUpdate = true
    },
  }
}
