/* LXPHERE TECHNOLOGY — accessible navigation and website-wide search */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const menuBtn = document.getElementById("menuBtn");
  const navLinks = document.getElementById("navLinks");
  const input = document.getElementById("siteSearch");
  const form = document.getElementById("siteSearchForm");
  const resultsBox = document.getElementById("searchResults");
  const year = document.getElementById("copyrightYear");

  if (year) year.textContent = new Date().getFullYear();

  // Header state
  const header = document.querySelector(".site-header");
  const onScroll = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Respect reduced-motion preferences and reveal content as it enters view.
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      "IntersectionObserver" in window) {
    document.body.classList.add("reveal-ready");
    const targets = document.querySelectorAll(
      "main section, .lx-principles article, .lx-product, .about-photo, .ai-card, .leader-card"
    );
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((element, i) => {
      element.classList.add("reveal", "reveal-delay-" + (i % 4));
      observer.observe(element);
    });
  }

  // Mobile navigation
  const closeMenu = () => {
    if (!menuBtn || !navLinks) return;
    navLinks.classList.remove("active");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open navigation menu");
  };
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("active");
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    });
    navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
    document.addEventListener("click", event => {
      if (!event.target.closest(".navbar")) closeMenu();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeMenu();
    });
  }

  // Search index: merge duplicate destinations and enrich local pages with their page text.
  let index = [];
  let indexReady = false;
  let indexFailed = false;
  const normalize = value => (value || "").toString().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();

  const add = item => {
    if (!item || !item.url || !item.title) return;
    let url;
    try { url = new URL(item.url, document.baseURI); } catch (_) { return; }
    if (url.origin !== location.origin && !item.external) return;
    const destination = url.origin + url.pathname + url.search;
    const existing = index.find(entry => entry.destination === destination);
    if (existing) {
      existing.keywords += " " + (item.keywords || "");
      existing.description += " " + (item.description || "");
      if (item.title.length > existing.title.length) existing.title = item.title;
      return;
    }
    index.push({
      title: item.title,
      description: item.description || "",
      url: item.url,
      keywords: item.keywords || "",
      type: item.type || "WEBSITE",
      destination
    });
  };

  const closeSearch = () => {
    if (!resultsBox) return;
    resultsBox.classList.remove("active");
    resultsBox.innerHTML = "";
  };

  const showMessage = message => {
    if (!resultsBox) return;
    resultsBox.innerHTML = "";
    const item = document.createElement("div");
    item.className = "no-results";
    item.textContent = message;
    resultsBox.appendChild(item);
    resultsBox.classList.add("active");
  };

  const showResults = matches => {
    if (!resultsBox) return;
    resultsBox.innerHTML = "";
    if (!matches.length) {
      showMessage("No matching LXPHERE pages found. Try a product name or another keyword.");
      return;
    }
    const heading = document.createElement("div");
    heading.className = "search-results-heading";
    heading.textContent = matches.length + (matches.length === 1 ? " destination found" : " destinations found") + " · Choose where to go";
    resultsBox.appendChild(heading);
    matches.slice(0, 14).forEach(item => {
      const link = document.createElement("a");
      link.className = "search-result-item";
      link.href = item.url;
      if (item.external) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
      link.setAttribute("role", "option");
      const copy = document.createElement("span");
      copy.className = "search-result-copy";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const description = document.createElement("small");
      description.textContent = item.description.trim() || "Explore this LXPHERE destination.";
      copy.append(title, description);
      const type = document.createElement("span");
      type.className = "search-result-type";
      type.textContent = item.type || "WEBSITE";
      const arrow = document.createElement("span");
      arrow.className = "search-result-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      link.append(copy, type, arrow);
      resultsBox.appendChild(link);
    });
    if (matches.length > 14) {
      const more = document.createElement("div");
      more.className = "search-results-footer";
      more.textContent = "Showing 14 of " + matches.length + " matches. Refine your search to narrow the results.";
      resultsBox.appendChild(more);
    }
  };

  const runSearch = () => {
    if (!input || !resultsBox) return;
    const query = normalize(input.value);
    if (!query) { closeSearch(); return; }
    if (!indexReady) {
      showMessage(indexFailed ? "Search is temporarily unavailable. Check your connection and try again." : "Loading LXPHERE destinations…");
      return;
    }
    const words = query.split(/\\s+/).filter(Boolean);
    const matches = index.map(item => {
      const title = normalize(item.title);
      const description = normalize(item.description);
      const keywords = normalize(item.keywords);
      const all = title + " " + description + " " + keywords;
      let score = 0;
      words.forEach(word => {
        if (title.split(" ").includes(word)) score += 12;
        else if (title.includes(word)) score += 8;
        else if (keywords.includes(word)) score += 5;
        else if (description.includes(word)) score += 3;
      });
      if (title.includes(query)) score += 18;
      if (keywords.includes(query)) score += 7;
      return { ...item, score, all };
    }).filter(item => words.every(word => item.all.includes(word)) && item.score > 0)
      .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    showResults(matches);
  };

  if (input && form && resultsBox) {
    input.addEventListener("input", runSearch);
    input.addEventListener("focus", () => { if (input.value.trim()) runSearch(); });
    form.addEventListener("submit", event => {
      event.preventDefault();
      runSearch();
      const first = resultsBox.querySelector("a");
      if (first) first.focus();
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") closeSearch();
      if (event.key === "ArrowDown") {
        const first = resultsBox.querySelector("a");
        if (first) { event.preventDefault(); first.focus(); }
      }
    });
    resultsBox.addEventListener("keydown", event => {
      const links = [...resultsBox.querySelectorAll("a")];
      const current = links.indexOf(document.activeElement);
      if (event.key === "Escape") { closeSearch(); input.focus(); }
      if (event.key === "ArrowDown" && current < links.length - 1) {
        event.preventDefault(); links[current + 1].focus();
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (current <= 0) input.focus();
        else links[current - 1].focus();
      }
    });
    document.addEventListener("click", event => {
      if (!event.target.closest(".search-container")) closeSearch();
    });
  }

  const loadIndex = async () => {
    try {
      const response = await fetch(new URL("pages.json", document.baseURI), { cache: "no-store" });
      if (!response.ok) throw new Error("Search index unavailable");
      const data = await response.json();
      (data.pages || []).forEach(add);
      // Make the curated index searchable immediately; enrich page text in the background.
      indexReady = true;
      indexFailed = false;
      if (input && input.value.trim()) runSearch();

      const localPages = index.filter(item =>
        new URL(item.url, document.baseURI).origin === location.origin &&
        /\.html?(?:$|[?#])/i.test(item.url)
      );
      await Promise.all(localPages.map(async page => {
        try {
          const response = await fetch(new URL(page.url, document.baseURI).href, { cache: "no-store" });
          if (!response.ok) return;
          const doc = new DOMParser().parseFromString(await response.text(), "text/html");
          doc.querySelectorAll("script,style,noscript,header,footer,nav").forEach(node => node.remove());
          const pageText = (doc.body?.innerText || doc.body?.textContent || "")
            .replace(/\s+/g, " ").trim().slice(0, 16000);
          page.keywords += " " + pageText;
          if (doc.title) page.description += " " + doc.title;
        } catch (_) {
          // A page that cannot be fetched remains searchable by its index metadata.
        }
      }));
    } catch (error) {
      indexFailed = true;
      console.warn("LXPHERE search index:", error);
    }
    if (input && input.value.trim()) runSearch();
  };


  // Cinematic homepage carousel: pause while the visitor is away or prefers reduced motion.
  const heroSlides = [...document.querySelectorAll(".lx-hero-slide")];
  const heroDots = [...document.querySelectorAll(".lx-slide-dots [data-slide]")];
  const heroCaption = document.getElementById("lxHeroCaption");
  const heroCount = document.getElementById("lxHeroCount");
  const heroProgress = document.getElementById("lxHeroProgressBar");
  if (heroSlides.length) {
    const captions = [
      "Travel. Connect. Discover.",
      "Making everyday moments matter.",
      "Bringing people closer together.",
      "Play, explore and enjoy the experience.",
      "Building a more connected digital future."
    ];
    let activeSlide = 0;
    let carouselTimer = null;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const showSlide = (next) => {
      activeSlide = (next + heroSlides.length) % heroSlides.length;
      heroSlides.forEach((slide, i) => slide.classList.toggle("is-active", i === activeSlide));
      heroDots.forEach((dot, i) => {
        const active = i === activeSlide;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-pressed", String(active));
      });
      if (heroCaption) heroCaption.textContent = captions[activeSlide] || captions[0];
      if (heroCount) heroCount.textContent = String(activeSlide + 1).padStart(2,"0")+" / "+String(heroSlides.length).padStart(2,"0");
      if (heroProgress) { heroProgress.style.transition="none"; heroProgress.style.width="0%"; requestAnimationFrame(()=>{heroProgress.style.transition="width 5.2s linear";heroProgress.style.width="100%";}); }
    };
    const stopCarousel = () => { if (carouselTimer) window.clearInterval(carouselTimer); carouselTimer = null; };
    const startCarousel = () => {
      stopCarousel();
      if (!reducedMotion && !document.hidden) { carouselTimer = window.setInterval(() => showSlide(activeSlide + 1), 5200); }
    };
    document.getElementById("lxHeroPrev")?.addEventListener("click", () => { showSlide(activeSlide - 1); startCarousel(); });
    document.getElementById("lxHeroNext")?.addEventListener("click", () => { showSlide(activeSlide + 1); startCarousel(); });
    heroDots.forEach(dot => dot.addEventListener("click", () => { showSlide(Number(dot.dataset.slide)); startCarousel(); }));
    document.addEventListener("visibilitychange", () => document.hidden ? stopCarousel() : startCarousel());
    const hero = document.querySelector(".lx-cinematic-hero");
    hero?.addEventListener("mouseenter", stopCarousel);
    hero?.addEventListener("mouseleave", startCarousel);
    showSlide(0);
    const heroCopy = document.querySelector(".lx-cinematic-hero .lx-hero-inner");
    if (heroCopy && !reducedMotion) heroCopy.classList.add("lx-copy-enter");
    startCarousel();
  }

  // Expand LinkSphere feature descriptions when a visitor taps a card.
  document.querySelectorAll(".lx-connect-card").forEach(card => {
    card.addEventListener("click", () => {
      const expanded = card.getAttribute("aria-expanded") === "true";
      card.setAttribute("aria-expanded", String(!expanded));
      const detail = card.querySelector(".lx-connect-detail");
      if (detail) detail.hidden = expanded;
      const hint = card.querySelector(".lx-connect-hint");
      if (hint) hint.firstChild.textContent = expanded ? "Tap to explore " : "Show less ";
    });
  });

  // Swipeable editorial galleries: touch swipe works naturally; arrows help desktop visitors.
  document.querySelectorAll("[data-scroll]").forEach(button => {
    button.addEventListener("click", () => {
      const track = document.getElementById(button.dataset.scroll);
      if (track) track.scrollBy({ left: Number(button.dataset.direction) * Math.min(track.clientWidth * 0.82, 520), behavior: "smooth" });
    });
  });

  loadIndex();
});

