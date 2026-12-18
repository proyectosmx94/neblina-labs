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


// ---------- Animaciones de la portada y de los productos (las mismas de cada producto) ----------
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Corre algo solo mientras el elemento está a la vista; se pausa al salir. */
function whileVisible(root, { start, stop }) {
    let running = false;
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !running) {
            running = true;
            start();
        } else if (!entry.isIntersecting && running) {
            running = false;
            stop();
        }
    }, { threshold: 0.25 }).observe(root);
}

/** Repite una secuencia de pasos [ms, función] mientras se ve; al salir se corta y vuelve a empezar. */
function loopWhileVisible(root, { reset, steps, duration }) {
    let timers = [];
    const cycle = () => {
        reset();
        timers = steps.map(([ms, step]) => setTimeout(step, ms));
        timers.push(setTimeout(cycle, duration));
    };
    whileVisible(root, {
        start: cycle,
        stop: () => {
            timers.forEach(clearTimeout);
            timers = [];
        },
    });
}

/** Tarjeta de El Sellito: llena los primeros `count` sellos y actualiza el contador y lo que falta. */
function fillCard(card, count) {
    const slots = [...card.querySelectorAll('[data-slot]')];
    slots.forEach((slot, index) => slot.classList.toggle('is-filled', index < count));
    card.querySelector('[data-progress]').textContent = String(count);
    const missing = slots.length - count;
    card.querySelector('[data-remaining]').textContent = missing <= 0
        ? '¡Tarjeta completa!'
        : missing === 1 ? 'Te falta 1 sello' : `Te faltan ${missing} sellos`;
}

/** Botón que se hunde un instante, como al tocarlo. */
function press(button) {
    button.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(0.95)', offset: 0.25 }, { transform: 'scale(1)' }],
        { duration: 470, easing: 'ease-out' },
    );
}

const FLIGHT_ARRIVES = 1030;

/**
 * Lleva el volador del centro de `from` al de `to` en arco: el eje X con ease-in-out y el Y con
 * "back-in" (como en las landings). Aparece en 180 ms, vuela 850 ms y se desvanece al llegar.
 */
