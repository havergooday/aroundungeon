class WaveManager {
  constructor(scene) {
    this.scene = scene;
    this.wave = 1;
    this.enemies = [];
    this.spawnTimer = null;
    this.pathPoints = [];
    this.totalToSpawn = 0;
    this.spawnedCount = 0;
  }

  buildPath(canvasW, canvasH, margin) {
    // 외각 순환 경로 (시계 방향)
    const m = margin;
    this.pathPoints = [
      { x: m,            y: m },
      { x: canvasW - m,  y: m },
      { x: canvasW - m,  y: canvasH - m },
      { x: m,            y: canvasH - m },
    ];
  }

  startWave() {
    const cfg = WAVE_CONFIG;
    const isBoss = this.wave % cfg.bossEvery === 0;
    const count = isBoss ? 1 : 3 + Math.floor(this.wave * 0.5);
    const hp = Math.floor(cfg.baseHp * Math.pow(cfg.hpScale, this.wave - 1)) * (isBoss ? cfg.bossMultiplier : 1);
    const atk = Math.floor(cfg.baseAtk * Math.pow(cfg.atkScale, this.wave - 1));

    this.totalToSpawn = count;
    this.spawnedCount = 0;

    // 첫 번째 적은 즉시 스폰
    this._spawnEnemy(hp, atk, isBoss);

    if (count > 1) {
      this.spawnTimer = this.scene.time.addEvent({
        delay: cfg.spawnInterval,
        repeat: count - 2,
        callback: () => this._spawnEnemy(hp, atk, isBoss),
      });
    }
  }

  _spawnEnemy(hp, atk, isBoss) {
    const start = this.pathPoints[0];
    const enemy = {
      id: Date.now() + this.spawnedCount,
      x: start.x,
      y: start.y,
      hp,
      maxHp: hp,
      atk,
      isBoss,
      speed: isBoss ? 40 : 70,
      pathIndex: 0,
      progress: 0,
      alive: true,
      sprite: null,
      hpBar: null,
    };
    this.spawnedCount++;
    this.enemies.push(enemy);
    this.scene.events.emit('enemySpawned', enemy);
  }

  update(delta) {
    const dt = delta / 1000;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      this._moveEnemy(e, dt);
    }
    this.enemies = this.enemies.filter(e => e.alive);
  }

  _moveEnemy(enemy, dt) {
    const pts = this.pathPoints;
    const target = pts[(enemy.pathIndex + 1) % pts.length];
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const step = enemy.speed * dt;

    if (step >= dist) {
      enemy.x = target.x;
      enemy.y = target.y;
      enemy.pathIndex = (enemy.pathIndex + 1) % pts.length;
    } else {
      enemy.x += (dx / dist) * step;
      enemy.y += (dy / dist) * step;
    }
  }

  damageEnemy(enemy, dmg) {
    enemy.hp -= dmg;
    if (enemy.hp <= 0) {
      enemy.alive = false;
      this.scene.events.emit('enemyKilled', enemy);
    }
  }

  nextWave() {
    this.wave++;
    this.startWave();
  }

  allDead() {
    return this.spawnedCount >= this.totalToSpawn &&
           this.enemies.filter(e => e.alive).length === 0;
  }
}
