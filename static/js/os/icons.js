// 冬青 OS · 预设 App 图标（前台和后台预览共用），配合 /static/css/home/icons.css
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // 预设图标：[Font Awesome 类名, 或者文字]
  var ICONS = {
    term: ['', '>_'], finder: ['fa-solid fa-folder-open'], safari: ['fa-regular fa-compass'], contacts: ['fa-solid fa-address-book'],
    videos: ['fa-solid fa-play'], notes: ['fa-solid fa-newspaper'], doc: ['fa-solid fa-file-lines'], works: ['fa-solid fa-layer-group'], store: ['fa-solid fa-bag-shopping'],
    scys: ['', '生财'], community: ['fa-solid fa-user-group'], web: ['fa-solid fa-globe'], code: ['fa-solid fa-code'],
    douyin: ['fa-brands fa-tiktok'], xhs: ['', '小红书'], bilibili: ['fa-brands fa-bilibili'], wechat: ['fa-brands fa-weixin'],
    shipinhao: ['fa-solid fa-circle-play'], weibo: ['fa-brands fa-weibo'], zhihu: ['fa-brands fa-zhihu'], github: ['fa-brands fa-github'],
    qq: ['fa-brands fa-qq'], youtube: ['fa-brands fa-youtube'], x: ['fa-brands fa-x-twitter'], mail: ['fa-solid fa-envelope'],
    blog: ['fa-solid fa-pen-nib'], link: ['fa-solid fa-link']
  };
  // 后台「系统图标」里上传的图片（终端、访达、浏览器等），优先于上面画的图标
  var custom = {};
  function html(key, image) {
    if (image) return '<span class="app-ic img"><img src="' + esc(image) + '" alt=""></span>';
    // 上传的系统图标一般自带圆角和留白（如 macOS 风格 PNG），原样显示，不再裁成圆角方块
    if (custom[key]) return '<span class="app-ic raw"><img src="' + esc(custom[key]) + '" alt=""></span>';
    var ic = ICONS[key] || ICONS.link;
    var inner = key === 'term' ? '<span class="prompt-glyph">&gt;_</span>'
      : ic[0] ? '<i class="' + ic[0] + '"></i>' : '<span class="txt">' + esc(ic[1]) + '</span>';
    return '<span class="app-ic ic-' + esc(key) + '">' + inner + '</span>';
  }
  window.DQIcons = { html: html, setCustom: function (map) { custom = map || {}; } };
})();
