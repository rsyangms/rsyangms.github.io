(() => {
    const root = document.querySelector('#papers');
    const zoom = document.querySelector('#zoom');
    const query = document.querySelector('.query input');
    const year = document.querySelector('#year');
    const empty = document.querySelector('.empty');
    function node(tag, text, cls) {
        const el = document.createElement(tag);
        if (text) el.textContent = text;
        if (cls) el.className = cls;
        return el;
    }
    function external(text,url) {
        const a = node('a',text);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        return a;
    }
    async function load(name) {
        const res = await fetch(name);
        if (!res.ok) throw new Error(name);
        return (await res.text()).replace(/\r\n?/g,'\n');
    }
    // The long-form entries annotate the bibliography. They are not a second list.
    function catalogue(md,featured,notes) {
        for (const section of featured.split(/^## /m).slice(1)) {
            const [title,byline,tag,,summary,link,picture] = section.trim().split(/\n\n+/);
            const url = link.match(/\]\((https?:.+)\)/)[1];
            const figure = picture?.match(/!\[(.*?)\]\((.+?)\)/)?.slice(1);
            notes[url] = {title,tag,summary,figure,journal:byline.replace(/^\*\*\d+\*\* /,'')};
        }
        const works = new Map();
        let current;
        for (const line of md.split('\n')) {
            if (line.startsWith('## ')) current = line.match(/^## (\d{4})$/)?.[1];
            const item = line.replaceAll('\\*','*').match(/^- (.+)\. (.+?)\[([JCM])\](?:\.|\/\/)\s*(.+)$/);
            if (!item) continue;
            const [,authors,title,type,source] = item;
            const url = source.match(/\[原文.*?\]\((https?:.+)\)$/)?.[1];
            const key = url || title;
            if (works.has(key)) continue;
            const citation = source.split('[原文')[0].trim();
            const tag = citation.match(/[（(](?:中科院|通讯作者|EI|科技核心|CSCD|卓越期刊|武汉大学130周年|英文专著).*$/)?.[0];
            const journal = (tag ? citation.slice(0,-tag.length) : citation).trim().replace(/[,，.]$/,'');
            const date = journal.match(/\b(?:19|20)\d\d\b/)?.[0] || current;
            const label = tag?.slice(1,-1).replace(/[）)]\s*[(（]/g,'，').replace(/[,，]\s*/g,'，').replace(/IF\s*=\s*/g,'IF=');
            works.set(key,{title,url,type,authors:authors.replace(/et al$/,'et al.'),year:date,
                journal:journal.split(/[,，]\s*(?:19|20)\d\d/)[0],citation:journal,tag:label,...notes[key]});
        }
        function rank(p) {
            const tier = p.tag?.match(/中科院\s*(\d+)\s*区/);
            return tier ? +tier[1] : ({J:5,C:6,M:7})[p.type];
        }
        const impact = p=>Number(p.tag?.match(/IF\s*=\s*([\d.]+)/)?.[1] || 0);
        const top = p=>Number(/1区TOP/i.test(p.tag || ''));
        return [...works.values()].sort((a,b)=>top(b)-top(a) || rank(a)-rank(b) || impact(b)-impact(a));
    }
    function card(p) {
        const el = node('article',null,'paper');
        el.dataset.year = p.year;
        const meta = node('header');
        const journal = node('span',p.journal);
        journal.title = p.citation;
        meta.append(node('time',p.year),journal);
        el.append(meta,node('h2',p.title),node('p',p.authors,'authors'));
        if (p.tag) el.append(node('p',p.tag,'tag'));
        if (p.summary) {
            const summary = node('p',null,'abstract');
            summary.append(node('strong',p.type==='M'?'简介':'摘要'),p.summary);
            el.append(summary);
        }
        const links = node('div',null,'links');
        if (p.url) links.append(external(p.secondary?.[0]==='期刊原文'?'查看论文 ↗':'阅读原文 ↗',p.url));
        if (p.secondary) links.append(external(p.secondary[0]+' ↗',p.secondary[1]));
        if (p.figure) {
            const [alt,src,credit] = p.figure;
            if (credit?.includes('.pdf') || credit?.includes('repository.tudelft.nl/file/')) {
                links.append(external(alt.includes('预印本')?'预印本 PDF ↗':'公开 PDF ↗',credit));
            }
            el.append(links);
            const b = node('button',null,'figure');
            b.type = 'button';
            b.setAttribute('aria-label','放大查看 '+alt);
            const img = node('img');
            img.src = src;
            img.alt = alt;
            img.loading = 'lazy';
            b.append(img);
            el.append(b,node('p',alt,'caption'));
        } else el.append(links);
        return el;
    }
    function records(md) {
        const projects = document.querySelector('#projects');
        const patents = document.querySelector('#patents');
        let list;
        for (const part of md.split(/^# /m).slice(1)) {
            const [name,...lines] = part.split('\n');
            if (!['研究项目','发明专利'].includes(name.trim())) continue;
            const target = name.trim()==='研究项目'?projects:patents;
            for (const line of lines) {
                if (line.startsWith('## ')) {
                    if (target===projects) target.append(node('h3',line.slice(3)));
                    list = node('ol');
                    target.append(list);
                } else if (line.startsWith('- ')) {
                    const li = node('li');
                    const patent = line.match(/^- \*\*(.+?)\*\*\s+(\S+)\s+(.+)$/);
                    if (patent) li.append(node('strong',patent[1]),node('span',patent[2]),node('span',patent[3]));
                    else li.textContent = line.slice(2);
                    list.append(li);
                }
            }
            target.querySelector('h2').append(node('small',target.querySelectorAll('li').length+' 项'));
        }
    }
    function filtering() {
        const cards = [...root.querySelectorAll('.paper')];
        const normal = s=>s.toLowerCase().replace(/\s/g,'');
        const index = cards.map(c=>normal(c.textContent));
        function refresh() {
            const search = normal(query.value);
            let count=0,books=0;
            cards.forEach((el,i)=>{
                el.hidden = !!((year.value && el.dataset.year!==year.value) || !index[i].includes(search));
                if (!el.hidden) { count++; if (el.dataset.book) books++; }
            });
            empty.hidden = count>0;
            document.querySelector('#count').textContent = [count>books?(count-books)+' 篇论文':'',books?books+' 本专著':''].filter(Boolean).join(' · ') || '0 条结果';
        }
        query.addEventListener('input',refresh);
        year.addEventListener('change',refresh);
        empty.querySelector('button').addEventListener('click',()=>{query.value='';year.value='';refresh();query.focus()});
        refresh();
    }
    async function init() {
        if (root.getAttribute('aria-busy')==='true') {
            const [md,featured,notes] = await Promise.all(['research.md','newr.md','annotations.json'].map(load));
            const works = catalogue(md,featured,JSON.parse(notes));
            for (const work of works) {
                const el=card(work);
                if (root.childElementCount<2 && el.querySelector('img')) el.querySelector('img').loading='eager';
                if (work.type==='M') el.dataset.book='true';
                root.append(el);
            }
            for (const y of [...new Set(works.map(w=>w.year))].sort().reverse()) year.add(new Option(y+' 年',y));
            records(md);
            root.setAttribute('aria-busy','false');
        }
        filtering();
        if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
    root.addEventListener('click',event=>{
        const original = event.target.closest('.figure')?.querySelector('img');
        if (!original) return;
        const image = zoom.querySelector('img');
        image.src = original.src;
        image.alt = original.alt;
        zoom.querySelector('p').textContent = original.alt;
        zoom.showModal();
    });
    zoom.addEventListener('click',event=>{ if (event.target === zoom) zoom.close(); });
    init().catch(error=>{
        console.error(error);
        root.textContent = '论著成果加载失败，请刷新页面重试。';
    });
})();
