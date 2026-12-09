import { harvesterHull } from '../core/DefenseConfig.ts';
import type { Simulation } from '../core/Simulation.ts';
import { worldX, worldY, Tile, WORLD_SCALE } from '../world/PlanetGrid.ts';
export type HarvesterState =
  'IDLE' | 'MOVING_TO_TILE' | 'MINING' | 'PICKUP' | 'RETURNING' | 'WAITING';
export class Harvester {
  readonly id: number;
  x = 0;
  y = 0;
  angle = 0;
  state: HarvesterState = 'IDLE';
  target = -1;
  targetBeaconRevision = 0;
  orb = -1;
  miningBank = 0;
  readonly cargo = new Uint8Array(20);
  count = 0;
  load = 0;
  capacity = 1;
  speed = 48;
  dps = 16;
  heavy = false;
  returned = 0;
  hull = harvesterHull(0);
  maxHull = harvesterHull(0);
  armor = 0;
  maxArmor = 0;
  lastDamageAt = -100;
  recoveryRemaining = 0;
  returnHome = false;
  constructor(id: number, x = 0, y = 0) {
    this.id = id;
    this.x = x + (id * 5) / WORLD_SCALE;
    this.y = y;
  }
  receive(type: number): void {
    if (this.recoveryRemaining > 0) return;
    this.cargo[this.count++] = type;
    this.load += type === Tile.HEAVY ? 3 : 1;
    this.heavy ||= type === Tile.HEAVY;
    this.orb = -1;
    this.state = 'IDLE';
  }
  update(sim: Simulation, dt: number): void {
    if (this.recoveryRemaining > 0) {
      this.recoveryRemaining = Math.max(0, this.recoveryRemaining - dt);
      if (!this.recoveryRemaining) {
        this.hull = this.maxHull;
        this.armor = this.maxArmor;
        this.returnHome = sim.fleetRetreat;
        this.state = 'IDLE';
        sim.onEvent('harvester-recovered', this.id);
      }
      return;
    }
    const atHome = Math.hypot(this.x - sim.grid.stationX, this.y - sim.grid.stationY) < 8;
    if (atHome || sim.time - this.lastDamageAt >= 8)
      this.armor = Math.min(this.maxArmor, this.armor + dt * 4);
    if (atHome) this.hull = Math.min(this.maxHull, this.hull + dt * 6);
    if (sim.fleetRetreat && atHome && !this.count) return;
    const assist = sim.fieldAssistMultiplier(this.id),
      travel = assist * sim.collectorTravelMultiplier,
      mining = assist * sim.collectorMiningMultiplier;
    const position = sim.navigation.accessPoint(sim.grid, this.x, this.y);
    if (position.x !== this.x || position.y !== this.y) {
      this.x = position.x;
      this.y = position.y;
      if (this.state === 'MINING') this.state = 'MOVING_TO_TILE';
    }
    if (
      (this.state === 'MOVING_TO_TILE' || this.state === 'MINING') &&
      (this.targetBeaconRevision !== sim.beacon.revision || !sim.targetAllowed(this.target))
    ) {
      this.target = -1;
      this.state = 'IDLE';
    }
    if (this.state === 'WAITING' || this.state === 'RETURNING') {
      const rx =
          !this.returnHome && sim.relay && sim.beacon.active ? sim.beacon.x : sim.grid.stationX,
        ry = !this.returnHome && sim.relay && sim.beacon.active ? sim.beacon.y : sim.grid.stationY;
      const destination = sim.navigation.accessPoint(sim.grid, rx, ry);
      const speed =
        this.speed * sim.returnSpeedFactor * (this.heavy ? 0.5 : 1) * sim.returnMultiplier * travel;
      if (
        this.state === 'WAITING' &&
        Math.hypot(destination.x - this.x, destination.y - this.y) > 0.01
      )
        this.state = 'RETURNING';
      if (sim.navigation.travel(sim.grid, this, destination, speed, dt)) {
        while (this.count && sim.hopper.push(this.cargo[0])) {
          this.load -= this.cargo[0] === Tile.HEAVY ? 3 : 1;
          this.cargo.copyWithin(0, 1, this.count);
          this.count--;
          this.returned++;
          sim.delivered++;
        }
        this.heavy = false;
        for (let i = 0; i < this.count; i++) this.heavy ||= this.cargo[i] === Tile.HEAVY;
        if (this.count) {
          this.state = 'WAITING';
          return;
        }
        this.load = 0;
        this.heavy = false;
        this.state = 'IDLE';
        this.target = -1;
      }
      return;
    }
    if (this.state === 'IDLE') {
      if (this.load >= this.capacity) {
        this.state = 'RETURNING';
        return;
      }
      this.orb = sim.findOrb(this);
      if (this.orb >= 0) {
        sim.orbs.owner[this.orb] = this.id;
        this.state = 'PICKUP';
        return;
      }
      this.target = sim.findTarget(this);
      this.targetBeaconRevision = sim.beacon.revision;
      if (this.target < 0) {
        if (this.count) this.state = 'RETURNING';
        return;
      }
      this.state = 'MOVING_TO_TILE';
    }
    if (this.state === 'PICKUP') {
      if (this.orb < 0 || !sim.orbs.active[this.orb]) {
        this.orb = -1;
        this.state = 'IDLE';
        return;
      }
      if (sim.orbs.type[this.orb] >= Tile.HEAVY) return;
      const destination = sim.navigation.accessPoint(
        sim.grid,
        sim.orbs.x[this.orb],
        sim.orbs.y[this.orb],
      );
      sim.navigation.travel(sim.grid, this, destination, this.speed * travel, dt);
      return;
    }
    if (!sim.grid.type[this.target]) {
      this.target = -1;
      this.state = 'IDLE';
      return;
    }
    const tx = worldX(this.target),
      ty = worldY(this.target);
    if (this.state === 'MOVING_TO_TILE') {
      const destination = sim.navigation.miningPoint(sim.grid, this.target);
      if (!destination) {
        this.target = -1;
        this.state = 'IDLE';
        return;
      }
      if (sim.navigation.travel(sim.grid, this, destination, this.speed * travel, dt))
        this.state = 'MINING';
    }
    if (this.state === 'MINING') {
      if (!sim.navigation.standingAt(sim.grid, this.target, this.x, this.y)) {
        this.state = 'MOVING_TO_TILE';
        return;
      }
      this.angle = Math.atan2(ty - this.y, tx - this.x);
      sim.grid.reveal(this.target);
      this.miningBank += this.dps * (sim.overload > 0 ? 1.5 : 1) * mining * dt;
      if (this.miningBank >= 1) {
        const amount = Math.floor(this.miningBank);
        this.miningBank -= amount;
        sim.hitTile(this.target, amount, this.id);
      }
    }
  }
}
