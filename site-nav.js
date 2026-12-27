(() => {
    const nav = document.querySelector('.site-nav');
    const button = nav.querySelector('.menu-toggle');
    const close = () => button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
        button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    });
    document.addEventListener('click', e => {
        if (!nav.contains(e.target) || e.target.closest('a')) close();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
            close();
            button.focus();
        }
    });
    nav.addEventListener('focusout', e => {
        if (e.relatedTarget && !nav.contains(e.relatedTarget)) close();
    });

    // Generate the contour motif once, without any external image requests.
    const terrain = document.querySelector('#terrain');
    for (let i = 0; i < 36; i++) {
        const line = document.createElementNS('http://www.w3.org/2000/svg','path');
        const points = [];
        for (let x = 0; x <= 675; x += 3) {
            const peak = (c,w) => Math.exp(-Math.pow((x-c)/w,2));
            const y = 108 + 4.3*i + 10*Math.sin(x/52-i/9)
                - (50+i/3)*peak(217 + i*2,67) - (87+i*.4)*peak(412 + i*3,72)
                - 22*peak(324 - i*2,33) - 40*peak(615+i*2,68);
            points.push(x+','+y.toFixed(1));
        }
        line.setAttribute('d','M'+points.join(' '));
        terrain.append(line);
    }


})();
