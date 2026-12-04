import * as THREE from 'three'

export function makeMarbleFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 512, 512)
  grad.addColorStop(0, '#070D1B')
  grad.addColorStop(0.5, '#0D172D')
  grad.addColorStop(1, '#081020')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  ctx.strokeStyle = 'rgba(245, 242, 234, 0.04)'
  ctx.lineWidth = 1.5
  for (let i = 0; i < 12; i++) {
    ctx.beginPath()
    ctx.moveTo(0, (i * 47) % 512)
    ctx.bezierCurveTo(170, (i * 83) % 512, 340, (i * 29) % 512, 512, (i * 61) % 512)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(212, 175, 99, 0.2)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.07)'
  ctx.lineWidth = 1
  for (let i = 64; i < 512; i += 128) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(28, 28)
  return tex
}

export function makeSkyCityPlazaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#0C1829'
  ctx.fillRect(0, 0, 512, 512)

  // Permeable mineral paving grid
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.16)'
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

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(14, 10)
  return tex
}

export function makeSolarTowerTexture(accent = '#22D3EE'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#0A1428'
  ctx.fillRect(0, 0, 256, 512)

  for (let y = 16; y < 496; y += 28) {
    for (let x = 14; x < 242; x += 38) {
      const lit = (x + y) % 3 !== 0
      ctx.fillStyle = lit ? accent : 'rgba(255,255,255,0.08)'
      ctx.globalAlpha = lit ? 0.55 : 0.35
      ctx.fillRect(x, y, 26, 16)
    }
  }
  ctx.globalAlpha = 1
  ctx.strokeStyle = '#D4AF63'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, 252, 508)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function makePlacardTexture(
  topLabel: string,
  mainLabel: string,
  accent = '#D4AF63',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 192
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#070E1F'
  ctx.fillRect(0, 0, 512, 192)
  ctx.strokeStyle = accent
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 496, 176)

  ctx.fillStyle = accent
  ctx.font = 'bold 21px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(topLabel.slice(0, 34), 256, 54)

  ctx.fillStyle = '#F5F2EA'
  ctx.font = 'bold 28px Georgia, serif'
  const words = mainLabel.split(' ')
  let line1 = ''
  let line2 = ''
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 24) {
      line1 = (line1 + ' ' + w).trim()
    } else {
      line2 = (line2 + ' ' + w).trim()
    }
  }
  ctx.fillText(line1, 256, 110)
  if (line2) {
    ctx.fillText(line2.slice(0, 26), 256, 150)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function makeDigitalScreenTexture(
  badge: string,
  title: string,
  lines: string[],
  accent = '#22D3EE',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 400
  const ctx = canvas.getContext('2d')!

  const bg = ctx.createLinearGradient(0, 0, 640, 400)
  bg.addColorStop(0, '#040914')
  bg.addColorStop(1, '#0C1A34')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 640, 400)

  ctx.strokeStyle = accent
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 616, 376)

  ctx.fillStyle = 'rgba(34, 211, 238, 0.12)'
  ctx.fillRect(16, 16, 608, 52)
  ctx.fillStyle = accent
  ctx.font = 'bold 18px monospace'
  ctx.textAlign = 'left'
  ctx.fillText(badge.toUpperCase(), 34, 48)

  ctx.fillStyle = '#F5F2EA'
  ctx.font = 'bold 32px Georgia, serif'
  ctx.fillText(title.slice(0, 32), 34, 118)

  ctx.fillStyle = '#B8C2D4'
  ctx.font = '20px sans-serif'
  lines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(`• ${line.slice(0, 52)}`, 34, 174 + i * 42)
  })

  ctx.fillStyle = '#D4AF63'
  ctx.font = 'bold 16px monospace'
  ctx.fillText('[ CLICK OR PRESS E TO LAUNCH IN 3D ]', 34, 356)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