function fly(stage, flyer, from, to) {
    const stageBox = stage.getBoundingClientRect();
    const point = (element) => {
        const box = element.getBoundingClientRect();
        return {
            x: box.left - stageBox.left + box.width / 2 - flyer.offsetWidth / 2,
            y: box.top - stageBox.top + box.height / 2 - flyer.offsetHeight / 2,
        };
    };
    const a = point(from);
    const b = point(to);
    const total = FLIGHT_ARRIVES + 200;
    const appear = 180 / total;
    const arrive = FLIGHT_ARRIVES / total;

    flyer.animate([
        { transform: `translateX(${a.x}px)`, opacity: 0, offset: 0 },
        { transform: `translateX(${a.x}px)`, opacity: 1, offset: appear, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
        { transform: `translateX(${b.x}px)`, opacity: 1, offset: arrive },
        { transform: `translateX(${b.x}px)`, opacity: 0, offset: 1 },
    ], { duration: total });

    flyer.firstElementChild.animate([
        { transform: `translateY(${a.y}px) scale(0.6)`, offset: 0 },
        { transform: `translateY(${a.y}px) scale(1)`, offset: appear, easing: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)' },
        { transform: `translateY(${b.y}px) scale(1)`, offset: arrive },
        { transform: `translateY(${b.y}px) scale(1.3)`, offset: 1 },
    ], { duration: total });
}

// Las pantallas de los celulares de la portada miden 270 px de ancho; se escalan al ancho real.
document.querySelectorAll('[data-phone-fit]').forEach((screenBox) => {
    const canvas = screenBox.querySelector('.phone-canvas');
    new ResizeObserver(([entry]) => {
        canvas.style.setProperty('--phone-scale', entry.contentRect.width / 270);
    }).observe(screenBox);
});

// Portada: los platillos entran uno a uno y las categorías cambian solas; en la tarjeta caen
// cinco sellos y llega el aviso. Arranca cuando los celulares terminan de entrar (y la neblina se va).
const heroPhones = document.querySelector('[data-hero-phones]');
if (heroPhones && !reduceMotion) {
    const menu = heroPhones.querySelector('[data-hero-menu]');
    const tabs = [...menu.querySelectorAll('[data-hero-tab]')];
    const panels = [...menu.querySelectorAll('[data-hero-panel]')];
    const card = heroPhones.querySelector('[data-hero-card]');
    const toast = heroPhones.querySelector('[data-hero-toast]');
    const dishesOf = (panel) => [...panel.querySelectorAll('.hero-dish')];

    const showTab = (index) => {
        tabs.forEach((tab, i) => tab.toggleAttribute('data-active', i === index));
        panels.forEach((panel, i) => { panel.hidden = i !== index; });
        const dishes = dishesOf(panels[index]);
        dishes.forEach((dish) => {
            dish.style.setProperty('--stagger', '70ms');
            dish.setAttribute('data-wait', '');
        });
        void panels[index].offsetHeight; // parte del estado oculto para que se anime
        dishes.forEach((dish) => dish.removeAttribute('data-wait'));
    };

    heroPhones.setAttribute('data-armed', '');
    dishesOf(panels[0]).forEach((dish) => dish.setAttribute('data-wait', ''));
    fillCard(card, 0);
    toast.setAttribute('data-wait', '');

    setTimeout(() => {
        heroPhones.setAttribute('data-live', '');
        dishesOf(panels[0]).forEach((dish) => dish.removeAttribute('data-wait'));
        for (let stamp = 1; stamp <= 5; stamp++) {
            setTimeout(() => fillCard(card, stamp), stamp * 280);
        }
        setTimeout(() => toast.removeAttribute('data-wait'), 1700);

        let current = 0;
        let timer = null;
        whileVisible(menu, {
            start: () => {
                timer = setInterval(() => {
                    current = (current + 1) % tabs.length;
                    showTab(current);
                }, 3200);
            },
            stop: () => clearInterval(timer),
        });
    }, 1000 + (fog ? 1000 : 0));
}

// El Menú QR: cambias un precio en tu panel y viaja al menú de tus mesas.
const priceScene = document.querySelector('[data-scene="price"]');
if (priceScene) {
    const input = priceScene.querySelector('[data-scene-input]');
    const button = priceScene.querySelector('[data-scene-button]');
    const flyer = priceScene.querySelector('[data-scene-flyer]');
    const target = priceScene.querySelector('[data-scene-target]');
    const row = priceScene.querySelector('[data-scene-row]');
    const toast = priceScene.querySelector('[data-scene-toast]');
    const before = '89';
    const after = '98';

    if (reduceMotion) {
        target.textContent = `$${after}`;
        toast.setAttribute('data-on', '');
    } else {
        loopWhileVisible(priceScene, {
            reset: () => {
                input.textContent = before;
                target.textContent = `$${before}`;
                row.classList.remove('scene-flash');
                toast.removeAttribute('data-on');
            },
            steps: [
                [500, () => { input.textContent = before.slice(0, -1); }],
                [700, () => { input.textContent = ''; }],
                [1000, () => { input.textContent = after.slice(0, 1); }],
                [1200, () => { input.textContent = after; }],
                [1700, () => press(button)],
                [1800, () => fly(priceScene, flyer, button, target)],
                [1800 + FLIGHT_ARRIVES, () => {
                    target.textContent = `$${after}`;
                    row.classList.add('scene-flash');
                }],
                [1950 + FLIGHT_ARRIVES, () => toast.setAttribute('data-on', '')],
            ],
            duration: 6600,
        });
    }
}

// El Sellito: un toque en la caja y el sello llega a la tarjeta del cliente.
const stampScene = document.querySelector('[data-scene="stamp"]');
if (stampScene) {
    const button = stampScene.querySelector('[data-scene-button]');
    const flyer = stampScene.querySelector('[data-scene-flyer]');
    const card = stampScene.querySelector('[data-scene-card]');
    const target = card.querySelector('[data-fly-target]');
    const count = stampScene.querySelector('[data-scene-count]');
    const toast = stampScene.querySelector('[data-scene-toast]');

    if (reduceMotion) {
        toast.setAttribute('data-on', '');
    } else {
        loopWhileVisible(stampScene, {
            reset: () => {
                fillCard(card, 7);
                count.textContent = '7';
                toast.removeAttribute('data-on');
            },
            steps: [
                [400, () => press(button)],
                [500, () => fly(stampScene, flyer, button, target)],
                [500 + FLIGHT_ARRIVES, () => {
                    fillCard(card, 8);
                    count.textContent = '8';
                }],
                [620 + FLIGHT_ARRIVES, () => toast.setAttribute('data-on', '')],
            ],
            duration: 5200,
        });
    }
}
