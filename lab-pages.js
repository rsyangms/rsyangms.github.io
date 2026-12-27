(() => {
    const root = document.querySelector('.page-body');
    const tabs = document.querySelector('.sections');
    const section = root.dataset.page;
    const zoom = document.querySelector('#zoom');
    const make = (tag, cls = '', text = '') => {
        const el = document.createElement(tag);
        el.className = cls;
        el.textContent = text;
        return el;
    };
    async function get(file) {
        const response = await fetch(file);
        if (!response.ok) throw new Error(file);
        return file.endsWith('.json') ? response.json() : response.text();
    }
    function tab(key, label, n) {
        const a = make('a','',label);
        a.href = '#' + key;
        if (n !== undefined) a.append(make('span','',n));
        tabs.append(a);
    }
    function panel(key, cls) {
        const el = make('section', cls);
        el.dataset.key = key;
        el.hidden = true;
        root.append(el);
        return el;
    }
    function activate() {
        const links = [...tabs.children];
        const current = links.find(a => a.hash === location.hash) || links[0];
        if (!current) return;
        links.forEach(a => a.removeAttribute('aria-current'));
        current.setAttribute('aria-current','page');
        const key = current.hash.slice(1);
        root.querySelectorAll('[data-key]').forEach(item => {
            item.hidden = key !== 'all' && item.dataset.key !== key;
        });
    }
    function content(el, markdown) {
        el.innerHTML = marked.parse(markdown.trim().replace(/(?:<br>\s*){2,}/gi,'\n\n'));
        el.querySelectorAll('img').forEach(img => {
            const b = make('button','image-button');
            b.type = 'button';
            const title = img.alt || el.querySelector('h2,h3')?.textContent || '查看配图';
            b.setAttribute('aria-label','放大查看 '+title);
            if (!img.alt) img.alt = title;
            img.replaceWith(b);
            b.append(img);
        });
    }
    async function home() {
        const text = await get('intro.md');
        tab('directions','研究方向');
        tab('contact','联系方式');
        const info = panel('directions','sheet overview');
        const lines = text.split('\n').map(l=>l.trim());
        const main = make('div');
        main.append(make('h2','',lines[1].replace(/^##\s*|\s*##$/g,'').replace(/，包括：$/,'')));
        const list = make('ol');
        for (const l of lines.filter(l=>/^\(\d+\)/.test(l))) {
            list.append(make('li','',l.replace(/^\(\d+\)\s*/,'').replace(/<br>/g,'')));
        }
        main.append(list);
        const image = make('img');
        image.src = text.match(/!\[.*?\]\((.*?)\)/)[1];
        image.alt = '雷达遥感与地表形变研究关键词';
        info.append(main,image);
        const latest = panel('directions','sheet updates');
        const heading = make('header');
        const all = make('a','more-link','全部动态');
        all.href = '/news/';
        heading.append(make('h2','','近期动态'),all);
        latest.append(heading);
        try {
            const updates = await get('../news/news.md');
            const titles = [...updates.matchAll(/^#\s+(\d{4})年(\d{1,2})月\s*([^\n#]+?)\s*#\s*$/gm)];
            for (const [,year,month,title] of titles.slice(0,3)) {
                const link = make('a','update-link');
                link.href = '/news/#'+year;
                link.append(make('time','',year+'.'+month.padStart(2,'0')),make('span','',title));
                latest.append(link);
            }
        } catch { latest.remove(); }
        const contact = panel('contact','sheet contact');
        contact.innerHTML = '<h2>云南大学地球科学学院</h2><p>云南大学呈贡校区 · 地球科学学院 1329 室</p><div class="address-line"><a href="mailto:yangms@ynu.edu.cn">yangms@ynu.edu.cn</a><button type="button" data-copy aria-live="polite">复制邮箱</button></div><a class="more-link" href="/people/">杨梦诗老师简介</a><a class="more-link" href="/joinus/">硕士研究生招生</a>';
    }
    function personCard(person) {
        const graduate = !!person.graduation;
        const card = make('article','sheet person');
        const portrait = make('button','image-button portrait');
        portrait.type = 'button';
        portrait.setAttribute('aria-label','放大查看' + person.name + '的照片');
        const photo = make('img');
        photo.src = person.image;
        photo.alt = person.name;
        portrait.append(photo);
        const info = make('div','bio');
        const title = make('header');
        title.append(make('h2','',person.name));
        if (graduate) title.append(make('span','finish',person.graduation+' 届'));
        info.append(title);
        const dates = person.year + (graduate ? '—'+person.graduation : ' 至今');
        info.append(make('p','major',person.position),
                    make('p','school',person.college+' · '+dates));
        if (person.affiliation) info.append(make('p','school',person.affiliation));
        const facts = make('dl');
        function field(label, value) {
            const dd = make('dd');
            dd.append(value);
            facts.append(make('dt','',label),dd);
            return dd;
        }
        field(person.thesis ? '毕业论文' : '研究方向',person.thesis || person.research);
        if (person.go) field('毕业去向',person.go).className = 'destination';
        if (person.university) {
            const college = field('本科经历',person.university+' · '+person.bachelorMajor);
            college.append(make('span','study-time',person.period+' · '+person.degree));
        }
        info.append(facts);
        if (person.email) {
            const mail = make('a','mail',person.email);
            mail.href = 'mailto:'+person.email;
            mail.setAttribute('aria-label','邮箱 '+person.email);
            info.append(mail);
        }
        card.append(portrait,info);
        if (person.highlights) {
            const more = make('details');
            more.append(make('summary','','在读成果与荣誉'),make('p','',person.highlights));
            card.append(more);
        }
        return card;
    }
    async function people() {
        const [profile, members, alumni] = await Promise.all(['leader_info.md','members.json','biye.json'].map(get));
        document.querySelector('#leader-info').innerHTML = marked.parse(profile);
        tab('leader','课题组负责人');
        tab('members','组内成员',members.length);
        const team = panel('members','team');
        const grades = make('div','grade-tabs');
        grades.setAttribute('role','tablist');
        grades.setAttribute('aria-label','硕士研究生年级');
        team.append(grades);
        const years = [...new Set(members.map(p=>p.year))].sort((a,b)=>a-b);
        years.forEach((year,i)=>{
            const students = members.filter(p=>p.year === year);
            const button = make('button');
            button.type = 'button';
            button.id = 'grade-'+year;
            button.setAttribute('role','tab');
            button.setAttribute('aria-controls','roster-'+year);
            button.append(make('strong','',['研三','研二','研一'][i]),make('span','',year+' 级'));
            grades.append(button);
            const grid = make('div','tiles roster');
            grid.id = 'roster-'+year;
            grid.setAttribute('role','tabpanel');
            grid.setAttribute('aria-labelledby',button.id);
            grid.append(...students.map(personCard));
            team.append(grid);
        });
        tab('graduates','毕业生',alumni.length);
        const past = panel('graduates','tiles alumni');
        past.append(...alumni.map(personCard));
    }
    function bindGrades() {
        const buttons = [...root.querySelectorAll('.grade-tabs button')];
        function select(active) {
            for (const b of buttons) {
                const selected = b === active;
                b.setAttribute('aria-selected',String(selected));
                b.tabIndex = selected ? 0 : -1;
                document.getElementById(b.getAttribute('aria-controls')).hidden = !selected;
            }
        }
        buttons.forEach((button,i)=>{
            button.addEventListener('click',()=>select(button));
            button.addEventListener('pointerenter',e=>{
                if (e.pointerType === 'mouse') select(button);
            });
            button.addEventListener('keydown',e=>{
                const n = buttons.length;
                const index = {ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
                if (index === undefined) return;
                e.preventDefault();
                select(buttons[index]);
                buttons[index].focus();
            });
        });
        select(buttons[0]);
    }
    function bindGallery() {
        const observer = new ResizeObserver(entries=>{
            for (const {target} of entries) {
                target.style.gridRowEnd = 'span ' + (target.offsetHeight + 22);
            }
        });
        root.querySelectorAll('.story').forEach(story=>{
            const photo = story.querySelector('.image-button');
            if (photo) story.prepend(photo);
            observer.observe(story);
        });
    }
    async function collection() {
        const isNews = section === 'news';
        const md = await get(section+'.md');
        const entries = md.split(isNews ? /^#\s+(?=\d{4})/m : /^###\s+(?=\d{4})/m).slice(1);
        const years = new Map();
        const grid = make('div','tiles collection');
        root.append(grid);
        for (const entry of entries) {
            const year = entry.slice(0,4);
            years.set(year,(years.get(year)||0)+1);
            const item = make('article','sheet story');
            item.dataset.key = year;
            const firstLine = entry.split('\n')[0].replace(/\s*#+\s*$/,'');
            const date = firstLine.match(/^\d{4}(?:年(?:\d+月(?:\d+日)?)?|(?:\.\d+){1,2})?/)[0];
            const title = firstLine.replace(/^\d{4}年(?=终)/,'').replace(/^终/,'年终');
            const heading = title.startsWith(date) ? title.slice(date.length).trim() : title;
            const body = entry.slice(entry.indexOf('\n')).trim().replace(/^## /gm,'### ');
            content(item,'## '+heading+'\n\n'+body);
            item.prepend(make('time','',date));
            grid.append(item);
        }
        tab('all',isNews ? '全部动态' : '全部照片',entries.length);
        years.forEach((n,y)=>tab(y,y+' 年',n));
    }
    async function join() {
        const md = await get('joinus.md');
        const keys = ['admission','interests','training','advice'];
        const parts = md.trim().split(/^# +/m).slice(1);
        parts.forEach((part,index)=>{
            const end = part.indexOf('\n');
            const key = keys[index];
            tab(key,part.slice(0,end).trim());
            content(panel(key,'chapter'),part.slice(end+1));
        });
    }
    tabs.addEventListener('click',event => {
        const a = event.target.closest('a');
        if (!a || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (a.hash !== location.hash) history.pushState(null,'',a.hash);
        activate();
        if (document.querySelector('.showcase') && matchMedia('(max-width:780px)').matches) {
            const top = tabs.getBoundingClientRect().top + window.scrollY - document.querySelector('.site-nav').offsetHeight;
            window.scrollTo(0,top);
        } else window.scrollTo(0,0);
    });
    window.addEventListener('hashchange',activate);
    if (section === 'joinus') {
        root.addEventListener('click',event=>{
            const link = event.target.closest('a[href^="#"]');
            if (link) {
                event.preventDefault();
                tabs.querySelector('a[href="'+link.hash+'"]')?.click();
            }
        });
    }
    root.addEventListener('click',event => {
        const b = event.target.closest('.image-button');
        if (!b) return;
        const original = b.querySelector('img');
        const img = zoom.querySelector('img');
        img.src = original.src;
        img.alt = original.alt;
        zoom.querySelector('p').textContent = original.alt;
        zoom.showModal();
    });
    zoom.addEventListener('click',event=>{if(event.target === zoom) zoom.close()});
    async function init() {
        if (!tabs.children.length) {
            await ({home,people,news:collection,photos:collection,joinus:join})[section]();
        }
        if (section === 'people') bindGrades();
        if (section === 'photos') bindGallery();
        activate();
        root.setAttribute('aria-busy','false');
    }
    init().catch(error=>{
        console.error(error);
        root.append(make('p','','内容加载失败，请刷新页面重试。'));
    });
})();
