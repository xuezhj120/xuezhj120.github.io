// 冬青 OS · 电脑版：窗口管理器 + 各 App + 桌面图标 + Dock
(function () {
  var D = DQ.data, site = DQ.site, esc = DQ.esc;
  var desktop = document.querySelector('.desktop');

  /* ================= 窗口管理器 ================= */
  var zTop = 10, openCount = 0, wins = {};

  function focusWin(el) { el.style.zIndex = ++zTop; }

  function dockItem(id) { return document.querySelector('.dock-item[data-app="' + id + '"]'); }

  function makeDraggable(el, bar) {
    var sx, sy, ox, oy, dragging = false;
    bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('.traffic, input, button, a')) return;
      if (el.classList.contains('max')) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY;
      ox = el.offsetLeft; oy = el.offsetTop;
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      el.style.left = Math.min(Math.max(ox + e.clientX - sx, 80 - el.offsetWidth), desktop.clientWidth - 80) + 'px';
      el.style.top = Math.min(Math.max(oy + e.clientY - sy, 0), desktop.clientHeight - 48) + 'px';
    });
    bar.addEventListener('pointerup', function () { dragging = false; });
    bar.addEventListener('dblclick', function (e) {
      if (!el.__noMax && !e.target.closest('.traffic, input, button, a')) toggleMax(el.__id);
    });
  }

  function addResizers(el) {
    var MIN_W = 340, MIN_H = 240;
    ['l', 'r', 'b', 'bl', 'br'].forEach(function (k) {
      var h = document.createElement('div');
      h.className = 'rz rz-' + k;
      el.appendChild(h);
      h.addEventListener('pointerdown', function (e) {
        if (el.classList.contains('max') || e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        focusWin(el);
        var sx = e.clientX, sy = e.clientY, r = el.getBoundingClientRect();
        var sl = el.offsetLeft, st = el.offsetTop, sw = r.width, sh = r.height;
        el.style.maxHeight = 'none';
        h.setPointerCapture(e.pointerId);
        function mv(e2) {
          var dx = e2.clientX - sx, dy = e2.clientY - sy;
          if (k.indexOf('r') >= 0) el.style.width = Math.min(Math.max(MIN_W, sw + dx), desktop.clientWidth - sl) + 'px';
          if (k.indexOf('l') >= 0) {
            var w = Math.min(Math.max(MIN_W, sw - dx), sl + sw);
            el.style.width = w + 'px';
            el.style.left = (sl + sw - w) + 'px';
          }
          if (k.indexOf('b') >= 0) el.style.height = Math.min(Math.max(MIN_H, sh + dy), desktop.clientHeight - st) + 'px';
        }
        function up() {
          h.removeEventListener('pointermove', mv);
          h.removeEventListener('pointerup', up);
        }
        h.addEventListener('pointermove', mv);
        h.addEventListener('pointerup', up);
      });
    });
  }

  function closeWin(id) {
    var el = wins[id];
    if (!el) return;
    if (el.__onClose) el.__onClose();
    el.classList.remove('open');
    setTimeout(function () { el.remove(); }, 180);
    delete wins[id];
    var d = dockItem(id);
    if (d) d.classList.remove('running');
  }

  // 最小化：缩小飞向 Dock
  function minimizeWin(id) {
    var el = wins[id];
    if (!el || el.__min) return;
    el.__min = true;
    var r = el.getBoundingClientRect(), d = document.querySelector('.dock').getBoundingClientRect();
    el.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
    el.style.transform = 'translate(' + (d.left + d.width / 2 - r.left - r.width / 2) + 'px,' + (d.top + 20 - r.top - r.height / 2) + 'px) scale(0.04)';
    el.style.opacity = '0';
    setTimeout(function () { if (el.__min) el.style.visibility = 'hidden'; }, 300);
  }

  function restoreWin(id) {
    var el = wins[id];
    if (!el) return;
    if (el.__min) {
      el.__min = false;
      el.style.visibility = '';
      void el.offsetWidth;
      el.style.transform = '';
      el.style.opacity = '';
      setTimeout(function () { el.style.transition = ''; }, 320);
    }
    focusWin(el);
  }

  function toggleMax(id) {
    var el = wins[id];
    if (!el) return;
    var dockTop = document.querySelector('.dock').getBoundingClientRect().top - desktop.getBoundingClientRect().top;
    var r = el.getBoundingClientRect();
    el.style.width = r.width + 'px';
    el.style.height = r.height + 'px';
    el.style.maxHeight = 'none';
    void el.offsetWidth;
    el.style.transition = 'left .32s ease, top .32s ease, width .32s ease, height .32s ease, border-radius .32s ease';
    if (!el.classList.contains('max')) {
      el.__rect = { l: el.offsetLeft + 'px', t: el.offsetTop + 'px', w: r.width + 'px', h: r.height + 'px' };
      el.classList.add('max');
      el.style.left = '0px';
      el.style.top = '0px';
      el.style.width = desktop.clientWidth + 'px';
      el.style.height = Math.max(240, dockTop - 10) + 'px';
    } else {
      el.classList.remove('max');
      var p = el.__rect || {};
      el.style.left = p.l; el.style.top = p.t; el.style.width = p.w; el.style.height = p.h;
    }
    setTimeout(function () { el.style.transition = ''; el.style.maxHeight = ''; }, 340);
    focusWin(el);
  }

  function openWin(id, app, pos) {
    if (wins[id]) { restoreWin(id); return wins[id]; }
    var el = document.createElement('section');
    el.className = 'window' + (app.klass ? ' ' + app.klass : '');
    el.__id = id;
    var W = Math.min(app.width || 720, desktop.clientWidth - 32);
    el.style.width = W + 'px';
    if (app.height) el.style.height = 'min(' + app.height + 'px, calc(100% - 120px))';
    el.innerHTML = '<header class="win-bar"><span class="traffic">' +
      '<button class="t-close" title="关闭"></button>' +
      (app.noMin ? '' : '<button class="t-min" title="最小化"></button>') +
      (app.noMax ? '' : '<button class="t-max" title="最大化"></button>') + '</span>' +
      (app.barHtml || '<span class="win-title">' + esc(app.title) + '</span>') + '</header>' +
      '<div class="win-body">' + app.html + '</div>';
    desktop.appendChild(el);

    // 级联摆放，传了 pos 就按 pos
    var n = openCount++ % 7;
    var x = (desktop.clientWidth - W) / 2 + (n - 2) * 36, y = 48 + n * 30;
    if (app.pos === 'big') { x = (desktop.clientWidth - W) / 2; y = 14; }
    if (pos) { x = pos.x; y = pos.y; }
    el.style.left = Math.max(8, Math.min(x, desktop.clientWidth - W - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, desktop.clientHeight - 120)) + 'px';

    var bar = el.querySelector('.win-bar');
    el.querySelector('.t-close').addEventListener('click', function (e) { e.stopPropagation(); closeWin(id); });
    if (!app.noMin) el.querySelector('.t-min').addEventListener('click', function (e) { e.stopPropagation(); minimizeWin(id); });
    if (!app.noMax) el.querySelector('.t-max').addEventListener('click', function (e) { e.stopPropagation(); toggleMax(id); });
    el.__noMax = !!app.noMax;
    el.addEventListener('pointerdown', function () { focusWin(el); });
    makeDraggable(el, bar);
    addResizers(el);
    wins[id] = el;
    focusWin(el);
    void el.offsetWidth;
    requestAnimationFrame(function () { el.classList.add('open'); });
    var d = dockItem(id);
    if (d) d.classList.add('running');
    if (app.onClose) el.__onClose = app.onClose;
    if (app.wire) app.wire(el);
    return el;
  }

  /* ================= 各 App ================= */
  var APPS = {};

  // 终端 · 关于我
  APPS.term = {
    title: site.termUser + ' —— -zsh —— 80×24', klass: 'app-term', width: 600, height: 420, html: DQ.termHtml(),
    wire: function (el) {
      var inp = DQ.wireTerm(el.querySelector('.term-body'), el.querySelector('.win-body'), openApp, openResult);
      setTimeout(function () { inp.focus({ preventScroll: true }); }, 400);
    }
  };

  // 访达 · 文档（左侧按标签筛选，顶部搜索）
  var docs = D.docs || [];
  var tags = docs.reduce(function (t, d) { var k = d.tag || '其他'; if (t.indexOf(k) < 0) t.push(k); return t; }, []);
  APPS.doc = {
    title: DQ.sysName('finder', '文档'), klass: 'app-finder', width: 760, height: 480,
    barHtml: '<div class="bar-tools"><span class="navs"><i class="fa-solid fa-chevron-left"></i><i class="fa-solid fa-chevron-right dis"></i></span>' +
      '<span class="ttl">文档</span><span class="sp"></span><input class="bar-search" type="search" placeholder="搜索" aria-label="搜索文档"></div>',
    html: '<div class="finder"><nav class="finder-side"><p class="grp">个人收藏</p>' +
      '<button class="it on" type="button" data-tag=""><i class="fa-solid fa-folder"></i>全部</button>' +
      (tags.length ? '<p class="grp">标签</p>' : '') +
      tags.map(function (t) { return '<button class="it" type="button" data-tag="' + esc(t) + '"><i class="fa-solid fa-folder"></i>' + esc(t) + '</button>'; }).join('') +
      '</nav><div class="finder-list"><div class="fl-head"><span>名称</span><span>来源</span><span>标签</span></div>' +
      docs.map(function (d) {
        return '<a class="fl-row" data-track="doc:' + d.id + '"' + (d.article ? ' data-article' : '') + ' data-tag="' + esc(d.tag || '其他') + '" data-q="' + esc(d.title.toLowerCase()) + '" ' + (d.article ? 'href="' + esc(d.url) + '"' : DQ.linkAttrs(d.url)) + '>' +
          '<span class="nm"><i class="' + (d.article ? 'fa-solid fa-newspaper' : 'fa-regular fa-file-lines') + '"></i><b>' + esc(d.title) + '</b></span>' +
          '<span class="c2">' + esc(d.source || '链接') + '</span><span class="c3">' + esc(d.tag || '其他') + '</span></a>';
      }).join('') +
      (docs.length ? '' : '<div class="fl-empty">还没有文档</div>') +
      '</div></div><p class="finder-status"><b class="doc-count">' + docs.length + '</b> 个项目</p>',
    wire: function (el) {
      var tag = '', q = '';
      function apply() {
        var n = 0;
        el.querySelectorAll('.fl-row').forEach(function (r) {
          var show = (!tag || r.dataset.tag === tag) && (!q || r.dataset.q.indexOf(q) >= 0);
          r.style.display = show ? '' : 'none';
          if (show) n++;
        });
        el.querySelector('.doc-count').textContent = n;
      }
      el.querySelectorAll('[data-tag].it').forEach(function (b) {
        b.addEventListener('click', function () {
          tag = b.dataset.tag;
          el.querySelectorAll('.it').forEach(function (x) { x.classList.toggle('on', x === b); });
          apply();
        });
      });
      el.querySelector('.bar-search').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); apply(); });
      // 从文章同步过来的文档：用文章窗口打开
      el.querySelector('.finder-list').addEventListener('click', function (e) {
        var row = e.target.closest('.fl-row[data-article]');
        if (!row) return;
        e.preventDefault();
        READERS.notes.show(row.getAttribute('href'), true);
      });
    }
  };

  // 浏览器 · 作品集（每个分组一个标签页，点作品在新标签页内预览）
  var works = D.works || [];
  var groups = works.reduce(function (g, w) { if (g.indexOf(w.grp) < 0) g.push(w.grp); return g; }, []);
  if (!groups.length) groups = ['作品集'];
  function worksPane(g, gi) {
    var list = works.filter(function (w) { return w.grp === g; });
    return '<div class="web-pane" data-pane="' + gi + '"' + (gi ? ' style="display:none"' : '') + '><div class="ws-site">' +
      '<div class="ws-nav">' + DQ.avatarHtml(site.avatar, site.owner) + '<span class="wm">' + esc(site.owner) + '</span><span class="ws-pill">' + esc(g) + '</span></div>' +
      '<h1 class="ws-h">' + (site.headline || esc(g)) + '</h1>' +
      '<p class="ws-sub">' + list.length + ' 个作品，点击卡片在新标签页里打开。</p>' +
      (list.length ? '<div class="ws-grid">' + list.map(function (w, i) {
        return '<div class="ws-card" data-track="work:' + w.id + '" data-mode="' + esc(w.open_mode || 'window') + '" data-url="' + esc(DQ.safeUrl(w.url)) + '" data-title="' + esc(w.title) + '">' +
          '<span class="cov">' + DQ.coverHtml(w.cover, i + gi, '<i class="fa-regular fa-image"></i>') + '</span>' +
          '<span class="ws-row"><span class="ws-idx">' + DQ.pad(i + 1) + '</span><span class="nm">' + esc(w.title) + '</span><span class="ws-go">→</span></span></div>';
      }).join('') + '</div>' : '<div class="ws-empty">这个分组还没有作品</div>') +
      '</div></div>';
  }
  APPS.fx = {
    title: DQ.sysName('works', '作品集'), klass: 'app-web', width: 980, height: 660,
    html: '<div class="web-tabbar">' + groups.map(function (g, i) {
      return '<button class="web-tab' + (i ? '' : ' on') + '" type="button" data-pane="' + i + '"><span class="tab-title">' + esc(g) + '</span></button>';
    }).join('') + '</div><div class="web-page">' + groups.map(worksPane).join('') + '</div>',
    wire: function (el) {
      var tabbar = el.querySelector('.web-tabbar'), page = el.querySelector('.web-page');
      function activate(key) {
        tabbar.querySelectorAll('.web-tab').forEach(function (t) { t.classList.toggle('on', t.dataset.pane === key); });
        page.querySelectorAll('.web-pane').forEach(function (p) { p.style.display = p.dataset.pane === key ? '' : 'none'; });
      }
      tabbar.addEventListener('click', function (e) {
        var t = e.target.closest('.web-tab');
        if (!t) return;
        if (e.target.closest('.tab-close')) {
          var wasOn = t.classList.contains('on');
          var pane = page.querySelector('.web-pane[data-pane="' + t.dataset.pane + '"]');
          if (pane) pane.remove();
          t.remove();
          if (wasOn) activate('0');
          return;
        }
        activate(t.dataset.pane);
      });
      var seq = 0;
      page.addEventListener('click', function (e) {
        var card = e.target.closest('.ws-card');
        if (!card) return;
        var url = card.dataset.url;
        if (url === '#') return;
        // 后台选了「跳转」就去原网站；否则在作品集里开一个标签页显示
        if (card.dataset.mode === 'link') {
          window.open(url, '_blank', 'noopener');
          return;
        }
        var exist = tabbar.querySelector('.web-tab[data-url="' + CSS.escape(url) + '"]');
        if (exist) return activate(exist.dataset.pane);
        var key = 'p' + (++seq);
        var tab = document.createElement('button');
        tab.className = 'web-tab';
        tab.type = 'button';
        tab.dataset.pane = key;
        tab.dataset.url = url;
        tab.innerHTML = '<span class="tab-title">' + esc(card.dataset.title) + '</span><span class="tab-close" title="关闭标签">×</span>';
        tabbar.appendChild(tab);
        var pane = document.createElement('div');
        pane.className = 'web-pane preview';
        pane.dataset.pane = key;
        pane.innerHTML = '<span class="frame-loading">加载中…</span><iframe src="' + esc(url) + '" title="' + esc(card.dataset.title) + '" onload="DQ.frameLoaded(this)"></iframe>';
        if (window.DQGuardFrame) window.DQGuardFrame(pane.querySelector('iframe'));
        page.appendChild(pane);
        activate(key);
        tabbar.scrollLeft = tab.offsetLeft;
      });
    }
  };

  function fallbackCopy(text) {
    var t = document.createElement('textarea');
    t.value = text;
    t.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); } catch (e) {}
    t.remove();
  }

  /* ---------- 阅读类窗口（文章 / 软件 / 导航）：左边列表，右边详情；网址跟着当前内容走，可直接分享 ---------- */
  var homeTitle = site.title || document.title, fromPop = false;
  var preload = document.getElementById('dq-preload');
  var READERS = {};
  function makeReader(id, cfg) {
    var cache = {};
    READERS[id] = cfg;
    APPS[id] = {
      // 默认开得大一些（会自动限制在桌面范围内）；标题栏左边的按钮收起 / 展开列表
      title: cfg.title, klass: 'app-notes ' + (cfg.klass || ''), width: 1760, height: 1400, pos: 'big',
      barHtml: cfg.barHtml || ('<button class="nt-toggle" type="button" title="收起 / 展开列表"><i class="fa-solid fa-table-columns"></i></button><span class="win-title">' + esc(cfg.title) + '</span>'),
      html: '<div class="notes ar-scope"><nav class="nt-list">' + cfg.side() + '</nav><div class="nt-view">' + cfg.home() + '</div></div>',
      wire: function (el) {
        var box = el.querySelector('.notes');
        var fold = cfg.foldDefault ? '1' : '0';
        try { fold = localStorage.getItem('dq_fold_' + id) || fold; } catch (e) {}
        if (fold === '1') box.classList.add('folded');
        var toggle = el.querySelector('.nt-toggle');
        if (toggle) toggle.addEventListener('click', function (e) {
          e.stopPropagation();
          box.classList.toggle('folded');
          try { localStorage.setItem('dq_fold_' + id, box.classList.contains('folded') ? '1' : '0'); } catch (err) {}
        });
        el.addEventListener('click', function (e) {
          var a = e.target.closest('a[data-rd]');
          if (!a) return;
          e.preventDefault();
          var href = a.getAttribute('href');
          if (href === cfg.base) cfg.goHome(true); else cfg.show(href, true);
        });
        if (cfg.wire) cfg.wire(el);
      },
      onClose: function () {
        // 后退触发的关窗不再写历史，否则会把「前进」那一步冲掉
        if (!fromPop && location.pathname.indexOf(cfg.base) === 0) history.pushState(null, '', '/');
        document.title = homeTitle;
      }
    };
    function setView(url, html, title) {
      var el = wins[id];
      if (!el) return;
      el.querySelectorAll('.nt-item[href]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('href') === url); });
      var view = el.querySelector('.nt-view');
      view.innerHTML = url === cfg.base ? html
        : '<div class="ar-wrap">' + (cfg.back ? '<a class="rd-back" href="' + cfg.base + '" data-rd>← ' + esc(cfg.back) + '</a>' : '') + html + '</div>';
      view.scrollTop = 0;
      el.classList.toggle('has-doc', url !== cfg.base);
      if (title) document.title = title;
    }
    cfg.goHome = function (push) {
      if (!wins[id]) openApp(id);
      if (push && location.pathname !== cfg.base) history.pushState({ from: location.pathname }, '', cfg.base);
      setView(cfg.base, cfg.home(), cfg.title + ' - ' + homeTitle);
    };
    // push=true：点击切换，写入浏览器历史；false：前进后退或进来时已经在这个网址
    cfg.show = function (url, push) {
      if (!wins[id]) openApp(id);
      if (push && location.pathname !== url) history.pushState({ from: location.pathname }, '', url);
      if (cache[url]) return setView(url, cache[url].html, cache[url].docTitle);
      // 静态复刻版：详情内容打包在 parts.js 里，直接取用；没有再走接口
      var local = (window.DQ_PARTS || {})[url];
      if (local) {
        cache[url] = local;
        if (cfg.track) cfg.track(local);
        return setView(url, local.html, local.docTitle);
      }
      var view = wins[id].querySelector('.nt-view');
      view.classList.add('loading');
      fetch(url + '?part=1', { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          view.classList.remove('loading');
          if (j.code !== 0) return;
          cache[url] = j.data;
          if (cfg.track) cfg.track(j.data);
          if (location.pathname === url || !push) setView(url, j.data.html, j.data.docTitle);
        })
        .catch(function () { view.classList.remove('loading'); });
    };
    cfg.prime = function (url, html, title) { cache[url] = { html: html, docTitle: title }; };
  }

  // 文章
  var articles = D.articles || [];
  makeReader('notes', {
    base: '/article', title: DQ.sysName('notes', '文章'), klass: 'app-article',
    // 右上角：在新页面打开、复制链接（正在看某篇文章时才显示）
    barHtml: '<button class="nt-toggle" type="button" title="收起 / 展开列表"><i class="fa-solid fa-table-columns"></i></button><span class="win-title">文章</span>' +
      '<span class="nt-acts"><span class="nt-copied">已复制链接</span>' +
      '<button type="button" data-act="copy" title="复制文章链接"><i class="fa-solid fa-link"></i></button>' +
      '<button type="button" data-act="open" title="在新页面打开"><i class="fa-solid fa-arrow-up-right-from-square"></i></button></span>',
    wire: function (el) {
      el.querySelectorAll('.nt-acts [data-act]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var path = location.pathname;
          if (path.indexOf('/article/') !== 0) return;
          if (b.getAttribute('data-act') === 'open') return window.open(path + '?read=1', '_blank', 'noopener');
          var url = location.origin + path, tip = el.querySelector('.nt-copied');
          var done = function () { tip.classList.add('show'); setTimeout(function () { tip.classList.remove('show'); }, 1500); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url); done(); });
          else { fallbackCopy(url); done(); }
        });
      });
    },
    side: function () {
      return articles.length ? articles.map(function (a) {
        return '<a class="nt-item" href="' + esc(a.url) + '" data-rd><b>' + esc(a.title) + '</b><time>' + esc(a.date) + '</time></a>';
      }).join('') : '<p class="nt-none">还没有文章</p>';
    },
    home: function () { return '<div class="nt-empty"><i class="fa-solid fa-newspaper"></i><p>选一篇文章开始阅读</p></div>'; },
    track: function (d) { DQ.trackPage('article:' + d.id); }
  });

  // 软件下载
  var softs = D.software || [];
  function softIcon(x, cls) {
    return x.icon ? '<img class="sw-icon ' + cls + '" src="' + esc(x.icon) + '" alt="" loading="lazy">'
      : '<span class="sw-icon ' + cls + ' sw-icon-ph ph-' + ((x.id || 0) % 8) + '">' + esc(String(x.name).slice(0, 1)) + '</span>';
  }
  // 软件下载：格子 + 顶部搜索，点格子看详情和下载
  var softQuery = '';
  makeReader('store', {
    base: '/software', title: DQ.sysName('store', 'DQ Store'), klass: 'app-store no-side', back: '全部软件',
    barHtml: '<span class="win-title sf-title">' + esc(DQ.sysName('store', 'DQ Store')) + '</span>' +
      '<label class="sf-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" placeholder="搜索软件" autocomplete="off" spellcheck="false"></label>',
    side: function () { return ''; },
    home: function () {
      var q = softQuery.toLowerCase();
      var list = softs.filter(function (x) { return !q || [x.name, x.summary, (x.plats || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0; });
      return '<div class="sf-start st-start"><div class="sf-box st-box"><h2>' + (q ? '搜索结果' : '全部软件') + '<small>' + list.length + ' 个</small></h2>' +
        (list.length ? '<div class="st-grid">' + list.map(function (x) {
          return '<a class="st-card" href="' + esc(x.url) + '" data-rd>' + softIcon(x, 'sw-icon-sm') +
            '<b>' + esc(x.name) + '</b><small>' + esc(x.summary || '') + '</small>' +
            '<em>' + (x.version ? '<i>v' + esc(x.version) + '</i>' : '') + (x.plats || []).map(function (p) { return '<i>' + esc(p) + '</i>'; }).join('') + '</em>' +
            '<span class="st-get">查看下载</span></a>';
        }).join('') + '</div>' : '<p class="sf-none">' + (softs.length ? '没有找到「' + esc(softQuery) + '」' : '还没有软件') + '</p>') +
        '</div></div>';
    },
    wire: function (el) {
      var input = el.querySelector('.sf-search input');
      input.addEventListener('input', function () {
        softQuery = input.value.trim();
        READERS.store.goHome(location.pathname !== '/software');
      });
    }
  });

  // 浏览器（Safari 样式）：起始页显示网址导航；顶部搜索框筛选，输入网址回车直接打开
  var navs = D.navs || [];
  var navCats = navs.reduce(function (c, n) { var k = n.category || '其他'; if (c.indexOf(k) < 0) c.push(k); return c; }, []);
  var navCat = '', navQuery = '';
  var TILE_COLORS = ['#2f6df6', '#ff7a1a', '#14a44d', '#e2364c', '#8b5cf6', '#0ea5b7', '#f2b705', '#475569'];
  function navTile(n) {
    var ic = n.icon ? '<img src="' + esc(n.icon) + '" alt="" loading="lazy">'
      : '<b style="background:' + TILE_COLORS[(n.id || 0) % TILE_COLORS.length] + '">' + esc(String(n.name).slice(0, 1)) + '</b>';
    // 先进本站的介绍页（利于 SEO，也能看介绍），介绍页里再点「访问」去目标网站
    var qr = n.type === 'qrcode' && n.qrcode ? ' data-qr="' + esc(n.qrcode) + '"' : '';
    return '<a class="sf-tile" href="' + esc(n.page) + '" data-rd' + qr + (qr ? '' : ' title="' + esc(n.summary || n.host) + '"') + '>' +
      (qr ? '<i class="fa-solid fa-qrcode sf-qr-mark"></i>' : '') +
      '<span class="sf-ic">' + ic + '</span><span class="sf-name">' + esc(n.name) + '</span></a>';
  }
  function navMatch(n) {
    var q = navQuery.toLowerCase();
    return !q || [n.name, n.summary, n.host, n.category].join(' ').toLowerCase().indexOf(q) >= 0;
  }
  makeReader('nav', {
    base: '/nav', title: DQ.sysName('safari', '浏览器'), klass: 'app-safari', back: '个人收藏', foldDefault: true,
    barHtml: '<button class="nt-toggle" type="button" title="边栏"><i class="fa-solid fa-table-columns"></i></button>' +
      '<span class="sf-navs"><button type="button" data-hist="-1" title="后退"><i class="fa-solid fa-chevron-left"></i></button><button type="button" data-hist="1" title="前进"><i class="fa-solid fa-chevron-right"></i></button></span>' +
      '<label class="sf-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" placeholder="搜索或输入网站名称" autocomplete="off" spellcheck="false"></label>',
    side: function () {
      return '<p class="sf-side-title">个人收藏</p><button class="nt-item nv-cat on" type="button" data-cat="">全部</button>' + navCats.map(function (c) {
        return '<button class="nt-item nv-cat" type="button" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('');
    },
    home: function () {
      var list = navs.filter(function (n) { return (!navCat || (n.category || '其他') === navCat) && navMatch(n); });
      // 「全部」且没在搜索：按分类一组一组显示
      if (!navCat && !navQuery && list.length) {
        return '<div class="sf-start"><div class="sf-box">' + navCats.map(function (c) {
          var items = list.filter(function (n) { return (n.category || '其他') === c; });
          return '<section class="sf-group"><h2>' + esc(c) + '<small>' + items.length + '</small></h2><div class="sf-grid">' + items.map(navTile).join('') + '</div></section>';
        }).join('') + '</div></div>';
      }
      var title = navQuery ? '搜索结果' : navCat;
      return '<div class="sf-start"><div class="sf-box"><h2>' + esc(title) + '</h2>' +
        (list.length ? '<div class="sf-grid">' + list.map(navTile).join('') + '</div>'
          : '<p class="sf-none">' + (navs.length ? '没有找到「' + esc(navQuery) + '」，回车可以直接打开这个网址' : '还没有收藏网址') + '</p>') +
        '</div></div>';
    },
    wire: function (el) {
      el.querySelector('.nt-list').addEventListener('click', function (e) {
        var b = e.target.closest('.nv-cat');
        if (!b) return;
        navCat = b.getAttribute('data-cat');
        el.querySelectorAll('.nv-cat').forEach(function (x) { x.classList.toggle('on', x === b); });
        READERS.nav.goHome(true);
      });
      // 二维码类（小程序等）：鼠标移上去在旁边弹出二维码；浮层挂在 body 上，不会被窗口裁掉
      var pop = null;
      el.addEventListener('mouseover', function (e) {
        var t = e.target.closest('.sf-tile[data-qr]');
        if (!t || (pop && pop.dqFor === t)) return;
        if (pop) pop.remove();
        pop = document.createElement('div');
        pop.className = 'sf-qr-pop';
        pop.dqFor = t;
        pop.innerHTML = '<img alt=""><b></b><small>微信扫码打开</small>';
        pop.querySelector('img').src = t.getAttribute('data-qr');
        pop.querySelector('b').textContent = t.querySelector('.sf-name').textContent;
        document.body.appendChild(pop);
        var r = t.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
        var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
        var y = r.top - h - 10 > 8 ? r.top - h - 10 : r.bottom + 10;   // 上面放不下就放下面
        pop.style.left = x + 'px';
        pop.style.top = y + 'px';
      });
      el.addEventListener('mouseout', function (e) {
        var t = e.target.closest('.sf-tile[data-qr]');
        if (t && pop && pop.dqFor === t && !t.contains(e.relatedTarget)) { pop.remove(); pop = null; }
      });
      el.addEventListener('click', function () { if (pop) { pop.remove(); pop = null; } });
      el.querySelectorAll('[data-hist]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          if (b.getAttribute('data-hist') === '1') return history.forward();
          // 上一页也在浏览器窗口里（从列表点进来的）才真的后退；直接打开介绍页进来的，后退回导航列表，不关窗口
          var from = history.state && history.state.from;
          if (from && from.indexOf('/nav') === 0) history.back();
          else if (location.pathname !== '/nav') READERS.nav.goHome(true);
        });
      });
      var input = el.querySelector('.sf-search input');
      input.addEventListener('input', function () {
        navQuery = input.value.trim();
        READERS.nav.goHome(location.pathname !== '/nav');
      });
      input.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var v = input.value.trim();
        if (!v) return;
        // 像网址（有点、没空格）就直接打开，否则打开第一个搜索结果
        if (/^[^\s]+\.[^\s]+$/.test(v)) return window.open(/^https?:\/\//i.test(v) ? v : 'https://' + v, '_blank', 'noopener');
        var first = navs.filter(navMatch)[0];
        if (first) READERS.nav.show(first.page, true);
      });
    }
  });

  // 浏览器前进 / 后退：交给对应的窗口；回到首页就关掉阅读窗口
  window.addEventListener('popstate', function () {
    var p = location.pathname, hit = false;
    Object.keys(READERS).forEach(function (id) {
      var cfg = READERS[id];
      if (p === cfg.base) { cfg.goHome(false); hit = true; }
      else if (p.indexOf(cfg.base + '/') === 0) { cfg.show(p, false); hit = true; }
    });
    if (hit) return;
    fromPop = true;
    Object.keys(READERS).forEach(function (id) { if (wins[id]) closeWin(id); });
    fromPop = false;
  });

  // 通讯录 · 名片
  var contacts = D.contacts || [];
  function ctCard(c, i) {
    var act = function (href, icon, label) {
      return href ? '<a class="ct-action" href="' + esc(href) + '" title="' + label + '"><i class="' + icon + '"></i></a>'
        : '<span class="ct-action off"><i class="' + icon + '"></i></span>';
    };
    var fields = [['简介', c.bio], ['坐标', c.location], ['电话', c.phone], ['邮箱', c.email]].filter(function (f) { return f[1]; });
    return '<div class="ct-card" data-card="' + c.id + '"' + (i ? ' style="display:none"' : '') + '>' +
      DQ.avatarHtml(c.avatar, c.name) + '<h3>' + esc(c.name) + '</h3><p class="role">' + esc(c.role) + '</p>' +
      '<div class="ct-actions">' + act(c.phone ? 'sms:' + c.phone : '', 'fa-solid fa-comment', '信息') + act(c.phone ? 'tel:' + c.phone : '', 'fa-solid fa-phone', '电话') +
      act(c.email ? 'mailto:' + c.email : '', 'fa-solid fa-envelope', '邮件') + '</div>' +
      (fields.length ? '<div class="ct-group">' + fields.map(function (f) {
        return '<div class="fld"><span class="k">' + f[0] + '</span><span class="v">' + esc(f[1]) + '</span></div>';
      }).join('') + '</div>' : '') + '</div>';
  }
  APPS.team = {
    title: DQ.sysName('contacts', '通讯录'), klass: 'app-ct', width: 660, height: 560,
    html: '<div class="contacts"><nav class="ct-list">' + contacts.map(function (c, i) {
      return '<button class="ct-item' + (i ? '' : ' on') + '" type="button" data-ct="' + c.id + '">' + DQ.avatarHtml(c.avatar, c.name) + '<span>' + esc(c.name) + '</span></button>';
    }).join('') + '<p class="ct-count">' + contacts.length + ' 张名片</p></nav><div class="ct-detail">' + contacts.map(ctCard).join('') + '</div></div>',
    wire: function (el) {
      el.querySelectorAll('.ct-item').forEach(function (b) {
        b.addEventListener('click', function () {
          el.querySelectorAll('.ct-item').forEach(function (x) { x.classList.toggle('on', x === b); });
          el.querySelectorAll('.ct-card').forEach(function (c) { c.style.display = c.dataset.card === b.dataset.ct ? '' : 'none'; });
        });
      });
    }
  };

  // 二维码小窗：每个二维码类型的链接一个
  (D.links || []).forEach(function (l) {
    if (l.type !== 'qrcode') return;
    APPS['qr' + l.id] = {
      title: l.tip || l.name, width: 320,
      html: '<div class="qr-win">' + (l.qrcode ? '<img src="' + esc(l.qrcode) + '" alt="二维码">' : '<div class="qr-none">还没有放二维码图片<br>把图片放进 uploads/ 后填到 os-data.js 的 links 里</div>') + '<p>手机扫一扫 · ' + esc(l.name) + '</p></div>'
    };
  });

  // 桌面应用：网址 / 自定义 HTML 都用浏览器窗口打开；跳转类型不建窗口
  var apps = D.apps || [];
  apps.forEach(function (a) {
    if (a.mode === 'link') return;
    var crop = a.mode === 'web' && +a.page_w > 0;
    APPS['app' + a.id] = {
      title: a.name, klass: 'app-web', width: (+a.width || 900) + (crop ? 2 : 0), height: (+a.height || 620) + 46,   // 46 = 标题栏
      noMin: a.win_min == 0, noMax: a.win_max == 0,
      html: '<div class="app-frame' + (crop ? ' is-crop' : '') + '">' + DQ.appFrame(a) + '</div>',
      wire: crop ? function (el) { DQ.fitCrop(el); } : null
    };
  });
  function launch(a) {
    DQ.trackClick('app:' + a.id);
    if (a.mode === 'link') window.open(DQ.safeUrl(a.url), '_blank', 'noopener');
    else openApp('app' + a.id);
  }

  // 终端搜索结果：文章 / 软件 / 导航开对应窗口，应用按它的打开方式，视频预览，其余新窗口打开
  function openResult(type, url, id) {
    var pick = function (list) { return list.filter(function (x) { return x.id === id; })[0]; };
    if (type === 'article') return READERS.notes.show(url, true);
    if (type === 'software') return READERS.store.show(url, true);
    if (type === 'nav') return READERS.nav.show(url, true);
    if (type === 'app' && pick(apps)) return launch(pick(apps));
    if (type === 'video' && pick(videos)) return DQ.openQuick(pick(videos), videos.indexOf(pick(videos)));
    if (url) window.open(DQ.safeUrl(url), '_blank', 'noopener');
  }

  function openApp(id, pos) {
    var app = APPS[id];
    return app ? openWin(id, app, pos) : null;
  }

  /* ================= 视频（窗口里按格子列出全部视频） ================= */
  var videos = D.videos || [], links = D.links || [];
  APPS.videos = {
    title: DQ.sysName('videos', '视频'), klass: 'app-videos', width: 900, height: 600,
    html: '<div class="vd-grid">' + (videos.length ? videos.map(function (v, i) {
      return '<a class="vd-card" data-vi="' + i + '" ' + DQ.linkAttrs(v.url) + '><span class="vd-cover">' + DQ.coverHtml(v.cover, i) +
        '<span class="pl">▶</span>' + (v.platform ? '<span class="plat">' + esc(v.platform) + '</span>' : '') + '</span><b>' + esc(v.title) + '</b></a>';
    }).join('') : '<p class="vd-none">还没有视频</p>') + '</div>',
    wire: function (el) {
      el.addEventListener('click', function (e) {
        var c = e.target.closest('.vd-card');
        if (!c) return;
        e.preventDefault();
        var v = videos[c.dataset.vi];
        DQ.trackClick('video:' + v.id);
        DQ.openQuick(v, +c.dataset.vi);
      });
    }
  };

  /* ================= 桌面、Dock 上放什么（后台「桌面布局」） ================= */
  var SYS = site.sysList || {};   // 系统应用清单（服务端 SysAppService）：窗口 key => [图标, 电脑默认名, 手机默认名]
  function byId(list, id) { return (list || []).filter(function (x) { return String(x.id) === String(id); })[0]; }
  // key（sys:term、app:3、link:2、video:5、article:7、doc:6、soft:4、nav:9）→ 名称、图标、对应窗口、打开方式
  function item(key) {
    var p = String(key).split(':'), t = p[0], id = p[1], x;
    if (t === 'sys' && SYS[id]) return { name: DQ.sysName(SYS[id][0], SYS[id][1]), ic: DQ.iconHtml(SYS[id][0]), win: id, track: 'sys:' + id, open: function () { openApp(id); } };
    if (t === 'app' && (x = byId(apps, id))) return { name: x.name, ic: DQ.iconHtml(x.icon, x.image), win: x.mode === 'link' ? '' : 'app' + x.id, href: x.mode === 'link' ? x.url : '', open: function () { launch(x); } };
    if (t === 'link' && (x = byId(links, id))) {
      return { name: x.tip || x.name, label: x.name, ic: DQ.iconHtml(x.icon, x.image), win: x.type === 'qrcode' ? 'qr' + x.id : '', href: x.type === 'qrcode' ? '' : x.url, track: 'link:' + x.id,
        open: function () { if (x.type === 'qrcode') openApp('qr' + x.id); else window.open(DQ.safeUrl(x.url), '_blank', 'noopener'); } };
    }
    if (t === 'video' && (x = byId(videos, id))) return { name: x.title, video: x, ic: DQ.iconHtml('videos'), open: function () { DQ.trackClick('video:' + x.id); DQ.openQuick(x, videos.indexOf(x)); } };
    if (t === 'article' && (x = byId(articles, id))) return { name: x.title, ic: DQ.iconHtml('notes'), href: x.url, open: function () { READERS.notes.show(x.url, true); } };
    if (t === 'doc' && (x = byId(D.docs, id))) {
      return { name: x.title, ic: DQ.iconHtml('doc'), href: x.url, open: function () { window.open(DQ.safeUrl(x.url), '_blank', 'noopener'); } };
    }
    if (t === 'soft' && (x = byId(D.software, id))) return { name: x.name, ic: DQ.letterIcon(x), href: x.url, open: function () { READERS.store.show(x.url, true); } };
    if (t === 'nav' && (x = byId(navs, id))) return { name: x.name, ic: DQ.letterIcon(x), href: x.page, open: function () { READERS.nav.show(x.page, true); } };
    return null;
  }
  var deskLayout = D.layout || { desk: [], dock: Object.keys(SYS).map(function (k) { return 'sys:' + k; }) };

  /* ================= Dock ================= */
  var dock = document.querySelector('.dock');
  dock.innerHTML = deskLayout.dock.map(function (k) {
    if (k === 'sep') return '<span class="dock-sep"></span>';
    var it = item(k);
    if (!it) return '';
    var attrs = ' data-k="' + esc(k) + '"' + (it.win ? ' data-app="' + esc(it.win) + '"' : '') + (it.track ? ' data-track="' + esc(it.track) + '"' : '');
    var inner = '<span class="tip">' + esc(it.name) + '</span><span class="dock-icon">' + it.ic + '</span><span class="dot"></span>';
    return it.href ? '<a class="dock-item"' + attrs + ' ' + DQ.linkAttrs(it.href) + '>' + inner + '</a>' : '<button class="dock-item" type="button"' + attrs + '>' + inner + '</button>';
  }).join('');
  dock.addEventListener('click', function (e) {
    var b = e.target.closest('.dock-item[data-k]'), it = b && item(b.dataset.k);
    if (!it) return;
    e.preventDefault();
    it.open();
  });

  /* ================= 桌面图标 ================= */
  var layer = document.querySelector('.desk-icons');
  layer.innerHTML = deskLayout.desk.map(function (k) {
    var it = item(k);
    if (!it) return '';
    if (it.video) {
      var v = it.video, vi = videos.indexOf(v);
      return '<a class="desk-file" tabindex="0" data-k="' + esc(k) + '" data-i="' + vi + '" ' + DQ.linkAttrs(v.url) + '>' +
        '<span class="desk-thumb">' + DQ.coverHtml(v.cover, vi) + '<span class="pl">▶</span><span class="plat">' + esc(v.platform) + '</span></span>' +
        '<span class="fname">' + esc(v.title) + '.mp4</span></a>';
    }
    return '<a class="desk-file is-app" tabindex="0" data-k="' + esc(k) + '" ' + (it.href ? DQ.linkAttrs(it.href) : 'href="#"') + '>' +
      '<span class="desk-app-ic">' + it.ic + '</span><span class="fname">' + esc(it.label || it.name) + '</span></a>';
  }).join('');
  var files = [].slice.call(layer.querySelectorAll('.desk-file'));
  var CELL_W = 116, CELL_H = 112, M = 16, dirty = false;

  function layout() {
    if (dirty) return;   // 用户拖过就不再自动排
    var perCol = Math.max(1, Math.floor((desktop.clientHeight - 120) / CELL_H));
    files.forEach(function (f, i) {
      f.style.left = (M + Math.floor(i / perCol) * CELL_W) + 'px';
      f.style.top = (M + (i % perCol) * CELL_H) + 'px';
    });
  }
  function selected() { return files.filter(function (f) { return f.classList.contains('sel'); }); }
  function preview(f) {
    var it = item(f.dataset.k);
    if (it) it.open();
  }

  files.forEach(function (f) {
    var moved = false;
    f.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      hideMenu();
      if (e.shiftKey || e.metaKey) f.classList.toggle('sel');
      else if (!f.classList.contains('sel')) files.forEach(function (x) { x.classList.toggle('sel', x === f); });
      f.focus({ preventScroll: true });
      var group = selected();
      if (group.indexOf(f) < 0) group = [f];
      moved = false;
      var sx = e.clientX, sy = e.clientY;
      var starts = group.map(function (g) { return { el: g, x: g.offsetLeft, y: g.offsetTop }; });
      f.setPointerCapture(e.pointerId);
      function mv(e2) {
        var dx = e2.clientX - sx, dy = e2.clientY - sy;
        if (!moved && Math.abs(dx) + Math.abs(dy) > 6) moved = true;
        if (!moved) return;
        starts.forEach(function (s) {
          s.el.classList.add('drag');
          s.el.style.left = Math.min(Math.max(s.x + dx, 0), desktop.clientWidth - CELL_W) + 'px';
          s.el.style.top = Math.min(Math.max(s.y + dy, 0), desktop.clientHeight - 130) + 'px';
        });
      }
      function up() {
        f.removeEventListener('pointermove', mv);
        f.removeEventListener('pointerup', up);
        starts.forEach(function (s) { s.el.classList.remove('drag'); });
        if (moved) dirty = true;
      }
      f.addEventListener('pointermove', mv);
      f.addEventListener('pointerup', up);
    });
    // 应用单击就打开（拖动过不算）；视频单击只选中，双击预览
    f.addEventListener('click', function (e) {
      e.preventDefault();
      if (f.dataset.i == null && !moved) preview(f);   // 应用、文章、软件、网址单击打开
    });
    f.addEventListener('dblclick', function (e) {
      e.preventDefault();
      if (f.dataset.i != null) preview(f);
    });
    f.addEventListener('contextmenu', function (e) {
      if (site.ctxMode === 'native' || f.dataset.i == null) return;
      e.preventDefault();
      e.stopPropagation();
      files.forEach(function (x) { x.classList.toggle('sel', x === f); });
      if (f.dataset.i != null && site.ctxMode !== 'native') showMenu(fileMenu(f), e.clientX, e.clientY);
    });
  });

  // 右键菜单：视频图标固定是「预览 / 打开」；其他地方按后台「右键模式」
  var menu = document.createElement('div'), menuActs = [];
  menu.className = 'ctx-menu';
  document.body.appendChild(menu);
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var fn = menuActs[b.dataset.i];
    hideMenu();
    if (fn) fn();
  });
  // items: [{ label, fn }] 或 'sep'
  function showMenu(items, x, y) {
    menuActs = [];
    menu.innerHTML = items.map(function (it) {
      if (it === 'sep') return '<hr>';
      menuActs.push(it.fn);
      return '<button type="button" data-i="' + (menuActs.length - 1) + '">' + esc(it.label) + '</button>';
    }).join('');
    menu.classList.add('open');
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(40, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px';
  }
  function hideMenu() { menu.classList.remove('open'); }
  // 点进 iframe 时外层收不到点击，靠窗口失焦来关菜单
  window.addEventListener('blur', hideMenu);
  // 自定义 HTML 应用里的右键：iframe 发消息过来，换算成外层坐标后弹本站菜单
  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.dqDown) return hideMenu();
    if (!d.dqCtx || site.ctxMode !== 'custom' || !deskMenu.length) return;
    var frame = [].filter.call(document.querySelectorAll('iframe'), function (f) { return f.contentWindow === e.source; })[0];
    if (!frame) return;
    var r = frame.getBoundingClientRect(), k = r.width / (frame.offsetWidth || r.width);
    showMenu(deskMenu, r.left + d.x * k, r.top + d.y * k);
  });
  // 作品集里打开的本站页面（同源）：直接接管它的右键
  function guardSameOrigin(frame) {
    frame.addEventListener('load', function () {
      var doc;
      try { doc = frame.contentDocument; } catch (err) { return; }
      if (!doc || site.ctxMode === 'native') return;
      doc.addEventListener('contextmenu', function (e) {
        if (e.target.closest && e.target.closest('input, textarea')) return;
        e.preventDefault();
        var r = frame.getBoundingClientRect();
        if (site.ctxMode === 'custom' && deskMenu.length) showMenu(deskMenu, r.left + e.clientX, r.top + e.clientY);
      });
      doc.addEventListener('pointerdown', hideMenu);
    });
  }
  window.DQGuardFrame = guardSameOrigin;
  function fileMenu(f) {
    return [{ label: '快速预览（空格）', fn: function () { preview(f); } }, { label: '在新窗口打开', fn: function () { window.open(f.href, '_blank', 'noopener'); } }];
  }
  // 后台配置的菜单项转成可执行的动作
  var deskMenu = (site.ctxItems || []).map(function (it) {
    if (it.type === 'sep') return 'sep';
    return {
      label: it.name,
      fn: function () {
        if (it.type === 'open') openApp(it.target);
        else if (it.type === 'link') window.open(DQ.safeUrl(it.url), DQ.safeUrl(it.url).charAt(0) === '/' ? '_self' : '_blank', 'noopener');
        else if (it.type === 'reload') refreshDesk();
        else if (it.type === 'fullscreen') {
          if (document.fullscreenElement) document.exitFullscreen();
          else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
        }
      }
    };
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.ctx-menu')) hideMenu(); });
  document.addEventListener('contextmenu', function (e) {
    var file = e.target.closest('.desk-file');
    if (file && file.dataset.i != null) return;   // 视频图标自己处理
    hideMenu();
    if (site.ctxMode !== 'custom' || e.target.closest('input, textarea')) return;   // 禁止 / 默认 由 DQ.protect 处理
    e.preventDefault();
    if (deskMenu.length) showMenu(deskMenu, e.clientX, e.clientY);
  });

  // 框选
  desktop.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('.desk-file, .window, .widget')) return;
    hideMenu();
    var dr = desktop.getBoundingClientRect();
    var x0 = e.clientX - dr.left, y0 = e.clientY - dr.top, box = null;
    function mv(e2) {
      var x1 = e2.clientX - dr.left, y1 = e2.clientY - dr.top;
      if (!box && Math.abs(x1 - x0) + Math.abs(y1 - y0) < 4) return;
      if (!box) {
        box = document.createElement('div');
        box.className = 'marquee-sel';
        desktop.appendChild(box);
      }
      var l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
      box.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + w + 'px;height:' + h + 'px';
      files.forEach(function (f) {
        f.classList.toggle('sel', f.offsetLeft < l + w && f.offsetLeft + f.offsetWidth > l && f.offsetTop < t + h && f.offsetTop + f.offsetHeight > t);
      });
    }
    function up() {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      if (box) box.remove();
      else files.forEach(function (f) { f.classList.remove('sel'); });
    }
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  });

  // 选中图标后按空格预览（和 macOS 一样）
  window.addEventListener('keydown', function (e) {
    if (e.key !== ' ' || e.target.closest('input, textarea')) return;
    var sel = selected()[0];
    if (!sel || document.body.classList.contains('is-locked')) return;
    e.preventDefault();
    var q = document.querySelector('.quicklook.open');
    if (q) DQ.closeQuick(); else preview(sel);
  });

  // 右键「刷新」：不重新加载网页，图标闪一下并重新排整齐
  function refreshDesk() {
    files.forEach(function (f) { f.classList.remove('sel'); });
    layer.classList.add('refreshing');
    setTimeout(function () {
      dirty = false;
      layout();
      layer.classList.remove('refreshing');
    }, 180);
  }

  layout();
  window.addEventListener('resize', layout);

  /* ================= 菜单栏时钟 / 小组件 / 在线人数 ================= */
  var clock = document.getElementById('os-clock'), wTime = document.getElementById('w-time'), wDate = document.getElementById('w-date');
  function tick() {
    var d = new Date();
    clock.textContent = DQ.dateText(d) + ' ' + DQ.timeText(d);
    if (wTime) { wTime.textContent = DQ.timeText(d); wDate.textContent = DQ.dateText(d); }
  }
  tick();
  setInterval(tick, 10000);
  document.querySelectorAll('[data-open]').forEach(function (m) {
    m.addEventListener('click', function () { openApp(m.dataset.open); });
  });

  /* ================= 解锁后打开后台设置的窗口（默认一个都不开） ================= */
  DQ.protect();
  DQ.trackPage(DQ.page.open && DQ.page.open.article ? 'article:' + DQ.page.open.article : 'home');
  DQ.lockscreen(function () {
    var first = DQ.page.open;
    if (first && READERS[first.app]) {
      var cfg = READERS[first.app];
      var pre = preload && preload.querySelector('[data-preload="article"], [data-preload="detail"]');
      if (first.url && pre) {
        cfg.prime(first.url, pre.innerHTML, document.title);
        cfg.show(first.url, false);
      } else {
        cfg.goHome(false);
      }
      if (preload) preload.remove();
      return;
    }
    (site.autoOpen || []).forEach(function (id, n) {
      setTimeout(function () { openApp(id); }, 350 * n);
    });
  });

  window.DQOS = { open: openApp, close: closeWin };
})();
