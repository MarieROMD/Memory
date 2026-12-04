import * as THREE from 'three'

export class ElevatorSystem {
  public active = false
  public targetFloor: 1 | 2 = 1
  public currentY = 0
  private readonly floorHeight: number
  private readonly x: number
  private readonly z: number

  constructor(floorHeight = 8.0, x = 9.5, z = -9.5) {
    this.floorHeight = floorHeight
    this.x = x
    this.z = z
  }

  public startRide(fromFloor: 1 | 2, toFloor?: 1 | 2): 1 | 2 {
    const dest: 1 | 2 = toFloor ?? (fromFloor === 1 ? 2 : 1)
    this.currentY = fromFloor === 2 ? this.floorHeight : 0
    this.targetFloor = dest
    this.active = true
    return dest
  }

  public step(
    dt: number,
    elevatorCab: THREE.Object3D | null,
    playerPos: THREE.Vector3,
    onArrive: (floor: 1 | 2) => void,
  ): void {
    if (!this.active) return
    const destY = this.targetFloor === 2 ? this.floorHeight : 0
    const diff = destY - this.currentY
    const delta = Math.sign(diff) * Math.min(Math.abs(diff), 4.8 * dt)
    this.currentY += delta
    if (elevatorCab) elevatorCab.position.y = this.currentY
    playerPos.set(this.x, this.currentY + 1.7, this.z)

    if (Math.abs(destY - this.currentY) < 0.04) {
      this.currentY = destY
      if (elevatorCab) elevatorCab.position.y = destY
      playerPos.set(this.x, destY + 1.7, this.z + 1.3)
      this.active = false
      onArrive(this.targetFloor)
    }
  }
}
