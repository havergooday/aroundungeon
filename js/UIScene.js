class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
    this.rpText = null;
    this.waveText = null;
    this.inventoryContainer = null;
  }

  create() {
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    const W = this.scale.width;

    // 상단 HUD
    this.waveText = this.add.text(12, 12, 'Wave 1', {
      fontSize: '16px', color: '#ffffff', fontStyle: 'bold',
    });

    this.rpText = this.add.text(W - 12, 12, 'RP: 0', {
      fontSize: '16px', color: '#f1c40f', fontStyle: 'bold',
    }).setOrigin(1, 0);

    // 인벤토리 패널 (하단)
    this.add.text(W / 2, this.scale.height - 90, '인벤토리 (탭해서 배치)', {
      fontSize: '11px', color: '#aaaaaa',
    }).setOrigin(0.5);

    this.inventoryContainer = this.add.container(0, 0);
  }

  updateWave(wave) {
    this.waveText.setText(`Wave ${wave}`);
  }

  updateRP(rp) {
    this.rpText.setText(`RP: ${rp}`);
  }

  updateInventory(inventory) {
    this.inventoryContainer.removeAll(true);
    const W = this.scale.width;
    const H = this.scale.height;
    const startX = W / 2 - (inventory.length * 44) / 2;

    inventory.forEach((unit, i) => {
      const cls = CLASSES[unit.classId];
      const x = startX + i * 48 + 24;
      const y = H - 40;

      const bg = this.add.graphics();
      bg.fillStyle(cls.color, 0.9);
      bg.fillRoundedRect(x - 20, y - 20, 40, 40, 6);
      bg.lineStyle(1, 0xffffff, 0.4);
      bg.strokeRoundedRect(x - 20, y - 20, 40, 40, 6);

      const label = this.add.text(x, y, cls.name.slice(0, 2), {
        fontSize: '10px', color: '#ffffff',
      }).setOrigin(0.5);

      this.inventoryContainer.add([bg, label]);
    });
  }
}
