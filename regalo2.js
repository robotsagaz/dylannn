document.addEventListener('DOMContentLoaded', () => {
    // =============================
    //  ELEMENTOS DEL DOM
    // =============================
    const gameArea      = document.getElementById('gameArea');
    const player        = document.getElementById('player');
    const overlay       = document.getElementById('overlay');
    const overlayTitle  = document.getElementById('overlayTitle');
    const overlayText   = document.getElementById('overlayText');
    const overlayButton = document.getElementById('overlayButton');
    const progressText  = document.getElementById('progressText');

    const riddlePanel    = document.getElementById('riddlePanel');
    const riddleInput    = document.getElementById('riddleInput');
    const riddleButton   = document.getElementById('riddleButton');
    const riddleFeedback = document.getElementById('riddleFeedback');
    const attemptsLeftEl = document.getElementById('attemptsLeft');
    const finalMessage   = document.getElementById('finalMessage');

    const bgMusic2      = document.getElementById('bgMusic2');

    // =============================
    //  CONFIGURACIÓN DEL JUEGO
    // =============================
    const heartsToWin = 15;
    const maxLives    = 3;

    // Spawns
    const heartIntervalMin = 700;   // ms
    const heartIntervalMax = 1100;  // ms
    const bombIntervalMin  = 1600;
    const bombIntervalMax  = 2600;

    // Caída
    const heartSpeedMin = 90;   // px/s
    const heartSpeedMax = 150;
    const bombSpeedMin  = 110;
    const bombSpeedMax  = 170;

    // Movimiento jugador
    const moveStep = 40; // px por pulsación
    let playerX    = 0;

    // =============================
    //  ESTADO DEL JUEGO
    // =============================
    let gameState = 'ready'; // 'ready' | 'playing' | 'over' | 'won' | 'finished'
    let lastTime  = 0;

    let hearts = [];
    let bombs  = [];

    let heartTimer = 0;
    let bombTimer  = 0;
    let nextHeartSpawn = 900;
    let nextBombSpawn  = 2000;

    let heartsCaught = 0;
    let lives        = maxLives;

    let animationId  = null;
    let musicStarted = false;

    // Adivinanza
    const maxRiddleAttempts = 5;
    let riddleAttempts = 0;

    // =============================
    //  FUNCIONES UTILITARIAS
    // =============================

    function randomRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function tryPlayMusic() {
        if (!bgMusic2 || musicStarted) return;

        bgMusic2.volume = 0.7;
        const playPromise = bgMusic2.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise
                .then(() => {
                    musicStarted = true;
                })
                .catch(() => {
                    // Autoplay bloqueado, normal.
                });
        } else {
            musicStarted = true;
        }
    }

    function normalizeText(str) {
        return str
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function updateHUD() {
        progressText.textContent = `${heartsCaught} / ${heartsToWin} | Vidas: ${lives}`;
    }

    function clampPlayer() {
        const areaRect   = gameArea.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();
        const minX = 4;
        const maxX = areaRect.width - playerRect.width - 4;
        if (playerX < minX) playerX = minX;
        if (playerX > maxX) playerX = maxX;
        player.style.left = playerX + 'px';
    }

    function centerPlayer() {
        const areaRect   = gameArea.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();
        playerX = (areaRect.width - playerRect.width) / 2;
        player.style.left = playerX + 'px';
    }

    function getBaseGround() {
        const styles = getComputedStyle(player);
        const bottom = styles.bottom;
        const num = parseFloat(bottom);
        return isNaN(num) ? 40 : num;
    }

    function createHeart() {
        const heart = document.createElement('div');
        heart.className = 'heart';
        gameArea.appendChild(heart);

        const areaRect   = gameArea.getBoundingClientRect();
        const heartRect  = heart.getBoundingClientRect();
        const maxX       = areaRect.width - heartRect.width - 4;
        const x          = randomRange(4, maxX);
        const y          = -30;

        heart.style.left = x + 'px';
        heart.style.top  = y + 'px';

        const speed = randomRange(heartSpeedMin, heartSpeedMax);

        hearts.push({ el: heart, x, y, speed });
    }

    function createBomb() {
        const bomb = document.createElement('div');
        bomb.className = 'bomb';
        gameArea.appendChild(bomb);

        const areaRect  = gameArea.getBoundingClientRect();
        const bombRect  = bomb.getBoundingClientRect();
        const maxX      = areaRect.width - bombRect.width - 4;
        const x         = randomRange(4, maxX);
        const y         = -30;

        bomb.style.left = x + 'px';
        bomb.style.top  = y + 'px';

        const speed = randomRange(bombSpeedMin, bombSpeedMax);

        bombs.push({ el: bomb, x, y, speed });
    }

    function clearObjects() {
        hearts.forEach(h => {
            if (h.el && h.el.parentNode === gameArea) {
                gameArea.removeChild(h.el);
            }
        });
        bombs.forEach(b => {
            if (b.el && b.el.parentNode === gameArea) {
                gameArea.removeChild(b.el);
            }
        });
        hearts = [];
        bombs  = [];
    }

    function rectsCollide(a, b) {
        return !(
            a.right  < b.left  ||
            a.left   > b.right ||
            a.bottom < b.top   ||
            a.top    > b.bottom
        );
    }

    function flashGameArea(color = 'rgba(255, 70, 120, 0.5)') {
        gameArea.style.boxShadow =
            `0 0 20px rgba(0,0,0,0.85), inset 0 0 60px ${color}`;
        setTimeout(() => {
            gameArea.style.boxShadow =
                '0 0 20px rgba(0,0,0,0.85), inset 0 0 16px rgba(0,0,0,0.4)';
        }, 150);
    }

    // =============================
    //  RESET Y ESTADOS
    // =============================

    let playerY   = 0;
    let playerVY  = 0;
    const gravity = 0.9;
    const jumpForce = 15;

    function resetGame() {
        gameState = 'ready';
        lastTime  = 0;

        heartsCaught = 0;
        lives        = maxLives;
        updateHUD();

        heartTimer = 0;
        bombTimer  = 0;
        nextHeartSpawn = randomRange(heartIntervalMin, heartIntervalMax);
        nextBombSpawn  = randomRange(bombIntervalMin, bombIntervalMax);

        clearObjects();

        // Jugador al centro y al suelo
        playerY  = 0;
        playerVY = 0;
        centerPlayer();
        const baseGround = getBaseGround();
        player.style.bottom = baseGround + 'px';

        overlay.classList.remove('hidden');
        overlayTitle.textContent = 'Toca para empezar';
        overlayText.innerHTML =
            'Mueve el regalo con las flechas del teclado.<br>' +
            'Atrapa <strong>15 corazones</strong> y evita q las bombas te den duro';
        overlayButton.textContent = 'Empezar';

        // Reset adivinanza
        riddlePanel.style.display  = 'none';
        finalMessage.style.display = 'none';
        riddleInput.value          = '';
        riddleFeedback.textContent = '';
        riddleAttempts             = 0;
        attemptsLeftEl.textContent = maxRiddleAttempts.toString();

        cancelAnimationFrame(animationId);
        animationId = null;
    }

    function startGame() {
        if (gameState === 'playing') return;
        gameState = 'playing';
        overlay.classList.add('hidden');
        lastTime = performance.now();
        requestNextFrame();
    }

    function gameOver() {
        gameState = 'over';
        overlay.classList.remove('hidden');
        overlayTitle.textContent = 'Retirarte Socio';
        overlayText.textContent =
            'Te quedaste sin vidas pipipipi';
        overlayButton.textContent = 'Reintentar';

        cancelAnimationFrame(animationId);
        animationId = null;
    }

    function winGame() {
        gameState = 'won';
        overlay.classList.remove('hidden');
        overlayTitle.textContent = 'Al finnnn';
        overlayText.textContent =
            'Ya atrapaste los corazones, toma la adivinanza para el premio final';
        overlayButton.textContent = 'Ver adivinanza';

        cancelAnimationFrame(animationId);
        animationId = null;
    }

    function openRiddle() {
        if (gameState !== 'won') return;

        overlay.classList.add('hidden');
        riddlePanel.style.display  = 'block';
        riddleFeedback.textContent = '';
        riddleAttempts             = 0;
        attemptsLeftEl.textContent = maxRiddleAttempts.toString();
        riddleInput.value          = '';
        riddleInput.focus();
    }

    function forceReplayAfterRiddle() {
        riddlePanel.style.display = 'none';
        resetGame();
        overlayTitle.textContent = 'Sin intentos';
        overlayText.textContent =
            'Te quedaste sin intentos en la adivinanza, pasate el nivel de nuevo';
        overlayButton.textContent = 'Reintentar nivel';
    }

    function showFinalMessage() {
        finalMessage.style.display = 'block';
        gameState = 'finished';
    }

    // =============================
    //  ANIMACIÓN / GAME LOOP
    // =============================

    function requestNextFrame() {
        animationId = requestAnimationFrame(gameLoop);
    }

    function gameLoop(timestamp) {
        if (gameState !== 'playing') return;

        const delta = timestamp - lastTime;
        lastTime = timestamp;
        const deltaSeconds = delta / 1000;

        const baseGround = getBaseGround();

        // Física salto
        playerVY -= gravity;
        playerY  += playerVY * deltaSeconds * 60; // ajustar a ~60fps

        if (playerY < 0) {
            playerY  = 0;
            playerVY = 0;
        }

        player.style.bottom = baseGround + playerY + 'px';

        // Spawn corazones
        heartTimer += delta;
        if (heartTimer >= nextHeartSpawn) {
            heartTimer = 0;
            nextHeartSpawn = randomRange(heartIntervalMin, heartIntervalMax);
            createHeart();
        }

        // Spawn bombas (empiezan un poco después para que no sea tan agresivo al inicio)
        bombTimer += delta;
        if (bombTimer >= nextBombSpawn && heartsCaught >= 3) {
            bombTimer = 0;
            nextBombSpawn = randomRange(bombIntervalMin, bombIntervalMax);
            createBomb();
        }

        const areaRect = gameArea.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();

        // Actualizar corazones
        for (let i = hearts.length - 1; i >= 0; i--) {
            const h = hearts[i];
            h.y += h.speed * deltaSeconds;
            h.el.style.top = h.y + 'px';

            const heartRect = h.el.getBoundingClientRect();

            // Colisión con jugador
            if (rectsCollide(playerRect, heartRect)) {
                heartsCaught++;
                updateHUD();
                flashGameArea('rgba(255, 143, 211, 0.5)');

                // Eliminar corazón
                gameArea.removeChild(h.el);
                hearts.splice(i, 1);

                if (heartsCaught >= heartsToWin) {
                    winGame();
                    return;
                }
                continue;
            }

            // Si sale por abajo, eliminar
            if (heartRect.top > areaRect.bottom + 30) {
                gameArea.removeChild(h.el);
                hearts.splice(i, 1);
            }
        }

        // Actualizar bombas
        for (let i = bombs.length - 1; i >= 0; i--) {
            const b = bombs[i];
            b.y += b.speed * deltaSeconds;
            b.el.style.top = b.y + 'px';

            const bombRect = b.el.getBoundingClientRect();

            // Colisión con jugador
            if (rectsCollide(playerRect, bombRect)) {
                lives--;
                updateHUD();
                flashGameArea('rgba(255, 70, 120, 0.7)');

                gameArea.removeChild(b.el);
                bombs.splice(i, 1);

                if (lives <= 0) {
                    gameOver();
                    return;
                }
                continue;
            }

            // Si sale por abajo, eliminar
            if (bombRect.top > areaRect.bottom + 30) {
                gameArea.removeChild(b.el);
                bombs.splice(i, 1);
            }
        }

        requestNextFrame();
    }

    // =============================
    //  CONTROLES JUGADOR
    // =============================

    function movePlayer(direction) {
        if (gameState !== 'playing') return;

        playerX += direction * moveStep;
        clampPlayer();
    }

    function jump() {
        if (gameState !== 'playing') return;

        if (playerY <= 3) {
            playerVY = jumpForce;
        }
    }

    // Click / tap en el área para mover izquierda/derecha
    gameArea.addEventListener('click', (e) => {
        if (gameState === 'ready') {
            tryPlayMusic();
            startGame();
            return;
        }

        if (gameState !== 'playing') return;

        const rect = gameArea.getBoundingClientRect();
        theX = e.clientX - rect.left;
        if (theX < rect.width / 2) {
            movePlayer(-1);
        } else {
            movePlayer(1);
        }
    });

    // Teclado
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault();
            if (gameState === 'ready') {
                tryPlayMusic();
                startGame();
            } else if (gameState === 'playing') {
                jump();
            }
        }

        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            e.preventDefault();
            movePlayer(-1);
        }

        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            e.preventDefault();
            movePlayer(1);
        }
    });

    // Botón overlay
    overlayButton.addEventListener('click', () => {
        if (gameState === 'ready' || gameState === 'over') {
            tryPlayMusic();
            resetGame();
            startGame();
        } else if (gameState === 'won') {
            openRiddle();
        }
    });

    // =============================
    //  LÓGICA ADIVINANZA (5 intentos)
    // =============================

    // Aceptar muchas formas diferentes de "corazón"
    function isCorrectAnswer(value) {
        if (!value) return false;

        // value ya está normalizado (sin tildes, minúsculas)
        const patterns = [
            'corezon',
            'mi corezon',
            'el corezon',
            'tu corezon',
            'corezoncito',
            'mi corazencito',
            'tu corazencito',
            'heert'
        ];

        return patterns.some(p => value.includes(p));
    }

    function checkRiddle() {
        if (gameState !== 'won' && gameState !== 'finished') return;

        const value = normalizeText(riddleInput.value);
        if (!value) {
            riddleFeedback.textContent = 'No lo dejes vacío oyeee';
            riddleFeedback.style.color = '#ffd4ff';
            return;
        }

        // ✅ ahora acepta "corazón", "corazon", "mi corazon", "corazoncito", etc.
        if (isCorrectAnswer(value)) {
            riddleFeedback.textContent = 'Yo sabía que sí podías';
            riddleFeedback.style.color = '#c8ffb3';
            showFinalMessage();
        } else {
            riddleAttempts++;
            const remaining = maxRiddleAttempts - riddleAttempts;

            if (remaining > 0) {
                riddleFeedback.textContent =
                    `Eso no era XD Pista: Es lo que se te acelera cuando ves a Valeria (${remaining} intento(s) restante(s))`;
                riddleFeedback.style.color = '#ffd1c1';
                attemptsLeftEl.textContent = remaining.toString();
            } else {
                riddleFeedback.textContent =
                    'Te quedaste sin intentos, tendras que empezar el nivel de nuevo';
                riddleFeedback.style.color = '#ff9e9e';
                attemptsLeftEl.textContent = '0';

                setTimeout(() => {
                    forceReplayAfterRiddle();
                }, 1500);
            }
        }
    }

    riddleButton.addEventListener('click', checkRiddle);

    riddleInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            checkRiddle();
        }
    });

    // =============================
    //  INICIO
    // =============================

    resetGame();
});
