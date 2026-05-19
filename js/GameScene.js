class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.grid = null;
    this.waveManager = null;
    this.researchPoints = 0;
    this.inventory = [];       // 미배치 유닛 목록
    this.enemyGraphics = new Map();
    this.unitGraphics = new Map();
    this.attackTimers = new Map();
    this.waveActive = false;
    this.waveEndTimer = null;
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;
    const cs = GRID_CONFIG.cellSize;

    // 그리드 중앙 배치
    const gridW = GRID_CONFIG.cols * cs;
    const gridH = GRID_CONFIG.rows * cs;
    const gx = (W - gridW) / 2;
    const gy = (H - gridH) / 2;

    this.grid = new Grid(GRID_CONFIG.cols, GRID_CONFIG.rows, cs, gx, gy);
    this.waveManager = new WaveManager(this);
    this.waveManager.buildPath(W, H, 30);

    this._drawGridBg(gx, gy, gridW, gridH, cs);
    this._setupEventListeners();
    this._setupClickHandler();

    this.scene.launch('UIScene');

    this.waveManager.startWave();
    this.waveActive = true;

    this.events.on('enemySpawned', this._onEnemySpawned, this);
    this.events.on('enemyKilled', this._onEnemyKilled, this);
  }

  _drawGridBg(gx, gy, gridW, gridH, cs) {
    const g = this.add.graphics();
    // 배경
    g.fillStyle(0x1a0a2e, 1);
    g.fillRect(gx, gy, gridW, gridH);
    // 셀 경계
    g.lineStyle(1, 0x4a2a6e, 0.6);
    for (let c = 0; c <= GRID_CONFIG.cols; c++) {
      g.lineBetween(gx + c * cs, gy, gx + c * cs, gy + gridH);
    }
    for (let r = 0; r <= GRID_CONFIG.rows; r++) {
      g.lineBetween(gx, gy + r * cs, gx + gridW, gy + r * cs);
    }
  }

  _setupEventListeners() {
    this.events.on('rpGained', (amt) => {
      this.researchPoints += amt;
      this.scene.get('UIScene').updateRP(this.researchPoints);
    });
  }

  _setupClickHandler() {
    this.input.on('pointerdown', (ptr) => {
      // 적 클릭 처리
      for (const e of this.waveManager.enemies) {
        if (!e.alive) continue;
        const dx = ptr.x - e.x;
        const dy = ptr.y - e.y;
        if (Math.sqrt(dx * dx + dy * dy) < 24) {
          this.waveManager.damageEnemy(e, 20);
          this._flashEnemy(e);
          return;
        }
      }

      // 그리드 셀 클릭 처리
      const cell = this.grid.worldToCell(ptr.x, ptr.y);
      if (cell) {
        this._onCellClick(cell.col, cell.row);
      }
    });
  }

  _onCellClick(col, row) {
    const existing = this.grid.getUnit(col, row);
    if (existing) {
      // 이미 유닛 있으면 합성 시도
      const merge = this.grid.tryMerge(col, row, this.inventory);
      if (merge) this._doMerge(col, row, merge);
      return;
    }
    // 인벤토리에서 첫 유닛 배치
    if (this.inventory.length > 0) {
      const unit = this.inventory.shift();
      this.grid.placeUnit(col, row, unit);
      this._drawUnit(col, row, unit);
      this.scene.get('UIScene').updateInventory(this.inventory);
      this._startAttacking(col, row, unit);
    }
  }

  _doMerge(col, row, merge) {
    const resultClass = CLASSES[merge.result];
    // 소모 유닛 제거
    for (const u of merge.consume) {
      // 그리드에서 제거
      for (let r = 0; r < GRID_CONFIG.rows; r++) {
        for (let c = 0; c < GRID_CONFIG.cols; c++) {
          if (this.grid.getUnit(c, r) === u) {
            this.grid.removeUnit(c, r);
            this._removeUnitGraphic(c, r);
            this._stopAttacking(c, r);
          }
        }
      }
      // 인벤토리에서 제거
      const idx = this.inventory.indexOf(u);
      if (idx !== -1) this.inventory.splice(idx, 1);
    }

    const newUnit = { classId: merge.result, ...resultClass };
    this.grid.placeUnit(col, row, newUnit);
    this._drawUnit(col, row, newUnit);
    this._startAttacking(col, row, newUnit);
    this.scene.get('UIScene').updateInventory(this.inventory);

    // 합성 이펙트
    this.cameras.main.flash(200, 255, 200, 100);
  }

  _onEnemySpawned(enemy) {
    const g = this.add.graphics();
    const hpBar = this.add.graphics();
    enemy.sprite = g;
    enemy.hpBar = hpBar;
    this.enemyGraphics.set(enemy.id, { g, hpBar });
    this._drawEnemy(enemy);
  }

  _onEnemyKilled(enemy) {
    const gfx = this.enemyGraphics.get(enemy.id);
    if (gfx) {
      gfx.g.destroy();
      gfx.hpBar.destroy();
      this.enemyGraphics.delete(enemy.id);
    }
    // RP 지급
    const rp = enemy.isBoss ? 10 : 1;
    this.events.emit('rpGained', rp);

    // 유닛 해금: 킬 시 랜덤 기본 클래스 획득
    const base = ['warrior', 'mage', 'archer'];
    const picked = base[Math.floor(Math.random() * base.length)];
    const unit = { classId: picked, ...CLASSES[picked] };
    this.inventory.push(unit);
    this.scene.get('UIScene').updateInventory(this.inventory);

    // 전체 사망 시 다음 웨이브
    if (this.waveManager.allDead() && !this.waveEndTimer) {
      this.waveEndTimer = this.time.delayedCall(2000, () => {
        this.waveEndTimer = null;
        this.waveManager.nextWave();
        this.scene.get('UIScene').updateWave(this.waveManager.wave);
      });
    }
  }

  _drawEnemy(enemy) {
    const gfx = this.enemyGraphics.get(enemy.id);
    if (!gfx) return;
    const { g, hpBar } = gfx;
    const r = enemy.isBoss ? 20 : 12;

    g.clear();
    g.fillStyle(enemy.isBoss ? 0xf39c12 : 0xe74c3c, 1);
    g.fillCircle(enemy.x, enemy.y, r);
    g.lineStyle(2, 0xffffff, 0.4);
    g.strokeCircle(enemy.x, enemy.y, r);

    // HP바
    const bw = r * 2.5;
    hpBar.clear();
    hpBar.fillStyle(0x333333, 0.8);
    hpBar.fillRect(enemy.x - bw / 2, enemy.y - r - 8, bw, 4);
    hpBar.fillStyle(0x2ecc71, 1);
    hpBar.fillRect(enemy.x - bw / 2, enemy.y - r - 8, bw * (enemy.hp / enemy.maxHp), 4);
  }

  _drawUnit(col, row, unit) {
    const pos = this.grid.cellToWorld(col, row);
    const key = `${col}_${row}`;
    if (this.unitGraphics.has(key)) this.unitGraphics.get(key).destroy();

    const g = this.add.graphics();
    const cls = CLASSES[unit.classId];
    g.fillStyle(cls.color, 1);
    g.fillRoundedRect(pos.x - 24, pos.y - 24, 48, 48, 8);
    g.lineStyle(2, 0xffffff, 0.5);
    g.strokeRoundedRect(pos.x - 24, pos.y - 24, 48, 48, 8);

    const text = this.add.text(pos.x, pos.y, cls.name, {
      fontSize: '10px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);

    const container = this.add.container(0, 0, [g, text]);
    this.unitGraphics.set(key, container);
  }

  _removeUnitGraphic(col, row) {
    const key = `${col}_${row}`;
    this.unitGraphics.get(key)?.destroy();
    this.unitGraphics.delete(key);
  }

  _startAttacking(col, row, unit) {
    const key = `${col}_${row}`;
    this._stopAttacking(col, row);
    const delay = Math.floor(1000 / unit.atkSpeed);
    const timer = this.time.addEvent({
      delay,
      loop: true,
      callback: () => this._unitAttack(col, row, unit),
    });
    this.attackTimers.set(key, timer);
  }

  _stopAttacking(col, row) {
    const key = `${col}_${row}`;
    this.attackTimers.get(key)?.remove();
    this.attackTimers.delete(key);
  }

  _unitAttack(col, row, unit) {
    const pos = this.grid.cellToWorld(col, row);
    const rangePixels = unit.range * GRID_CONFIG.cellSize;
    let target = null;
    let minDist = Infinity;

    for (const e of this.waveManager.enemies) {
      if (!e.alive) continue;
      const dx = e.x - pos.x;
      const dy = e.y - pos.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= rangePixels && d < minDist) {
        minDist = d;
        target = e;
      }
    }

    if (target) {
      this.waveManager.damageEnemy(target, unit.atk);
      this._drawAttackLine(pos, target, unit);
    }
  }

  _drawAttackLine(from, to, unit) {
    const cls = CLASSES[unit.classId];
    const g = this.add.graphics();
    g.lineStyle(2, cls.color, 0.8);
    g.lineBetween(from.x, from.y, to.x, to.y);
    this.time.delayedCall(120, () => g.destroy());
  }

  _flashEnemy(enemy) {
    const gfx = this.enemyGraphics.get(enemy.id);
    if (!gfx) return;
    gfx.g.setAlpha(0.3);
    this.time.delayedCall(80, () => gfx.g?.setAlpha(1));
  }

  update(time, delta) {
    this.waveManager.update(delta);
    for (const e of this.waveManager.enemies) {
      this._drawEnemy(e);
    }
  }
}
