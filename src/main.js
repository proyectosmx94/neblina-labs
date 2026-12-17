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
