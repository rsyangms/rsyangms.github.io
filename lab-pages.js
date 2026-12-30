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
        window.updateSpotlight?.();
    }
    function content(el, markdown) {
        el.innerHTML = marked.parse(markdown.trim().replace(/(?:<br>\s*){2,}/gi,'\n\n'));
        el.querySelectorAll('img').forEach(img => {
            const b = make('button','image-button');
            b.type = 'button';
            const title = img.alt || el.querySelector('h2,h3')?.textContent || '查看配图';
            b.setAttribute('aria-label','放大查看 '+title);
            if (!img.alt) img.alt = title;
            const movie = section === 'photos' && img.closest('a[href$=".mp4"]');
            if (movie) {
                b.dataset.video = movie.getAttribute('href');
                b.dataset.duration = movie.title;
                b.setAttribute('aria-label','播放'+title+'，时长 '+movie.title);
                movie.replaceWith(b);
            } else img.replaceWith(b);
            b.append(img);
        });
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
            const college = field('教育经历',person.university+' · '+person.bachelorMajor);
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
            const more = make('div','highlights');
            more.append(make('strong','','在读成果与荣誉'),make('p','',person.highlights));
            card.append(more);
        }
        return card;
    }
    async function people() {
        const [members, alumni] = await Promise.all(['members.json','biye.json'].map(get));
        function group(id,label,count) {
            const block = make('section');
            block.id = id;
            const heading = make('h2','group-heading',label);
            heading.append(make('span','',count + ' 人'));
            block.append(heading);
            root.append(block);
            return block;
        }
        const team = group('members','在读硕士',members.length);
        const years = [...new Set(members.map(p=>p.year))].sort((a,b)=>a-b);
        years.forEach((year,i)=>{
            const heading = make('h3','grade',['研三','研二','研一'][i] || '');
            heading.id = 'grade-'+year;
            heading.append(make('span','',year+' 级'));
            const grid = make('div','tiles roster');
            grid.id = 'roster-'+year;
            grid.append(...members.filter(p=>p.year === year).map(personCard));
            team.append(heading,grid);
        });
        const past = group('graduates','毕业生',alumni.length);
        const grid = make('div','tiles alumni');
        grid.append(...alumni.sort((a,b)=>b.graduation-a.graduation).map(personCard));
        past.append(grid);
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
            const date = firstLine.match(/^\d{4}(?:年(?:\d+月(?:\d+(?:—\d+)?日)?)?|(?:\.\d+){1,2})?/)[0];
            const title = firstLine.replace(/^\d{4}年(?=终)/,'').replace(/^终/,'年终');
            const heading = title.startsWith(date) ? title.slice(date.length).trim() : title;
            const body = entry.slice(entry.indexOf('\n')).trim().replace(/^## /gm,'### ');
            content(item,'## '+heading+'\n\n'+body);
            item.prepend(make('time','',date));
            if (isNews) {
                const category = item.querySelector('.news-kind');
                const stamp = make('div','event-meta');
                stamp.append(item.querySelector('time'));
                if (category) stamp.append(category);
                const photos = make('div','event-media');
                for (const picture of item.querySelectorAll('.image-button')) {
                    const image = picture.querySelector('img');
                    image.loading='lazy';
                    if (image.alt.includes('证书') || /聘书|获奖|高被引|审稿人|聘为|受聘/.test(image.alt))
                        image.classList.add('document');
                    photos.append(picture);
                }
                const story = make('div','event-body');
                for (const p of item.querySelectorAll('p')) if (!p.textContent.trim()) p.remove();
                story.append(...item.childNodes);
                item.append(stamp, story);
                if (photos.childElementCount) item.append(photos);
            }
            grid.append(item);
        }
        tab('all',isNews ? '全部动态' : '全部影像',entries.length);
        years.forEach((n,y)=>tab(y,y+' 年',n));
    }
    async function join() {
        content(root,await get('joinus.md'));
    }
    tabs?.addEventListener('click',event => {
        const a = event.target.closest('a');
        if (!a || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (a.hash !== location.hash) history.pushState(null,'',a.hash);
        activate();
        window.scrollTo(0,0);
    });
    if (tabs) window.addEventListener('hashchange',activate);
    root.addEventListener('click',event => {
        const b = event.target.closest('.image-button');
        if (!b) return;
        const original = b.querySelector('img');
        const img = zoom.querySelector('img');
        if (b.dataset.video) {
            const player = make('video');
            player.controls = true;
            player.playsInline = true;
            player.poster = original.src;
            player.src = b.dataset.video;
            player.setAttribute('aria-label',original.alt);
            img.after(player);
            zoom.setAttribute('aria-label','观看视频');
            const close = zoom.querySelector('button');
            close.title = '关闭视频';
            close.setAttribute('aria-label',close.title);
            zoom.querySelector('p').textContent = original.alt;
            zoom.addEventListener('close',()=>{
                player.pause();
                player.removeAttribute('src');
                player.load();
                player.remove();
                zoom.setAttribute('aria-label','查看大图');
                close.title = '关闭';
                close.setAttribute('aria-label','关闭大图');
            },{once:true});
            zoom.showModal();
            player.play().catch(()=>{}); // Native controls remain available if playback needs another gesture.
            return;
        }
        img.src = original.src;
        img.alt = original.alt;
        zoom.querySelector('p').textContent = original.alt;
        zoom.showModal();
    });
    zoom.addEventListener('click',event=>{if(event.target === zoom) zoom.close()});
    async function init() {
        if (root.getAttribute('aria-busy') === 'true' && !tabs?.children.length) {
            await ({people,news:collection,photos:collection,joinus:join})[section]();
        }
        if (section === 'photos') bindGallery();
        if (tabs) activate();
        else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
        root.setAttribute('aria-busy','false');
    }
    init().catch(error=>{
        console.error(error);
        root.append(make('p','','内容加载失败，请刷新页面重试。'));
    });
})();
