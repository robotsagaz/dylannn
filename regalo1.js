document.addEventListener('DOMContentLoaded', () => {
    /* ================================
       VIDEOS ORBITALES → MODO CINE
    ================================== */

    const orbitItems      = document.querySelectorAll('.orbit-item');
    const cineOverlay     = document.getElementById('cine');
    const cineVideo       = document.getElementById('cineVideo');
    const closeBtn        = document.querySelector('.close-cine');
    const bgMusic         = document.getElementById('bgMusic');
    const centerContainer = document.querySelector('.center-video-container');

    if (!cineOverlay || !cineVideo || !closeBtn) {
        console.warn('Faltan elementos del modal de cine en el HTML');
        return;
    }

    let musicStarted = false;

    const tryPlayMusic = () => {
        if (!bgMusic || musicStarted) return;
        bgMusic.volume = 0.7;

        const playPromise = bgMusic.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise
                .then(() => {
                    musicStarted = true;
                })
                .catch(() => {
                    // El navegador puede bloquear la reproducción automática;
                    // si pasa, simplemente lo ignoramos.
                });
        } else {
            musicStarted = true;
        }
    };

    const openCine = (videoSrc) => {
        if (!videoSrc) return;

        cineVideo.src = videoSrc;
        cineVideo.currentTime = 0;
        cineOverlay.style.display = 'flex';

        const playPromise = cineVideo.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.catch(() => {
                // Si falla, el usuario puede darle play manualmente.
            });
        }
    };

    const closeCine = () => {
        cineOverlay.style.display = 'none';
        cineVideo.pause();
        cineVideo.currentTime = 0;
        cineVideo.src = '';
    };

    // Click en los videos de la órbita
    orbitItems.forEach((item) => {
        item.addEventListener('click', () => {
            const videoSrc = item.dataset.video;
            tryPlayMusic();
            openCine(videoSrc);
        });
    });

    // Click en el video central
    if (centerContainer) {
        const centerVideoSrc =
            centerContainer.dataset.video ||
            (centerContainer.querySelector('video')
                ? centerContainer.querySelector('video').getAttribute('src')
                : null);

        const handleCenterOpen = () => {
            tryPlayMusic();
            openCine(centerVideoSrc);
        };

        centerContainer.addEventListener('click', handleCenterOpen);

        // Abrir también con Enter o Space cuando tiene foco
        centerContainer.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCenterOpen();
            }
        });
    }

    // Cerrar cine
    closeBtn.addEventListener('click', closeCine);

    cineOverlay.addEventListener('click', (e) => {
        if (e.target === cineOverlay) {
            closeCine();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeCine();
        }
    });

    // Primer click en cualquier parte intenta iniciar la música de fondo
    document.addEventListener(
        'click',
        () => {
            tryPlayMusic();
        },
        { once: true }
    );
});
