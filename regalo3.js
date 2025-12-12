document.addEventListener('DOMContentLoaded', () => {
    const letterTextEl    = document.getElementById('letterText');
    const playLetterBtn   = document.getElementById('playLetterBtn');
    const tabs            = document.querySelectorAll('.tab-btn');
    const panels          = document.querySelectorAll('.panel');
    const bigHeartBtn     = document.getElementById('bigHeart');
    const heartContainer  = document.getElementById('heartContainer');
    const bgMusicFinal    = document.getElementById('bgMusicFinal');

    // =========================
    //  Música de fondo (opcional)
    // =========================
    function tryPlayMusic() {
        if (!bgMusicFinal) return;
        if (bgMusicFinal.dataset.started === '1') return;

        bgMusicFinal.volume = 0.7;
        const p = bgMusicFinal.play();
        if (p && typeof p.then === 'function') {
            p.then(() => {
                bgMusicFinal.dataset.started = '1';
            }).catch(() => {});
        } else {
            bgMusicFinal.dataset.started = '1';
        }
    }

    document.addEventListener('click', tryPlayMusic, { once: true });
    document.addEventListener('keydown', tryPlayMusic, { once: true });

    // =========================
    //  Efecto máquina de escribir
    // =========================
    let typing = false;
    let typingIndex = 0;
    let typingTimer = null;

    const fullText = letterTextEl.dataset.fullText || '';

    function resetTyping() {
        typing = false;
        typingIndex = 0;
        clearInterval(typingTimer);
        letterTextEl.textContent = '';
    }

    function startTyping() {
        if (!fullText) return;
        resetTyping();
        typing = true;

        typingTimer = setInterval(() => {
            if (typingIndex >= fullText.length) {
                clearInterval(typingTimer);
                typing = false;
                return;
            }
            letterTextEl.textContent += fullText.charAt(typingIndex);
            typingIndex++;
        }, 35); // velocidad
    }

    // Reproducir carta al cargar (suave) y con botón
    setTimeout(startTyping, 600);
    playLetterBtn.addEventListener('click', () => {
        startTyping();
    });

    // =========================
    //  Tabs de secciones
    // =========================
    tabs.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.panel;

            tabs.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            panels.forEach(p => {
                if (p.id === target) {
                    p.classList.add('active');
                } else {
                    p.classList.remove('active');
                }
            });
        });
    });

    // =========================
    //  Corazón gigante -> llueven corazones
    // =========================
    function spawnHearts() {
        if (!heartContainer) return;

        const count = 22; // cuántos corazones por click
        const containerRect = heartContainer.getBoundingClientRect();

        for (let i = 0; i < count; i++) {
            const span = document.createElement('span');
            span.className = 'floating-heart';

            // emojis variados
            const emojis = ['❤', '💖', '💗', '💘', '💕'];
            span.textContent = emojis[Math.floor(Math.random() * emojis.length)];

            const startX = (containerRect.width / 2) + (Math.random() * 120 - 60);
            const startY = containerRect.height - 10 + Math.random() * 10;

            span.style.left = `${startX}px`;
            span.style.top  = `${startY}px`;

            // tamaño random
            const size = 14 + Math.random() * 10;
            span.style.fontSize = `${size}px`;

            heartContainer.appendChild(span);

            span.addEventListener('animationend', () => {
                heartContainer.removeChild(span);
            });
        }
    }

    bigHeartBtn.addEventListener('click', () => {
        spawnHearts();
    });
});
