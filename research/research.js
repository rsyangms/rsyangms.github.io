(() => {
    const root = document.querySelector('#papers');
    const zoom = document.querySelector('#zoom');
    const query = document.querySelector('.query input');
    const year = document.querySelector('#year');
    const category = document.querySelector('#category');
    const grouped = document.querySelector('#grouped');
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
    function catalogue(md,featured,notes,metadata) {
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
        const entries = [...works.values()];
        for (const work of entries) {
            Object.assign(work,metadata[work.url]);
            work.date ||= work.year;
            work.year = work.date.slice(0,4);
            work.category ||= ({C:'会议',M:'专著'})[work.type] || '期刊';
        }
        return entries.sort((a,b) => b.date.localeCompare(a.date) ||
            (b.online || '').localeCompare(a.online || ''));
    }
    function card(p) {
        const el = node('article',null,'paper');
        el.dataset.year = p.year;
        el.dataset.date = p.date;
        el.dataset.category = p.category;
        el.dataset.short = p.short || p.category;
        if (p.short === 'JAG') el.id = 'jag-'+p.doi.split('.').pop();
        const meta = node('header');
        const journal = node('span',(p.short ? p.short+' · ' : '')+p.journal+(p.issue?' · '+p.issue:''));
        journal.title = p.citation;
        const time = node('time',p.date.replaceAll('-','.'));
        time.dateTime = p.date;
        meta.append(time,journal);
        el.append(meta,node('h2',p.title),node('p',p.authors,'authors'));
        if (p.volume) el.append(node('p','Vol. '+p.volume+' · '+p.doi.split('.').pop()+(p.online?'　在线发表 '+p.online:''),'authors'));
        const labels = [p.category,p.tag].filter(Boolean);
        el.append(node('p',labels.join('　·　'),'tag'));
        const abstract = p.abstract || p.summary;
        if (abstract) {
            const summary = node('p',null,'abstract');
            const english = !!p.abstract && /^[A-Za-z]/.test(p.abstract);
            const label = p.type==='M' ? '简介' : !p.abstract ? '内容概述' : english ? 'Abstract' : '摘要';
            summary.lang = english ? 'en' : 'zh-CN';
            summary.append(node('strong',label), abstract);
            el.append(summary);
        }
        const links = node('div',null,'links');
        if (p.doi) {
            const doi = external('DOI　'+p.doi,'https://doi.org/'+p.doi);
            doi.className='doi';
            el.append(doi);
        }
        if (p.url) links.append(external(p.type==='M'?'查看专著 ↗':'阅读原文',p.url));
        if (p.secondary && !p.secondary[1].endsWith(p.doi)) links.append(external(p.secondary[0]+' ↗',p.secondary[1]));
        const credit = p.figure?.[2];
        const pdf = p.pdf || (credit && (/\.pdf(?:$|\?)/i.test(credit) || credit.includes('repository.tudelft.nl/file/')) ? credit : '');
        if (pdf) links.append(external('PDF ↗',pdf));
        el.append(links);
        if (p.figure) {
            const alt = p.caption || p.description || p.figure[0];
            const b = node('button',null,'figure');
            b.type='button';
            b.setAttribute('aria-label','放大查看 '+alt);
            const img=node('img');
            img.src = p.figure[1];
            img.alt=alt;
            img.loading='lazy';
            b.append(img);
            const caption=node('p',p.description ? 'Image description · '+alt : alt,'caption');
            if (p.caption || p.description) caption.lang='en';
            el.append(b,caption);
        }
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
        const index = cards.map(c=>normal(c.textContent+' '+(c.dataset.short||'')));
        const groups = [...category.options].slice(1);
        function refresh() {
            const search = normal(query.value);
            let count=0,books=0;
            cards.forEach((el,i)=>{
                el.hidden = !!((year.value && el.dataset.year!==year.value) || (category.value && el.dataset.category!==category.value) || !index[i].includes(search));
                if (!el.hidden) { count++; if (el.dataset.book) books++; }
            });
            if (grouped.checked && !category.value) {
                const batch = document.createDocumentFragment();
                for (const option of groups) {
                    const subset=cards.filter(c=>c.dataset.category===option.value);
                    const n=subset.filter(c=>!c.hidden).length;
                    if (n) batch.append(node('h2',option.text+' · '+n,'kind'));
                    batch.append(...subset);
                }
                root.replaceChildren(batch);
            } else root.replaceChildren(...cards);
            window.updateSpotlight?.();
            empty.hidden = count>0;
            document.querySelector('#count').textContent = [count>books?(count-books)+' 篇论文':'',books?books+' 本专著':''].filter(Boolean).join(' · ') || '0 条结果';
        }
        query.addEventListener('input',refresh);
        category.addEventListener('change',refresh);
        grouped.addEventListener('change',refresh);
        year.addEventListener('change',refresh);
        empty.querySelector('button').addEventListener('click',()=>{query.value='';year.value='';category.value='';refresh();query.focus()});
        refresh();
    }
    async function init() {
        if (root.getAttribute('aria-busy')==='true') {
            const [md,featured,notes,metadata] = await Promise.all(['research.md','newr.md','annotations.json','metadata.json'].map(load));
            const works = catalogue(md,featured,JSON.parse(notes),JSON.parse(metadata));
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
        if (location.hash) requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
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
