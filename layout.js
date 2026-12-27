// Static site chrome for generated pages. Keep navigation available without JS.
const navigation = [['Home', '/'], ['Films', '/films/'], ['Player Map','/player-map'], ['History Museum','/museum/'], ['Forum','/forum'], ['Passport','/passport'], ['About','/about']];
const header = current => `<header class="sj-head">
  <div class="sj-width">
    <a href="/" class="sj-logo"><img src="/assets/home/ball.svg" width="42" height="48" alt=""><span>Soccer’s <em>Journey</em></span></a>
    <button class="sj-menu" type="button" hidden aria-label="Open menu" aria-controls="sj-links" aria-expanded="false"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h22M3 14h22M3 21h22"/><path d="M5 5l18 18M5 23 23 5"/></svg></button>
    <nav id="sj-links" aria-label="Main">${navigation.map(([name,href])=>`<a href="${href}"${current===name?' aria-current="page"':''}>${name}</a>`).join('')}</nav>
  </div>
</header>`;
const footer = `<footer class="sj-foot"><div class="sj-width"><span>Based on the <a href="/about">Five Functions</a> model by Jeremiah&nbsp;White&nbsp;III.</span><span><a href="/privacy">Privacy</a> &nbsp; &nbsp; © 2026 White Sports Ventures</span></div></footer>`;
const head = `<script>document.documentElement.classList.add("js")</script>
<link rel="preload" as="font" href="/assets/home/fonts/fraunces.woff2" type="font/woff2" crossorigin>
<link rel="preload" as="font" href="/assets/home/fonts/dm-sans.woff2" type="font/woff2" crossorigin>
<link rel="icon" type="image/svg+xml" href="/assets/home/ball.svg">
<link rel="stylesheet" href="/assets/journey/site.css">
<script defer src="/assets/journey/site.js"></script>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va("beforeSend",function(e){try{var u=new URL(e.url);u.search="";u.hash="";e.url=u.toString()}catch(x){}return e})</script>
<script defer src="/_vercel/insights/script.js"></script>`;
module.exports={head,header,footer};
