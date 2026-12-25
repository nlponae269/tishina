// Два дневных интерьера во дворах. Комнаты выходят в общий коридор.
if (CAMPUS) {
  const nursery = WORLD === 'sadik';
  const group = new THREE.Group(), b = new Batch();
  const color = hex => std({ color: hex, roughness: 0.83 });
  const plaster = color(0xf1e6ce), enamel = color(nursery ? 0x92bbab : 0x94aaaa);
  const wood = color(0xb28958), frame = color(0x606766), chalk = color(0xe4ddca);
  const colors = [0xc46b53, 0x729f94, 0xd4a74d, 0x7891a4].map(color);
  const glass = new THREE.MeshBasicMaterial({ color: 0xc3d1d2 });
  const H = 3.2;
  ground.visible = false;
  grass.mesh.visible = false;
  torchOn = false;
  hemi.intensity = 1.8;
  hemi.color.setHex(0xfff4df);
  hemi.groundColor.setHex(0xc9bbab);
  Object.assign(P, { x: -8, z: 4.1, yaw: -1.05, pitch: 0 });

  function solid(mat, x, y, z, w, h, d) {
    b.box(mat, x, y, z, w, h, d);
    b.collide(x, z, w / 2, d / 2);
  }
  function wall(x, z, w, d) {
    solid(enamel, x, 0.64, z, w, 1.28, d);
    b.box(plaster, x, (H + 1.28) / 2, z, w, H - 1.28, d);
    b.box(wood, x, 0.06, z, w + 0.02, 0.12, d + 0.02);
  }
  function plaque(text, x, y, z, w, h, back = false, bg = '#42615a') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      signMat(text, bg, '#fff3da', 640, 112, 'bold 61px sans-serif'));
    m.position.set(x, y, z);
    m.rotation.y = back ? Math.PI : 0;
    group.add(m);
  }
  function use(x, z, label, act) {
    INTER.push({ x, z, group, r: 1.6, label: 'E — ' + label, act });
  }
  function table(x, z, h, w, d) {
    solid(wood, x, h, z, w, 0.09, d);
    for (const dx of [-1, 1]) for (const dz of [-1, 1])
      b.box(frame, x + dx * (w / 2 - 0.08), h / 2, z + dz * (d / 2 - 0.08), 0.06, h, 0.06);
  }
  b.box(MT.lino2, 0, -0.05, 0, 24, 0.1, 12);
  b.box(plaster, 0, H + 0.06, 0, 24, 0.12, 12);
  wall(0, -6, 24, 0.18); wall(0, 6, 24, 0.18);
  wall(-12, 0, 0.18, 12); wall(12, 0, 0.18, 12);
  for (const x of [-4, 4]) wall(x, -2, 0.16, 8);
  const names = nursery ? ['Игровая', 'Мастерская', 'Тихий час'] : ['Математика', 'Школьный театр', 'Спортзал'];
  for (const [i, x] of [-8, 0, 8].entries()) {
    // Полноразмерный проём с деревянными наличниками.
    wall(x - 2.45, 2, 3.1, 0.18); wall(x + 2.45, 2, 3.1, 0.18);
    b.box(plaster, x, 2.76, 2, 1.8, 0.88, 0.18);
    for (const side of [-1, 1]) b.box(wood, x + side * 0.91, 1.16, 2, 0.1, 2.32, 0.24);
    b.box(wood, x, 2.32, 2, 1.92, 0.08, 0.24);
    plaque(names[i], x, 2.65, 2.105, 1.85, 0.34);
    for (const dx of [-2.5, 2.5]) {
      b.box(glass, x + dx, 1.95, -5.88, 2.3, 1.5, 0.04);
      for (const k of [-1, 0, 1]) b.box(chalk, x + dx + 1.13 * k, 1.95, -5.84, 0.055, 1.55, 0.04);
      b.box(chalk, x + dx, 2.22, -5.84, 2.3, 0.055, 0.04);
      b.box(wood, x + dx, 1.18, -5.78, 2.48, 0.06, 0.26);
    }
    for (const z of [-2, 4]) {
      b.box(frame, x, H - 0.035, z, 1.4, 0.07, 0.26);
      b.box(MT.tubeOn, x, H - 0.09, z, 1.28, 0.05, 0.17);
      bulbAnchors.push({ x, y: H - 0.28, z, group, color: 0xfff0d7, dist: 8, int: 5 });
    }
  }
  // Раздевалка и выход видны из общего коридора.
  for (let i = 0; i < 10; i++) {
    const x = -4.5 + i * 0.63;
    solid(colors[i % 4], x, 0.77, 5.57, 0.60, 1.54, 0.62);
    b.box(frame, x + 0.18, 0.84, 5.23, 0.04, 0.14, 0.04);
    b.box(chalk, x, 1.32, 5.24, 0.19, 0.10, 0.03);
  }
  b.box(wood, -8, 1.09, 5.88, 1.7, 2.18, 0.08);
  b.box(glass, -8, 1.62, 5.82, 1.28, 0.69, 0.04);
  b.box(frame, -7.35, 0.96, 5.80, 0.07, 0.21, 0.09);
  plaque('ВО ДВОР', -8, 2.47, 5.87, 1.4, 0.29, true);
  use(-8, 5.15, 'выйти во двор', () => {
    const params = new URLSearchParams(trip);
    const outside = params.get('from') === 'alt' ? 'alt' : 'dvory';
    params.delete('from');
    params.set('visit', WORLD);
    goWorld(outside, 'Дверь за спиной тихо закрылась.', params);
  });

  if (nursery) {
    // Кубики на ковре, столы для рисования, кроватки с подушками.
    b.box(enamel, -8, 0.02, -2.2, 5.5, 0.04, 4);
    for (let i = 0; i < 12; i++) {
      const x = -10.2 + i % 4 * 0.48, z = -2.85 + Math.floor(i / 4) * 0.54;
      b.box(colors[i % 4], x, 0.23, z, 0.38, 0.38, 0.38, undefined, 0, i * 0.21);
    }
    for (const x of [-1.7, 1.7]) {
      table(x, -2.5, 0.55, 1.7, 1.15);
      for (const dz of [-1, 1]) table(x, -2.5 + dz, 0.29, 0.42, 0.42);
      b.box(chalk, x, 0.605, -2.5, 0.52, 0.012, 0.36);
      for (let i = 0; i < 4; i++) b.box(colors[i], x + 0.47, 0.609, -2.68 + i * 0.09, 0.17, 0.02, 0.022);
    }
    for (const x of [6, 9.3]) for (const z of [-3.6, -0.1]) {
      solid(wood, x, 0.24, z, 1.08, 0.42, 1.94);
      b.box(enamel, x, 0.49, z, 1.06, 0.12, 1.91);
      b.box(chalk, x, 0.58, z - 0.61, 0.78, 0.13, 0.48);
    }
    use(-8.8, -1.6, 'сложить башню', () => {
      if (!tower.visible) { tower.visible = true; toast('Ещё один кубик. Башня стоит!'); }
      else { tower.visible = false; toast('Кубики снова лежат на ковре.'); }
    });
    const tower = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), colors[i]);
      cube.position.set(-9.24, 0.59 + i * 0.35, -2.31); tower.add(cube);
    }
    tower.visible = false; group.add(tower);
  } else {
    for (const x of [-9.9, -6.3]) for (const z of [-2.6, -0.35]) {
      table(x, z, 0.76, 1.55, 0.70);
      table(x, z + 0.64, 0.44, 0.68, 0.44);
      b.box(wood, x, 0.68, z + 0.84, 0.67, 0.35, 0.055);
    }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.2), boardMats[3]);
    board.position.set(-8, 1.85, -5.74); group.add(board);
    const solved = signMat('34 + 21 = 55', '#304b40', '#eee9d9');
    use(-8, -4.8, 'дописать ответ', () => {
      board.material = solved;
      toast('Мел скрипнул. Ответ сошёлся.');
    });
    solid(wood, 0, 0.18, -4.63, 6.8, 0.36, 2.43);
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++)
      b.box(colors[0], side * (2.1 + i * 0.17), 1.66, -4.02 + 0.08 * (i % 2), 0.22, 2.56, 0.16);
    for (const x of [-1.5, 1.5]) table(x, -0.7, 0.46, 1.5, 0.52);
    plaque('РЕПЕТИЦИЯ', 0, 1.98, -5.75, 2.42, 0.47, false, '#7b4037');
    b.box(wood, 8, 0.02, -2, 7.7, 0.04, 7.7);
    for (const x of [5.1, 10.9]) b.box(chalk, x, 0.047, -2, 0.055, 0.012, 6);
    for (const z of [-5, -2, 1]) b.box(chalk, 8, 0.047, z, 5.85, 0.012, 0.055);
    b.box(chalk, 8, 2.37, -5.78, 1.3, 0.85, 0.08);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.026, 8, 24), colors[0]);
    rim.rotation.x = Math.PI / 2; rim.position.set(8, 2.11, -5.48); group.add(rim);
  }
  b.build(group);
  scene.add(group);
  colliders.set('campus', b.cols);
}
