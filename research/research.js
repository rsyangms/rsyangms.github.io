(() => {
    const $ = selector => document.querySelector(selector);
    const sections = [...document.querySelectorAll('#results section')];
    const links = [...document.querySelectorAll('.sections a')];
    const search = $('.search input');
    const group = $('#group');
    const status = $('.status');
    const count = $('#count');
    const zoom = $('#zoom');
    const button = (title) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', title);
        return b;
    };
    let active;

    function external(root) {
        for (const a of root.querySelectorAll('a[href^="https:"]')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
        }
    }

    function paper(content) {
        const article = document.createElement('article');
        article.className = 'paper';
        article.innerHTML = content;
        const [title, journal, rank, authors, abstract, access, image, source] = article.children;
        title.lang = 'en';
        journal.className = 'journal';
        rank.className = 'rank';
        authors.className = 'authors';
        abstract.className = 'summary';
        access.className = 'access';
        article.dataset.group = journal.querySelector('strong').textContent;
        article.prepend(journal);
        title.after(authors, rank);
        const pic = image.querySelector('img');
        pic.loading = 'lazy';
        pic.decoding = 'async';
        const figure = document.createElement('figure');
        const expand = button('放大查看 ' + pic.alt);
        const caption = document.createElement('figcaption');
        caption.textContent = pic.alt;
        expand.append(pic);
        figure.append(expand,caption);
        image.replaceWith(figure);
        expand.addEventListener('click', () => {
            const enlarged = zoom.querySelector('img');
            enlarged.src = pic.currentSrc || pic.src;
            enlarged.alt = pic.alt;
            zoom.querySelector('p').textContent = pic.alt;
            zoom.showModal();
        });
        if (source) {
            access.append(...source.querySelectorAll('a'));
            source.remove();
        }
        return article;
    }

    function fill([articles, lists]) {
        for (const item of articles) $('#papers').append(paper(item));
        lists.forEach((html,idx) => {
            const section = sections[idx+1];
            section.innerHTML = html;
            for (const list of section.querySelectorAll('ul')) {
                const name = list.previousElementSibling.textContent;
                for (const li of list.children) li.dataset.group = name;
            }
        });
        sections.forEach((section, i) => {
            links[i].querySelector('span').textContent = section.querySelectorAll('[data-group]').length;
        });
        external($('#results'));
        $('#results').setAttribute('aria-busy','false');
        activate();
    }

    // Both lists are kept in the site's editable Markdown files.
    async function load() {
        const [papers, catalogue] = await Promise.all(['newr.md','research.md'].map(async file => {
            const response = await fetch(file);
            if (!response.ok) throw new Error(file);
            return response.text();
        }));
        const parse = part => marked.parse(part.trim());
        return [papers.split(/(?=^## )/m).filter(s=>s.trim()).map(parse),
            catalogue.split(/^# [^\n]+\n/m).slice(1).map(parse)];
    }

    function filter() {
        const keywords = search.value.toLowerCase().trim().split(/\s+/);
        let visible = 0;
        const items = active.querySelectorAll('[data-group]');
        for (const item of items) {
            const content = (item.textContent + ' ' + (item.querySelector('a')?.href || '')).toLowerCase();
            item.hidden = (group.value && item.dataset.group !== group.value)
                || !keywords.every(word => content.includes(word));
            if (!item.hidden) visible++;
        }
        for (const ul of active.querySelectorAll('ul')) {
            ul.hidden = !ul.querySelector('li:not([hidden])');
            ul.previousElementSibling.hidden = ul.hidden || active.id === 'patents';
        }
        const unit = active.id === 'papers' ? '篇' : active.id === 'publications' ? '条' : '项';
        count.textContent = visible === items.length ? '共 '+visible+' '+unit : visible+' / '+items.length+' '+unit;
        status.textContent = '没有找到匹配的内容，请更换关键词或筛选条件。';
        status.hidden = visible > 0;
    }

    function activate() {
        active = sections.find(s => '#'+s.id === location.hash) || sections[0];
        sections.forEach((section,i) => {
            section.hidden = section !== active;
            links[i].removeAttribute('aria-current');
            if (!section.hidden) links[i].setAttribute('aria-current','page');
        });
        const categories = new Set([...active.querySelectorAll('[data-group]')].map(n=>n.dataset.group));
        const placeholder = {papers:'搜索论文标题、作者或期刊', projects:'搜索项目名称或编号',
            publications:'搜索论著、作者、期刊或 DOI', patents:'搜索发明名称、专利号或发明人'};
        search.placeholder = placeholder[active.id];
        search.value = '';
        group.hidden = categories.size < 2;
        group.replaceChildren(new Option(active.id === 'projects' ? '全部类别' : '全部年份',''));
        for (const key of categories) group.add(new Option(key,key));
        filter();
    }

    for (const a of links) a.addEventListener('click',event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (a.hash !== location.hash) history.pushState(null,'',a.hash);
        activate();
        window.scrollTo(0,0);
    });
    window.addEventListener('hashchange', () => {activate();window.scrollTo(0,0);});
    search.addEventListener('input',filter);
    group.addEventListener('change',filter);
    zoom.addEventListener('click', e => {if(e.target === zoom) zoom.close();});
    load().then(fill).catch(error => {
        console.error(error);
        status.textContent = '研究成果暂时无法载入，请刷新页面重试。';
    });
})();
