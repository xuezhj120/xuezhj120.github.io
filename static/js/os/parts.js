// 我的小站 · 详情内容（静态版把原站 ?part=1 接口的数据打包在这里）
// 新增文章：照着 /article/hello 的结构复制一份，改 key 和 html 即可
window.DQ_PARTS = {
"/article/hello": {
"id": 1,
"docTitle": "你好，世界 - 我的小站",
"html": `<article class="ar-article">
    <header class="ar-head">
    <h1>你好，世界</h1>
    <p class="ar-meta">
      <time datetime="2026-11-30T10:00:00+08:00">2026-11-30</time>
      <span>·</span><span>我的小站</span>
      <span>·</span><span>阅读 <b class="ar-views">1</b></span>
    </p>
  </header>
  <div class="ar-body"><p>这是「我的小站」的第一篇文章，也算是这个小站的开工记录。</p>
<p>整站模仿的是 macOS 桌面：图标可以打开窗口，窗口能拖动、缩放，底部是 Dock，按空格还能快速预览。右上角菜单、桌面右键也都能用，可以随便点点看。</p>
<p>想把它变成你自己的？打开 <b>os-data.js</b>，改掉站名、简介和 Dock 里的链接；把头像图片放进 <b>uploads/</b> 目录，再在 site.avatar 和 contacts[0].avatar 里填上路径，头像就会从首字变成图片。</p>
<p>文章内容都放在 <b>static/js/os/parts.js</b> 里，照着这一篇的格式复制、修改标题和正文，再在 os-data.js 的 articles 里登记一条，文章列表里就会出现。</p>
<p>后面这里会慢慢写点东西：我在做什么、踩过哪些坑、又有哪些新想法。欢迎常来逛逛。</p></div>
</article>
<nav class="ar-pn">
  <span></span></nav>
`
}
};
