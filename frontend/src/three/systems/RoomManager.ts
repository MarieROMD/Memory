export interface RoomZoneDefinition {
  id: string
  floor: 1 | 2
  label: string
  route: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export class RoomManager {
  private zones: RoomZoneDefinition[]

  constructor(zones: RoomZoneDefinition[]) {
    this.zones = zones
  }

  public resolveZone(x: number, z: number, floor: 1 | 2): RoomZoneDefinition | null {
    return (
      this.zones.find(
        (zDef) => zDef.floor === floor && x >= zDef.minX && x <= zDef.maxX && z >= zDef.minZ && z <= zDef.maxZ,
      ) ?? null
    )
  }
}
