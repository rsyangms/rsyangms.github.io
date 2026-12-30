(() => {
    const box = document.querySelector('.spotlight');
    if (!box) return;
    const strip = box.querySelector('.spot-items');
    const dots = box.querySelector('.spot-dots');
    const papers = !!document.querySelector('#papers');
    const compact = matchMedia('(max-width:760px)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let timer, pages = [], current = 0, touching = false;
    const delay = Number(box.dataset.interval) || 2000;
    const counter = document.createElement('span');
    counter.className='spot-count';
    dots.after(counter);
    function schedule() {
        clearTimeout(timer);
        if (!touching && pages.length > 1 && !document.hidden && !document.querySelector('dialog[open]')) {
            timer = setTimeout(() => show(current+1),delay);
        }
    }
    function show(next) {
        if (!pages.length) return;
        current = (next + pages.length) % pages.length;
        pages.forEach((page,i) => {
            page.inert = i !== current;
            dots.children[i].setAttribute('aria-current',String(i === current));
        });
        counter.textContent = (current+1)+' / '+pages.length;
        schedule();
    }
    function build() {
        clearTimeout(timer);
        const cards = [...document.querySelectorAll(papers ? '.paper' : '.story')].filter(el=>!el.hidden);
        if (papers) cards.sort((a,b)=>b.dataset.date.localeCompare(a.dataset.date));
        const selected = box.closest('main').querySelector('[data-page="news"]') ? cards.filter(card=>card.querySelector('img')) : cards;
        const size = compact.matches ? 1 : (papers ? 2 : 3);
        pages = [];
        strip.replaceChildren();
        dots.replaceChildren();
        box.hidden = selected.length <= size;
        if (box.hidden) return;
        selected.forEach((card,i)=>{
            if (i % size === 0) {
                const row = document.createElement('div');
                row.className = 'spot-row';
                pages.push(row);
                strip.append(row);
                const dot = document.createElement('button');
                dot.type='button';
                dot.setAttribute('aria-label','第 '+pages.length+' 组');
                dot.onclick=()=>show(i/size);
                dots.append(dot);
            }
            const btn = document.createElement('button');
            btn.type='button';
            const image = card.querySelector('img');
            if (image) {
                const img = document.createElement('img');
                img.src=image.getAttribute('src');
                img.alt='';
                if (image.classList.contains('document')) img.className='document';
                if (image.alt.includes('首次合影')) {
                    const frame = document.createElement('div');
                    frame.className = 'portrait-group';
                    frame.style.setProperty('--picture','url("'+img.src+'")');
                    frame.append(img);
                    btn.append(frame);
                } else btn.append(img);
            }
            const text = document.createElement('span');
            if (!image) btn.className='text-only';
            const time = document.createElement('small');
            time.textContent = card.querySelector('time').textContent + (papers ? '   ·   '+card.dataset.short : '');
            const title = document.createElement('strong');
            title.textContent = card.querySelector('h2').textContent;
            text.append(time,title);
            btn.append(text);
            const film = card.querySelector('[data-video]');
            if (film) {
                btn.classList.add('film-preview');
                btn.dataset.duration = film.dataset.duration;
                btn.setAttribute('aria-label',film.getAttribute('aria-label'));
            }
            btn.onclick = () => {
                if (film) return film.click();
                card.tabIndex=-1;
                card.focus({preventScroll:true});
                card.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
            };
            pages.at(-1).append(btn);
        });
        show(0);
    }
    box.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>show(current+Number(btn.dataset.step)));

    let start;
    strip.addEventListener('touchstart',event=>{start=event.touches[0].clientX;touching=true;schedule();},{passive:true});
    strip.addEventListener('touchend',event=>{
        const dx=event.changedTouches[0].clientX-start;
        touching=false;
        if (Math.abs(dx)>48) show(current+(dx<0?1:-1));
        else schedule();
    },{passive:true});
    strip.addEventListener('touchcancel',()=>{touching=false;schedule();});
    compact.addEventListener('change',build);
    document.addEventListener('visibilitychange',schedule);
    const dialog=document.querySelector('#zoom');
    if(dialog) new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:['open']});
    window.updateSpotlight=build;
    build();
})();
