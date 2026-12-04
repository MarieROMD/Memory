import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react'

export type ModelPreset =
  | 'artifact_0'
  | 'artifact_1'
  | 'artifact_2'
  | 'artifact_3'
  | 'artifact_4'
  | 'bike'
  | 'city'
  | 'ai_core'
  | 'passport_badge'

export function buildInspectableMesh(preset: ModelPreset): THREE.Group {
  const group = new THREE.Group()
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    metalness: 0.65,
    roughness: 0.22,
    emissive: 0x0e7490,
    emissiveIntensity: 0.35,
  })
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    metalness: 0.6,
    roughness: 0.25,
    emissive: 0x064e3b,
    emissiveIntensity: 0.3,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af63,
    metalness: 0.85,
    roughness: 0.2,
  })

  if (preset === 'bike') {
    ;[-1.0, 1.0].forEach((wx) => {
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.065, 14, 42),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
      )
      tire.position.set(wx, -0.1, 0)
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.024, 10, 42), goldMat)
      rim.position.set(wx, -0.1, 0)
      group.add(tire, rim)
    })
    const addTube = (p1: [number, number, number], p2: [number, number, number], r = 0.032) => {
      const v1 = new THREE.Vector3(...p1)
      const v2 = new THREE.Vector3(...p2)
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, v1.distanceTo(v2), 10),
        emeraldMat,
      )
      tube.position.copy(v1).add(v2).multiplyScalar(0.5)
      tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize())
      group.add(tube)
    }
    addTube([-1.0, -0.1, 0], [-0.15, -0.15, 0], 0.028)
    addTube([-1.0, -0.1, 0], [-0.3, 0.55, 0], 0.025)
    addTube([-0.15, -0.15, 0], [-0.35, 0.68, 0], 0.034)
    addTube([-0.15, -0.15, 0], [0.65, 0.52, 0], 0.038)
    addTube([-0.3, 0.55, 0], [0.65, 0.58, 0], 0.034)
    addTube([0.62, 0.68, 0], [1.0, -0.1, 0], 0.034)
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 12), goldMat)
    bar.rotation.x = Math.PI / 2
    bar.position.set(0.65, 0.72, 0)
    group.add(bar)
    return group
  }

  if (preset === 'city') {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.5, 0.18, 36),
      new THREE.MeshStandardMaterial({ color: 0x0b1325, metalness: 0.6, roughness: 0.3 }),
    )
    disc.position.y = -0.55
    group.add(disc)
    const towers: [number, number, number, number][] = [
      [-0.6, -0.4, 0.32, 0.9],
      [0.1, 0.0, 0.38, 1.3],
      [0.65, -0.35, 0.28, 0.8],
      [-0.3, 0.55, 0.3, 0.75],
      [0.5, 0.5, 0.32, 1.0],
    ]
    towers.forEach(([x, z, w, h], idx) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), idx % 2 === 0 ? cyanMat : goldMat)
      t.position.set(x, -0.45 + h / 2, z)
      group.add(t)
    })
    return group
  }

  if (preset === 'ai_core') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), cyanMat)
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 1),
      new THREE.MeshBasicMaterial({ color: 0xd4af63, wireframe: true }),
    )
    group.add(core, shell)
    return group
  }

  if (preset === 'passport_badge') {
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.14, 32), goldMat)
    medal.rotation.x = Math.PI / 2
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 16, 48), cyanMat)
    group.add(medal, rim)
    return group
  }

  if (preset === 'artifact_0') {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 16, 48), emeraldMat)
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 12, 32), goldMat)
    group.add(wheel, inner)
  } else if (preset === 'artifact_1') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), cyanMat)
    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.92, 0),
      new THREE.MeshBasicMaterial({ color: 0xd4af63, wireframe: true }),
    )
    group.add(core, cage)
  } else if (preset === 'artifact_2') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.1), goldMat)
    base.position.y = -0.4
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.85, 8), emeraldMat)
    t1.position.set(-0.24, 0.05, 0)
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8), cyanMat)
    t2.position.set(0.26, 0.18, 0.12)
    group.add(base, t1, t2)
  } else if (preset === 'artifact_3') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        i % 2 === 0 ? cyanMat : goldMat,
      )
      sp.position.set(Math.cos(a) * 0.56, (i - 2.5) * 0.2, Math.sin(a) * 0.56)
      group.add(sp)
    }
  } else {
    group.add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.13, 64, 12), cyanMat))
  }

  return group
}

