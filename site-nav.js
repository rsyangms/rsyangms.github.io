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
})();
