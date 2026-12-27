(() => {
    const gallery = document.querySelector('.film');
    const slides = [...gallery.querySelectorAll('figure')];
    for (const slide of gallery.querySelectorAll('figure[data-full]')) {
        const image = slide.querySelector('img');
        slide.style.setProperty('--ambient','url("'+image.src+'")');
    }
    const track = gallery.querySelector('.slide-track');
    const period = Number(gallery.dataset.autoplay);
    let timer, active = 0;
    const dots = slides.map((s,i)=>{
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.title = s.querySelector('img').alt;
        dot.setAttribute('aria-label','第 '+(i+1)+' 张，'+dot.title);
        dot.addEventListener('click',()=>show(i));
        track.append(dot);
        return dot;
    });
    function schedule(){
        clearTimeout(timer);
        if (!document.hidden && slides.length > 1 && !document.querySelector('dialog[open]'))
            timer = setTimeout(()=>show(active+1),period);
    }
    function show(index){
        active = (index+slides.length)%slides.length;
        slides.forEach((slide,i)=>{
            slide.classList.toggle('current',i===active);
            slide.setAttribute('aria-hidden',String(i!==active));
            if(i===active) dots[i].setAttribute('aria-current','true');
            else dots[i].removeAttribute('aria-current');
        });
        schedule();
    }
    gallery.querySelectorAll('[data-move]').forEach(button=>{
        button.addEventListener('click',()=>show(active+Number(button.dataset.move)));
    });
    gallery.addEventListener('keydown',e=>{
        if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
        e.preventDefault();
        show(active+(e.key==='ArrowLeft' ? -1 : 1));
        if(track.contains(e.target))dots[active].focus();
    });
    let start;
    gallery.addEventListener('touchstart',e=>{
        start = e.touches.length===1 && !e.target.closest('button') ? e.touches[0] : null;
    },{passive:true});
    gallery.addEventListener('touchend',e=>{
        if(!start) return;
        const dx=e.changedTouches[0].clientX-start.clientX;
        const dy=e.changedTouches[0].clientY-start.clientY;
        if(Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(dy))show(active+(dx<0?1:-1));
        start=null;
    },{passive:true});
    gallery.addEventListener('touchcancel',()=>{start=null});
    document.addEventListener('visibilitychange',()=>show(active));
    const dialog=document.querySelector('#zoom');
    if(dialog) new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:['open']});
    show(0);

    // A swipe can suppress the browser's next synthetic click on mobile.
    // Handle only short, stationary single-finger taps on the section links.
    const tabs = document.querySelector('.sections');
    let tap;
    tabs.addEventListener('touchstart',e=>{
        tap = e.touches.length === 1 ? { start:e.touches[0], time:e.timeStamp } : null;
    },{passive:true});
    tabs.addEventListener('touchcancel',()=>{tap=null;});
    tabs.addEventListener('touchend',e=>{
        const t = tap;
        tap = null;
        if (!t || !e.cancelable || e.touches.length || e.timeStamp-t.time > 500) return;
        const end = e.changedTouches[0];
        if (Math.hypot(end.clientX-t.start.clientX,end.clientY-t.start.clientY)>10) return;
        const a = e.target.closest('a');
        if (a) { e.preventDefault(); a.click(); }
    },{passive:false});

    // The Join Us content arrives asynchronously from joinus.md.
    const joinPage = document.querySelector('[data-page="joinus"]');
    if (joinPage) {
        const moods = [
            null, // Capture the opening message from the card on first use.
            ["🌀", "相位解缠成功。耳机线还在等下一版算法。"],
            ["📡", "昨天的我和今天的我，时间基线只有一天，相干性已经很低了。"],
            ["☁️", "以为地面在动，原来是大气在抢戏。"],
            ["🏋️", "杠铃的位移曲线很有规律。第三组最后两次，周期突然变长了。"],
            ["🌳", "进山前想找几个永久散射体。进山后，开始想念城里的路灯杆。"],
            ["🪨", "选参考点的标准和找健身搭子一样，稳，还得长期都在。"],
            ["🧶", "和室友解释了半小时什么是相位缠绕。他说：“你再绕一遍。”"],
            ["🎯", "图上有一圈漂亮的干涉条纹。我拿着咖啡杯，比对了一下杯底。"],
            ["📉", "今天的沉降速率还没算出来。咖啡液面的倒是能用肉眼监测。"],
            ["🛰️", "卫星又重访了一次。上次它经过时，我也在改这张图。"],
            ["🧭", "导师问我往哪个方向努力。我说，先沿雷达视线方向。"],
            ["🍜", "本来只想做个小基线集，连完干涉对，得到一碗过桥米线。"],
            ["🗺️", "配准精度到了亚像素级。两张图放进 PPT，还是没对齐。"],
            ["🔁", "闭合环里多了一个 2π。今天的任务是找出谁偷偷转了一圈。"],
            ["📊", "时序曲线上每周都有个低谷。仔细一看，画的是自己的周一。"],
            ["💪", "模型在训练，我也在训练。它跑了三轮，我练了三组。"],
            ["🌧️", "雨季做 InSAR，打开相干性图，熟悉的山坡突然开始保持神秘。"],
            ["🕹️", "组队打游戏最怕掉线，做时序 InSAR 最怕断网。今天先把干涉网连起来。"],
            ["🔎", "找了半天异常形变。放大一看，是屏幕上有个点。"],
            ["🧐", "导师说“这张图再改一下”。我打开了最终版_真的最终版_07。"],
            ["🧑‍💻", "代码终于跑通了。先别动，赶紧把环境记下来。"],
            ["📝", "今天读完一篇论文，顺手又收藏了它的十篇参考文献。"],
            ["📐", "做完升降轨联合分析，最想分解的是肩颈的受力。走，去健身！"]
        ];
        let index = 0;
        joinPage.addEventListener('click',event=>{
            const card = event.target.closest('.next-mood')?.closest('.lab-mood');
            if (!card) return;
            const face = card.querySelector('.mood-icon');
            const line = card.querySelector('.mood-text');
            if (!face || !line) return;
            moods[0] ??= [face.textContent,line.textContent];
            index = (index+1)%moods.length;
            [face.textContent,line.textContent] = moods[index];
        });
    }

    document.addEventListener('click',async e=>{
        const copy = e.target.closest('[data-copy]');
        if (!copy) return;
        const addr = copy.parentElement.querySelector('a');
        try {
            await navigator.clipboard.writeText(addr.textContent.trim());
            copy.textContent = '已复制';
        } catch {
            const range = document.createRange();
            range.selectNodeContents(addr);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            copy.textContent = '请手动复制';
        }
        setTimeout(()=>{ copy.textContent = '复制邮箱'; },2400);
    });
})();
