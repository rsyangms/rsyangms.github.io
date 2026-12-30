(async () => {
    const panel = document.querySelector('[data-page="cv"]');
    if (panel.getAttribute('aria-busy') !== 'true') return;
    try {
        const response = await fetch('../people/leader_info.md');
        if (!response.ok) throw Error(response.status);
        document.querySelector('#leader-info').innerHTML = marked.parse(await response.text());
    } catch {
        document.querySelector('#leader-info').textContent = '简历加载失败，请刷新页面重试。';
    } finally { panel.setAttribute('aria-busy','false'); }
})();
