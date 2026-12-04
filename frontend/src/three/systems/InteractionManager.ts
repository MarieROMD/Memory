import * as THREE from 'three'

export interface RaycastTarget<T> {
  mesh: THREE.Object3D
  data: T
}

export class InteractionManager<T> {
  private raycaster = new THREE.Raycaster()
  private centerNDC = new THREE.Vector2(0, 0)
  private meshes: THREE.Object3D[] = []
  private items: T[] = []

  public clear(): void {
    this.meshes = []
    this.items = []
  }

  public register(mesh: THREE.Object3D, data: T): number {
    const index = this.items.length
    mesh.userData.__interactIndex = index
    this.meshes.push(mesh)
    this.items.push(data)
    return index
  }

  public pickFromCamera(
    camera: THREE.Camera,
    maxDistance = 12,
    ndc?: THREE.Vector2,
  ): { data: T; distance: number } | null {
    if (this.meshes.length === 0) return null
    this.raycaster.setFromCamera(ndc ?? this.centerNDC, camera)
    const hits = this.raycaster.intersectObjects(this.meshes, false)
    const hit = hits.find((h) => h.distance <= maxDistance)
    if (!hit) return null
    const idx = hit.object.userData.__interactIndex as number | undefined
    if (typeof idx !== 'number' || !this.items[idx]) return null
    return { data: this.items[idx], distance: hit.distance }
  }
}
