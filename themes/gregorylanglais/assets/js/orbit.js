// Shared illumination responds to mouse, keyboard, and touch without moving links.
const orbit = document.querySelector('.orbit');
if (orbit) {
    const links = [...orbit.querySelectorAll('.orbital-icons a')];
    const trails = [...orbit.querySelectorAll('.orbit-connectors .orbit-trail')];
    const callout = orbit.querySelector('.orbit-callout');
    const focusLine = callout.querySelector('.orbit-focus-line');
    const caption = callout.querySelector('.orbit-caption');
    const captionTitle = caption.querySelector('h2');
    const captionDescription = caption.querySelector('p');
    let selected = null;
    let hovered = null;
    let focused = null;
    let pressed = null;
    const indexOf = target => {
        const index = links.indexOf(target instanceof Element ? target.closest('a') : null);
        return index >= 0 ? index : null;
    };

    function illuminate() {
        const source = pressed ?? hovered ?? focused;
        // Read all geometry before writing styles; no per-frame event loop.
        const bounds = orbit.getBoundingClientRect();
        const centers = links.map(link => {
            const rect = link.getBoundingClientRect();
            return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, size: Math.max(rect.width, rect.height) };
        });
        const captionBounds = selected === null ? null : caption.getBoundingClientRect();
        const origin = source === null ? null : centers[source];
        if (origin) {
            orbit.dataset.lit = String(source + 1);
            orbit.style.setProperty('--source-x', `${origin.x - bounds.x}px`);
            orbit.style.setProperty('--source-y', `${origin.y - bounds.y}px`);
        } else {
            delete orbit.dataset.lit;
        }
        const light = centers.map((center, index) => {
            if (!origin) return 0;
            if (index === source) return 1;
            const distance = Math.hypot(center.x - origin.x, center.y - origin.y);
            const radius = Math.max(bounds.width, bounds.height) * 0.6;
            return 0.02 + 0.16 * Math.exp(-distance * distance / (radius * radius));
        });
        links.forEach((link, index) => {
            const center = centers[index];
            const distance = origin ? Math.hypot(origin.x - center.x, origin.y - center.y) : 0;
            link.style.setProperty('--illumination', light[index].toFixed(4));
            link.style.setProperty('--approach', index === source ? '1' : '0');
            link.style.setProperty('--rim-x', `${distance ? (origin.x - center.x) / distance * 2 : 0}px`);
            link.style.setProperty('--rim-y', `${distance ? (origin.y - center.y) / distance * 2 : 0}px`);
        });
        trails.forEach((trail, index) => {
            const a = centers[index], b = centers[(index + 1) % links.length];
            const distance = Math.hypot(b.x - a.x, b.y - a.y);
            // Keep HUD connections aligned with stable link centers, including
            // when the formation flattens on a short landscape screen.
            const clearance = (a.size + b.size) / 2 + 24;
            trail.style.setProperty('--connector-x', `${(a.x + b.x) / 2 - bounds.x}px`);
            trail.style.setProperty('--connector-y', `${(a.y + b.y) / 2 - bounds.y}px`);
            trail.style.setProperty('--connector-angle', `${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI}deg`);
            trail.style.setProperty('--connector-length', `${Math.max(0, distance - clearance)}px`);
            trail.style.setProperty('--trail-light', (Math.max(light[index], light[(index + 1) % links.length]) * 0.35).toFixed(4));
        });
        if (captionBounds) positionFocusLine(bounds, captionBounds, centers[selected]);
    }

    function positionFocusLine(bounds, captionBounds, target) {
        const x = captionBounds.x + captionBounds.width / 2;
        const y = captionBounds.y + captionBounds.height / 2;
        const dx = target.x - x;
        const dy = target.y - y;
        const distance = Math.hypot(dx, dy);
        const ux = dx / distance;
        const uy = dy / distance;
        // Intersect the ray with the caption and icon boxes to keep both clear.
        const start = Math.min(captionBounds.width / 2 / Math.abs(ux), captionBounds.height / 2 / Math.abs(uy)) + 5;
        const end = distance - target.size / 2 / Math.max(Math.abs(ux), Math.abs(uy)) - 5;
        const length = end - start;
        focusLine.hidden = length < 6;
        focusLine.style.setProperty('--focus-line-x', `${x - bounds.x + ux * start}px`);
        focusLine.style.setProperty('--focus-line-y', `${y - bounds.y + uy * start}px`);
        focusLine.style.setProperty('--focus-line-length', `${Math.max(0, length)}px`);
        focusLine.style.setProperty('--focus-line-angle', `${Math.atan2(dy, dx)}rad`);
    }

    function selectIcon() {
        const slug = new URLSearchParams(window.location.search).get('focus');
        const index = slug ? links.findIndex(link => link.parentElement.id === `icon-${slug}`) : -1;
        links[selected]?.removeAttribute('aria-describedby');
        selected = index >= 0 ? index : null;
        callout.hidden = selected === null;
        if (selected !== null) {
            const link = links[selected];
            const { iconTitle, iconDescription } = link.parentElement.dataset;
            captionTitle.textContent = iconTitle;
            captionDescription.textContent = iconDescription;
            link.setAttribute('aria-describedby', captionDescription.id);
        }
        illuminate();
    }

    selectIcon();
    window.addEventListener('popstate', selectIcon);
    orbit.addEventListener('pointerover', event => {
        if (event.pointerType !== 'mouse') return;
        hovered = indexOf(event.target);
        illuminate();
    }, { passive: true });
    orbit.addEventListener('pointerout', event => {
        if (event.pointerType !== 'mouse') return;
        hovered = indexOf(event.relatedTarget);
        illuminate();
    }, { passive: true });
    orbit.addEventListener('focusin', event => {
        focused = event.target.matches(':focus-visible') ? indexOf(event.target) : null;
        illuminate();
    });
    orbit.addEventListener('focusout', event => {
        focused = event.relatedTarget instanceof Element && event.relatedTarget.matches(':focus-visible')
            ? indexOf(event.relatedTarget) : null;
        illuminate();
    });
    orbit.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse') return;
        pressed = indexOf(event.target);
        illuminate();
    }, { passive: true });
    const release = () => { pressed = null; illuminate(); };
    const clear = () => { hovered = focused = pressed = null; illuminate(); };
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    window.addEventListener('blur', clear);
    window.addEventListener('resize', illuminate, { passive: true });
    const layoutObserver = new ResizeObserver(illuminate);
    layoutObserver.observe(orbit);
    layoutObserver.observe(caption);
    window.addEventListener('pagehide', (event) => {
        clear();
        if (!event.persisted) layoutObserver.disconnect();
    });
    document.documentElement.addEventListener('pointerleave', () => {
        hovered = pressed = null;
        illuminate();
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clear();
    });
}

// Match icon press feedback on the HUD without relying on sticky touch :hover.
const hud = document.querySelector('.hud-identification');
if (hud) {
    const header = hud.closest('header');
    const clearHudPress = () => { delete header.dataset.hudPressed; };
    hud.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'mouse') header.dataset.hudPressed = '';
    }, { passive: true });
    window.addEventListener('pointerup', clearHudPress, { passive: true });
    window.addEventListener('pointercancel', clearHudPress, { passive: true });
    window.addEventListener('blur', clearHudPress);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearHudPress();
    });
}