/* Six-language selector in the footer; saved across LXPHERE pages. */
(()=>{const T={"en":{"label":"Language","home":"Home","about":"About","products":"Products","leadership":"Leadership","news":"Newsroom","contact":"Contact","search":"Search the LXPHERE website"},"fr":{"label":"Langue","home":"Accueil","about":"À propos","products":"Produits","leadership":"Direction","news":"Actualités","contact":"Contact","search":"Rechercher sur le site LXPHERE"},"ar":{"label":"اللغة","home":"الرئيسية","about":"من نحن","products":"المنتجات","leadership":"القيادة","news":"الأخبار","contact":"اتصل بنا","search":"ابحث في موقع LXPHERE"},"ha":{"label":"Harshe","home":"Gida","about":"Game da mu","products":"Kayayyaki","leadership":"Shugabanci","news":"Labarai","contact":"Tuntuɓe mu","search":"Nemo a shafin LXPHERE"},"ig":{"label":"Asụsụ","home":"Ụlọ","about":"Maka anyị","products":"Ngwaahịa","leadership":"Nduzi","news":"Akụkọ","contact":"Kpọtụrụ anyị","search":"Chọọ na weebụsaịtị LXPHERE"},"yo":{"label":"Èdè","home":"Ilé","about":"Nípa wa","products":"Àwọn ọjà","leadership":"Àwọn olórí","news":"Ìròyìn","contact":"Kàn sí wa","search":"Wá kiri lórí ojúlé LXPHERE"}},names={en:"English",fr:"Français",ar:"العربية",ha:"Hausa",ig:"Igbo",yo:"Yorùbá"},key="lxphere-language";
function apply(lang){if(!T[lang])lang="en";const t=T[lang];document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";localStorage.setItem(key,lang);window.lxphereSetGoogleLanguage&&window.lxphereSetGoogleLanguage(lang);document.querySelectorAll("[data-lx-i18n]").forEach(el=>{const v=t[el.dataset.lxI18n];if(v)el.textContent=v});document.querySelectorAll("[data-lx-placeholder]").forEach(el=>{const v=t[el.dataset.lxPlaceholder];if(v)el.placeholder=v});const sel=document.getElementById("lx-language-select");if(sel)sel.value=lang;const label=document.querySelector(".lx-language-label");if(label)label.textContent="🌐 "+t.label;document.dispatchEvent(new Event("lxphere:languagechange"))}
function init(){const footer=document.querySelector("footer");if(!footer)return;const keys=["home","about","products","leadership","news","contact"];document.querySelectorAll("#navLinks a").forEach((a,i)=>{if(keys[i])a.dataset.lxI18n=keys[i]});const search=document.getElementById("siteSearch");if(search)search.dataset.lxPlaceholder="search";if(!document.getElementById("lx-language-select")){const box=document.createElement("div");box.className="lx-language-switcher";const label=document.createElement("label");label.className="lx-language-label";label.htmlFor="lx-language-select";const select=document.createElement("select");select.id="lx-language-select";select.setAttribute("aria-label","Website language");Object.keys(T).forEach(k=>{const o=document.createElement("option");o.value=k;o.textContent=names[k];select.append(o)});select.addEventListener("change",()=>apply(select.value));box.append(label,select);footer.append(box)}apply(localStorage.getItem(key)||"en")}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init()})();
/* Common footer and action-label translations for all six supported languages. */
(()=>{const words={"en":{"Explore":"Explore","Our products":"Our products","Get in touch":"Get in touch","About LXPHERE":"About LXPHERE","Contact LXPHERE":"Contact LXPHERE","Explore our products":"Explore our products","Back to top ↑":"Back to top ↑","All rights reserved.":"All rights reserved.","Read more":"Read more","Learn more":"Learn more","Discover more":"Discover more","Our Approach":"Our Approach"},"fr":{"Explore":"Explorer","Our products":"Nos produits","Get in touch":"Nous contacter","About LXPHERE":"À propos de LXPHERE","Contact LXPHERE":"Contacter LXPHERE","Explore our products":"Découvrir nos produits","Back to top ↑":"Retour en haut ↑","All rights reserved.":"Tous droits réservés.","Read more":"Lire la suite","Learn more":"En savoir plus","Discover more":"Découvrir","Our Approach":"Notre approche"},"ar":{"Explore":"استكشف","Our products":"منتجاتنا","Get in touch":"تواصل معنا","About LXPHERE":"عن LXPHERE","Contact LXPHERE":"اتصل بـ LXPHERE","Explore our products":"استكشف منتجاتنا","Back to top ↑":"العودة إلى الأعلى ↑","All rights reserved.":"جميع الحقوق محفوظة.","Read more":"اقرأ المزيد","Learn more":"اعرف المزيد","Discover more":"اكتشف المزيد","Our Approach":"نهجنا"},"ha":{"Explore":"Bincika","Our products":"Kayayyakinmu","Get in touch":"Tuntuɓe mu","About LXPHERE":"Game da LXPHERE","Contact LXPHERE":"Tuntuɓi LXPHERE","Explore our products":"Binciki kayayyakinmu","Back to top ↑":"Komawa sama ↑","All rights reserved.":"An kiyaye duk haƙƙoƙi.","Read more":"Karanta ƙari","Learn more":"Ƙara sani","Discover more":"Gano ƙari","Our Approach":"Hanyarmu"},"ig":{"Explore":"Chọpụta","Our products":"Ngwaahịa anyị","Get in touch":"Kpọtụrụ anyị","About LXPHERE":"Maka LXPHERE","Contact LXPHERE":"Kpọtụrụ LXPHERE","Explore our products":"Chọpụta ngwaahịa anyị","Back to top ↑":"Laghachi n'elu ↑","All rights reserved.":"Echekwara ikike niile.","Read more":"Gụkwuo","Learn more":"Mụtakwuo","Discover more":"Chọpụta ọzọ","Our Approach":"Ụzọ anyị"},"yo":{"Explore":"Ṣàwárí","Our products":"Àwọn ọjà wa","Get in touch":"Kàn sí wa","About LXPHERE":"Nípa LXPHERE","Contact LXPHERE":"Kàn sí LXPHERE","Explore our products":"Ṣàwárí àwọn ọjà wa","Back to top ↑":"Padà sí òkè ↑","All rights reserved.":"Gbogbo ẹ̀tọ́ ni a pamọ́.","Read more":"Ka sí i","Learn more":"Kọ́ sí i","Discover more":"Ṣàwárí sí i","Our Approach":"Ọ̀nà wa"}};function run(){const lang=document.documentElement.lang||"en";const map=words[lang]||words.en;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(n=>{const raw=n.nodeValue;const key=raw.trim();if(map[key])n.nodeValue=raw.replace(key,map[key])});document.querySelectorAll("a,button").forEach(el=>{const key=(el.textContent||"").trim();if(map[key])el.setAttribute("aria-label",map[key])})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(run,0));else setTimeout(run,0)})();

/* Common footer/action translations. */
(()=>{const D={fr:{"Explore":"Explorer","Our products":"Nos produits","Get in touch":"Nous contacter","About LXPHERE":"À propos de LXPHERE","Contact LXPHERE":"Contacter LXPHERE","Explore our products":"Découvrir nos produits","Back to top ↑":"Retour en haut ↑","Read more":"Lire la suite","Learn more":"En savoir plus","Discover more":"Découvrir"},ar:{"Explore":"استكشف","Our products":"منتجاتنا","Get in touch":"تواصل معنا","About LXPHERE":"عن LXPHERE","Contact LXPHERE":"اتصل بـ LXPHERE","Explore our products":"استكشف منتجاتنا","Back to top ↑":"العودة إلى الأعلى ↑","Read more":"اقرأ المزيد","Learn more":"اعرف المزيد","Discover more":"اكتشف المزيد"},ha:{"Explore":"Bincika","Our products":"Kayayyakinmu","Get in touch":"Tuntuɓe mu","About LXPHERE":"Game da LXPHERE","Contact LXPHERE":"Tuntuɓi LXPHERE","Explore our products":"Binciki kayayyakinmu","Back to top ↑":"Komawa sama ↑","Read more":"Karanta ƙari","Learn more":"Ƙara sani","Discover more":"Gano ƙari"},ig:{"Explore":"Chọpụta","Our products":"Ngwaahịa anyị","Get in touch":"Kpọtụrụ anyị","About LXPHERE":"Maka LXPHERE","Contact LXPHERE":"Kpọtụrụ LXPHERE","Explore our products":"Chọpụta ngwaahịa anyị","Back to top ↑":"Laghachi n'elu ↑","Read more":"Gụkwuo","Learn more":"Mụtakwuo","Discover more":"Chọpụta ọzọ"},yo:{"Explore":"Ṣàwárí","Our products":"Àwọn ọjà wa","Get in touch":"Kàn sí wa","About LXPHERE":"Nípa LXPHERE","Contact LXPHERE":"Kàn sí LXPHERE","Explore our products":"Ṣàwárí àwọn ọjà wa","Back to top ↑":"Padà sí òkè ↑","Read more":"Ka sí i","Learn more":"Kọ́ sí i","Discover more":"Ṣàwárí sí i"}};function run(){const m=D[document.documentElement.lang];if(!m)return;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(n=>{const k=n.nodeValue.trim();if(m[k])n.nodeValue=n.nodeValue.replace(k,m[k])})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(run,0));else setTimeout(run,0)})();

/* Full-page core content translations for French, Arabic, Hausa, Igbo and Yoruba. */
(()=>{const LX_CONTENT={"fr":{"Connect.":"Connectez-vous.","Move forward.":"Avançons ensemble.","One connected world. More ways to live, share and create.":"Un monde connecté. Plus de façons de vivre, partager et créer.","Technology should move life forward.":"La technologie doit faire avancer la vie.","LXPHERE Technology is an independent technology company developing digital products and platforms across social connection, interactive entertainment, cloud infrastructure and artificial intelligence.":"LXPHERE Technology est une entreprise technologique indépendante qui développe des produits et plateformes numériques dans les domaines des liens sociaux, du divertissement interactif, de l’infrastructure cloud et de l’intelligence artificielle.","We bring ideas into focus, build with purpose and create experiences designed around real people and real possibilities.":"Nous clarifions les idées, construisons avec détermination et créons des expériences pensées pour les personnes et les possibilités réelles.","People come first.":"Les personnes avant tout.","Make ideas real.":"Donnons vie aux idées.","Keep exploring.":"Continuons à explorer.","From bold questions to useful technology.":"Des grandes questions aux technologies utiles.","Connection begins with LinkSphere.":"La connexion commence avec LinkSphere.","A place to connect with friends, discover communities and share experiences that bring people closer.":"Un espace pour échanger avec des amis, découvrir des communautés et partager des expériences qui rapprochent.","Everything that brings people closer.":"Tout ce qui rapproche les personnes.","More than a platform. A space to connect.":"Plus qu’une plateforme. Un espace de connexion.","Every connection has a story.":"Chaque connexion a une histoire.","Your connections start here.":"Vos connexions commencent ici.","A new world is taking shape. Explore the vision behind LXCT, an ambitious open-world gaming project built around freedom, exploration and immersive experiences.":"Un nouveau monde prend forme. Découvrez LXCT, un ambitieux projet de jeu en monde ouvert axé sur la liberté, l’exploration et l’immersion.","A stronger foundation for what you build.":"Une base plus solide pour vos créations.","Infrastructure should make innovation easier to build.":"L’infrastructure doit faciliter l’innovation.","Exploring useful intelligence.":"Explorer une intelligence utile.","Intelligence forwhat comes next.":"L’intelligence pour la suite.","Meet the people guiding our vision, shaping our strategy and building the future of LXPHERE.":"Rencontrez les personnes qui guident notre vision, définissent notre stratégie et construisent l’avenir de LXPHERE.","Ideas, updatesand what’s next.":"Idées, actualités et perspectives.","Official announcements, product updates and stories from LXPHERE Technology and the brands building within its ecosystem.":"Annonces officielles, actualités des produits et récits de LXPHERE Technology et des marques de son écosystème.","Let’s start a conversation.":"Commençons une conversation.","For company enquiries, product questions, media requests or partnership ideas, reach out to the LXPHERE team.":"Pour toute question sur l’entreprise, les produits, les médias ou les partenariats, contactez l’équipe LXPHERE.","Curiosity is where progress begins.":"La curiosité est le point de départ du progrès.","Good partnerships move ideas forward.":"Les bons partenariats font avancer les idées.","Thoughtful technology.Built around people.":"Une technologie réfléchie, centrée sur les personnes.","Independent technology. Built with purpose.":"Une technologie indépendante, construite avec détermination.","Explore our products":"Découvrez nos produits","Get in touch":"Contactez-nous","Back to top ↑":"Retour en haut ↑"},"ar":{"Connect.":"تواصل.","Move forward.":"تقدّم.","One connected world. More ways to live, share and create.":"عالم مترابط. طرق أكثر للعيش والمشاركة والإبداع.","Technology should move life forward.":"ينبغي للتكنولوجيا أن تدفع الحياة إلى الأمام.","LXPHERE Technology is an independent technology company developing digital products and platforms across social connection, interactive entertainment, cloud infrastructure and artificial intelligence.":"LXPHERE Technology شركة تقنية مستقلة تطوّر منتجات ومنصات رقمية في مجالات التواصل الاجتماعي والترفيه التفاعلي والبنية التحتية السحابية والذكاء الاصطناعي.","We bring ideas into focus, build with purpose and create experiences designed around real people and real possibilities.":"نحوّل الأفكار إلى أهداف واضحة، ونبني برؤية، ونصنع تجارب تتمحور حول الناس والفرص الحقيقية.","People come first.":"الناس أولاً.","Make ideas real.":"حوّل الأفكار إلى واقع.","Keep exploring.":"واصل الاستكشاف.","From bold questions to useful technology.":"من الأسئلة الجريئة إلى التكنولوجيا المفيدة.","Connection begins with LinkSphere.":"يبدأ التواصل مع LinkSphere.","A place to connect with friends, discover communities and share experiences that bring people closer.":"مساحة للتواصل مع الأصدقاء واكتشاف المجتمعات ومشاركة التجارب التي تقرّب الناس.","Everything that brings people closer.":"كل ما يقرّب الناس.","More than a platform. A space to connect.":"أكثر من منصة. مساحة للتواصل.","Every connection has a story.":"لكل تواصل قصة.","Your connections start here.":"تبدأ علاقاتك هنا.","A new world is taking shape. Explore the vision behind LXCT, an ambitious open-world gaming project built around freedom, exploration and immersive experiences.":"يتشكّل عالم جديد. اكتشف رؤية LXCT، مشروع ألعاب طموح بعالم مفتوح يركّز على الحرية والاستكشاف والتجارب الغامرة.","A stronger foundation for what you build.":"أساس أقوى لما تبنيه.","Infrastructure should make innovation easier to build.":"ينبغي للبنية التحتية أن تجعل الابتكار أسهل.","Exploring useful intelligence.":"استكشاف الذكاء المفيد.","Intelligence forwhat comes next.":"ذكاء لما هو قادم.","Meet the people guiding our vision, shaping our strategy and building the future of LXPHERE.":"تعرّف على الأشخاص الذين يوجّهون رؤيتنا ويصوغون استراتيجيتنا ويبنون مستقبل LXPHERE.","Ideas, updatesand what’s next.":"الأفكار والتحديثات وما هو قادم.","Official announcements, product updates and stories from LXPHERE Technology and the brands building within its ecosystem.":"الإعلانات الرسمية وتحديثات المنتجات وأخبار LXPHERE Technology والعلامات ضمن منظومتها.","Let’s start a conversation.":"لنبدأ محادثة.","For company enquiries, product questions, media requests or partnership ideas, reach out to the LXPHERE team.":"للاستفسارات حول الشركة أو المنتجات أو الإعلام أو الشراكات، تواصل مع فريق LXPHERE.","Curiosity is where progress begins.":"الفضول هو بداية التقدم.","Good partnerships move ideas forward.":"الشراكات الجيدة تدفع الأفكار إلى الأمام.","Thoughtful technology.Built around people.":"تقنية مدروسة تتمحور حول الإنسان.","Independent technology. Built with purpose.":"تقنية مستقلة تُبنى بهدف.","Explore our products":"استكشف منتجاتنا","Get in touch":"تواصل معنا","Back to top ↑":"العودة إلى الأعلى ↑"},"ha":{"Connect.":"Haɗu.","Move forward.":"Ci gaba.","One connected world. More ways to live, share and create.":"Duniya mai haɗin kai. Hanyoyi da yawa na rayuwa, rabawa da ƙirƙira.","Technology should move life forward.":"Fasaha ya kamata ta inganta rayuwa.","LXPHERE Technology is an independent technology company developing digital products and platforms across social connection, interactive entertainment, cloud infrastructure and artificial intelligence.":"LXPHERE Technology kamfani ne mai zaman kansa da ke ƙirƙirar kayayyaki da dandamalin dijital a fannonin sadarwa, nishaɗin mu'amala, tsarin girgije da basirar wucin gadi.","We bring ideas into focus, build with purpose and create experiences designed around real people and real possibilities.":"Muna fayyace tunani, muna ginawa da manufa, muna ƙirƙirar abubuwan da suka dace da mutane da damammaki na gaske.","People come first.":"Mutane su ne na farko.","Make ideas real.":"Mayar da tunani gaskiya.","Keep exploring.":"Ci gaba da bincike.","From bold questions to useful technology.":"Daga tambayoyi masu ƙarfi zuwa fasaha mai amfani.","Connection begins with LinkSphere.":"Haɗin kai yana farawa da LinkSphere.","A place to connect with friends, discover communities and share experiences that bring people closer.":"Wuri ne na haɗuwa da abokai, gano al'umma da raba abubuwan da ke kusantar da mutane.","Everything that brings people closer.":"Duk abin da ke kusantar da mutane.","More than a platform. A space to connect.":"Fiye da dandamali. Wurin haɗuwa.","Every connection has a story.":"Kowane haɗin kai yana da labari.","Your connections start here.":"Haɗin ka yana farawa a nan.","A new world is taking shape. Explore the vision behind LXCT, an ambitious open-world gaming project built around freedom, exploration and immersive experiences.":"Sabuwar duniya tana tasowa. Binciki hangen nesan LXCT, babban aikin wasan duniya buɗe wanda ya shafi 'yanci, bincike da nishaɗi mai zurfi.","A stronger foundation for what you build.":"Tushen da ya fi ƙarfi ga abin da kake ginawa.","Infrastructure should make innovation easier to build.":"Tsarin fasaha ya kamata ya sauƙaƙa ƙirƙira.","Exploring useful intelligence.":"Binciken basira mai amfani.","Intelligence forwhat comes next.":"Basira don abin da ke zuwa.","Meet the people guiding our vision, shaping our strategy and building the future of LXPHERE.":"Haɗu da mutanen da ke jagorantar hangen nesanmu, tsara dabarunmu da gina makomar LXPHERE.","Ideas, updatesand what’s next.":"Ra'ayoyi, sabuntawa da abin da ke gaba.","Official announcements, product updates and stories from LXPHERE Technology and the brands building within its ecosystem.":"Sanarwa na hukuma, sabbin bayanan kayayyaki da labarai daga LXPHERE Technology da kamfanonin da ke cikin tsarin ta.","Let’s start a conversation.":"Mu fara tattaunawa.","For company enquiries, product questions, media requests or partnership ideas, reach out to the LXPHERE team.":"Don tambayoyin kamfani, kayayyaki, kafafen yaɗa labarai ko haɗin gwiwa, tuntuɓi ƙungiyar LXPHERE.","Curiosity is where progress begins.":"Son sani shi ne farkon ci gaba.","Good partnerships move ideas forward.":"Kyakkyawar haɗin gwiwa tana ciyar da tunani gaba.","Thoughtful technology.Built around people.":"Fasaha mai tunani, an gina ta domin mutane.","Independent technology. Built with purpose.":"Fasaha mai zaman kanta, an gina ta da manufa.","Explore our products":"Binciki kayayyakinmu","Get in touch":"Tuntuɓe mu","Back to top ↑":"Komawa sama ↑"},"ig":{"Connect.":"Jikọọ.","Move forward.":"Gaa n'ihu.","One connected world. More ways to live, share and create.":"Otu ụwa jikọtara ọnụ. Ụzọ ndị ọzọ isi bie ndụ, kesaa ma kee ihe.","Technology should move life forward.":"Teknụzụ kwesịrị ime ka ndụ gaa n'ihu.","LXPHERE Technology is an independent technology company developing digital products and platforms across social connection, interactive entertainment, cloud infrastructure and artificial intelligence.":"LXPHERE Technology bụ ụlọ ọrụ teknụzụ nọọrọ onwe ya nke na-emepụta ngwaahịa na ikpo okwu dijitalụ maka njikọ mmadụ, ntụrụndụ mmekọrịta, akụrụngwa igwe ojii na ọgụgụ isi aka.","We bring ideas into focus, build with purpose and create experiences designed around real people and real possibilities.":"Anyị na-eme ka echiche doo anya, na-ewu ihe nwere ebumnuche ma na-emepụta ahụmịhe gbadoro ụkwụ na mmadụ na ohere dị adị.","People come first.":"Ndị mmadụ bụ ụzọ mbụ.","Make ideas real.":"Mee ka echiche bụrụ eziokwu.","Keep exploring.":"Nọgide na-achọpụta.","From bold questions to useful technology.":"Site n'ajụjụ siri ike ruo na teknụzụ bara uru.","Connection begins with LinkSphere.":"Njikọ na-amalite na LinkSphere.","A place to connect with friends, discover communities and share experiences that bring people closer.":"Ebe ị ga-ejikọ ndị enyi, chọpụta obodo dị iche iche ma kesaa ahụmịhe na-eme ka mmadụ bịaruo ibe ya nso.","Everything that brings people closer.":"Ihe niile na-eme ka ndị mmadụ bịaruo nso.","More than a platform. A space to connect.":"Ọ bụghị naanị ikpo okwu. Ọ bụ ebe njikọ.","Every connection has a story.":"Njikọ ọ bụla nwere akụkọ.","Your connections start here.":"Njikọ gị na-amalite ebe a.","A new world is taking shape. Explore the vision behind LXCT, an ambitious open-world gaming project built around freedom, exploration and immersive experiences.":"Ụwa ọhụrụ na-apụta. Chọpụta echiche LXCT, nnukwu ọrụ egwuregwu ụwa mepere emepe nke gbadoro ụkwụ na nnwere onwe, nchọpụta na ahụmịhe miri emi.","A stronger foundation for what you build.":"Ntọala siri ike maka ihe ị na-ewu.","Infrastructure should make innovation easier to build.":"Akụrụngwa kwesịrị ime ka imepụta ihe ọhụrụ dị mfe.","Exploring useful intelligence.":"Ịchọgharị ọgụgụ isi bara uru.","Intelligence forwhat comes next.":"Ọgụgụ isi maka ihe na-abịa.","Meet the people guiding our vision, shaping our strategy and building the future of LXPHERE.":"Zute ndị na-eduzi ọhụụ anyị, na-ahazi atụmatụ anyị ma na-ewu ọdịnihu LXPHERE.","Ideas, updatesand what’s next.":"Echiche, mmelite na ihe na-abịa.","Official announcements, product updates and stories from LXPHERE Technology and the brands building within its ecosystem.":"Ọkwa ọkwa gọọmentị, mmelite ngwaahịa na akụkọ sitere na LXPHERE Technology na ụdị ndị dị n'ime usoro ya.","Let’s start a conversation.":"Ka anyị malite mkparịta ụka.","For company enquiries, product questions, media requests or partnership ideas, reach out to the LXPHERE team.":"Maka ajụjụ ụlọ ọrụ, ngwaahịa, mgbasa ozi ma ọ bụ echiche imekọ ihe ọnụ, kpọtụrụ ndị otu LXPHERE.","Curiosity is where progress begins.":"Ịchọ ịmata ihe bụ ebe ọganihu na-amalite.","Good partnerships move ideas forward.":"Mmekọrịta ọma na-akwalite echiche.","Thoughtful technology.Built around people.":"Teknụzụ e ji nlezianya chepụta, nke gbadoro ụkwụ na mmadụ.","Independent technology. Built with purpose.":"Teknụzụ nọọrọ onwe ya, e wuru ya na ebumnuche.","Explore our products":"Chọpụta ngwaahịa anyị","Get in touch":"Kpọtụrụ anyị","Back to top ↑":"Laghachi n'elu ↑"},"yo":{"Connect.":"Sopọ̀.","Move forward.":"Tẹ̀síwájú.","One connected world. More ways to live, share and create.":"Ayé kan tí ó so pọ̀. Ọ̀nà púpọ̀ sí i láti gbé, pín àti dá ohun tuntun sílẹ̀.","Technology should move life forward.":"Ìmọ̀ ẹ̀rọ yẹ kí ó mú ìgbésí ayé tẹ̀síwájú.","LXPHERE Technology is an independent technology company developing digital products and platforms across social connection, interactive entertainment, cloud infrastructure and artificial intelligence.":"LXPHERE Technology jẹ́ ilé-iṣẹ́ ìmọ̀ ẹ̀rọ olómìnira tó ń ṣe àwọn ọjà àti pèpéle oní-nọ́ńbà fún ìbáṣepọ̀ ènìyàn, eré ìnàjú ìbánisọ̀rọ̀, ìpìlẹ̀ awọsánmà àti ọgbọ́n àtọwọ́dá.","We bring ideas into focus, build with purpose and create experiences designed around real people and real possibilities.":"A ń mú kí èrò ṣe kedere, a ń kọ́ pẹ̀lú ète, a sì ń dá ìrírí tó dá lórí ènìyàn àti àǹfààní gidi sílẹ̀.","People come first.":"Ènìyàn ni àkọ́kọ́.","Make ideas real.":"Jẹ́ kí èrò di òtítọ́.","Keep exploring.":"Máa ṣàwárí sí i.","From bold questions to useful technology.":"Láti inú ìbéèrè onígboyà sí ìmọ̀ ẹ̀rọ tó wúlò.","Connection begins with LinkSphere.":"Ìsopọ̀ bẹ̀rẹ̀ pẹ̀lú LinkSphere.","A place to connect with friends, discover communities and share experiences that bring people closer.":"Ibi láti bá àwọn ọ̀rẹ́ sọ̀rọ̀, ṣàwárí àwùjọ, àti pín ìrírí tó ń mú ènìyàn sún mọ́ra.","Everything that brings people closer.":"Ohun gbogbo tó ń mú ènìyàn sún mọ́ra.","More than a platform. A space to connect.":"Ó ju pèpéle lọ. Ó jẹ́ ààyè ìsopọ̀.","Every connection has a story.":"Gbogbo ìsopọ̀ ní ìtàn tirẹ̀.","Your connections start here.":"Ìsopọ̀ rẹ bẹ̀rẹ̀ níbí.","A new world is taking shape. Explore the vision behind LXCT, an ambitious open-world gaming project built around freedom, exploration and immersive experiences.":"Ayé tuntun ń farahàn. Ṣàwárí èrò LXCT, iṣẹ́ eré ayé-ṣíṣí tó ní ìfẹ́ sí òmìnira, ìwádìí àti ìrírí tó jinlẹ̀.","A stronger foundation for what you build.":"Ìpìlẹ̀ tó lágbára fún ohun tí o ń kọ́.","Infrastructure should make innovation easier to build.":"Ìpìlẹ̀ ìmọ̀ ẹ̀rọ yẹ kí ó mú ìṣẹ̀dá tuntun rọrùn.","Exploring useful intelligence.":"Ṣíṣàwárí ọgbọ́n tó wúlò.","Intelligence forwhat comes next.":"Ọgbọ́n fún ohun tó ń bọ̀.","Meet the people guiding our vision, shaping our strategy and building the future of LXPHERE.":"Pàdé àwọn ènìyàn tó ń darí ìran wa, tó ń gbé ètò wa kalẹ̀, tí wọ́n sì ń kọ́ ọjọ́ iwájú LXPHERE.","Ideas, updatesand what’s next.":"Àwọn èrò, ìmúdójúìwọ̀n àti ohun tó ń bọ̀.","Official announcements, product updates and stories from LXPHERE Technology and the brands building within its ecosystem.":"Àwọn ìkéde àṣẹ, ìmúdójúìwọ̀n ọjà àti ìtàn láti LXPHERE Technology àti àwọn àmì ọjà inú ètò rẹ̀.","Let’s start a conversation.":"Ẹ jẹ́ ká bẹ̀rẹ̀ ìjíròrò.","For company enquiries, product questions, media requests or partnership ideas, reach out to the LXPHERE team.":"Fún ìbéèrè ilé-iṣẹ́, ọjà, àwọn oníròyìn tàbí èrò ìfọwọ́sowọ́pọ̀, kàn sí ẹgbẹ́ LXPHERE.","Curiosity is where progress begins.":"Ìfẹ́ láti mọ̀ ni ibi tí ìlọsíwájú ti bẹ̀rẹ̀.","Good partnerships move ideas forward.":"Ìfọwọ́sowọ́pọ̀ rere ń mú èrò tẹ̀síwájú.","Thoughtful technology.Built around people.":"Ìmọ̀ ẹ̀rọ tó ní èrò jinlẹ̀, tí a kọ́ yí ènìyàn ká.","Independent technology. Built with purpose.":"Ìmọ̀ ẹ̀rọ olómìnira tí a kọ́ pẹ̀lú ète.","Explore our products":"Ṣàwárí àwọn ọjà wa","Get in touch":"Kàn sí wa","Back to top ↑":"Padà sí òkè ↑"}};const LX_EXTRA={"fr":{"Create.":"Créer.","Travel. Connect. Discover.":"Voyagez. Connectez-vous. Découvrez.","Technology is about":"La technologie concerne","people.":"les personnes.","From everyday connection to ambitious ideas, we build with people and their possibilities in mind. Swipe to explore the world around our work.":"Des liens du quotidien aux grandes idées, nous plaçons les personnes et leurs possibilités au cœur de nos créations. Faites défiler pour découvrir notre univers.","Ideas grow together.":"Les idées grandissent ensemble.","Bringing people closer.":"Rapprocher les personnes.","Building what comes next.":"Construire l’avenir.","Different ideas.":"Des idées différentes.","One ecosystem.":"Un seul écosystème.","Explore the products and platforms being developed across LXPHERE Technology. Swipe left or right to discover each project.":"Découvrez les produits et plateformes développés par LXPHERE Technology. Faites glisser vers la gauche ou la droite pour découvrir chaque projet.","Play, explore and experience new worlds.":"Jouez, explorez et découvrez de nouveaux mondes.","Building a foundation for digital services.":"Construire une base pour les services numériques.","Exploring intelligent digital tools.":"Explorer des outils numériques intelligents.","Built on purpose.":"Construire avec intention.","Driven by possibility.":"Guidé par les possibilités.","We focus on useful experiences that help people connect, create and participate.":"Nous privilégions des expériences utiles qui aident les personnes à se connecter, créer et participer.","We value thoughtful design, careful engineering and continuous improvement.":"Nous valorisons un design réfléchi, une ingénierie rigoureuse et une amélioration continue.","We learn, experiment and build responsibly for a changing digital world.":"Nous apprenons, expérimentons et construisons de manière responsable dans un monde numérique en évolution.","We build technology with people at the centre.":"Nous construisons une technologie centrée sur les personnes.","Make technology meaningful.":"Donner du sens à la technologie.","What guides our work.":"Ce qui guide notre travail.","People first":"Les personnes d’abord","Build around human needs, accessibility and meaningful connection.":"Construire autour des besoins humains, de l’accessibilité et de liens significatifs.","Purposeful innovation":"Innovation utile","Responsible building":"Construire de manière responsable","Value privacy, security, reliability and honest communication.":"Valoriser la confidentialité, la sécurité, la fiabilité et une communication honnête.","One company. Different possibilities.":"Une entreprise. Plusieurs possibilités.","A SOCIAL TECHNOLOGY BY LXPHERE":"UNE TECHNOLOGIE SOCIALE DE LXPHERE","Talk face to face, wherever life takes you.":"Parlez face à face, où que la vie vous mène.","Bring people together around shared interests.":"Rassembler les personnes autour d’intérêts communs.","Share moments, creativity and everyday life.":"Partager des moments, la créativité et le quotidien.","Respond, discover and pass ideas along.":"Réagir, découvrir et partager des idées.","Keep your identity and updates in one place.":"Retrouver votre identité et vos actualités au même endroit.","More than a platform. A space to connect.":"Plus qu’une plateforme. Un espace de connexion.","Every connection has a story.":"Chaque connexion a une histoire.","Your connections start here.":"Vos connexions commencent ici.","Let’s start a conversation.":"Commençons une conversation.","We’re listening.":"Nous sommes à votre écoute.","Send an enquiry":"Envoyer une demande","Your name":"Votre nom","Email address":"Adresse e-mail","What is this about?":"Quel est le sujet ?","General enquiry":"Demande générale","Product question":"Question sur un produit","Partnership":"Partenariat","Media request":"Demande presse","Feedback":"Commentaire","Your message":"Votre message","Send message →":"Envoyer le message →","Good partnerships move ideas forward.":"Les bons partenariats font avancer les idées.","Build more, together.":"Construisons davantage, ensemble.","Ways we can work together.":"Nos possibilités de collaboration.","Technology":"Technologie","Creative and media":"Création et médias","Business opportunities":"Opportunités commerciales","Curiosity is where progress begins.":"La curiosité est le point de départ du progrès.","Imagine. Design. Build. Improve.":"Imaginer. Concevoir. Construire. Améliorer.","Where ideas become experiences.":"Là où les idées deviennent des expériences.","Build with care.":"Construire avec soin.","Thoughtful technology.":"Une technologie réfléchie.","Built around people.":"Conçue autour des personnes.","Principles behind the way we build.":"Les principes qui guident notre construction.","Human connection":"Lien humain","Curiosity with purpose":"Curiosité avec intention","Responsibility by design":"La responsabilité dès la conception"},"ar":{"Create.":"ابتكر.","Travel. Connect. Discover.":"سافر. تواصل. اكتشف.","Technology is about":"التكنولوجيا تتمحور حول","people.":"الناس.","From everyday connection to ambitious ideas, we build with people and their possibilities in mind. Swipe to explore the world around our work.":"من التواصل اليومي إلى الأفكار الطموحة، نبني مع وضع الناس وإمكاناتهم في المقدمة. اسحب لاستكشاف عالم أعمالنا.","Ideas grow together.":"تنمو الأفكار معًا.","Bringing people closer.":"تقريب الناس من بعضهم.","Building what comes next.":"نبني ما هو قادم.","Different ideas.":"أفكار مختلفة.","One ecosystem.":"منظومة واحدة.","Explore the products and platforms being developed across LXPHERE Technology. Swipe left or right to discover each project.":"اكتشف المنتجات والمنصات التي تطورها LXPHERE Technology. اسحب يمينًا أو يسارًا لاستكشاف كل مشروع.","Play, explore and experience new worlds.":"العب واستكشف وعش عوالم جديدة.","Building a foundation for digital services.":"نبني أساسًا للخدمات الرقمية.","Exploring intelligent digital tools.":"نستكشف أدوات رقمية ذكية.","Built on purpose.":"نبني بهدف واضح.","Driven by possibility.":"تقودنا الإمكانات.","We focus on useful experiences that help people connect, create and participate.":"نركز على تجارب مفيدة تساعد الناس على التواصل والإبداع والمشاركة.","We value thoughtful design, careful engineering and continuous improvement.":"نقدّر التصميم المدروس والهندسة الدقيقة والتحسين المستمر.","We learn, experiment and build responsibly for a changing digital world.":"نتعلم ونجرب ونبني بمسؤولية لعالم رقمي متغير.","We build technology with people at the centre.":"نبني التكنولوجيا والناس في صميم اهتمامنا.","Make technology meaningful.":"نجعل التكنولوجيا ذات معنى.","What guides our work.":"ما يوجّه عملنا.","People first":"الناس أولًا","Build around human needs, accessibility and meaningful connection.":"نبني حول احتياجات الإنسان وسهولة الوصول والتواصل الهادف.","Purposeful innovation":"ابتكار هادف","Responsible building":"بناء مسؤول","Value privacy, security, reliability and honest communication.":"نقدّر الخصوصية والأمان والموثوقية والتواصل الصادق.","One company. Different possibilities.":"شركة واحدة. إمكانات متعددة.","A SOCIAL TECHNOLOGY BY LXPHERE":"تقنية اجتماعية من LXPHERE","Talk face to face, wherever life takes you.":"تحدث وجهًا لوجه أينما أخذتك الحياة.","Bring people together around shared interests.":"اجمع الناس حول الاهتمامات المشتركة.","Share moments, creativity and everyday life.":"شارك اللحظات والإبداع والحياة اليومية.","Respond, discover and pass ideas along.":"تفاعل واكتشف وشارك الأفكار.","Keep your identity and updates in one place.":"احتفظ بهويتك وتحديثاتك في مكان واحد.","More than a platform. A space to connect.":"أكثر من منصة. مساحة للتواصل.","Every connection has a story.":"لكل تواصل قصة.","Your connections start here.":"تبدأ علاقاتك من هنا.","Let’s start a conversation.":"لنبدأ حوارًا.","We’re listening.":"نحن نستمع إليك.","Send an enquiry":"أرسل استفسارًا","Your name":"اسمك","Email address":"البريد الإلكتروني","What is this about?":"ما موضوع رسالتك؟","General enquiry":"استفسار عام","Product question":"سؤال عن منتج","Partnership":"شراكة","Media request":"طلب إعلامي","Feedback":"ملاحظات","Your message":"رسالتك","Send message →":"إرسال الرسالة ←","Good partnerships move ideas forward.":"الشراكات الجيدة تدفع الأفكار إلى الأمام.","Build more, together.":"لنبنِ المزيد معًا.","Ways we can work together.":"طرق التعاون معًا.","Technology":"التكنولوجيا","Creative and media":"الإبداع والإعلام","Business opportunities":"فرص الأعمال","Curiosity is where progress begins.":"الفضول بداية التقدم.","Imagine. Design. Build. Improve.":"تخيّل. صمّم. ابنِ. طوّر.","Where ideas become experiences.":"حيث تتحول الأفكار إلى تجارب.","Build with care.":"نبني بعناية.","Thoughtful technology.":"تكنولوجيا مدروسة.","Built around people.":"مصممة حول الناس.","Principles behind the way we build.":"المبادئ التي توجه طريقة بنائنا.","Human connection":"التواصل الإنساني","Curiosity with purpose":"فضول هادف","Responsibility by design":"المسؤولية منذ التصميم"},"ha":{"Create.":"Ƙirƙira.","Travel. Connect. Discover.":"Yi tafiya. Haɗu. Gano.","Technology is about":"Fasaha tana game da","people.":"mutane.","From everyday connection to ambitious ideas, we build with people and their possibilities in mind. Swipe to explore the world around our work.":"Daga hulɗar yau da kullum zuwa manyan tunani, muna gina fasaha tare da la'akari da mutane da damammakinsu. Zame domin bincika ayyukanmu.","Ideas grow together.":"Ra'ayoyi suna girma tare.","Bringing people closer.":"Kusantar da mutane.","Building what comes next.":"Gina abin da ke gaba.","Different ideas.":"Ra'ayoyi daban-daban.","One ecosystem.":"Tsari guda.","Explore the products and platforms being developed across LXPHERE Technology. Swipe left or right to discover each project.":"Binciki kayayyaki da dandamali da LXPHERE Technology ke ginawa. Zame hagu ko dama domin gano kowane aiki.","Play, explore and experience new worlds.":"Yi wasa, bincika kuma dandana sabbin duniyoyi.","Building a foundation for digital services.":"Gina tushe ga ayyukan dijital.","Exploring intelligent digital tools.":"Binciken kayan aikin dijital masu basira.","Built on purpose.":"An gina da manufa.","Driven by possibility.":"Damar ci gaba ce ke jagoranta.","We focus on useful experiences that help people connect, create and participate.":"Muna mai da hankali kan abubuwan amfani da ke taimaka wa mutane haɗuwa, ƙirƙira da shiga.","We value thoughtful design, careful engineering and continuous improvement.":"Muna daraja kyakkyawan tsari, ingantaccen aikin injiniya da ci gaba da gyarawa.","We learn, experiment and build responsibly for a changing digital world.":"Muna koyo, gwaji da gina fasaha cikin alhaki domin duniyar dijital mai sauyawa.","We build technology with people at the centre.":"Muna gina fasaha tare da sanya mutane a gaba.","Make technology meaningful.":"Sanya fasaha ta zama mai amfani.","What guides our work.":"Abin da ke jagorantar aikinmu.","People first":"Mutane da farko","Build around human needs, accessibility and meaningful connection.":"Gina bisa bukatun mutane, sauƙin amfani da haɗin kai mai ma'ana.","Purposeful innovation":"Ƙirƙira mai manufa","Responsible building":"Gina cikin alhaki","Value privacy, security, reliability and honest communication.":"Daraja sirri, tsaro, amincewa da sadarwa ta gaskiya.","One company. Different possibilities.":"Kamfani guda. Damammaki daban-daban.","A SOCIAL TECHNOLOGY BY LXPHERE":"Fasahar zamantakewa ta LXPHERE","Talk face to face, wherever life takes you.":"Yi magana fuska da fuska duk inda kake.","Bring people together around shared interests.":"Haɗa mutane bisa abubuwan da suke so tare.","Share moments, creativity and everyday life.":"Raba lokuta, ƙirƙira da rayuwar yau da kullum.","Respond, discover and pass ideas along.":"Amsa, gano abubuwa da raba ra'ayoyi.","Keep your identity and updates in one place.":"Ajiye bayanan ka da sabuntawa a wuri guda.","More than a platform. A space to connect.":"Fiye da dandamali. Wuri ne na haɗuwa.","Every connection has a story.":"Kowace hulɗa tana da labari.","Your connections start here.":"Hulɗarka tana farawa a nan.","Let’s start a conversation.":"Mu fara tattaunawa.","We’re listening.":"Muna sauraron ku.","Send an enquiry":"Aika tambaya","Your name":"Sunanka","Email address":"Adireshin imel","What is this about?":"Game da me ne?","General enquiry":"Tambaya ta gama gari","Product question":"Tambaya kan kaya","Partnership":"Haɗin gwiwa","Media request":"Buƙatar kafafen yaɗa labarai","Feedback":"Ra'ayi","Your message":"Saƙonka","Send message →":"Aika saƙo →","Good partnerships move ideas forward.":"Kyakkyawar haɗin gwiwa tana ciyar da ra'ayoyi gaba.","Build more, together.":"Mu gina ƙari tare.","Ways we can work together.":"Hanyoyin haɗin gwiwa.","Technology":"Fasaha","Creative and media":"Ƙirƙira da kafafen yaɗa labarai","Business opportunities":"Damarmakin kasuwanci","Curiosity is where progress begins.":"Son sani shi ne farkon ci gaba.","Imagine. Design. Build. Improve.":"Yi tunani. Tsara. Gina. Inganta.","Where ideas become experiences.":"Inda ra'ayoyi ke zama gogewa.","Build with care.":"Gina cikin kulawa.","Thoughtful technology.":"Fasaha mai tunani.","Built around people.":"An gina domin mutane.","Principles behind the way we build.":"Ka'idojin yadda muke ginawa.","Human connection":"Haɗin kan mutane","Curiosity with purpose":"Son sani mai manufa","Responsibility by design":"Alhaki tun daga tsari"},"ig":{"Create.":"Mepụta.","Travel. Connect. Discover.":"Mee njem. Jikọọ. Chọpụta.","Technology is about":"Teknụzụ gbasara","people.":"ndị mmadụ.","From everyday connection to ambitious ideas, we build with people and their possibilities in mind. Swipe to explore the world around our work.":"Site na njikọ kwa ụbọchị ruo n'echiche ukwu, anyị na-ewu teknụzụ na-eburu ndị mmadụ na ohere ha n'uche. Sụgharịa ka ị chọpụta ọrụ anyị.","Ideas grow together.":"Echiche na-etolite ọnụ.","Bringing people closer.":"Ime ka ndị mmadụ bịaruo nso.","Building what comes next.":"Iwulite ihe na-abịa.","Different ideas.":"Echiche dị iche iche.","One ecosystem.":"Otu usoro jikọrọ ọnụ.","Explore the products and platforms being developed across LXPHERE Technology. Swipe left or right to discover each project.":"Chọpụta ngwaahịa na ikpo okwu LXPHERE Technology na-ewu. Sụgharịa aka ekpe ma ọ bụ aka nri ka ị hụ ọrụ ọ bụla.","Play, explore and experience new worlds.":"Gwuo egwu, chọpụta ma hụ ụwa ọhụrụ.","Building a foundation for digital services.":"Iwulite ntọala maka ọrụ dijitalụ.","Exploring intelligent digital tools.":"Ịchọgharị ngwa dijitalụ nwere ọgụgụ isi.","Built on purpose.":"E ji ebumnuche wuo ya.","Driven by possibility.":"Ohere na-akpali anyị.","We focus on useful experiences that help people connect, create and participate.":"Anyị na-elekwasị anya n'ihe bara uru na-enyere mmadụ aka ijikọ, imepụta na isonye.","We value thoughtful design, careful engineering and continuous improvement.":"Anyị ji nhazi nwere echiche, injinia nke ọma na nkwalite na-aga n'ihu kpọrọ ihe.","We learn, experiment and build responsibly for a changing digital world.":"Anyị na-amụta, na-anwale ma na-ewu n'ụzọ kwesịrị ekwesị maka ụwa dijitalụ na-agbanwe.","We build technology with people at the centre.":"Anyị na-ewu teknụzụ ebe ndị mmadụ nọ n'etiti.","Make technology meaningful.":"Mee ka teknụzụ nwee uru.","What guides our work.":"Ihe na-eduzi ọrụ anyị.","People first":"Ndị mmadụ bụ ụzọ mbụ","Build around human needs, accessibility and meaningful connection.":"Wuo ihe dabere na mkpa mmadụ, nnweta na njikọ bara uru.","Purposeful innovation":"Ọhụrụ nwere ebumnuche","Responsible building":"Iwulite n'ụzọ kwesịrị ekwesị","Value privacy, security, reliability and honest communication.":"Were nzuzo, nchekwa, ntụkwasị obi na nkwurịta okwu eziokwu kpọrọ ihe.","One company. Different possibilities.":"Otu ụlọ ọrụ. Ohere dị iche iche.","A SOCIAL TECHNOLOGY BY LXPHERE":"Teknụzụ mmekọrịta nke LXPHERE","Talk face to face, wherever life takes you.":"Kparịta ụka ihu na ihu ebe ọ bụla ndụ kpọrọ gị.","Bring people together around shared interests.":"Kpọkọta ndị mmadụ n'ihe ha nwere mmasị na ya.","Share moments, creativity and everyday life.":"Kesaa oge, ihe okike na ndụ kwa ụbọchị.","Respond, discover and pass ideas along.":"Zaghachi, chọpụta ma kesaa echiche.","Keep your identity and updates in one place.":"Debe njirimara gị na mmelite n'otu ebe.","More than a platform. A space to connect.":"Ọ karịrị ikpo okwu. Ọ bụ ebe njikọ.","Every connection has a story.":"Njikọ ọ bụla nwere akụkọ.","Your connections start here.":"Njikọ gị na-amalite ebe a.","Let’s start a conversation.":"Ka anyị malite mkparịta ụka.","We’re listening.":"Anyị na-ege ntị.","Send an enquiry":"Zipu ajụjụ","Your name":"Aha gị","Email address":"Adreesị ozi-e","What is this about?":"Gịnị ka nke a gbasara?","General enquiry":"Ajụjụ izugbe","Product question":"Ajụjụ gbasara ngwaahịa","Partnership":"Mmekọrịta","Media request":"Arịrịọ mgbasa ozi","Feedback":"Nzaghachi","Your message":"Ozi gị","Send message →":"Zipu ozi →","Good partnerships move ideas forward.":"Mmekọrịta dị mma na-akwalite echiche.","Build more, together.":"Ka anyị wuo ọtụtụ ihe ọnụ.","Ways we can work together.":"Ụzọ anyị ga-esi rụọ ọrụ ọnụ.","Technology":"Teknụzụ","Creative and media":"Ihe okike na mgbasa ozi","Business opportunities":"Ohere azụmahịa","Curiosity is where progress begins.":"Ịchọ ịmata ihe bụ mmalite ọganihu.","Imagine. Design. Build. Improve.":"Chee echiche. Hazie. Wuo. Meziwanye.","Where ideas become experiences.":"Ebe echiche na-aghọ ahụmịhe.","Build with care.":"Wuo nke ọma na nlezianya.","Thoughtful technology.":"Teknụzụ e ji nlezianya chepụta.","Built around people.":"E wuru ya gburugburu ndị mmadụ.","Principles behind the way we build.":"Ụkpụrụ na-eduzi ụzọ anyị si ewu.","Human connection":"Njikọ mmadụ","Curiosity with purpose":"Ịchọ ịmata ihe nwere ebumnuche","Responsibility by design":"Ibu ọrụ site na nhazi"},"yo":{"Create.":"Ṣẹ̀dá.","Travel. Connect. Discover.":"Rìnrìn-àjò. Sopọ̀. Ṣàwárí.","Technology is about":"Ìmọ̀ ẹ̀rọ jẹ́ nípa","people.":"ènìyàn.","From everyday connection to ambitious ideas, we build with people and their possibilities in mind. Swipe to explore the world around our work.":"Láti ìbáṣepọ̀ ojoojúmọ́ sí àwọn èrò ńlá, a ń kọ́ pẹ̀lú ènìyàn àti àǹfààní wọn lọ́kàn. Ra sí ẹ̀gbẹ́ láti ṣàwárí iṣẹ́ wa.","Ideas grow together.":"Àwọn èrò ń dàgbàsókè papọ̀.","Bringing people closer.":"Mímú ènìyàn sún mọ́ra.","Building what comes next.":"Kíkọ́ ohun tó ń bọ̀.","Different ideas.":"Àwọn èrò tó yàtọ̀.","One ecosystem.":"Ètò kan ṣoṣo.","Explore the products and platforms being developed across LXPHERE Technology. Swipe left or right to discover each project.":"Ṣàwárí àwọn ọjà àti pèpéle tí LXPHERE Technology ń ṣe. Ra sí òsì tàbí ọ̀tún láti rí iṣẹ́ kọ̀ọ̀kan.","Play, explore and experience new worlds.":"Ṣeré, ṣàwárí, kí o sì ní ìrírí ayé tuntun.","Building a foundation for digital services.":"Kíkọ́ ìpìlẹ̀ fún iṣẹ́ oní-nọ́ńbà.","Exploring intelligent digital tools.":"Ṣíṣàwárí àwọn irinṣẹ́ oní-nọ́ńbà ọlọ́gbọ́n.","Built on purpose.":"A kọ́ ọ pẹ̀lú ète.","Driven by possibility.":"Àǹfààní ló ń darí wa.","We focus on useful experiences that help people connect, create and participate.":"A dojú kọ́ ìrírí tó wúlò tó ń ran ènìyàn lọ́wọ́ láti sopọ̀, ṣẹ̀dá àti kópa.","We value thoughtful design, careful engineering and continuous improvement.":"A mọyì àpẹẹrẹ tó ní ìrònú, iṣẹ́ ẹ̀rọ tó péye àti ìmúdára déédéé.","We learn, experiment and build responsibly for a changing digital world.":"A ń kọ́ ẹ̀kọ́, ṣe àdánwò, a sì ń kọ́ pẹ̀lú ojúṣe fún ayé oní-nọ́ńbà tó ń yípadà.","We build technology with people at the centre.":"A ń kọ́ ìmọ̀ ẹ̀rọ tí ènìyàn wà ní àárín rẹ̀.","Make technology meaningful.":"Jẹ́ kí ìmọ̀ ẹ̀rọ ní ìtumọ̀.","What guides our work.":"Ohun tó ń darí iṣẹ́ wa.","People first":"Ènìyàn kọ́kọ́","Build around human needs, accessibility and meaningful connection.":"Kọ́ ní ìbámu pẹ̀lú àìní ènìyàn, ìrọ̀rùn lílò àti ìsopọ̀ tó ní ìtumọ̀.","Purposeful innovation":"Ìṣẹ̀dá tuntun tó ní ète","Responsible building":"Kíkọ́ pẹ̀lú ojúṣe","Value privacy, security, reliability and honest communication.":"Mọyì àṣírí, ààbò, ìgbẹ́kẹ̀lé àti ìbánisọ̀rọ̀ òtítọ́.","One company. Different possibilities.":"Ilé-iṣẹ́ kan. Ọ̀pọ̀ àǹfààní.","A SOCIAL TECHNOLOGY BY LXPHERE":"Ìmọ̀ ẹ̀rọ àjọṣepọ̀ láti LXPHERE","Talk face to face, wherever life takes you.":"Bá ara yín sọ̀rọ̀ ojúkojú níbi gbogbo.","Bring people together around shared interests.":"Kó ènìyàn jọ nípa ohun tí wọ́n nífẹ̀ẹ́ sí.","Share moments, creativity and everyday life.":"Pín àwọn àkókò, ìṣẹ̀dá àti ìgbésí ayé ojoojúmọ́.","Respond, discover and pass ideas along.":"Dáhùn, ṣàwárí, kí o sì pín èrò.","Keep your identity and updates in one place.":"Pa ìdánimọ̀ àti ìmúdójúìwọ̀n rẹ mọ́ sí ibì kan.","More than a platform. A space to connect.":"Ó ju pèpéle lọ. Ó jẹ́ ààyè ìsopọ̀.","Every connection has a story.":"Gbogbo ìsopọ̀ ní ìtàn tirẹ̀.","Your connections start here.":"Ìsopọ̀ rẹ bẹ̀rẹ̀ níbí.","Let’s start a conversation.":"Ẹ jẹ́ ká bẹ̀rẹ̀ ìjíròrò.","We’re listening.":"A ń fetí sí yín.","Send an enquiry":"Fi ìbéèrè ránṣẹ́","Your name":"Orúkọ rẹ","Email address":"Àdírẹ́sì í-meèlì","What is this about?":"Kí ni èyí nípa?","General enquiry":"Ìbéèrè gbogbogbò","Product question":"Ìbéèrè nípa ọjà","Partnership":"Ìfọwọ́sowọ́pọ̀","Media request":"Ìbéèrè fún àwọn oníròyìn","Feedback":"Èrò rẹ","Your message":"Ìfiránṣẹ́ rẹ","Send message →":"Fi ìfiránṣẹ́ ránṣẹ́ →","Good partnerships move ideas forward.":"Ìfọwọ́sowọ́pọ̀ rere ń mú èrò tẹ̀síwájú.","Build more, together.":"Ẹ jẹ́ ká jọ kọ́ sí i.","Ways we can work together.":"Àwọn ọ̀nà tí a lè gbà ṣiṣẹ́ pọ̀.","Technology":"Ìmọ̀ ẹ̀rọ","Creative and media":"Ìṣẹ̀dá àti ìròyìn","Business opportunities":"Àǹfààní òwò","Curiosity is where progress begins.":"Ìfẹ́ láti mọ̀ ni ibi tí ìlọsíwájú ti bẹ̀rẹ̀.","Imagine. Design. Build. Improve.":"Ronú. Ṣètò. Kọ́. Mú sunwọ̀n sí i.","Where ideas become experiences.":"Níbi tí èrò ti di ìrírí.","Build with care.":"Kọ́ pẹ̀lú ìṣọ́ra.","Thoughtful technology.":"Ìmọ̀ ẹ̀rọ tó ní èrò jinlẹ̀.","Built around people.":"A kọ́ ọ yí ènìyàn ká.","Principles behind the way we build.":"Àwọn ìlànà tó ń darí bí a ṣe ń kọ́.","Human connection":"Ìsopọ̀ ènìyàn","Curiosity with purpose":"Ìfẹ́ láti mọ̀ pẹ̀lú ète","Responsibility by design":"Ojúṣe láti ìbẹ̀rẹ̀"}};Object.keys(LX_EXTRA).forEach(lang=>Object.assign(LX_CONTENT[lang],LX_EXTRA[lang]));function translate(){const lang=document.documentElement.lang;if(!LX_CONTENT[lang])return;const map=LX_CONTENT[lang];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(node=>{const raw=node.nodeValue;const trimmed=raw.trim();if(map[trimmed])node.nodeValue=raw.replace(trimmed,map[trimmed])});document.querySelectorAll("input,textarea").forEach(el=>{const v=map[el.placeholder];if(v)el.placeholder=v;const a=el.getAttribute("aria-label");if(a&&map[a])el.setAttribute("aria-label",map[a])});document.querySelectorAll("select option").forEach(el=>{const v=map[el.textContent.trim()];if(v)el.textContent=v});document.querySelectorAll("button,a").forEach(el=>{const a=el.getAttribute("aria-label");if(a&&map[a])el.setAttribute("aria-label",map[a])});}const start=()=>setTimeout(translate,30);if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();document.addEventListener("lxphere:languagechange",start);})();

/* LXPHERE multilingual content layer: page copy, headings, product and contact content. */
(()=>{const M={"Connect. Create. Move forward.":{"fr":"Connectez. Créez. Avancez.","ar":"تواصل. ابتكر. تقدّم.","ha":"Haɗu. Ƙirƙira. Ci gaba.","ig":"Jikọọ. Mepụta. Gaa n'ihu.","yo":"Sopọ̀. Ṣẹ̀dá. Tẹ̀síwájú."},"One connected world. More ways to live, share and create.":{"fr":"Un monde connecté. Plus de façons de vivre, partager et créer.","ar":"عالم مترابط. طرق أكثر للعيش والمشاركة والإبداع.","ha":"Duniya mai haɗin kai. Ƙarin hanyoyin rayuwa, rabawa da ƙirƙira.","ig":"Ụwa jikọtara ọnụ. Ụzọ ndị ọzọ isi bie ndụ, kesaa ma mepụta.","yo":"Ayé tó so pọ̀. Ọ̀nà púpọ̀ sí i láti gbé, pín àti ṣẹ̀dá."},"Explore our products →":{"fr":"Découvrir nos produits →","ar":"استكشف منتجاتنا ←","ha":"Binciki kayayyakinmu →","ig":"Chọpụta ngwaahịa anyị →","yo":"Ṣàwárí àwọn ọjà wa →"},"Technology is about people.":{"fr":"La technologie est avant tout humaine.","ar":"التكنولوجيا تتمحور حول الإنسان.","ha":"Fasaha ta shafi mutane ne.","ig":"Teknụzụ gbasara mmadụ.","yo":"Imọ̀ ẹ̀rọ dá lórí ènìyàn."},"From everyday connection to ambitious ideas, we build with people and their possibilities in mind. Swipe to explore the world around our work.":{"fr":"Des liens du quotidien aux idées ambitieuses, nous créons en pensant aux personnes et à leurs possibilités. Faites défiler pour découvrir notre univers.","ar":"من التواصل اليومي إلى الأفكار الطموحة، نبني مع وضع الناس وإمكاناتهم في الاعتبار. اسحب لاستكشاف عالم أعمالنا.","ha":"Daga haɗin kai na yau da kullum zuwa manyan ra'ayoyi, muna ginawa ne tare da la'akari da mutane da damammakinsu. Zame don bincika ayyukanmu.","ig":"Site na njikọ kwa ụbọchị ruo n'echiche buru ibu, anyị na-arụ ọrụ na-echebara mmadụ na ohere ha echiche. Sụgharịa ka ị chọpụta ọrụ anyị.","yo":"Láti ìbáṣepọ̀ ojoojúmọ́ dé àwọn èrò ńlá, a ń kọ́ pẹ̀lú àwọn ènìyàn àti àǹfààní wọn lọ́kàn. Fa sí ẹ̀gbẹ́ láti ṣàwárí iṣẹ́ wa."},"Ideas made useful":{"fr":"Des idées concrétisées","ar":"أفكار تتحول إلى فائدة","ha":"Ra'ayoyi masu amfani","ig":"Echiche bara uru","yo":"Àwọn èrò tó wúlò"},"People and communities":{"fr":"Les personnes et les communautés","ar":"الأشخاص والمجتمعات","ha":"Mutane da al'ummomi","ig":"Ndị mmadụ na obodo","yo":"Àwọn ènìyàn àti àwùjọ"},"Built with curiosity":{"fr":"Créé avec curiosité","ar":"نبني بدافع الفضول","ha":"An gina shi da son sani","ig":"E ji ọchịchọ ịmata wuo ya","yo":"A fi ìfẹ́ ìmọ̀ kọ́ ọ"},"Travel. Connect. Discover.":{"fr":"Voyagez. Connectez-vous. Découvrez.","ar":"سافر. تواصل. اكتشف.","ha":"Yi tafiya. Haɗu. Bincika.","ig":"Gagharịa. Jikọọ. Chọpụta.","yo":"Rìn àjò. Sopọ̀. Ṣàwárí."},"OUR PRODUCTS":{"fr":"NOS PRODUITS","ar":"منتجاتنا","ha":"KAYAYYAKINMU","ig":"NGWAANYỊA ANYỊ","yo":"ÀWỌN ỌJÀ WA"},"Different ideas. One ecosystem.":{"fr":"Des idées différentes. Un seul écosystème.","ar":"أفكار مختلفة. منظومة واحدة.","ha":"Ra'ayoyi daban-daban. Tsarin haɗin kai guda ɗaya.","ig":"Echiche dị iche iche. Otu usoro jikọtara ọnụ.","yo":"Àwọn èrò ọ̀tọ̀ọ̀tọ̀. Ètò kan ṣoṣo."},"Explore the products and platforms being developed across LXPHERE Technology. Swipe left or right to discover each project.":{"fr":"Découvrez les produits et plateformes en développement chez LXPHERE Technology. Faites glisser à gauche ou à droite pour découvrir chaque projet.","ar":"استكشف المنتجات والمنصات التي تطورها LXPHERE Technology. اسحب يمينًا أو يسارًا لاكتشاف كل مشروع.","ha":"Binciki kayayyaki da dandamali da ake haɓakawa a LXPHERE Technology. Zame hagu ko dama don gano kowane aiki.","ig":"Chọpụta ngwaahịa na nyiwe LXPHERE Technology na-arụpụta. Sụgharịa aka ekpe ma ọ bụ aka nri iji hụ ọrụ ọ bụla.","yo":"Ṣàwárí àwọn ọjà àti pèpéle tí LXPHERE Technology ń ṣe. Fa sí òsì tàbí sí ọ̀tún láti rí iṣẹ́ kọ̀ọ̀kan."},"Connection, conversation and community.":{"fr":"Connexion, conversation et communauté.","ar":"التواصل والمحادثة والمجتمع.","ha":"Haɗin kai, tattaunawa da al'umma.","ig":"Njikọ, mkparịta ụka na obodo.","yo":"Ìbáṣepọ̀, ìjíròrò àti àwùjọ."},"Play, explore and experience new worlds.":{"fr":"Jouez, explorez et vivez de nouveaux mondes.","ar":"العب واستكشف وعش عوالم جديدة.","ha":"Yi wasa, bincika kuma ka dandana sabbin duniyoyi.","ig":"Gwuo egwu, chọpụta ma hụ ụwa ọhụrụ.","yo":"Ṣeré, ṣàwárí, kí o sì ní ìrírí ayé tuntun."},"Building a foundation for digital services.":{"fr":"Construire une base pour les services numériques.","ar":"بناء أساس للخدمات الرقمية.","ha":"Gina tubali ga ayyukan dijital.","ig":"Iwulite ntọala maka ọrụ dijitalụ.","yo":"Kíkọ́ ìpìlẹ̀ fún iṣẹ́ oni-nọ́ńbà."},"Exploring intelligent digital tools.":{"fr":"Explorer des outils numériques intelligents.","ar":"استكشاف أدوات رقمية ذكية.","ha":"Binciken kayan aikin dijital masu basira.","ig":"Ịchọpụta ngwa dijitalụ nwere ọgụgụ isi.","yo":"Ṣíṣàwárí àwọn irinṣẹ́ oni-nọ́ńbà ọlọ́gbọ́n."},"Technology should move life forward.":{"fr":"La technologie doit faire avancer la vie.","ar":"يجب أن تدفع التكنولوجيا الحياة إلى الأمام.","ha":"Ya kamata fasaha ta inganta rayuwa.","ig":"Teknụzụ kwesịrị ime ka ndụ gaa n'ihu.","yo":"Ó yẹ kí imọ̀ ẹ̀rọ mú ìgbésí ayé lọ síwájú."},"LXPHERE Technology is an independent technology company developing digital products and platforms across social connection, interactive entertainment, cloud infrastructure and artificial intelligence.":{"fr":"LXPHERE Technology est une entreprise technologique indépendante qui développe des produits et plateformes numériques dans les domaines du lien social, du divertissement interactif, de l'infrastructure cloud et de l'intelligence artificielle.","ar":"LXPHERE Technology شركة تقنية مستقلة تطور منتجات ومنصات رقمية في مجالات التواصل الاجتماعي والترفيه التفاعلي والبنية التحتية السحابية والذكاء الاصطناعي.","ha":"LXPHERE Technology kamfani ne mai zaman kansa na fasaha da ke haɓaka kayayyaki da dandamali na dijital a fannin haɗin kan jama'a, nishaɗi mai hulɗa, tsarin girgije da basirar wucin gadi.","ig":"LXPHERE Technology bụ ụlọ ọrụ teknụzụ nọọrọ onwe ya nke na-emepụta ngwaahịa na nyiwe dijitalụ maka njikọ mmadụ, ntụrụndụ mmekọrịta, akụrụngwa igwe ojii na ọgụgụ isi wuru ewu.","yo":"LXPHERE Technology jẹ́ ilé-iṣẹ́ imọ̀ ẹ̀rọ olómìnira tó ń ṣe àwọn ọjà àti pèpéle oni-nọ́ńbà fún ìbáṣepọ̀ ènìyàn, eré ìnàjú alábáṣiṣẹ́pọ̀, ìpìlẹ̀ cloud àti ọgbọ́n atọwọ́dá."},"We bring ideas into focus, build with purpose and create experiences designed around real people and real possibilities.":{"fr":"Nous clarifions les idées, construisons avec un objectif et créons des expériences pensées pour les personnes et les possibilités réelles.","ar":"نركز الأفكار، ونعمل بهدف، ونصمم تجارب تتمحور حول الناس والإمكانات الحقيقية.","ha":"Muna fayyace ra'ayoyi, muna ginawa da manufa, kuma muna ƙirƙirar abubuwan da suka dace da mutane da damammaki na gaske.","ig":"Anyị na-eme ka echiche doo anya, na-arụ ọrụ nwere ebumnuche ma mepụta ahụmịhe dabere na mmadụ na ohere dị adị.","yo":"A ń mú àwọn èrò ṣe kedere, a ń kọ́ pẹ̀lú ète, a sì ń ṣẹ̀dá ìrírí tó dá lórí ènìyàn àti àǹfààní gidi."},"Make technology meaningful.":{"fr":"Donner du sens à la technologie.","ar":"اجعل التكنولوجيا ذات معنى.","ha":"Sa fasaha ta zama mai ma'ana.","ig":"Mee ka teknụzụ baa uru.","yo":"Jẹ́ kí imọ̀ ẹ̀rọ ní ìtumọ̀."},"We believe technology matters most when it helps people do something valuable. Our purpose is to turn ideas into accessible, thoughtful digital experiences.":{"fr":"Nous pensons que la technologie est essentielle lorsqu'elle aide les personnes à accomplir quelque chose d'utile. Notre objectif est de transformer les idées en expériences numériques accessibles et réfléchies.","ar":"نؤمن بأن التكنولوجيا تكون أكثر أهمية عندما تساعد الناس على إنجاز أمور قيّمة. هدفنا تحويل الأفكار إلى تجارب رقمية سهلة الوصول ومدروسة.","ha":"Mun yi imanin fasaha ta fi muhimmanci idan tana taimaka wa mutane su yi abu mai amfani. Manufarmu ita ce mayar da ra'ayoyi zuwa abubuwan dijital masu sauƙin amfani da tunani mai kyau.","ig":"Anyị kwenyere na teknụzụ kacha baa uru mgbe ọ na-enyere mmadụ aka ime ihe bara uru. Ebumnuche anyị bụ ịtụgharị echiche ka ọ bụrụ ahụmịhe dijitalụ dị mfe iru ma chebara echiche nke ọma.","yo":"A gbàgbọ́ pé imọ̀ ẹ̀rọ ṣe pàtàkì jù nígbà tó bá ran ènìyàn lọ́wọ́ láti ṣe ohun tó níye lórí. Ète wa ni láti sọ èrò di ìrírí oni-nọ́ńbà tó rọrùn láti lò, tí a sì ronú jinlẹ̀ lé lórí."},"Connection begins with LinkSphere.":{"fr":"La connexion commence avec LinkSphere.","ar":"يبدأ التواصل مع LinkSphere.","ha":"Haɗin kai yana farawa da LinkSphere.","ig":"Njikọ na-amalite na LinkSphere.","yo":"Ìbáṣepọ̀ bẹ̀rẹ̀ pẹ̀lú LinkSphere."},"A place to connect with friends, discover communities and share experiences that bring people closer.":{"fr":"Un espace pour retrouver vos amis, découvrir des communautés et partager des expériences qui rapprochent les personnes.","ar":"مساحة للتواصل مع الأصدقاء واكتشاف المجتمعات ومشاركة التجارب التي تقرب الناس.","ha":"Wuri ne na haɗuwa da abokai, gano al'ummomi da raba abubuwan da ke kusantar da mutane.","ig":"Ebe ị ga-ejikọta ndị enyi, chọpụta obodo ma kesaa ahụmịhe na-eme ka mmadụ bịaruo ibe ya nso.","yo":"Ibi láti bá àwọn ọ̀rẹ́ sọ̀rọ̀, ṣàwárí àwùjọ, kí o sì pín ìrírí tó ń mú ènìyàn sún mọ́ra."},"Everything that brings people closer.":{"fr":"Tout ce qui rapproche les personnes.","ar":"كل ما يقرب الناس من بعضهم.","ha":"Duk abin da ke kusantar da mutane.","ig":"Ihe niile na-eme ka mmadụ bịaruo ibe ya nso.","yo":"Gbogbo ohun tó ń mú ènìyàn sún mọ́ra."},"Explore the experiences LinkSphere is being developed to bring together — from everyday conversations to communities and shared moments.":{"fr":"Découvrez les expériences que LinkSphere réunit progressivement : conversations quotidiennes, communautés et moments partagés.","ar":"استكشف التجارب التي يجري تطوير LinkSphere لجمعها، من المحادثات اليومية إلى المجتمعات واللحظات المشتركة.","ha":"Binciki abubuwan da ake haɓaka LinkSphere don haɗawa—daga tattaunawar yau da kullum zuwa al'ummomi da lokutan rabawa.","ig":"Chọpụta ahụmịhe LinkSphere na-ewu iji jikọta ọnụ—site na mkparịta ụka kwa ụbọchị ruo obodo na oge a na-ekekọrịta.","yo":"Ṣàwárí àwọn ìrírí tí LinkSphere ń kó jọ—láti ìjíròrò ojoojúmọ́ dé àwùjọ àti àwọn àkókò tí a jọ ń pín."},"One-to-one conversations and group chats.":{"fr":"Conversations privées et discussions de groupe.","ar":"محادثات فردية ومحادثات جماعية.","ha":"Tattaunawa ta mutum ɗaya da ta rukuni.","ig":"Mkparịta ụka mmadụ abụọ na nke otu.","yo":"Ìjíròrò ẹni sí ẹni àti ìjíròrò ẹgbẹ́."},"Talk face to face, wherever life takes you.":{"fr":"Parlez face à face, où que la vie vous mène.","ar":"تحدث وجهًا لوجه أينما تأخذك الحياة.","ha":"Yi magana fuska da fuska duk inda rayuwa ta kai ka.","ig":"Kparịta ụka ihu na ihu ebe ndụ kpọrọ gị.","yo":"Bá ara yín sọ̀rọ̀ lójúkojú, níbikíbi tí ìgbésí ayé bá mú ọ dé."},"Bring people together around shared interests.":{"fr":"Rassembler les personnes autour de centres d'intérêt communs.","ar":"اجمع الناس حول الاهتمامات المشتركة.","ha":"Haɗa mutane bisa abubuwan sha'awa iri ɗaya.","ig":"Kpọkọta mmadụ n'ihe ndị ha nwere mmasị na ya.","yo":"Kó àwọn ènìyàn jọ yí àwọn ohun tí wọ́n nífẹ̀ẹ́ sí ká."},"Share moments, creativity and everyday life.":{"fr":"Partagez des moments, votre créativité et votre quotidien.","ar":"شارك اللحظات والإبداع والحياة اليومية.","ha":"Raba lokuta, ƙirƙira da rayuwar yau da kullum.","ig":"Kekọrịta oge, ihe okike na ndụ kwa ụbọchị.","yo":"Pín àwọn àkókò, iṣẹ́dá àti ìgbésí ayé ojoojúmọ́."},"Respond, discover and pass ideas along.":{"fr":"Réagissez, découvrez et partagez des idées.","ar":"تفاعل واكتشف وشارك الأفكار.","ha":"Mayar da martani, bincika kuma yada ra'ayoyi.","ig":"Zaa, chọpụta ma kesaa echiche.","yo":"Dáhùn, ṣàwárí, kí o sì tan àwọn èrò ká."},"Keep your identity and updates in one place.":{"fr":"Gardez votre identité et vos actualités au même endroit.","ar":"احتفظ بهويتك وتحديثاتك في مكان واحد.","ha":"Ajiye bayanan kanka da sabuntawa a wuri guda.","ig":"Debe njirimara gị na mmelite gị n'otu ebe.","yo":"Pa ìdánimọ̀ rẹ àti àwọn ìmúdójúìwọ̀n rẹ mọ́ sí ibì kan."},"A new world is taking shape.":{"fr":"Un nouveau monde prend forme.","ar":"عالم جديد يتشكل.","ha":"Sabuwar duniya na samun siffa.","ig":"Ụwa ọhụrụ na-amalite ịdị n'ụdị.","yo":"Ayé tuntun ń ṣẹ̀dá."},"A stronger foundation for what you build.":{"fr":"Une base plus solide pour vos créations.","ar":"أساس أقوى لما تبنيه.","ha":"Tubali mai ƙarfi ga abin da kake ginawa.","ig":"Ntọala siri ike maka ihe ị na-ewu.","yo":"Ìpìlẹ̀ tó lágbára fún ohun tí o ń kọ́."},"Intelligence for what comes next.":{"fr":"L'intelligence pour la suite.","ar":"ذكاء لما هو قادم.","ha":"Basira don abin da ke gaba.","ig":"Ọgụgụ isi maka ihe na-abịa.","yo":"Ọgbọ́n fún ohun tó ń bọ̀."},"Leadership":{"fr":"Direction","ar":"القيادة","ha":"Shugabanci","ig":"Nduzi","yo":"Àwọn olórí"},"Meet the people guiding our vision, shaping our strategy and building the future of LXPHERE.":{"fr":"Rencontrez les personnes qui guident notre vision, définissent notre stratégie et construisent l'avenir de LXPHERE.","ar":"تعرف على الأشخاص الذين يوجهون رؤيتنا ويشكلون استراتيجيتنا ويبنون مستقبل LXPHERE.","ha":"Haɗu da mutanen da ke jagorantar hangen nesanmu, tsara dabarunmu da gina makomar LXPHERE.","ig":"Zute ndị na-edu ọhụụ anyị, na-akpụ atụmatụ anyị ma na-ewu ọdịnihu LXPHERE.","yo":"Pàdé àwọn tó ń darí ìran wa, tó ń ṣe ètò wa, tí wọ́n sì ń kọ́ ọjọ́ iwájú LXPHERE."},"Let’s start a conversation.":{"fr":"Commençons la conversation.","ar":"لنبدأ محادثة.","ha":"Mu fara tattaunawa.","ig":"Ka anyị malite mkparịta ụka.","yo":"Ẹ jẹ́ ká bẹ̀rẹ̀ ìjíròrò."},"For company enquiries, product questions, media requests or partnership ideas, reach out to the LXPHERE team.":{"fr":"Pour toute demande concernant l'entreprise, nos produits, les médias ou un partenariat, contactez l'équipe LXPHERE.","ar":"للاستفسارات حول الشركة أو المنتجات أو الإعلام أو الشراكات، تواصل مع فريق LXPHERE.","ha":"Don tambayoyi game da kamfani, kayayyaki, kafofin watsa labarai ko haɗin gwiwa, tuntuɓi ƙungiyar LXPHERE.","ig":"Maka ajụjụ gbasara ụlọ ọrụ, ngwaahịa, mgbasa ozi ma ọ bụ mmekọrịta, kpọtụrụ ndị otu LXPHERE.","yo":"Fún ìbéèrè nípa ilé-iṣẹ́, ọjà, iṣẹ́ agbéròyìnjá tàbí àjọṣepọ̀, kàn sí ẹgbẹ́ LXPHERE."},"Send an enquiry":{"fr":"Envoyer une demande","ar":"إرسال استفسار","ha":"Aika tambaya","ig":"Zipu ajụjụ","yo":"Fi ìbéèrè ránṣẹ́"},"Your name":{"fr":"Votre nom","ar":"اسمك","ha":"Sunanka","ig":"Aha gị","yo":"Orúkọ rẹ"},"Email address":{"fr":"Adresse e-mail","ar":"عنوان البريد الإلكتروني","ha":"Adireshin imel","ig":"Adreesị ozi-e","yo":"Àdírẹ́sì ímeèlì"},"Your message":{"fr":"Votre message","ar":"رسالتك","ha":"Saƙonka","ig":"Ozi gị","yo":"Ifiranṣẹ́ rẹ"},"Prepare enquiry →":{"fr":"Préparer la demande →","ar":"إعداد الاستفسار ←","ha":"Shirya tambaya →","ig":"Kwadebe ajụjụ →","yo":"Mú ìbéèrè sílẹ̀ →"},"Good partnerships move ideas forward.":{"fr":"De bons partenariats font avancer les idées.","ar":"الشراكات الجيدة تدفع الأفكار إلى الأمام.","ha":"Kyakkyawar haɗin gwiwa na ciyar da ra'ayoyi gaba.","ig":"Ezi mmekọrịta na-eme ka echiche gaa n'ihu.","yo":"Àjọṣepọ̀ tó dára ń mú àwọn èrò lọ síwájú."},"Build more, together.":{"fr":"Construisons davantage, ensemble.","ar":"لنبنِ المزيد معًا.","ha":"Mu ƙara ginawa tare.","ig":"Ka anyị wuo ọtụtụ ihe ọnụ.","yo":"Ẹ jẹ́ ká jọ kọ́ sí i."},"Curiosity is where progress begins.":{"fr":"La curiosité est le point de départ du progrès.","ar":"الفضول هو بداية التقدم.","ha":"Son sani shi ne inda ci gaba ke farawa.","ig":"Ịchọ ịmata ihe bụ ebe ọganihu na-amalite.","yo":"Ìfẹ́ láti mọ̀ ni ibi tí ìlọsíwájú ti ń bẹ̀rẹ̀."},"Imagine. Design. Build. Improve.":{"fr":"Imaginer. Concevoir. Construire. Améliorer.","ar":"تخيل. صمم. ابنِ. طوّر.","ha":"Yi tunani. Tsara. Gina. Inganta.","ig":"Chee echiche. Hazie. Wuo. Meziwanye.","yo":"Ronú. Ṣètò. Kọ́. Mú sunwọ̀n sí i."},"Thoughtful technology. Built around people.":{"fr":"Une technologie réfléchie, conçue autour des personnes.","ar":"تكنولوجيا مدروسة تتمحور حول الإنسان.","ha":"Fasaha mai zurfin tunani da aka gina bisa bukatun mutane.","ig":"Teknụzụ e ji nlezianya wuo nke gbadoro ụkwụ na mmadụ.","yo":"Imọ̀ ẹ̀rọ tí a ronú jinlẹ̀ lé lórí, tí a sì kọ́ yí ènìyàn ká."},"Technology should make everyday experiences more useful, accessible and connected.":{"fr":"La technologie doit rendre les expériences quotidiennes plus utiles, accessibles et connectées.","ar":"ينبغي للتكنولوجيا أن تجعل التجارب اليومية أكثر فائدة وسهولة وترابطًا.","ha":"Ya kamata fasaha ta sa abubuwan yau da kullum su fi amfani, sauƙin samu da haɗin kai.","ig":"Teknụzụ kwesịrị ime ka ahụmịhe kwa ụbọchị baa uru, dị mfe iru ma jikọta ọnụ.","yo":"Ó yẹ kí imọ̀ ẹ̀rọ mú ìrírí ojoojúmọ́ wúlò sí i, rọrùn láti rí, kí ó sì so pọ̀."},"Official announcements, product updates and stories from LXPHERE Technology and the brands building within its ecosystem.":{"fr":"Annonces officielles, actualités des produits et récits de LXPHERE Technology et des marques de son écosystème.","ar":"إعلانات رسمية وتحديثات المنتجات وأخبار LXPHERE Technology والعلامات التجارية ضمن منظومتها.","ha":"Sanarwar hukuma, sabunta kayayyaki da labarai daga LXPHERE Technology da samfuran da ke cikin tsarin ta.","ig":"Ọkwa ọkwa, mmelite ngwaahịa na akụkọ sitere na LXPHERE Technology na ụdị ndị dị n'ime usoro ya.","yo":"Àwọn ìkéde òṣìṣẹ́, ìmúdójúìwọ̀n ọjà àti ìtàn láti LXPHERE Technology àti àwọn àmì ọjà inú ètò rẹ̀."}};const key="lxphere-language";function translate(){const lang=localStorage.getItem(key)||document.documentElement.lang||"en";document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(n=>{if(!n.__lxEnglish)n.__lxEnglish=n.nodeValue;const raw=n.__lxEnglish;const trimmed=raw.trim();const item=LX_CONTENT[trimmed];if(lang==="en"||!item){n.nodeValue=raw;return}const translated=item[lang];if(translated)n.nodeValue=raw.replace(trimmed,translated)});document.querySelectorAll("input,textarea").forEach(el=>{if(!el.dataset.lxOriginalPlaceholder)el.dataset.lxOriginalPlaceholder=el.placeholder||"";const original=el.dataset.lxOriginalPlaceholder;const item=LX_CONTENT[original];if(lang==="en")el.placeholder=original;else if(item&&item[lang])el.placeholder=item[lang]});}function init(){translate();const sel=document.getElementById("lx-language-select");if(sel&&!sel.dataset.lxContentBound){sel.dataset.lxContentBound="1";sel.addEventListener("change",()=>setTimeout(translate,0))}document.addEventListener("lxphere:languagechange",()=>setTimeout(translate,0));window.addEventListener("storage",e=>{if(e.key===key)translate()})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();})();


/* LXPHERE quote previews and one reliable six-language whole-page translator. */
(function(){
  const languages=["en","fr","ar","ha","ig","yo"];
  function setupQuotes(){
    document.querySelectorAll(".founder-quote-card > p").forEach(function(p){
      if(p.dataset.quoteToggleReady) return;
      p.dataset.quoteToggleReady="1";
      p.classList.add("founder-quote-text");
      const button=document.createElement("button");
      button.type="button";
      button.className="founder-quote-toggle";
      button.textContent="View full quote";
      button.setAttribute("aria-expanded","false");
      button.addEventListener("click",function(){
        const expanded=p.classList.toggle("is-expanded");
        button.textContent=expanded?"Show less":"View full quote";
        button.setAttribute("aria-expanded",String(expanded));
      });
      p.insertAdjacentElement("afterend",button);
    });
  }
  function ensureTranslator(){
    if(!document.getElementById("lx-google-translate-hidden")){
      const holder=document.createElement("div");
      holder.id="lx-google-translate-hidden";
      holder.setAttribute("aria-hidden","true");
      holder.style.cssText="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden";
      document.body.appendChild(holder);
    }
    if(!document.getElementById("lx-google-translate-script")){
      const script=document.createElement("script");
      script.id="lx-google-translate-script";
      script.src="https://translate.google.com/translate_a/element.js?cb=lxphereGoogleTranslateInit";
      script.async=true;
      script.onerror=function(){console.warn("LXPHERE translation service is currently unavailable.");};
      document.head.appendChild(script);
    }
  }
  function applyLanguage(lang){
    if(!languages.includes(lang)) return;
    localStorage.setItem("lxphere-language",lang);
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==="ar"?"rtl":"ltr";
    if(lang==="en"){
      const english=document.querySelector(".goog-te-combo");
      if(english){english.value="en";english.dispatchEvent(new Event("change",{bubbles:true}));}
      return;
    }
    ensureTranslator();
    let attempts=0;
    const timer=setInterval(function(){
      const combo=document.querySelector(".goog-te-combo");
      if(combo){
        combo.value=lang;
        combo.dispatchEvent(new Event("change",{bubbles:true}));
        clearInterval(timer);
      }else if(++attempts>=40){
        clearInterval(timer);
        console.warn("LXPHERE translation selector did not load.");
      }
    },250);
  }
  window.lxphereGoogleTranslateInit=function(){
    if(!window.google||!google.translate||!google.translate.TranslateElement) return;
    new google.translate.TranslateElement({
      pageLanguage:"en",
      includedLanguages:languages.join(","),
      autoDisplay:false,
      multilanguagePage:true
    },"lx-google-translate-hidden");
    const saved=localStorage.getItem("lxphere-language")||"en";
    if(saved!=="en") setTimeout(function(){applyLanguage(saved);},700);
  };
  function init(){
    setupQuotes();
    const selector=document.getElementById("lx-language-select");
    if(selector&&!selector.dataset.lxUnified){
      selector.dataset.lxUnified="1";
      selector.addEventListener("change",function(){applyLanguage(selector.value);});
    }
    document.addEventListener("lxphere:languagechange",function(){
      applyLanguage(localStorage.getItem("lxphere-language")||"en");
    });
    const saved=localStorage.getItem("lxphere-language")||"en";
    if(selector) selector.value=saved;
    if(saved!=="en"){ensureTranslator();setTimeout(function(){applyLanguage(saved);},900);}
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init);
  else init();
})();
