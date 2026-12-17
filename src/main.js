// Menú superior: oscuro sobre la portada, claro cuando el contenido claro pasa por debajo.
const nav = document.querySelector('[data-nav]');
const hero = document.querySelector('[data-hero]');

if (nav && hero) {
    new IntersectionObserver(([entry]) => {
        nav.toggleAttribute('data-light', !entry.isIntersecting);
    }, { rootMargin: '-72px 0px 0px 0px' }).observe(hero);
}

// Las secciones aparecen una vez, al entrar a la vista.
const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (entry.isIntersecting) {
            entry.target.setAttribute('data-shown', '');
            revealObserver.unobserve(entry.target);
        }
    }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

document.querySelectorAll('[data-reveal]').forEach((el) => revealObserver.observe(el));

document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
});

// Celulares de la portada: se inclinan un poco hacia el mouse, con suavizado tipo resorte
// (decorativo; solo con mouse y si el visitante no pidió menos movimiento).
const stage = document.querySelector('[data-tilt-stage]');
const canTilt = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (stage && canTilt) {
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = null;

    const step = () => {
        current.x += (target.x - current.x) * 0.08;
        current.y += (target.y - current.y) * 0.08;
        stage.style.setProperty('--rx', `${current.y.toFixed(2)}deg`);
        stage.style.setProperty('--ry', `${current.x.toFixed(2)}deg`);
        const settled = Math.abs(target.x - current.x) < 0.01 && Math.abs(target.y - current.y) < 0.01;
        frame = settled ? null : requestAnimationFrame(step);
    };
    const kick = () => { frame ??= requestAnimationFrame(step); };

    window.addEventListener('pointermove', (event) => {
        const rect = stage.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) / window.innerWidth;
        const dy = (event.clientY - (rect.top + rect.height / 2)) / window.innerHeight;
        target.x = Math.max(-1, Math.min(1, dx)) * 8;
        target.y = Math.max(-1, Math.min(1, dy)) * -6;
        kick();
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => {
        target.x = 0;
        target.y = 0;
        kick();
    });
}

// Neblina: al terminar de disiparse, se quita del documento.
const fog = document.querySelector('[data-fog-layer]');
if (fog) {
    setTimeout(() => {
        fog.remove();
        document.documentElement.removeAttribute('data-fog');
    }, 2700);
}

// ---------- Demos de los productos ----------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Corre un ciclo solo mientras el demo está a la vista; se pausa al salir. */
function whileVisible(root, { start, stop }) {
    let running = false;
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !running) {
            running = true;
            root.setAttribute('data-live', '');
            start();
        } else if (!entry.isIntersecting && running) {
            running = false;
            stop();
        }
    }, { threshold: 0.25 }).observe(root);
}

// El Menú QR: la categoría cambia sola y sus platillos entran uno a uno.
const menuDemo = document.querySelector('[data-demo="menu"]');
if (menuDemo) {
    const tabs = [...menuDemo.querySelectorAll('[data-demo-tab]')];
    const panels = [...menuDemo.querySelectorAll('[data-demo-panel]')];
    let current = 0;
    let timer = null;

    const show = (index) => {
        tabs.forEach((tab, i) => tab.toggleAttribute('data-active', i === index));
        // La fila de categorías se recorre sola para que la activa quede a la vista
        const row = tabs[index].parentElement;
        row.scrollTo({ left: Math.max(0, tabs[index].offsetLeft - row.offsetLeft - 16), behavior: reduceMotion ? 'auto' : 'smooth' });
        panels.forEach((panel, i) => {
            panel.hidden = i !== index;
            [...panel.children].forEach((dish, d) => {
                dish.style.setProperty('--i', d);
                dish.removeAttribute('data-in');
            });
        });
        // Forzar el cálculo del estado oculto para que la entrada se anime desde ahí
        void panels[index].offsetHeight;
        [...panels[index].children].forEach((dish) => dish.setAttribute('data-in', ''));
        current = index;
    };

    show(0);
    if (reduceMotion) {
        menuDemo.setAttribute('data-live', '');
    } else {
        whileVisible(menuDemo, {
            start: () => {
                show(current);
                timer = setInterval(() => show((current + 1) % panels.length), 2800);
            },
            stop: () => clearInterval(timer),
        });
    }
}