export function Object3DInspector({
  preset,
  label,
}: {
  preset: ModelPreset
  label: string
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [zoom, setZoom] = useState(3.2)
  const [autoSpin, setAutoSpin] = useState(true)
  const stateRef = useRef({ rotX: 0.2, rotY: 0.5, zoom: 3.2, autoSpin: true })
  stateRef.current.zoom = zoom
  stateRef.current.autoSpin = autoSpin

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50,
    )

    scene.add(new THREE.AmbientLight(0xffffff, 0.85))
    const keyLight = new THREE.DirectionalLight(0xd4af63, 1.8)
    keyLight.position.set(3, 5, 4)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0x22d3ee, 1.2)
    fillLight.position.set(-4, -2, 3)
    scene.add(fillLight)

    const model = buildInspectableMesh(preset)
    scene.add(model)

    let dragging = false
    let prev = { x: 0, y: 0 }

    const onDown = (e: PointerEvent) => {
      dragging = true
      prev = { x: e.clientX, y: e.clientY }
      setAutoSpin(false)
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - prev.x
      const dy = e.clientY - prev.y
      prev = { x: e.clientX, y: e.clientY }
      stateRef.current.rotY += dx * 0.012
      stateRef.current.rotX = Math.max(-1.2, Math.min(1.2, stateRef.current.rotX + dy * 0.012))
    }
    const onUp = () => {
      dragging = false
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setZoom((z) => Math.max(1.8, Math.min(5.2, z + e.deltaY * 0.002)))
    }

    const dom = renderer.domElement
    dom.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    dom.addEventListener('wheel', onWheel, { passive: false })

    let raf = 0
    const tick = () => {
      if (stateRef.current.autoSpin) {
        stateRef.current.rotY += 0.01
      }
      model.rotation.x = stateRef.current.rotX
      model.rotation.y = stateRef.current.rotY
      camera.position.set(0, 0.25, stateRef.current.zoom)
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      dom.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      dom.removeEventListener('wheel', onWheel)
      renderer.dispose()
    }
  }, [preset])

  return (
    <div className="relative rounded-2xl border border-[var(--fh-border)] bg-gradient-to-b from-[#050811] to-[#0B1325] overflow-hidden">
      <div
        ref={containerRef}
        aria-label={`Interactive 3D model viewer for ${label}`}
        className="w-full h-52 cursor-grab active:cursor-grabbing"
      />
      <div className="absolute top-2.5 left-3 px-2.5 py-1 rounded-full bg-[#050811]/85 border border-white/10 text-[10px] font-mono text-[#22D3EE]">
        Drag to Rotate 360° • Scroll to Zoom
      </div>
      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setAutoSpin((s) => !s)}
          aria-label="Toggle auto rotation"
          className={`p-1.5 rounded-lg border text-xs ${
            autoSpin
              ? 'bg-[#D4AF63] text-[#050811] border-[#D4AF63]'
              : 'bg-[#050811]/85 text-[#F5F2EA] border-white/15'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1.8, z - 0.4))}
          aria-label="Zoom in"
          className="p-1.5 rounded-lg bg-[#050811]/85 border border-white/15 text-[#F5F2EA]"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(5.2, z + 0.4))}
          aria-label="Zoom out"
          className="p-1.5 rounded-lg bg-[#050811]/85 border border-white/15 text-[#F5F2EA]"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
