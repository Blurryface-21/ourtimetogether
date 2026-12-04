// Inicio: 9 nov 2026, 14:00, hora de Ciudad de México.
const START = new Date('2026-11-09T14:00:00-06:00');
const ZONE = 'America/Mexico_City';

const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
});

function parts(d) {
    return Object.fromEntries(
        fmt.formatToParts(d)
            .filter(x => x.type !== 'literal')
            .map(x => [x.type, +x.value])
    );
}

function difference(aDate, bDate) {
    const a = parts(aDate);
    const b = parts(bDate);

    let y = b.year - a.year;
    let m = b.month - a.month;
    let d = b.day - a.day;
    let h = b.hour - a.hour;
    let mi = b.minute - a.minute;
    let s = b.second - a.second;

    if (s < 0) {
        s += 60;
        mi--;
    }
    if (mi < 0) {
        mi += 60;
        h--;
    }
    if (h < 0) {
        h += 24;
        d--;
    }
    if (d < 0) {
        d += new Date(Date.UTC(b.year, b.month - 1, 0)).getUTCDate();
        m--;
    }
    if (m < 0) {
        m += 12;
        y--;
    }

    return {
        years: y,
        months: m,
        days: d,
        hours: h,
        minutes: mi,
        seconds: s
    };
}

function update() {
    const now = new Date();

    if (now < START) {
        document.querySelector('.live').textContent = 'LA CUENTA REGRESIVA COMIENZA PRONTO';
        return;
    }

    const values = difference(START, now);

    for (const [k, v] of Object.entries(values)) {
        const element = document.getElementById(k);
        if (!element) continue;

        element.textContent = ['hours', 'minutes', 'seconds'].includes(k)
            ? String(v).padStart(2, '0')
            : v;
    }
}

// Inicialización del contador
update();
setInterval(update, 1000);

// Animación de estrellas de fondo y estrellas fugaces (Canvas)
const canvas = document.getElementById('stars');
const ctx = canvas.getContext('2d');
let stars = [];
let shootingStars = [];
let frame = 0;
let lastShootingStarSpawn = 0;

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const starCount = Math.min(130, Math.floor((window.innerWidth * window.innerHeight) / 9000));
    stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.25 + 0.2,
        a: Math.random() * 0.55 + 0.15,
        p: Math.random() * Math.PI * 2
    }));
}

function spawnShootingStar() {
    // Ángulo diagonal con variación natural (aprox 35° a 50°)
    const angle = (Math.PI / 180) * (35 + Math.random() * 15);
    const speed = 7 + Math.random() * 7;
    const length = 90 + Math.random() * 100;

    // Se originan en la zona superior o borde superior-izquierdo
    const startFromTop = Math.random() > 0.35;
    const x = startFromTop
        ? Math.random() * (window.innerWidth * 0.9)
        : -20;
    const y = startFromTop
        ? -20
        : Math.random() * (window.innerHeight * 0.45);

    shootingStars.push({
        x,
        y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        length,
        life: 0,
        maxLife: 60 + Math.random() * 35, // Duración en frames
        size: 1 + Math.random() * 1.2,
        hue: Math.random() > 0.4 ? '233, 184, 200' : '255, 255, 255' // Tonalidad rosa/cósmica o blanca
    });
}