// El Sellito: la tarjeta suma sellos de 5 a 8, avisa, y al llenarse muestra la recompensa.
const sellitoDemo = document.querySelector('[data-demo="sellito"]');
if (sellitoDemo) {
    const stamps = [...sellitoDemo.querySelectorAll('[data-demo-stamp]')];
    const gift = sellitoDemo.querySelector('[data-demo-gift]');
    const toast = sellitoDemo.querySelector('[data-demo-toast]');
    const toastText = sellitoDemo.querySelector('[data-demo-toast-text]');
    const count = sellitoDemo.querySelector('[data-demo-count]');
    const total = stamps.length + 1;
    let filled = 5;
    let timers = [];

    const render = () => {
        stamps.forEach((stamp, i) => stamp.toggleAttribute('data-on', i < filled));
        gift.toggleAttribute('data-on', filled >= total);
        count.textContent = `${Math.min(filled, total)} / ${total}`;
    };

    const say = (text) => {
        toastText.textContent = text;
        toast.setAttribute('data-on', '');
        timers.push(setTimeout(() => toast.removeAttribute('data-on'), 1500));
    };

    const tick = () => {
        if (filled >= total) {
            filled = 4; // vuelve a empezar: el siguiente sello deja la tarjeta en 5
            render();
            timers.push(setTimeout(tick, 900));
            return;
        }
        filled += 1;
        render();
        const left = total - filled;
        say(left === 0 ? '¡Recompensa lista! 🎁' : `+1 sello · Te faltan ${left}`);
        timers.push(setTimeout(tick, left === 0 ? 3200 : 2100));
    };

    render();
    if (reduceMotion) {
        sellitoDemo.setAttribute('data-live', '');
    } else {
        whileVisible(sellitoDemo, {
            start: () => timers.push(setTimeout(tick, 900)),
            stop: () => {
                timers.forEach(clearTimeout);
                timers = [];
                toast.removeAttribute('data-on');
            },
        });
    }
}

// ---------- Celulares de la portada: cada uno repite el recorrido de su producto ----------
document.querySelectorAll('[data-phone-story]').forEach((screenBox, storyIndex) => {
    const canvas = screenBox.querySelector('.phone-canvas');
    const screens = [...canvas.querySelectorAll('[data-screen]')];

    // Las pantallas miden 270 px de ancho; se escalan al ancho real del celular.
    new ResizeObserver(([entry]) => {
        canvas.style.setProperty('--phone-scale', entry.contentRect.width / 270);
    }).observe(screenBox);

    let current = 0;
    let timer = null;

    const show = (index) => {
        screens.forEach((screen, i) => {
            screen.classList.toggle('is-active', i === index);
            screen.classList.remove('is-entering');
        });
        void screens[index].offsetWidth; // reinicia la animación de entrada
        screens[index].classList.add('is-entering');
        current = index;
    };

    if (reduceMotion) {
        // Sin movimiento: se queda en la última pantalla, la más completa.
        show(screens.length - 1);
        return;
    }

    const next = () => {
        show((current + 1) % screens.length);
        timer = setTimeout(next, Number(screens[current].dataset.hold) || 4000);
    };

    show(0);

    // Solo corre mientras la portada se ve; el segundo celular arranca un poco después.
    let running = false;
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !running) {
            running = true;
            const firstHold = (Number(screens[current].dataset.hold) || 4000) + (fog ? 1000 : 0) + storyIndex * 900;
            timer = setTimeout(next, firstHold);
        } else if (!entry.isIntersecting && running) {
            running = false;
            clearTimeout(timer);
        }
    }).observe(screenBox);
});
