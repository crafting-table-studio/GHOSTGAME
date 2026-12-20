(() => {
  'use strict';

  const SIZE = 8;
  const BEST_KEY = 'chill-block-blast-best-v1';
  const SOUND_KEY = 'chill-block-blast-sound-v1';
  const MUSIC_KEY = 'chill-block-blast-music-v1';
  const AUDIO_CHOICE_KEY = 'chill-block-blast-audio-choice-v1';
  const MUSIC_VOLUME = 0.30;
  const COLORS = {
    sage: '#7ea99a',
    peach: '#e9a48e',
    butter: '#e7bd83',
    lilac: '#bd9cbe',
    sky: '#91abc8',
    moss: '#a4bd96',
    rose: '#df91a0',
    teal: '#78aaa9'
  };
  const SHAPES = [
    { name: 'Little dot', matrix: [[1]], color: COLORS.sage },
    { name: 'Two across', matrix: [[1, 1]], color: COLORS.peach },
    { name: 'Two tall', matrix: [[1], [1]], color: COLORS.sky },
    { name: 'Square', matrix: [[1, 1], [1, 1]], color: COLORS.butter },
    { name: 'Three across', matrix: [[1, 1, 1]], color: COLORS.lilac },
    { name: 'Three tall', matrix: [[1], [1], [1]], color: COLORS.moss },
    { name: 'Little corner', matrix: [[1, 0], [1, 1]], color: COLORS.rose },
    { name: 'Corner turn', matrix: [[1, 1], [0, 1]], color: COLORS.teal }
  ].map(shape => ({ ...shape, height: shape.matrix.length, width: shape.matrix[0].length, cells: shape.matrix.flat().filter(Boolean).length }));

  const boardEl = document.getElementById('gameBoard');
  const dockEl = document.getElementById('pieceDock');
  const scoreEl = document.getElementById('currentScore');
  const bestEl = document.getElementById('bestScore');
  const countEl = document.getElementById('pieceCount');
  const hintEl = document.getElementById('gameHint');
  const roundCard = document.getElementById('roundCard');
  const roundMessage = document.getElementById('roundMessage');
  const dragFloat = document.getElementById('dragFloat');
  const musicToggle = document.getElementById('musicToggle');
  const sfxToggle = document.getElementById('sfxToggle');
  const backgroundMusic = document.getElementById('backgroundMusic');
  const audioPermission = document.getElementById('audioPermission');
  const enableSoundButton = document.getElementById('enableSoundButton');
  const playWithoutSoundButton = document.getElementById('playWithoutSoundButton');
  const pageShell = document.querySelector('.page-shell');

  let board = makeEmptyBoard();
  let pieces = dealPieces();
  let score = 0;
  let best = readBest();
  let selectedIndex = -1;
  let ghost = null;
  let clearing = false;
  let clearTimeoutId = null;
  let roundOver = false;
  let pendingPointer = null;
  let dragging = null;
  let suppressClickUntil = 0;
  let audioContext = null;
  let musicSource = null;
  let musicGain = null;
  let audioChoice = readAudioChoice();
  let sfxOn = readSoundPreference();
  let musicOn = readMusicPreference();
  let musicGestureSeen = false;
  let resumeMusicWhenVisible = false;
  let musicFadeFrame = 0;

  function makeEmptyBoard() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  }

  function readBest() {
    try { return Number(localStorage.getItem(BEST_KEY)) || 0; }
    catch { return 0; }
  }

  function readSoundPreference() {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; }
    catch { return true; }
  }

  function readMusicPreference() {
    try { return localStorage.getItem(MUSIC_KEY) !== 'off'; }
    catch { return true; }
  }

  function readAudioChoice() {
    try {
      const choice = localStorage.getItem(AUDIO_CHOICE_KEY);
      return choice === 'enabled' || choice === 'without-sound' ? choice : null;
    } catch { return null; }
  }

  function persistAudioPreferences() {
    try { localStorage.setItem(MUSIC_KEY, musicOn ? 'on' : 'off'); } catch { /* Optional preference. */ }
    try { localStorage.setItem(SOUND_KEY, sfxOn ? 'on' : 'off'); } catch { /* Optional preference. */ }
  }

  function saveAudioChoice(choice) {
    audioChoice = choice;
    try { localStorage.setItem(AUDIO_CHOICE_KEY, choice); } catch { /* Keep the decision for this page session. */ }
    persistAudioPreferences();
  }

  function dismissAudioPermission() {
    audioPermission.hidden = true;
    pageShell.inert = false;
    document.body.classList.remove('audio-permission-open');
    window.requestAnimationFrame(() => musicToggle.focus({ preventScroll: true }));
  }

  function showAudioPermissionIfNeeded() {
    if (audioChoice) return;
    audioPermission.hidden = false;
    pageShell.inert = true;
    document.body.classList.add('audio-permission-open');
    window.requestAnimationFrame(() => enableSoundButton.focus({ preventScroll: true }));
  }

  function enableSoundFromPermission() {
    musicOn = true;
    sfxOn = true;
    saveAudioChoice('enabled');
    updateAudioControls();
    musicGestureSeen = true;
    dismissAudioPermission();
    startBackgroundMusic();
  }

  function playSilentlyFromPermission() {
    musicOn = false;
    sfxOn = false;
    resumeMusicWhenVisible = false;
    saveAudioChoice('without-sound');
    updateAudioControls();
    if (musicFadeFrame) window.cancelAnimationFrame(musicFadeFrame);
    musicFadeFrame = 0;
    backgroundMusic.pause();
    setMusicLevel(0);
    dismissAudioPermission();
  }

  function updateAudioControls() {
    musicToggle.setAttribute('aria-pressed', String(musicOn));
    musicToggle.setAttribute('aria-label', musicOn ? 'Turn music off' : 'Turn music on');
    musicToggle.querySelector('.audio-label').textContent = musicOn ? 'Music on' : 'Music off';
    musicToggle.querySelector('.audio-icon').textContent = musicOn ? '♫' : '♪';
    sfxToggle.setAttribute('aria-pressed', String(sfxOn));
    sfxToggle.setAttribute('aria-label', sfxOn ? 'Turn sound effects off' : 'Turn sound effects on');
    sfxToggle.querySelector('.audio-label').textContent = sfxOn ? 'SFX on' : 'SFX off';
    sfxToggle.querySelector('.audio-icon').textContent = sfxOn ? '♪' : '♩';
  }

  function prepareMusicGain() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      audioContext ||= new AudioContextClass();
      if (!musicSource) {
        musicSource = audioContext.createMediaElementSource(backgroundMusic);
        musicGain = audioContext.createGain();
        musicGain.gain.value = 0;
        musicSource.connect(musicGain);
        musicGain.connect(audioContext.destination);
        backgroundMusic.volume = 1;
      }
      if (audioContext.state === 'suspended') {
        const resumeAttempt = audioContext.resume();
        if (resumeAttempt && typeof resumeAttempt.catch === 'function') resumeAttempt.catch(() => {});
      }
      return true;
    } catch { return false; }
  }

  function setMusicLevel(level) {
    if (musicGain) musicGain.gain.value = level;
    else backgroundMusic.volume = level;
  }

  function currentMusicLevel() {
    return musicGain ? musicGain.gain.value : backgroundMusic.volume;
  }

  function fadeMusicTo(target, duration = 650) {
    if (musicFadeFrame) window.cancelAnimationFrame(musicFadeFrame);
    const startVolume = currentMusicLevel();
    const startTime = performance.now();
    const fadeStep = now => {
      const progress = Math.min(1, (now - startTime) / duration);
      setMusicLevel(startVolume + (target - startVolume) * progress);
      if (progress < 1) musicFadeFrame = window.requestAnimationFrame(fadeStep);
      else musicFadeFrame = 0;
    };
    musicFadeFrame = window.requestAnimationFrame(fadeStep);
  }

  function startBackgroundMusic() {
    if (!musicOn || !musicGestureSeen || document.hidden) return;
    prepareMusicGain();
    setMusicLevel(0);
    try {
      const playback = backgroundMusic.play();
      if (playback && typeof playback.then === 'function') {
        playback.then(() => {
          if (musicOn && !document.hidden) fadeMusicTo(MUSIC_VOLUME);
        }).catch(() => { /* Retry on a later player gesture if the browser defers audio. */ });
      } else {
        fadeMusicTo(MUSIC_VOLUME);
      }
    } catch { /* Autoplay is attempted only in response to a player gesture. */ }
  }

  function handlePlayerGesture() {
    if (!audioChoice) return;
    musicGestureSeen = true;
    if (musicOn && backgroundMusic.paused && !document.hidden) startBackgroundMusic();
  }

  function dealPieces() {
    return Array.from({ length: 3 }, () => SHAPES[Math.floor(Math.random() * SHAPES.length)]);
  }

  function pieceAt(index) {
    return pieces[index] || null;
  }

  function canPlace(piece, row, col) {
    if (!piece || row < 0 || col < 0 || row + piece.height > SIZE || col + piece.width > SIZE) return false;
    for (let y = 0; y < piece.height; y += 1) {
      for (let x = 0; x < piece.width; x += 1) {
        if (piece.matrix[y][x] && board[row + y][col + x] !== null) return false;
      }
    }
    return true;
  }

  function hasAnyMove(piece) {
    if (!piece) return false;
    for (let row = 0; row <= SIZE - piece.height; row += 1) {
      for (let col = 0; col <= SIZE - piece.width; col += 1) {
        if (canPlace(piece, row, col)) return true;
      }
    }
    return false;
  }

  function award(points) {
    score += points;
    if (score > best) {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* Private browsing may disable storage. */ }
    }
    scoreEl.textContent = score.toLocaleString();
    bestEl.textContent = best.toLocaleString();
  }

  function playTones(notes, duration = 0.24, volume = 0.045) {
    if (!sfxOn) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext ||= new AudioContextClass();
      if (audioContext.state === 'suspended') {
        const resumeAttempt = audioContext.resume();
        if (resumeAttempt && typeof resumeAttempt.catch === 'function') resumeAttempt.catch(() => {});
      }
      const start = audioContext.currentTime;
      notes.forEach((note, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(note, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume / Math.max(1, notes.length - 0.35), start + 0.025 + index * 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration + index * 0.012);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(start + index * 0.012);
        oscillator.stop(start + duration + index * 0.012 + 0.025);
      });
    } catch { /* Audio is an optional enhancement; placement never depends on it. */ }
  }

  function playPickup() { playTones([510], 0.075, 0.027); }
  function playPlace() { playTones([660, 880], 0.16, 0.035); }
  function playClear() { playTones([392, 494, 587, 740], 0.48, 0.05); }

  function setHint(message) {
    hintEl.textContent = message;
  }

  function renderScore() {
    scoreEl.textContent = score.toLocaleString();
    bestEl.textContent = best.toLocaleString();
  }

  function renderBoard() {
    const cells = boardEl.children;
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const cell = cells[row * SIZE + col];
        const value = board[row][col];
        cell.classList.toggle('filled', value !== null);
        cell.classList.toggle('clearing', Boolean(value && value.clearing));
        cell.classList.remove('ghost-valid', 'ghost-invalid');
        cell.style.removeProperty('--tile-color');
        cell.style.removeProperty('--ghost-color');
        if (value) cell.style.setProperty('--tile-color', value.color);
        const inGhost = ghost && ghost.piece && row >= ghost.row && col >= ghost.col && row < ghost.row + ghost.piece.height && col < ghost.col + ghost.piece.width && ghost.piece.matrix[row - ghost.row][col - ghost.col];
        if (inGhost) {
          cell.classList.add(ghost.valid ? 'ghost-valid' : 'ghost-invalid');
          cell.style.setProperty('--ghost-color', ghost.piece.color);
        }
        const label = value ? 'occupied' : 'empty';
        cell.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, ${label}`);
      }
    }
    boardEl.classList.toggle('has-selection', selectedIndex >= 0 && !roundOver && !clearing);
  }

  function renderShape(piece, parent, className = 'piece-shape') {
    const shape = document.createElement('span');
    shape.className = className;
    shape.style.gridTemplateColumns = `repeat(${piece.width}, auto)`;
    shape.style.setProperty('--piece-color', piece.color);
    for (const filled of piece.matrix.flat()) {
      const block = document.createElement('i');
      block.className = `piece-cell${filled ? '' : ' empty'}`;
      block.setAttribute('aria-hidden', 'true');
      shape.appendChild(block);
    }
    parent.appendChild(shape);
    return shape;
  }

  function renderDock() {
    dockEl.replaceChildren();
    let remaining = 0;
    pieces.forEach((piece, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'piece-card';
      card.setAttribute('aria-label', piece ? `${piece.name}, ${piece.cells} ${piece.cells === 1 ? 'block' : 'blocks'}${selectedIndex === index ? ', selected' : ''}` : 'Piece placed');
      card.setAttribute('aria-pressed', selectedIndex === index ? 'true' : 'false');
      if (!piece) {
        card.classList.add('unavailable');
        card.disabled = true;
        card.setAttribute('aria-hidden', 'true');
      } else {
        remaining += 1;
        card.style.setProperty('--piece-color', piece.color);
        if (selectedIndex === index) card.classList.add('selected');
        if (dragging && dragging.index === index) card.classList.add('drag-source');
        renderShape(piece, card);
        card.addEventListener('click', () => {
          if (Date.now() < suppressClickUntil || clearing || roundOver) return;
          selectPiece(index);
        });
        card.addEventListener('pointerdown', event => {
          if (event.button !== undefined && event.button !== 0) return;
          if (clearing || roundOver) return;
          pendingPointer = { index, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
        });
        card.addEventListener('pointercancel', () => { pendingPointer = null; cancelDrag(); });
      }
      dockEl.appendChild(card);
    });
    countEl.textContent = `${remaining} ${remaining === 1 ? 'piece' : 'pieces'}`;
    roundCard.hidden = !roundOver;
    if (roundOver) dockEl.hidden = true;
    else dockEl.hidden = false;
  }

  function renderAll() {
    renderBoard();
    renderDock();
    renderScore();
  }

  function selectPiece(index) {
    if (clearing || roundOver || !pieces[index]) return;
    selectedIndex = selectedIndex === index ? -1 : index;
    ghost = null;
    if (selectedIndex >= 0) {
      playPickup();
      setHint('Now choose a spot on the board');
    } else {
      setHint('Pick a piece below to begin');
    }
    renderBoard();
    renderDock();
  }

  function updateGhostFromPointer(clientX, clientY, centered = false) {
    const piece = pieceAt(selectedIndex);
    if (!piece || clearing || roundOver) { ghost = null; renderBoard(); return; }
    const firstCell = boardEl.querySelector('.cell');
    const nextColumnCell = boardEl.querySelector('.cell:nth-child(2)');
    const nextRowCell = boardEl.querySelector('.cell:nth-child(9)');
    if (!firstCell || !nextColumnCell || !nextRowCell) return;
    const cellRect = firstCell.getBoundingClientRect();
    const nextColumnRect = nextColumnCell.getBoundingClientRect();
    const nextRowRect = nextRowCell.getBoundingClientRect();
    const pitchX = nextColumnRect.left - cellRect.left;
    const pitchY = nextRowRect.top - cellRect.top;
    const rowUnder = Math.floor((clientY - cellRect.top) / pitchY);
    const colUnder = Math.floor((clientX - cellRect.left) / pitchX);
    const row = rowUnder - (centered ? Math.floor(piece.height / 2) : 0);
    const col = colUnder - (centered ? Math.floor(piece.width / 2) : 0);
    ghost = { row, col, piece, valid: canPlace(piece, row, col) };
    renderBoard();
  }

  function cellFromTarget(target) {
    const cell = target.closest('.cell');
    if (!cell || !boardEl.contains(cell)) return null;
    return { row: Number(cell.dataset.row), col: Number(cell.dataset.col) };
  }

  function findCompleteLines() {
    const rows = [];
    const cols = [];
    for (let row = 0; row < SIZE; row += 1) {
      if (board[row].every(Boolean)) rows.push(row);
    }
    for (let col = 0; col < SIZE; col += 1) {
      if (board.every(row => row[col] !== null)) cols.push(col);
    }
    return { rows, cols };
  }

  function afterMove() {
    ghost = null;
    selectedIndex = -1;
    if (pieces.every(piece => piece === null)) pieces = dealPieces();
    const available = pieces.some(piece => piece && hasAnyMove(piece));
    if (!available) {
      roundOver = true;
      roundMessage.textContent = `You placed ${score.toLocaleString()} points worth of blocks. Ready for another?`;
      setHint('That was a lovely run');
    } else {
      setHint('Nice and easy — there is no rush');
    }
    renderAll();
  }

  function placePiece(index, row, col) {
    const piece = pieces[index];
    if (!piece || clearing || roundOver) return false;
    if (!canPlace(piece, row, col)) {
      setHint('That spot is full — try another one');
      const card = dockEl.children[index];
      if (card) {
        card.classList.remove('snap-back');
        void card.offsetWidth;
        card.classList.add('snap-back');
        window.setTimeout(() => card.classList.remove('snap-back'), 320);
      }
      playTones([320], 0.09, 0.018);
      return false;
    }

    for (let y = 0; y < piece.height; y += 1) {
      for (let x = 0; x < piece.width; x += 1) {
        if (piece.matrix[y][x]) board[row + y][col + x] = { color: piece.color };
      }
    }
    pieces[index] = null;
    selectedIndex = -1;
    ghost = null;
    award(piece.cells * 10);
    playPlace();

    const { rows, cols } = findCompleteLines();
    const clearSet = new Set();
    rows.forEach(clearRow => { for (let c = 0; c < SIZE; c += 1) clearSet.add(`${clearRow},${c}`); });
    cols.forEach(clearCol => { for (let r = 0; r < SIZE; r += 1) clearSet.add(`${r},${clearCol}`); });

    if (clearSet.size) {
      const lines = rows.length + cols.length;
      award(lines * 100 + Math.max(0, lines - 1) * 40);
      board.forEach((boardRow, r) => boardRow.forEach((value, c) => {
        if (value && clearSet.has(`${r},${c}`)) value.clearing = true;
      }));
      clearing = true;
      setHint(lines === 1 ? 'A line, softly cleared' : `${lines} lines, softly cleared`);
      renderAll();
      playClear();
      clearTimeoutId = window.setTimeout(() => {
        clearTimeoutId = null;
        board.forEach((boardRow, r) => boardRow.forEach((value, c) => {
          if (value && clearSet.has(`${r},${c}`)) board[r][c] = null;
        }));
        clearing = false;
        afterMove();
      }, 345);
    } else {
      afterMove();
    }
    return true;
  }

  function getBoardDrop(clientX, clientY) {
    const rect = boardEl.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  }

  function moveFloat(clientX, clientY) {
    if (!dragging || !dragFloat.firstChild) return;
    dragFloat.style.left = `${clientX}px`;
    dragFloat.style.top = `${clientY}px`;
  }

  function beginDrag(index, clientX, clientY) {
    const piece = pieceAt(index);
    if (!piece) return;
    dragging = { index };
    selectedIndex = index;
    playPickup();
    dragFloat.replaceChildren();
    renderShape(piece, dragFloat, 'piece-shape');
    dragFloat.style.gridTemplateColumns = `repeat(${piece.width}, auto)`;
    dragFloat.hidden = false;
    moveFloat(clientX, clientY);
    const sourceCard = dockEl.children[index];
    if (sourceCard) {
      sourceCard.classList.add('drag-source', 'selected');
      sourceCard.setAttribute('aria-pressed', 'true');
    }
    setHint('Find a soft landing spot');
  }

  function finishDrag(clientX, clientY) {
    if (!dragging) return;
    const index = dragging.index;
    const overBoard = getBoardDrop(clientX, clientY);
    const dropGhost = ghost;
    dragFloat.hidden = true;
    dragFloat.replaceChildren();
    dragging = null;
    pendingPointer = null;
    suppressClickUntil = Date.now() + 250;
    if (overBoard && dropGhost && dropGhost.valid && dropGhost.piece === pieceAt(index)) {
      placePiece(index, dropGhost.row, dropGhost.col);
    } else {
      ghost = null;
      selectedIndex = -1;
      setHint(overBoard ? 'That spot is full — try another one' : 'Piece returned safely to the dock');
      playTones([320], 0.09, 0.018);
      renderAll();
      const card = dockEl.children[index];
      if (card) {
        card.classList.add('snap-back');
        window.setTimeout(() => card.classList.remove('snap-back'), 320);
      }
    }
  }

  function cancelDrag() {
    if (!dragging) return;
    dragging = null;
    ghost = null;
    selectedIndex = -1;
    dragFloat.hidden = true;
    dragFloat.replaceChildren();
    renderAll();
  }

  function newBoard() {
    if (clearTimeoutId !== null) {
      window.clearTimeout(clearTimeoutId);
      clearTimeoutId = null;
    }
    board = makeEmptyBoard();
    pieces = dealPieces();
    score = 0;
    selectedIndex = -1;
    ghost = null;
    clearing = false;
    roundOver = false;
    pendingPointer = null;
    dragging = null;
    dragFloat.hidden = true;
    dragFloat.replaceChildren();
    setHint('Pick a piece below to begin');
    roundMessage.textContent = 'A lovely run. Ready for another?';
    renderAll();
  }

  function buildBoard() {
    const fragment = document.createDocumentFragment();
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);
        cell.setAttribute('role', 'gridcell');
        cell.tabIndex = row === 0 && col === 0 ? 0 : -1;
        cell.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}, empty`);
        cell.addEventListener('click', () => {
          if (Date.now() < suppressClickUntil) return;
          if (selectedIndex < 0) {
            setHint('Choose one of your pieces first');
            return;
          }
          placePiece(selectedIndex, row, col);
        });
        fragment.appendChild(cell);
      }
    }
    boardEl.appendChild(fragment);
    boardEl.addEventListener('pointermove', event => {
      if (selectedIndex >= 0 && !dragging) updateGhostFromPointer(event.clientX, event.clientY, false);
    });
    boardEl.addEventListener('pointerleave', () => {
      if (!dragging && ghost) { ghost = null; renderBoard(); }
    });
    boardEl.addEventListener('keydown', event => {
      const current = event.target.closest('.cell');
      if (!current) return;
      const row = Number(current.dataset.row);
      const col = Number(current.dataset.col);
      const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (moves[event.key]) {
        event.preventDefault();
        const [rowStep, colStep] = moves[event.key];
        const nextRow = Math.max(0, Math.min(SIZE - 1, row + rowStep));
        const nextCol = Math.max(0, Math.min(SIZE - 1, col + colStep));
        const next = boardEl.querySelector(`.cell[data-row="${nextRow}"][data-col="${nextCol}"]`);
        if (next) {
          current.tabIndex = -1;
          next.tabIndex = 0;
          next.focus();
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) current.click();
      }
    });
  }

  document.addEventListener('pointermove', event => {
    if (pendingPointer && pendingPointer.pointerId === event.pointerId && !dragging) {
      const distance = Math.hypot(event.clientX - pendingPointer.x, event.clientY - pendingPointer.y);
      if (distance > 7) beginDrag(pendingPointer.index, event.clientX, event.clientY);
    }
    if (dragging) {
      moveFloat(event.clientX, event.clientY);
      if (getBoardDrop(event.clientX, event.clientY)) updateGhostFromPointer(event.clientX, event.clientY, true);
      else if (ghost) { ghost = null; renderBoard(); }
    }
  }, { passive: true });

  document.addEventListener('pointerup', event => {
    if (pendingPointer && pendingPointer.pointerId === event.pointerId && !dragging) pendingPointer = null;
    if (dragging) finishDrag(event.clientX, event.clientY);
  });

  document.addEventListener('pointerdown', handlePlayerGesture, { capture: true, passive: true });
  document.addEventListener('click', handlePlayerGesture, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') handlePlayerGesture();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeMusicWhenVisible = musicOn && !backgroundMusic.paused;
      if (musicFadeFrame) window.cancelAnimationFrame(musicFadeFrame);
      musicFadeFrame = 0;
      backgroundMusic.pause();
      setMusicLevel(0);
    } else if (resumeMusicWhenVisible && musicOn) {
      resumeMusicWhenVisible = false;
      startBackgroundMusic();
    }
  });

  audioPermission.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      return;
    }
    if (event.key !== 'Tab') return;
    if (event.shiftKey && document.activeElement === enableSoundButton) {
      event.preventDefault();
      playWithoutSoundButton.focus();
    } else if (!event.shiftKey && document.activeElement === playWithoutSoundButton) {
      event.preventDefault();
      enableSoundButton.focus();
    }
  });
  enableSoundButton.addEventListener('click', enableSoundFromPermission);
  playWithoutSoundButton.addEventListener('click', playSilentlyFromPermission);

  document.getElementById('newBoardButton').addEventListener('click', newBoard);
  document.getElementById('playAgainButton').addEventListener('click', newBoard);
  musicToggle.addEventListener('click', () => {
    musicOn = !musicOn;
    try { localStorage.setItem(MUSIC_KEY, musicOn ? 'on' : 'off'); } catch { /* Optional preference. */ }
    if (musicOn) {
      if (musicGestureSeen) startBackgroundMusic();
    } else {
      resumeMusicWhenVisible = false;
      if (musicFadeFrame) window.cancelAnimationFrame(musicFadeFrame);
      musicFadeFrame = 0;
      backgroundMusic.pause();
      setMusicLevel(0);
    }
    updateAudioControls();
  });
  sfxToggle.addEventListener('click', () => {
    sfxOn = !sfxOn;
    try { localStorage.setItem(SOUND_KEY, sfxOn ? 'on' : 'off'); } catch { /* Optional preference. */ }
    updateAudioControls();
    if (sfxOn) playPickup();
  });

  backgroundMusic.volume = 1;
  updateAudioControls();
  buildBoard();
  renderAll();
  showAudioPermissionIfNeeded();
})();
