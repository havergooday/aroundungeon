class Grid {
  constructor(cols, rows, cellSize, offsetX, offsetY) {
    this.cols = cols;
    this.rows = rows;
    this.cellSize = cellSize;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.cells = Array.from({ length: rows }, () => Array(cols).fill(null));
  }

  cellToWorld(col, row) {
    return {
      x: this.offsetX + col * this.cellSize + this.cellSize / 2,
      y: this.offsetY + row * this.cellSize + this.cellSize / 2,
    };
  }

  worldToCell(wx, wy) {
    const col = Math.floor((wx - this.offsetX) / this.cellSize);
    const row = Math.floor((wy - this.offsetY) / this.cellSize);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return null;
    return { col, row };
  }

  getUnit(col, row) {
    return this.cells[row]?.[col] ?? null;
  }

  placeUnit(col, row, unit) {
    this.cells[row][col] = unit;
  }

  removeUnit(col, row) {
    this.cells[row][col] = null;
  }

  // 인접 4방향 유닛 반환
  getAdjacent(col, row) {
    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    return dirs
      .map(([dc, dr]) => this.getUnit(col + dc, row + dr))
      .filter(Boolean);
  }

  // 합성 가능 여부 체크 후 합성
  tryMerge(col, row, inventory) {
    const unit = this.getUnit(col, row);
    if (!unit) return null;

    // x3 단일 합성: 인벤토리에서 동일 클래스 3개 확인
    const sameClass = inventory.filter(u => u.classId === unit.classId);
    if (sameClass.length >= 3) {
      const recipe = Object.values(CLASSES).find(c =>
        c.recipe &&
        c.recipe.length === 3 &&
        c.recipe.every(r => r === unit.classId)
      );
      if (recipe) return { type: 'upgrade', result: recipe.id, consume: sameClass.slice(0, 3) };
    }

    // 크로스 합성: 인접한 다른 클래스와 매칭
    const adjacent = this.getAdjacent(col, row);
    for (const adj of adjacent) {
      const recipe = Object.values(CLASSES).find(c =>
        c.recipe &&
        c.recipe.length === 2 &&
        c.recipe.includes(unit.classId) &&
        c.recipe.includes(adj.classId) &&
        unit.classId !== adj.classId
      );
      if (recipe) return { type: 'cross', result: recipe.id, consume: [unit, adj] };
    }

    return null;
  }

  allUnits() {
    return this.cells.flat().filter(Boolean);
  }
}
