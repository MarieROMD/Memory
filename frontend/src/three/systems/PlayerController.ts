import * as THREE from 'three'

export interface BoxCollider {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface PlayerConfig {
  eyeHeight?: number
  walkSpeed?: number
  sprintSpeed?: number
  jumpVelocity?: number
  gravity?: number
}

export class PlayerController {
  public pos: THREE.Vector3
  public yaw: number
  public pitch: number
  public velY = 0
  public isGrounded = true
  public floor: 1 | 2 = 1

  private eyeHeight: number
  private walkSpeed: number
  private sprintSpeed: number
  private jumpVelocity: number
  private gravity: number

  constructor(
    initialPos: [number, number, number] = [0, 1.7, 9],
    initialYaw = 0,
    cfg: PlayerConfig = {},
  ) {
    this.pos = new THREE.Vector3(initialPos[0], initialPos[1], initialPos[2])
    this.yaw = initialYaw
    this.pitch = 0
    this.eyeHeight = cfg.eyeHeight ?? 1.7
    this.walkSpeed = cfg.walkSpeed ?? 6.0
    this.sprintSpeed = cfg.sprintSpeed ?? 9.6
    this.jumpVelocity = cfg.jumpVelocity ?? 6.4
    this.gravity = cfg.gravity ?? 18.0
  }

  public triggerJump(): void {
    if (this.isGrounded) {
      this.velY = this.jumpVelocity
      this.isGrounded = false
    }
  }

  public lookDelta(dx: number, dy: number, sensitivity = 0.0024): void {
    this.yaw -= dx * sensitivity
    this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch - dy * sensitivity))
  }

  public step(
    dt: number,
    input: { forward: number; strafe: number; sprint: boolean },
    getGroundAt: (x: number, z: number) => number | null,
  ): void {
    // Horizontal movement
    if (input.forward !== 0 || input.strafe !== 0) {
      const speed = (input.sprint ? this.sprintSpeed : this.walkSpeed) * dt
      const dirX = -Math.sin(this.yaw) * input.forward + Math.cos(this.yaw) * input.strafe
      const dirZ = -Math.cos(this.yaw) * input.forward - Math.sin(this.yaw) * input.strafe
      const len = Math.hypot(dirX, dirZ) || 1
      const stepX = (dirX / len) * speed
      const stepZ = (dirZ / len) * speed

      if (getGroundAt(this.pos.x + stepX, this.pos.z + stepZ) !== null) {
        this.pos.x += stepX
        this.pos.z += stepZ
      } else if (getGroundAt(this.pos.x + stepX, this.pos.z) !== null) {
        this.pos.x += stepX
      } else if (getGroundAt(this.pos.x, this.pos.z + stepZ) !== null) {
        this.pos.z += stepZ
      }
    }

    // Vertical jump & gravity against resolved floor elevation
    const groundY = getGroundAt(this.pos.x, this.pos.z) ?? 0
    const targetEyeY = groundY + this.eyeHeight

    if (!this.isGrounded || this.velY !== 0) {
      this.velY -= this.gravity * dt
      this.pos.y += this.velY * dt
      if (this.pos.y <= targetEyeY) {
        this.pos.y = targetEyeY
        this.velY = 0
        this.isGrounded = true
      }
    } else {
      // Smoothly hug staircases / subtle elevation changes
      this.pos.y += (targetEyeY - this.pos.y) * Math.min(1, dt * 14)
    }
  }

  public applyToCamera(camera: THREE.PerspectiveCamera): void {
    camera.position.copy(this.pos)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = this.yaw
    camera.rotation.x = this.pitch
  }
}
