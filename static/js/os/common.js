// 冬青 OS · 电脑版 / 手机版共用：转义、图标、终端、弹幕、视频预览、在线心跳、锁屏、自适应切换
(function () {
  var D = window.DQ_DATA || {};
  var PAGE = window.DQ_PAGE || {};   // 当前页面的参数（如进来就打开某篇文章）
  var site = D.site || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // 后台已校验过链接格式，这里再兜一层，防止 javascript: 之类混进来
  function safeUrl(u) {
    u = String(u || '');
    return /^(https?:\/\/|\/|#$)/i.test(u) ? u : '#';
  }
  function isExternal(u) {
    return /^https?:\/\//i.test(u) && u.indexOf(location.origin) !== 0;
  }
  function linkAttrs(u) {
    u = safeUrl(u);
    return 'href="' + esc(u) + '"' + (isExternal(u) ? ' target="_blank" rel="nofollow noopener"' : '');
  }

  window.DQIcons.setCustom(site.sysIcons);
  // 没传图标的软件、网址：彩色首字母，免得和「DQ Store」「浏览器」的图标混在一起
  function letterIcon(x) {
    return x.icon ? iconHtml('link', x.icon) : '<span class="app-ic ph-' + ((x.id || 0) % 8) + '"><span class="txt">' + esc(String(x.name).slice(0, 1)) + '</span></span>';
  }
  // 系统应用在后台改过的名称（电脑、手机分开），没改就用 def
  function sysName(key, def, mobile) {
    var a = (site.sysApps || {})[key] || {};
    return (mobile ? a.m_name : a.name) || def;
  }
  var iconHtml = window.DQIcons.html;
  function avatarHtml(src, name, cls) {
    var c = 'avatar' + (cls ? ' ' + cls : '');
    if (src) return '<span class="' + c + '"><img src="' + esc(src) + '" alt=""></span>';
    return '<span class="' + c + '">' + esc(String(name || '?').slice(0, 1)) + '</span>';
  }
  function coverHtml(cover, idx, icon) {
    if (cover) return '<img src="' + esc(cover) + '" alt="" loading="lazy">';
    return '<span class="cover-ph cover-ph-' + (idx % 7) + '">' + (icon || '') + '</span>';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function timeText(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dateText(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEK[d.getDay()]; }

  /* ---------- 终端 ---------- */
  // 后台配置的文字里 **xx** 显示为高亮
  function mark(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>'); }
  function termCommands(open) {
    var about = (D.about || []).map(mark);
    var stats = (D.stats || []).map(function (l) { return '<span class="ok">✓</span> ' + mark(l); });
    var links = (D.links || []).filter(function (l) { return l.type === 'link' && l.url; }).map(function (l) {
      var host = l.url.replace(/^https?:\/\//i, '').replace(/\/.*$/, '') || l.url;
      return '<span class="ok">→</span> ' + esc(l.name) + '  <a class="hl" ' + linkAttrs(l.url) + '>' + esc(host) + '</a>';
    });
    var cmds = {
      help: ['<span class="hl">直接输入想找的内容就行</span>，比如：我想看看关于小红书的文章、有没有好用的工具', '',
        '可用命令：', '  about     关于我', '  stats     一些数字', '  articles  打开文章', '  software  打开软件库', '  nav       打开浏览器（网址导航）',
        '  works     打开作品集', '  docs      打开文档', '  videos    视频作品', '  team      打开名片', '  links     各平台入口', '  date      现在几点', '  clear     清屏'],
      about: about.length ? about : ['<span class="dim">（还没有写介绍）</span>'],
      stats: stats.length ? stats : ['<span class="dim">（暂无数据）</span>'],
      links: links.length ? links : ['<span class="dim">（还没有添加链接）</span>'],
      videos: (D.videos || []).map(function (v, i) {
        return '<span class="dim">' + pad(i + 1) + '</span>  <a class="hl" ' + linkAttrs(v.url) + '>' + esc(v.title) + '</a> <span class="dim">' + esc(v.platform) + '</span>';
      }),
      whoami: [esc(site.owner || site.termUser)]
    };
    var actions = { docs: ['doc', '访达'], works: ['fx', '作品集'], team: ['team', '通讯录'], articles: ['notes', '文章'], software: ['store', '软件库'], nav: ['nav', '浏览器'] };
    return function run(v, print) {
      var cmd = v.toLowerCase().replace(/^\S+\s+--?/, '');
      if (cmd === 'clear') return 'clear';
      if (actions[cmd]) {
        print(['正在打开 ' + actions[cmd][1] + '…']);
        setTimeout(function () { open(actions[cmd][0]); }, 250);
      } else if (cmd === 'date') {
        var d = new Date();
        print([dateText(d) + ' ' + timeText(d)]);
      } else if (/^sudo\b/.test(cmd)) {
        print(['权限不足：这台电脑只有' + esc(site.owner || '站长') + '能动。']);
      } else if (cmds[cmd]) {
        print(cmds[cmd].length ? cmds[cmd] : ['<span class="dim">（空）</span>']);
      } else {
        ask(v.replace(/^(search|ask|find)\s+/i, ''), print);
      }
    };
  }
  // 不是命令就当成提问：在站内数据里搜索，列出找到的内容（可直接点开）
  function ask(q, print) {
    var key = String(q || '').trim().toLowerCase();
    var pool = [];
    function add(list, type, typeName, get) {
      (list || []).forEach(function (x) {
        var it = get(x);
        if (!it || !it.title) return;
        it.type = type; it.typeName = typeName;
        pool.push(it);
      });
    }
    add(D.articles, 'article', '文章', function (x) { return { id: x.id, title: x.title, desc: x.date, url: x.url }; });
    add(D.docs, 'doc', '文档', function (x) { return { id: x.id, title: x.title, desc: x.tag || x.source, url: x.url }; });
    add(D.navs, 'nav', '网址', function (x) { return { id: x.id, title: x.name, desc: x.summary || x.host, url: x.page }; });
    add(D.software, 'software', '软件', function (x) { return { id: x.id, title: x.name, desc: x.summary, url: x.url }; });
    add(D.works, 'work', '作品', function (x) { return { id: x.id, title: x.title, desc: x.grp, url: x.url }; });
    add(D.apps, 'app', '应用', function (x) { return { id: x.id, title: x.name, desc: x.mode === 'link' ? '' : '桌面应用', url: x.mode === 'link' ? x.url : '' }; });
    var hits = key ? pool.filter(function (r) {
      return [r.title, r.desc].join(' ').toLowerCase().indexOf(key) >= 0;
    }).slice(0, 8) : [];
    var lines = [];
    if (hits.length) {
      lines.push('找到 ' + hits.length + ' 个相关内容：');
      hits.forEach(function (r, i) {
        lines.push('<span class="dim">' + pad(i + 1) + '</span>  <span class="dim">[' + esc(r.typeName) + ']</span> <a class="hl" href="' + esc(r.url || '#') + '" data-rtype="' + r.type + '" data-rid="' + r.id + '">' + esc(r.title) + '</a>' +
          (r.desc ? ' <span class="dim">' + esc(String(r.desc).slice(0, 40)) + '</span>' : ''));
      });
    } else {
      lines.push('没找到「' + esc(q) + '」相关的内容，换个说法试试，或者输入 <span class="hl">help</span> 看看能做什么。');
    }
    print(lines);
  }

  function termHtml() {
    var u = esc(site.termUser);
    var lines = (D.about || []).map(function (l) { return '<p class="ln">' + mark(l) + '</p>'; }).join('');
    return '<div class="term-body">' +
      '<div class="term-out">' +
      '<p class="ln"><span class="prompt">' + u + '@os</span> <span class="dim">~</span> $ <span class="cmd">' + u + ' --about</span></p>' +
      '<p class="term-logo">██ ' + esc(site.name) + ' ██  v' + new Date().getFullYear() + '</p>' +
      lines +
      '<p class="ln">&nbsp;</p>' +
      '<p class="ln"><span class="dim"># 输入 help 查看可用命令，回车执行。</span></p>' +
      '</div>' +
      '<p class="ln term-inline"><span class="prompt">' + u + '@os</span>&nbsp;<span class="dim">~</span>&nbsp;$&nbsp;<input class="term-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="终端输入"></p>' +
      '</div>';
  }
  // scroller：负责滚动的容器
  // onResult(type, url, id)：点了搜索结果怎么打开（桌面开窗口，手机跳页面）
  function wireTerm(root, scroller, open, onResult) {
    var out = root.querySelector('.term-out');
    var inp = root.querySelector('.term-in');
    var run = termCommands(open);
    var history = [], hi = 0;
    function print(lines) {
      var added = lines.map(function (l) {
        var p = document.createElement('p');
        p.className = 'ln';
        p.innerHTML = l;
        out.appendChild(p);
        return p;
      });
      scroller.scrollTop = scroller.scrollHeight;
      return added;
    }
    root.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-rtype]');
      if (a && onResult) {
        e.preventDefault();
        trackClick('search:' + a.getAttribute('data-rtype'));
        onResult(a.getAttribute('data-rtype'), a.getAttribute('href'), +a.getAttribute('data-rid'));
        return;
      }
      if (!e.target.closest('a') && !String(window.getSelection())) inp.focus();
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (!history.length) return;
        e.preventDefault();
        hi = Math.max(0, Math.min(history.length, hi + (e.key === 'ArrowUp' ? -1 : 1)));
        inp.value = history[hi] || '';
        return;
      }
      if (e.key !== 'Enter') return;
      var v = inp.value.trim();
      print(['<span class="prompt">' + esc(site.termUser) + '@os</span> <span class="dim">~</span> $ <span class="cmd">' + esc(inp.value) + '</span>']);
      if (v) {
        history.push(v);
        hi = history.length;
        if (run(v, print) === 'clear') out.innerHTML = '';
      }
      inp.value = '';
      scroller.scrollTop = scroller.scrollHeight;
    });
    return inp;
  }

  /* ---------- 桌面应用：窗口里显示的内容 ---------- */
  // 注入到自定义 HTML 里的防护脚本：右键交给外层页面弹本站菜单，按全局设置拦截 F12
  function frameGuard() {
    var js = '';
    if (site.ctxMode !== 'native') {
      js += "document.addEventListener('contextmenu',function(e){if(e.target.closest('input,textarea'))return;e.preventDefault();" +
        "parent.postMessage({dqCtx:1,x:e.clientX,y:e.clientY},'*')});";
    }
    if (site.noDevtools) {
      js += "document.addEventListener('keydown',function(e){var k=(e.key||'').toUpperCase(),m=e.ctrlKey||e.metaKey;" +
        "if(k==='F12'||(m&&e.shiftKey&&'IJC'.indexOf(k)>=0&&k)||(e.metaKey&&e.altKey&&/Key[IJCU]/.test(e.code))||(e.ctrlKey&&!e.shiftKey&&k==='U'))e.preventDefault()},true);";
    }
    // 点 iframe 里任何地方都通知外层关掉菜单
    js += "document.addEventListener('pointerdown',function(){parent.postMessage({dqDown:1},'*')});";
    return '<script>' + js + '<\/script>';
  }


  // 自定义 HTML 放进沙箱 iframe：样式互不干扰，也碰不到本站的 Cookie；链接一律新窗口打开
  function appFrame(app) {
    if (app.mode === 'web') {
      // 外站网页加载前先显示「加载中」，加载完 iframe 淡入
      var frame = '<span class="frame-loading">加载中…</span><iframe src="' + esc(safeUrl(app.url)) + '" title="' + esc(app.name) + '" referrerpolicy="no-referrer-when-downgrade" allow="fullscreen; clipboard-write"' +
        ' onload="DQ.frameLoaded(this)"';
      if (+app.page_w > 0) {
        // 只显示网页的一部分：网页按 page_w×page_h 渲染，取景框只露出从 (crop_x, crop_y) 起 width×height 的区域
        return '<div class="crop-fit"><div class="crop-box" data-w="' + (+app.width) + '" data-h="' + (+app.height) + '" style="width:' + (+app.width) + 'px;height:' + (+app.height) + 'px">' +
          frame + ' style="width:' + (+app.page_w) + 'px;height:' + (+app.page_h) + 'px;left:' + (-app.crop_x) + 'px;top:' + (-app.crop_y) + 'px"></iframe>' +
          // 透明保护层：外站页面里的右键浏览器不让拦，盖一层后右键落在本站，也防止访客点掉卡片
          '<div class="frame-shield"></div></div></div>';
      }
      return frame + '></iframe>';
    }
    // 上传的 HTML 文件：先取回内容、注入和自定义 HTML 一样的防护脚本，再放进沙箱 iframe（空 srcdoc 加载完触发取内容）
    if (/^\/uploads\/apps\//.test(app.url || '')) {
      return '<span class="frame-loading">加载中…</span><iframe sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" srcdoc="" data-bundle="' + esc(app.url) +
        '" title="' + esc(app.name) + '" onload="DQ.loadBundle(this)"></iframe>';
    }
    var doc ='<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<base target="_blank">' + frameGuard() + '</head><body>' + (app.html || '') + '</body></html>';
    return '<iframe sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" srcdoc="' + esc(doc) + '" title="' + esc(app.name) + '"></iframe>';
  }

  // iframe 加载完：淡入，并移除前面的「加载中…」（它是绝对定位，不移除会一直浮在页面上）
  function frameLoaded(frame) {
    frame.classList.add('loaded');
    var tip = frame.previousElementSibling;
    if (tip && tip.classList.contains('frame-loading')) tip.remove();
  }

  // 上传的 HTML：<base> 指回文件所在目录，相对路径的 css / js 照常加载；链接新窗口打开
  function loadBundle(frame) {
    if (frame.dataset.done) return frameLoaded(frame);   // 第二次 load 是内容渲染完
    frame.dataset.done = '1';
    var url = frame.dataset.bundle;
    fetch(url).then(function (r) { return r.text(); }).then(function (html) {
      var head = '<base href="' + esc(url.replace(/[^/]*$/, '')) + '" target="_blank">' + frameGuard();
      frame.srcdoc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, function (m) { return m + head; }) : head + html;
    }, function () {
      frame.srcdoc = '<p style="font:14px sans-serif;color:#888;text-align:center;margin-top:40px">加载失败，请稍后再试</p>';
    });
  }

  // 裁剪取景框放不下时（手机、窗口缩小）等比缩小
  function fitCrop(root) {
    var fit = root.querySelector('.crop-fit');
    if (!fit) return;
    var box = fit.querySelector('.crop-box'), w = +box.dataset.w, h = +box.dataset.h;
    function apply() {
      var k = Math.min(1, fit.clientWidth / w, fit.clientHeight / h) || 1;
      box.style.transform = 'scale(' + k + ')';
      box.style.margin = ((fit.clientHeight - h * k) / 2) + 'px 0 0 ' + ((fit.clientWidth - w * k) / 2) + 'px';
    }
    apply();
    if (window.ResizeObserver) new ResizeObserver(apply).observe(fit);
  }

  /* ---------- 视频预览（有站内播放地址就内嵌播放，否则显示封面 + 去原站看） ---------- */
  var ql = null;
  function closeQuick() {
    if (!ql) return;
    ql.classList.remove('open');
    ql.querySelector('.ql-stage').innerHTML = '';   // 关掉时停止播放
  }
  function openQuick(v, idx) {
    if (!ql) {
      ql = document.createElement('div');
      ql.className = 'quicklook';
      ql.innerHTML = '<div class="ql-card"><button class="ql-close" type="button" aria-label="关闭">×</button>' +
        '<div class="ql-stage"></div><div class="ql-meta"><b></b><a target="_blank" rel="nofollow noopener">去原站看 ↗</a></div></div>';
      ql.addEventListener('click', function (e) {
        if (e.target === ql || e.target.closest('.ql-close')) closeQuick();
      });
      document.body.appendChild(ql);
    }
    var stage = ql.querySelector('.ql-stage');
    if (v.embed && /^https?:\/\//i.test(v.embed)) {
      stage.innerHTML = '<iframe src="' + esc(v.embed) + '" allow="fullscreen; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    } else {
      stage.innerHTML = coverHtml(v.cover, idx || 0, '<i class="fa-solid fa-play" style="font-size:44px"></i>');
    }
    ql.querySelector('.ql-meta b').textContent = v.title + (v.platform ? ' · ' + v.platform : '');
    ql.querySelector('.ql-meta a').href = safeUrl(v.url);
    ql.classList.add('open');
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeQuick();
  });

  /* ---------- 锁屏 ---------- */
  var UNLOCK_KEEP = 3 * 3600 * 1000;   // 解锁后 3 小时内刷新、再进来都不用再解锁
  function lockscreen(onUnlock) {
    var lock = document.getElementById('lockscreen');
    if (!lock) return onUnlock && onUnlock();
    var last = 0;
    try { last = +localStorage.getItem('dq_unlock') || 0; } catch (e) {}
    if (Date.now() - last < UNLOCK_KEEP) {
      lock.remove();
      document.body.classList.remove('is-locked');
      return onUnlock && onUnlock();
    }
    var lt = document.getElementById('lock-time');
    var ld = document.getElementById('lock-date');
    function tick() {
      var d = new Date();
      lt.textContent = timeText(d);
      ld.textContent = dateText(d);
    }
    tick();
    var timer = setInterval(tick, 10000);
    var done = false;
    function unlock() {
      if (done) return;
      done = true;
      clearInterval(timer);
      try { localStorage.setItem('dq_unlock', String(Date.now())); } catch (e) {}
      lock.classList.add('out');
      setTimeout(function () {
        lock.remove();
        document.body.classList.remove('is-locked');
        if (onUnlock) onUnlock();
      }, 520);
    }
    document.getElementById('lock-enter').addEventListener('click', unlock);
    window.addEventListener('keydown', function (e) {
      if (!done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); unlock(); }
    });
    // 手机上往上滑也能解锁
    var sy = null;
    lock.addEventListener('touchstart', function (e) { sy = e.touches[0].clientY; }, { passive: true });
    lock.addEventListener('touchend', function (e) {
      if (sy != null && sy - e.changedTouches[0].clientY > 60) unlock();
      sy = null;
    });
  }

  /* ---------- 手机上拉起 App ---------- */
  // iPhone：B站、X、微博、知乎的个人主页网址本身就是「通用链接」（各家在自己网站上声明过），
  //   按普通链接打开即可——装了 App 系统直接进 App，没装就打开网页，不弹窗也不会报「地址无效」，所以这里什么都不做。
  // 安卓：Chrome 内核的浏览器用 intent:// 地址，装了 App 就打开，没装自动跳回网页；
  //   国产浏览器对 intent 支持不一，照常打开网页，避免出错。微信会拦截一切唤起，也照常打开网页。
  // [匹配网址, 安卓包名, 生成 App 内路径（不含协议）, App 协议]
  var APP_LINKS = [
    [/^https?:\/\/space\.bilibili\.com\/(\d+)/i, 'tv.danmaku.bili', function (m) { return 'space/' + m[1]; }, 'bilibili'],
    [/^https?:\/\/(?:www\.|m\.)?bilibili\.com\/video\/(BV\w+)/i, 'tv.danmaku.bili', function (m) { return 'video/' + m[1]; }, 'bilibili'],
    [/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?!(?:intent|i|home|search|share|explore|settings)(?:[\/?#]|$))(\w{1,15})\/?(?:[?#].*)?$/i,
      'com.twitter.android', function (m) { return 'user?screen_name=' + m[1]; }, 'twitter'],
    [/^https?:\/\/(?:www\.|m\.)?weibo\.(?:com|cn)\/u\/(\d+)/i, 'com.sina.weibo', function (m) { return 'userinfo?uid=' + m[1]; }, 'sinaweibo'],
    [/^https?:\/\/(?:www\.)?xiaohongshu\.com\/user\/profile\/(\w+)/i, 'com.xingin.xhs', function (m) { return 'user/' + m[1]; }, 'xhsdiscover'],
    [/^https?:\/\/(?:www\.)?zhihu\.com\/people\/([\w-]+)/i, 'com.zhihu.android', function (m) { return 'people/' + m[1]; }, 'zhihu']
  ];
  var ua = navigator.userAgent;
  var androidChrome = /Android/i.test(ua) && /Chrome\/\d/.test(ua) &&
    !/MicroMessenger|QQ\/|MQQBrowser|UCBrowser|Quark|HuaweiBrowser|MiuiBrowser|VivoBrowser|HeyTapBrowser|OppoBrowser|baiduboxapp|SogouMobileBrowser|2345Browser|LieBaoFast/i.test(ua);
  // 安卓 Chrome 上认得出的主页链接换成 intent:// 打开，返回 true；其他情况返回 false，照常打开链接
  function openInApp(url) {
    if (!androidChrome) return false;
    for (var i = 0; i < APP_LINKS.length; i++) {
      var r = APP_LINKS[i], m = String(url).match(r[0]);
      if (!m) continue;
      location.href = 'intent://' + r[2](m) + '#Intent;scheme=' + r[3] + ';package=' + r[1] + ';S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
      return true;
    }
    return false;
  }

  /* ---------- 访问统计：页面浏览 / 点击，不用 Cookie ---------- */
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  // 这个 key 今天是不是第一次（本地记录，换天自动清空）；用来算「人数」
  function firstToday(key) {
    try {
      var s = JSON.parse(localStorage.getItem('dq_seen') || '{}');
      if (s.d !== today()) s = { d: today(), k: {} };
      if (s.k[key]) return 0;
      s.k[key] = 1;
      localStorage.setItem('dq_seen', JSON.stringify(s));
      return 1;
    } catch (e) { return 0; }
  }
  // 静态复刻版没有统计服务，上报直接丢弃（保留调用接口，行为不受影响）
  function send(qs) {}
  // p：home 或 article:ID
  function trackPage(p) {
    var land = 0, ref = '';
    try {
      if (!sessionStorage.getItem('dq_land')) { land = 1; sessionStorage.setItem('dq_land', '1'); }
    } catch (e) { land = 1; }
    if (land && document.referrer) { try { ref = new URL(document.referrer).hostname; } catch (e) {} }
    var qs = 'e=pv&p=' + encodeURIComponent(p) + '&u=' + firstToday('p:' + p) + '&v=' + firstToday('visit') + '&l=' + land + '&r=' + encodeURIComponent(ref);
    var idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 300); };
    idle(function () { send(qs); });
  }
  function trackClick(item) { send('e=click&i=' + encodeURIComponent(item)); }
  // 带 data-track 的元素点击时自动上报
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-track]');
    if (t) trackClick(t.getAttribute('data-track'));
  }, true);

  /* ---------- 右键 / 开发者工具防护（后台配置） ---------- */
  // 只能挡住快捷键和右键，从浏览器菜单打开开发者工具是拦不住的
  function protect() {
    if (site.ctxMode === 'off') {
      document.addEventListener('contextmenu', function (e) {
        if (!e.target.closest('input, textarea, .qr-long')) e.preventDefault();   // 二维码放行，手机长按才能识别
      });
    }
    if (!site.noDevtools) return;
    window.addEventListener('keydown', function (e) {
      var k = (e.key || '').toUpperCase(), mod = e.ctrlKey || e.metaKey;
      var block = k === 'F12'
        || (mod && e.shiftKey && ['I', 'J', 'C'].indexOf(k) >= 0)          // Ctrl+Shift+I/J/C
        || (e.metaKey && e.altKey && ['I', 'J', 'C', 'U'].indexOf(e.code.replace('Key', '')) >= 0)   // Mac ⌘⌥I/J/C/U
        || (e.ctrlKey && !e.shiftKey && k === 'U');                          // Ctrl+U 查看源代码
      if (block) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ---------- 电脑版 / 手机版：按屏幕宽度自动切换，不用手动刷新 ---------- */
  // 手机，或者窗口不超过 740px 宽，用手机版；结果记进 Cookie，服务端按它出页面
  function wantIos() {
    return /iPhone|iPod|Android.*Mobile|HarmonyOS.*Mobile|Windows Phone/i.test(navigator.userAgent) || window.innerWidth <= 740;
  }
  function autoView(isIos) {
    if (/[?&]preview=/.test(location.search)) return;   // 本地调试预览手机版时不自动切换
    function check() {
      var want = wantIos();
      document.cookie = 'dq_view=' + (want ? 'ios' : 'mac') + ';path=/;max-age=31536000;samesite=lax';
      if (want !== isIos) location.reload();
    }
    check();
    var t = null;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(check, 250); });
  }

  /* ---------- 版本由服务端按设备决定；旧链接里的 ?view= 参数去掉 ---------- */
  function cleanUrl() {
    if (!/[?&]view=/.test(location.search) || !history.replaceState) return;
    var q = location.search.replace(/([?&])view=[^&]*&?/, '$1').replace(/[?&]$/, '');
    history.replaceState(null, '', location.pathname + q + location.hash);
  }

  /* ---------- iOS 微信：禁止用户字体设置缩放页面 ---------- */
  (function () {
    if (!/MicroMessenger/i.test(navigator.userAgent)) return;
    function reset() {
      if (window.WeixinJSBridge && WeixinJSBridge.invoke) {
        WeixinJSBridge.invoke('setFontSizeCallback', { fontSize: 0 });
        WeixinJSBridge.on('menu:setfont', function () { WeixinJSBridge.invoke('setFontSizeCallback', { fontSize: 0 }); });
      }
    }
    if (typeof WeixinJSBridge === 'undefined') document.addEventListener('WeixinJSBridgeReady', reset, false);
    else reset();
  })();

  document.addEventListener('dragstart', function (e) {
    if (e.target && e.target.closest && e.target.closest('img, .desk-file')) e.preventDefault();
  });

  window.DQ = {
    data: D, site: site, page: PAGE, esc: esc, safeUrl: safeUrl, linkAttrs: linkAttrs, iconHtml: iconHtml, letterIcon: letterIcon, sysName: sysName, avatarHtml: avatarHtml,
    coverHtml: coverHtml, pad: pad, timeText: timeText, dateText: dateText, termHtml: termHtml, wireTerm: wireTerm, appFrame: appFrame, loadBundle: loadBundle, frameLoaded: frameLoaded, fitCrop: fitCrop,
    openQuick: openQuick, closeQuick: closeQuick, openInApp: openInApp, lockscreen: lockscreen, cleanUrl: cleanUrl, autoView: autoView, protect: protect, trackPage: trackPage, trackClick: trackClick
  };
})();