function draw() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    frame += 0.012;

    // 1. Dibujar estrellas titilantes de fondo
    for (const s of stars) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 220, 245, ${s.a * (0.72 + Math.sin(frame + s.p) * 0.28)})`;
        ctx.fill();
    }

    // 2. Generar estrellas fugaces periódicamente (lluvia con intervalos orgánicos)
    const now = performance.now();
    if (now - lastShootingStarSpawn > 1400 + Math.random() * 2200) {
        // En ocasiones caen de 1 a 2 estrellas en ráfaga
        spawnShootingStar();
        if (Math.random() > 0.65) {
            setTimeout(spawnShootingStar, 250 + Math.random() * 400);
        }
        lastShootingStarSpawn = now;
    }

    // 3. Dibujar y actualizar estrellas fugaces
    for (let i = shootingStars.length - 1; i >= 0; i--) {
        const star = shootingStars[i];

        star.x += star.dx;
        star.y += star.dy;
        star.life++;

        // Curva suave de opacidad (fade-in y fade-out)
        const progress = star.life / star.maxLife;
        let opacity = 0;
        if (progress < 0.2) {
            opacity = progress / 0.2;
        } else {
            opacity = 1 - (progress - 0.2) / 0.8;
        }
        opacity = Math.max(0, Math.min(1, opacity));

        const tailX = star.x - (star.dx / Math.hypot(star.dx, star.dy)) * star.length;
        const tailY = star.y - (star.dy / Math.hypot(star.dx, star.dy)) * star.length;

        // Estela con gradiente luminoso
        const gradient = ctx.createLinearGradient(star.x, star.y, tailX, tailY);
        gradient.addColorStop(0, `rgba(${star.hue}, ${opacity * 0.95})`);
        gradient.addColorStop(0.25, `rgba(${star.hue}, ${opacity * 0.5})`);
        gradient.addColorStop(1, `rgba(${star.hue}, 0)`);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(tailX, tailY);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = star.size;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Destello en la cabeza de la estrella fugaz
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 1.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.shadowColor = `rgba(${star.hue}, 0.8)`;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();

        // Eliminar si superó su tiempo de vida o salió de la pantalla
        if (
            star.life >= star.maxLife ||
            star.x - star.length > window.innerWidth ||
            star.y - star.length > window.innerHeight
        ) {
            shootingStars.splice(i, 1);
        }
    }

    requestAnimationFrame(draw);
}

resize();
window.addEventListener('resize', resize);
draw();

// ==========================================================================
// Álbum Cronológico de Recuerdos (Diario Visual)
// ==========================================================================

/**
 * Arreglos con las colecciones de recuerdos:
 * - memoriesInPerson: recuerdos que vivimos en persona (citas, salidas, viajes, etc.)
 * - memoriesOnline: recuerdos a distancia (videollamadas, juegos, películas juntos, etc.)
 * 
 * Cada elemento puede tener:
 *   media: lista de elementos multimedia [
 *     { type: 'image', src: 'assets/recuerdos/foto.jpg' },
 *     { type: 'video', src: 'assets/recuerdos/video.mp4', poster: 'assets/recuerdos/thumb.jpg' }
 *   ]
 *   O para compatibilidad directa:
 *   images: [ "foto1.jpg", "foto2.jpg" ]
 *   videos: [ "video1.mp4" ] o video: "video1.mp4"
 *   date: texto con la fecha (ej. '9 de noviembre de 2026')
 *   title: título breve del momento
 *   description: detalle u observación romántica opcional
 */
const memoriesInPerson = [
    {
        images: [
            "assets/recuerdos/1stdate/1stdate_1.jpeg",
            "assets/recuerdos/1stdate/1stdate_2.jpg",
            "assets/recuerdos/1stdate/1stdate_3.jpg",
            "assets/recuerdos/1stdate/1stdate_4.jpg"
        ],
        date: "9 de noviembre de 2026",
        title: "Nuestro primer día",
        description: "El comienzo de algo muy bonito."
    },
    {
        images: [
            "assets/recuerdos/2nddate/2nddate_1.jpg",
            "assets/recuerdos/2nddate/2nddate_2.jpg",
            "assets/recuerdos/2nddate/2nddate_3.jpg",
            "assets/recuerdos/2nddate/2nddate_4.jpg",
            "assets/recuerdos/2nddate/2nddate_v1.mp4"
        ],
        date: "23 de noviembre de 2026",
        title: "Algo improvisado",
        description: "Ninguno de los dos se esperaba lo que iba a pasar ese día."
    },
    {
        images: [
            "assets/recuerdos/3rddate/3rddate_1.jpg",
            "assets/recuerdos/3rddate/3rddate_2.jpg"
        ],
        date: "30 de noviembre de 2026",
        title: "Escapadita",
        description: "Según iban a regañar al Yael y nadota"
    }
];

const memoriesOnline = [
    // Agrega tus recuerdos en línea aquí (videollamadas, juegos juntos, etc.):
    /*
    {
        title: "Noche de jueguitos y risas",
        date: "14 de noviembre de 2026",
        description: "Horas jugando y platicando como si estuviéramos al lado.",
        media: [
            // { type: 'video', src: 'assets/recuerdos/llamada.mp4' },
            // { type: 'image', src: 'assets/recuerdos/screenshot.png' }
        ]
    }
    */
    {
        title: "¿Enamorado?",
        date: "26 de noviembre de 2026",
        description: "Totalmente",
        media: [
            { type: 'image', src: 'assets/recuerdos/discord/online1.jpg' }
        ]
    },
    {
        title: "Nadie va a mirar a Alita como Yael la mira",
        date: "26 de noviembre de 2026",
        description: "#gringe",
        media: [
            { type: 'image', src: 'assets/recuerdos/discord/online2.jpeg' }
        ]
    },
    {
        title: "WAAH",
        date: "26 de noviembre de 2026",
        description: "Ni el sol es capaz de deslumbrar a Yael así como Alita",
        media: [
            { type: 'video', src: 'assets/recuerdos/discord/online3.mp4' }
        ]
    },
    {
        title: "Te tengo presente en todas partes",
        date: "26 de noviembre de 2026",
        description: "Así como el cap con la foto de su amada",
        media: [
            { type: 'video', src: 'assets/recuerdos/discord/online4.mp4' }
        ]
    },
    {
        title: "Mei Mei",
        date: "27 de noviembre de 2026",
        description: "piu piu piu",
        media: [
            { type: 'image', src: 'assets/recuerdos/discord/online6.jpeg' }
        ]
    },
    {
        title: "Par de homosexuales",
        date: "27 de noviembre de 2026",
        description: "Humilladota que le da Ali al nub de Yael",
        media: [
            { type: 'video', src: 'assets/recuerdos/discord/online5.mp4' }
        ]
    },
];

// Función utilitaria para normalizar la lista de elementos (fotos y videos) de un recuerdo
function getMemoryMediaItems(memory) {
    const items = [];

    // Formato enriquecido: media: [{ type: 'image'|'video', src, poster }]
    if (Array.isArray(memory.media)) {
        memory.media.forEach(m => {
            if (typeof m === 'string') {
                const isVid = /\.(mp4|webm|mov|ogg|m4v)$/i.test(m);
                items.push({ type: isVid ? 'video' : 'image', src: m });
            } else if (m && m.src) {
                const isVid = m.type === 'video' || /\.(mp4|webm|mov|ogg|m4v)$/i.test(m.src);
                items.push({
                    type: isVid ? 'video' : 'image',
                    src: m.src,
                    poster: m.poster || null
                });
            }
        });
    }

    // Compatibilidad con images: [...] o image: '...'
    if (Array.isArray(memory.images)) {
        memory.images.forEach(item => {
            if (typeof item === 'string' && item.trim() !== '') {
                const isVid = /\.(mp4|webm|mov|ogg|m4v)$/i.test(item);
                items.push({ type: isVid ? 'video' : 'image', src: item });
            }
        });
    } else if (typeof memory.image === 'string' && memory.image.trim() !== '') {
        const isVid = /\.(mp4|webm|mov|ogg|m4v)$/i.test(memory.image);
        items.push({ type: isVid ? 'video' : 'image', src: memory.image });
    }

    // Compatibilidad con videos: [...] o video: '...'
    if (Array.isArray(memory.videos)) {
        memory.videos.forEach(vid => {
            if (typeof vid === 'string' && vid.trim() !== '') {
                items.push({ type: 'video', src: vid });
            } else if (vid && vid.src) {
                items.push({ type: 'video', src: vid.src, poster: vid.poster || null });
            }
        });
    } else if (typeof memory.video === 'string' && memory.video.trim() !== '') {
        items.push({ type: 'video', src: memory.video });
    }

    return items;
}

// Lista plana para navegar de forma continua en el lightbox según la categoría activa
let lightboxGallery = [];
let activePhotoIndex = 0;

function renderMemoriesSection(containerId, memoriesList, emptyMessage) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!Array.isArray(memoriesList) || memoriesList.length === 0) {
        container.innerHTML = `
            <div class="memories-empty">
                <span class="memories-empty-icon">✧</span>
                <h3>${emptyMessage.title}</h3>
                <p>${emptyMessage.desc}</p>
            </div>
        `;
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'memories-grid';

    let currentMediaCounter = 0;

    memoriesList.forEach((memory) => {
        const mediaItems = getMemoryMediaItems(memory);
        if (mediaItems.length === 0) return;

        const blockStartMediaIndex = currentMediaCounter;
        currentMediaCounter += mediaItems.length;

        const item = document.createElement('article');
        item.className = 'memory-item';

        const card = document.createElement('div');
        card.className = 'memory-card';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `Ver recuerdo: ${memory.title || 'Recuerdo'}`);

        const media = document.createElement('div');
        media.className = 'memory-media';

        const firstItem = mediaItems[0];
        if (firstItem.type === 'video') {
            const vid = document.createElement('video');
            vid.src = firstItem.src;
            if (firstItem.poster) vid.poster = firstItem.poster;
            vid.muted = true;
            vid.preload = 'metadata';
            vid.playsInline = true;
            media.appendChild(vid);

            const playIcon = document.createElement('div');
            playIcon.className = 'memory-play-indicator';
            playIcon.innerHTML = '▶';
            playIcon.setAttribute('aria-hidden', 'true');
            media.appendChild(playIcon);
        } else {
            const img = document.createElement('img');
            img.src = firstItem.src;
            img.alt = memory.title || 'Recuerdo';
            img.loading = 'lazy';
            img.decoding = 'async';
            media.appendChild(img);
        }

        const overlay = document.createElement('div');
        overlay.className = 'memory-overlay';
        media.appendChild(overlay);

        // Badge indicador si tiene múltiples elementos o si contiene videos
        const videoCount = mediaItems.filter(m => m.type === 'video').length;
        const photoCount = mediaItems.filter(m => m.type === 'image').length;

        if (mediaItems.length > 1) {
            const badge = document.createElement('span');
            badge.className = 'memory-badge';
            const parts = [];
            if (photoCount > 0) parts.push(`${photoCount} ${photoCount === 1 ? 'foto' : 'fotos'}`);
            if (videoCount > 0) parts.push(`${videoCount} ${videoCount === 1 ? 'video' : 'videos'}`);
            badge.innerHTML = `✦ ${parts.join(' · ')}`;
            media.appendChild(badge);
        } else if (firstItem.type === 'video') {
            const badge = document.createElement('span');
            badge.className = 'memory-badge';
            badge.innerHTML = `▶ Video`;
            media.appendChild(badge);
        }

        const content = document.createElement('div');
        content.className = 'memory-content';

        if (memory.date) {
            const meta = document.createElement('div');
            meta.className = 'memory-meta';
            const date = document.createElement('time');
            date.className = 'memory-date';
            date.textContent = memory.date;
            meta.appendChild(date);
            content.appendChild(meta);
        }

        if (memory.title) {
            const title = document.createElement('h3');
            title.className = 'memory-title';
            title.textContent = memory.title;
            content.appendChild(title);
        }

        if (memory.description) {
            const desc = document.createElement('p');
            desc.className = 'memory-desc';
            desc.textContent = memory.description;
            content.appendChild(desc);
        }

        // Tiras en miniatura (thumbnails) si hay más de 1 elemento multimedia
        if (mediaItems.length > 1) {
            const thumbsContainer = document.createElement('div');
            thumbsContainer.className = 'memory-thumbs';

            mediaItems.forEach((mItem, mIdx) => {
                const thumb = document.createElement('button');
                thumb.type = 'button';
                thumb.className = `memory-thumb-btn ${mIdx === 0 ? 'is-active' : ''}`;
                thumb.setAttribute('aria-label', `Ver elemento ${mIdx + 1} de ${mediaItems.length}`);
                thumb.style.position = 'relative';

                if (mItem.type === 'video') {
                    if (mItem.poster) {
                        const thumbImg = document.createElement('img');
                        thumbImg.src = mItem.poster;
                        thumbImg.alt = `Miniatura video ${mIdx + 1}`;
                        thumb.appendChild(thumbImg);
                    } else {
                        const thumbVid = document.createElement('video');
                        thumbVid.src = mItem.src;
                        thumbVid.muted = true;
                        thumbVid.preload = 'metadata';
                        thumb.appendChild(thumbVid);
                    }
                    const vidBadge = document.createElement('span');
                    vidBadge.className = 'thumb-video-icon';
                    vidBadge.textContent = '▶';
                    thumb.appendChild(vidBadge);
                } else {
                    const thumbImg = document.createElement('img');
                    thumbImg.src = mItem.src;
                    thumbImg.alt = `Miniatura ${mIdx + 1}`;
                    thumbImg.loading = 'lazy';
                    thumb.appendChild(thumbImg);
                }

                thumb.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openLightboxForTab(memoriesList, blockStartMediaIndex + mIdx);
                });

                thumbsContainer.appendChild(thumb);
            });

            content.appendChild(thumbsContainer);
        }

        card.appendChild(media);
        card.appendChild(content);

        const openItem = () => openLightboxForTab(memoriesList, blockStartMediaIndex);
        card.addEventListener('click', openItem);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openItem();
            }
        });

        item.appendChild(card);
        grid.appendChild(item);
    });

    container.innerHTML = '';
    container.appendChild(grid);
}

function buildLightboxGallery(memoriesList) {
    const gallery = [];
    memoriesList.forEach((memory, memIndex) => {
        const items = getMemoryMediaItems(memory);
        items.forEach((item, itemIndex) => {
            gallery.push({
                ...item,
                title: memory.title,
                date: memory.date,
                description: memory.description,
                memoryIndex: memIndex,
                itemIndex: itemIndex,
                totalInBlock: items.length
            });
        });
    });
    return gallery;
}

function openLightboxForTab(memoriesList, itemIndex) {
    lightboxGallery = buildLightboxGallery(memoriesList);
    openLightbox(itemIndex);
}

function renderAllMemories() {
    renderMemoriesSection('memories-in-person', memoriesInPerson, {
        title: 'Nuestros momentos en persona',
        desc: 'Aquí guardaremos cada una de nuestras salidas, citas, viajes y recuerdos que vivimos juntitos cara a cara.'
    });

    renderMemoriesSection('memories-online', memoriesOnline, {
        title: 'Nuestros recuerdos en línea',
        desc: 'Aquí guardaremos nuestras videollamadas, partidas de juegos, llamadas nocturnas y momentos compartidos a la distancia.'
    });
}

// Inicialización de pestañas (Tabs) En persona / En línea
function initMemoryTabs() {
    const tabs = document.querySelectorAll('.memory-tab-btn');
    const panels = {
        'in-person': document.getElementById('memories-in-person'),
        'online': document.getElementById('memories-online')
    };

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            tabs.forEach(t => {
                t.classList.remove('is-active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('is-active');
            tab.setAttribute('aria-selected', 'true');

            Object.entries(panels).forEach(([key, panel]) => {
                if (!panel) return;
                if (key === target) {
                    panel.hidden = false;
                    panel.classList.add('is-active');
                } else {
                    panel.hidden = true;
                    panel.classList.remove('is-active');
                }
            });
        });
    });
}

// Funciones del Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxVideo = document.getElementById('lightbox-video');
const lightboxDate = document.getElementById('lightbox-date');
const lightboxTitle = document.getElementById('lightbox-title');
const lightboxDesc = document.getElementById('lightbox-desc');
const lightboxCounter = document.getElementById('lightbox-counter');
const lightboxCloseBtn = document.querySelector('.lightbox-close');
const lightboxPrevBtn = document.querySelector('.lightbox-prev');
const lightboxNextBtn = document.querySelector('.lightbox-next');
const lightboxBackdrop = document.querySelector('.lightbox-backdrop');

function updateLightboxContent(itemIndex) {
    if (!lightboxGallery[itemIndex]) return;
    const item = lightboxGallery[itemIndex];

    activePhotoIndex = itemIndex;

    // Pausar video si estaba reproduciéndose
    if (lightboxVideo) {
        lightboxVideo.pause();
        lightboxVideo.removeAttribute('src');
        lightboxVideo.load();
    }

    if (item.type === 'video') {
        if (lightboxImg) lightboxImg.style.display = 'none';
        if (lightboxVideo) {
            lightboxVideo.style.display = 'block';
            lightboxVideo.src = item.src;
            if (item.poster) lightboxVideo.poster = item.poster;
            lightboxVideo.load();
        }
    } else {
        if (lightboxVideo) lightboxVideo.style.display = 'none';
        if (lightboxImg) {
            lightboxImg.style.display = 'block';
            lightboxImg.src = item.src;
            lightboxImg.alt = item.title || 'Recuerdo ampliado';
        }
    }

    lightboxDate.textContent = item.date || '';
    lightboxTitle.textContent = item.title || '';
    lightboxDesc.textContent = item.description || '';
    lightboxDesc.style.display = item.description ? 'block' : 'none';

    if (lightboxGallery.length > 1) {
        const extraInfo = item.totalInBlock > 1 ? ` · Elemento ${item.itemIndex + 1} de ${item.totalInBlock}` : '';
        lightboxCounter.textContent = `${itemIndex + 1} de ${lightboxGallery.length}${extraInfo}`;
        lightboxCounter.style.display = 'inline-block';
        if (lightboxPrevBtn) lightboxPrevBtn.style.display = 'flex';
        if (lightboxNextBtn) lightboxNextBtn.style.display = 'flex';
    } else {
        lightboxCounter.style.display = 'none';
        if (lightboxPrevBtn) lightboxPrevBtn.style.display = 'none';
        if (lightboxNextBtn) lightboxNextBtn.style.display = 'none';
    }
}

function openLightbox(itemIndex) {
    if (!lightbox || !lightboxGallery[itemIndex]) return;
    updateLightboxContent(itemIndex);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closeLightbox() {
    if (!lightbox) return;
    if (lightboxVideo) {
        lightboxVideo.pause();
        lightboxVideo.removeAttribute('src');
    }
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

function showPrevMemory() {
    if (!lightboxGallery.length) return;
    const prevIndex = (activePhotoIndex - 1 + lightboxGallery.length) % lightboxGallery.length;
    updateLightboxContent(prevIndex);
}

function showNextMemory() {
    if (!lightboxGallery.length) return;
    const nextIndex = (activePhotoIndex + 1) % lightboxGallery.length;
    updateLightboxContent(nextIndex);
}

// Listeners del Lightbox
if (lightboxCloseBtn) lightboxCloseBtn.addEventListener('click', closeLightbox);
if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);
if (lightboxPrevBtn) lightboxPrevBtn.addEventListener('click', showPrevMemory);
if (lightboxNextBtn) lightboxNextBtn.addEventListener('click', showNextMemory);

window.addEventListener('keydown', (e) => {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
        closeLightbox();
    } else if (e.key === 'ArrowLeft') {
        showPrevMemory();
    } else if (e.key === 'ArrowRight') {
        showNextMemory();
    }
});

// Inicializar pestañas y renderizado de recuerdos
initMemoryTabs();
renderAllMemories();

// ==========================================================================
// Mini Reproductor Musical Interactivo con Lista de Pistas
// ==========================================================================

const playlist = [
    {
        title: "I'll Take Care of You",
        artist: "Tyler, The Creator",
        cover: "assets/donttaptheglass.jpg",
        src: "assets/09. I'll Take Care of You.mp3"
    },
    {
        title: "Lovebomb",
        artist: "The Neighbourhood",
        cover: "assets/ultrasound.jpg",
        src: "assets/08 - Lovebomb.mp3"
    }
];

let currentTrackIndex = 0;
const audio = document.getElementById("audioPlayer");
const musicToggle = document.getElementById("musicToggle");
const musicLabel = document.getElementById("musicLabel");

const audioPlayerCard = document.getElementById("audioPlayerCard");
const playerPeekTab = document.getElementById("playerPeekTab");
const playerCoverArt = document.getElementById("playerCoverArt");
const playerTrackName = document.getElementById("playerTrackName");
const playerArtistName = document.getElementById("playerArtistName");
const playerProgressBar = document.getElementById("playerProgressBar");
const playerCurrentTime = document.getElementById("playerCurrentTime");
const playerDuration = document.getElementById("playerDuration");
const playerVolumeSlider = document.getElementById("playerVolumeSlider");
const playerVolIcon = document.getElementById("playerVolIcon");
const playerPrevBtn = document.getElementById("playerPrevBtn");
const playerNextBtn = document.getElementById("playerNextBtn");

let isUserSeeking = false;
let autoDockTimer = null;

function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function loadTrack(index) {
    if (!audio || !playlist[index]) return;
    currentTrackIndex = index;
    const track = playlist[index];
    audio.src = track.src;

    if (playerTrackName) playerTrackName.textContent = track.title;
    if (playerArtistName) playerArtistName.textContent = track.artist;
    if (playerCoverArt) playerCoverArt.src = track.cover;

    if (playerProgressBar) playerProgressBar.value = 0;
    if (playerCurrentTime) playerCurrentTime.textContent = "0:00";
    if (playerDuration) playerDuration.textContent = "0:00";
}

function playTrack(index) {
    loadTrack(index);
    if (!audio) return;
    audio.play().then(() => {
        updateMusicButtonState();
    }).catch(err => {
        console.info("Interacción requerida para audio:", err);
    });
}

function playNextTrack() {
    const nextIndex = (currentTrackIndex + 1) % playlist.length;
    playTrack(nextIndex);
}

function playPrevTrack() {
    // Si ya lleva más de 3 segundos, reiniciar la misma canción; de lo contrario ir a la anterior
    if (audio && audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }
    const prevIndex = (currentTrackIndex - 1 + playlist.length) % playlist.length;
    playTrack(prevIndex);
}

function startAutoDockTimer() {
    clearTimeout(autoDockTimer);
    if (!audio || audio.paused) return;

    autoDockTimer = setTimeout(() => {
        if (!isUserSeeking && audioPlayerCard && audioPlayerCard.classList.contains("active")) {
            audioPlayerCard.classList.add("docked");
        }
    }, 5000);
}

function undockPlayer() {
    clearTimeout(autoDockTimer);
    if (audioPlayerCard) {
        audioPlayerCard.classList.remove("docked");
    }
    startAutoDockTimer();
}

function updateMusicPlayerUI() {
    if (!audio) return;

    const track = playlist[currentTrackIndex];
    if (playerTrackName && track) playerTrackName.textContent = track.title;
    if (playerArtistName && track) playerArtistName.textContent = track.artist;
    if (playerCoverArt && track && playerCoverArt.getAttribute("src") !== track.cover) {
        playerCoverArt.src = track.cover;
    }

    if (!isUserSeeking && playerProgressBar && playerCurrentTime && audio.duration) {
        const progress = (audio.currentTime / audio.duration) * 100;
        playerProgressBar.value = progress || 0;
        playerCurrentTime.textContent = formatTime(audio.currentTime);
        playerDuration.textContent = formatTime(audio.duration);
    } else if (playerDuration && audio.duration) {
        playerDuration.textContent = formatTime(audio.duration);
    }
}

function updateMusicButtonState() {
    if (!audio) return;

    if (!audio.paused) {
        if (musicToggle) {
            musicToggle.classList.add("playing");
            musicToggle.setAttribute("aria-pressed", "true");
        }
        if (musicLabel) {
            musicLabel.textContent = "Pausar música";
        }
        if (audioPlayerCard) {
            audioPlayerCard.classList.add("active");
            audioPlayerCard.setAttribute("aria-hidden", "false");
        }
        updateMusicPlayerUI();
        startAutoDockTimer();
    } else {
        clearTimeout(autoDockTimer);
        if (musicToggle) {
            musicToggle.classList.remove("playing");
            musicToggle.setAttribute("aria-pressed", "false");
        }
        if (musicLabel) {
            musicLabel.textContent = "Activar música";
        }
        if (audioPlayerCard) {
            audioPlayerCard.classList.remove("active", "docked");
            audioPlayerCard.setAttribute("aria-hidden", "true");
        }
    }
}

// Botón de activación / pausa general
if (musicToggle) {
    musicToggle.addEventListener("click", () => {
        if (!audio) return;

        if (!audio.src) {
            loadTrack(currentTrackIndex);
        }

        if (audio.paused) {
            audio.play().then(() => {
                updateMusicButtonState();
            }).catch(err => {
                console.info("Interacción requerida para audio:", err);
            });
        } else {
            audio.pause();
            updateMusicButtonState();
        }
    });
}

// Botones de canción anterior y siguiente
if (playerPrevBtn) {
    playerPrevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playPrevTrack();
    });
}

if (playerNextBtn) {
    playerNextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playNextTrack();
    });
}

// Interacción al hacer clic en la tarjeta o pestaña acoplada
if (audioPlayerCard) {
    audioPlayerCard.addEventListener("click", (e) => {
        if (audioPlayerCard.classList.contains("docked")) {
            e.stopPropagation();
            undockPlayer();
        }
    });

    audioPlayerCard.addEventListener("touchstart", () => {
        if (!audioPlayerCard.classList.contains("docked")) {
            startAutoDockTimer();
        }
    }, { passive: true });

    audioPlayerCard.addEventListener("mouseenter", () => {
        clearTimeout(autoDockTimer);
    });

    audioPlayerCard.addEventListener("mouseleave", () => {
        if (audioPlayerCard.classList.contains("active") && !audioPlayerCard.classList.contains("docked")) {
            startAutoDockTimer();
        }
    });
}

// Barra de progreso interactiva
if (playerProgressBar) {
    playerProgressBar.addEventListener("input", () => {
        isUserSeeking = true;
        if (audio && audio.duration) {
            const seekTime = (playerProgressBar.value / 100) * audio.duration;
            playerCurrentTime.textContent = formatTime(seekTime);
        }
    });

    playerProgressBar.addEventListener("change", () => {
        if (audio && audio.duration) {
            audio.currentTime = (playerProgressBar.value / 100) * audio.duration;
        }
        isUserSeeking = false;
    });
}

// Control de volumen
if (playerVolumeSlider) {
    playerVolumeSlider.addEventListener("input", (e) => {
        const vol = parseFloat(e.target.value);
        if (audio) audio.volume = vol;
        if (playerVolIcon) {
            if (vol === 0) playerVolIcon.textContent = "🔇";
            else if (vol < 0.5) playerVolIcon.textContent = "🔉";
            else playerVolIcon.textContent = "🔊";
        }
    });
}

if (playerVolIcon) {
    playerVolIcon.addEventListener("click", () => {
        if (!audio) return;
        if (audio.volume > 0) {
            audio.dataset.prevVolume = audio.volume;
            audio.volume = 0;
            if (playerVolumeSlider) playerVolumeSlider.value = 0;
            playerVolIcon.textContent = "🔇";
        } else {
            const restored = parseFloat(audio.dataset.prevVolume || 1);
            audio.volume = restored;
            if (playerVolumeSlider) playerVolumeSlider.value = restored;
            playerVolIcon.textContent = restored < 0.5 ? "🔉" : "🔊";
        }
    });
}

// Event listeners del reproductor
if (audio) {
    audio.addEventListener("timeupdate", updateMusicPlayerUI);
    audio.addEventListener("loadedmetadata", updateMusicPlayerUI);
    audio.addEventListener("play", updateMusicButtonState);
    audio.addEventListener("pause", updateMusicButtonState);

    // Reproducción continua: cuando termina una pista, pasa a la siguiente
    audio.addEventListener("ended", () => {
        playNextTrack();
    });

    // Cargar la primera pista por defecto
    loadTrack(0);
}



