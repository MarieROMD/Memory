import * as THREE from 'three'

export interface ManagedSlidingDoor {
  id: string
  floor: 1 | 2
  axis: 'x' | 'z'
  center: THREE.Vector3
  leftLeaf: THREE.Mesh
  rightLeaf: THREE.Mesh
  leftClosedPos: number
  rightClosedPos: number
  openAmount: number
  targetRoute?: string
}

export class DoorSystem {
  public doors: ManagedSlidingDoor[] = []

  public registerDoor(door: ManagedSlidingDoor): void {
    this.doors.push(door)
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerFloor: 1 | 2,
    onCrossPortal?: (route: string) => void,
  ): void {
    for (const door of this.doors) {
      const sameFloor = door.floor === playerFloor || Math.abs(playerPos.y - door.center.y) < 3.5
      const flatDist = Math.hypot(playerPos.x - door.center.x, playerPos.z - door.center.z)
      const targetOpen = sameFloor && flatDist < 5.2 ? 1.65 : 0
      door.openAmount += (targetOpen - door.openAmount) * Math.min(1, dt * 6.5)

      if (door.axis === 'z') {
        door.leftLeaf.position.x = door.leftClosedPos - door.openAmount
        door.rightLeaf.position.x = door.rightClosedPos + door.openAmount
      } else {
        door.leftLeaf.position.z = door.leftClosedPos - door.openAmount
        door.rightLeaf.position.z = door.rightClosedPos + door.openAmount
      }

      if (door.targetRoute && sameFloor && flatDist < 1.15 && onCrossPortal) {
        onCrossPortal(door.targetRoute)
      }
    }
  }
}
