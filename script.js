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
function apply(lang){if(!T[lang])lang="en";const t=T[lang];document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";localStorage.setItem(key,lang);document.querySelectorAll("[data-lx-i18n]").forEach(el=>{const v=t[el.dataset.lxI18n];if(v)el.textContent=v});document.querySelectorAll("[data-lx-placeholder]").forEach(el=>{const v=t[el.dataset.lxPlaceholder];if(v)el.placeholder=v});const sel=document.getElementById("lx-language-select");if(sel)sel.value=lang;const label=document.querySelector(".lx-language-label");if(label)label.textContent="🌐 "+t.label}
function init(){const footer=document.querySelector("footer");if(!footer)return;const keys=["home","about","products","leadership","news","contact"];document.querySelectorAll("#navLinks a").forEach((a,i)=>{if(keys[i])a.dataset.lxI18n=keys[i]});const search=document.getElementById("siteSearch");if(search)search.dataset.lxPlaceholder="search";if(!document.getElementById("lx-language-select")){const box=document.createElement("div");box.className="lx-language-switcher";const label=document.createElement("label");label.className="lx-language-label";label.htmlFor="lx-language-select";const select=document.createElement("select");select.id="lx-language-select";select.setAttribute("aria-label","Website language");Object.keys(T).forEach(k=>{const o=document.createElement("option");o.value=k;o.textContent=names[k];select.append(o)});select.addEventListener("change",()=>apply(select.value));box.append(label,select);footer.append(box)}apply(localStorage.getItem(key)||"en")}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init()})();
/* Common footer and action-label translations for all six supported languages. */
(()=>{const words={"en":{"Explore":"Explore","Our products":"Our products","Get in touch":"Get in touch","About LXPHERE":"About LXPHERE","Contact LXPHERE":"Contact LXPHERE","Explore our products":"Explore our products","Back to top ↑":"Back to top ↑","All rights reserved.":"All rights reserved.","Read more":"Read more","Learn more":"Learn more","Discover more":"Discover more","Our Approach":"Our Approach"},"fr":{"Explore":"Explorer","Our products":"Nos produits","Get in touch":"Nous contacter","About LXPHERE":"À propos de LXPHERE","Contact LXPHERE":"Contacter LXPHERE","Explore our products":"Découvrir nos produits","Back to top ↑":"Retour en haut ↑","All rights reserved.":"Tous droits réservés.","Read more":"Lire la suite","Learn more":"En savoir plus","Discover more":"Découvrir","Our Approach":"Notre approche"},"ar":{"Explore":"استكشف","Our products":"منتجاتنا","Get in touch":"تواصل معنا","About LXPHERE":"عن LXPHERE","Contact LXPHERE":"اتصل بـ LXPHERE","Explore our products":"استكشف منتجاتنا","Back to top ↑":"العودة إلى الأعلى ↑","All rights reserved.":"جميع الحقوق محفوظة.","Read more":"اقرأ المزيد","Learn more":"اعرف المزيد","Discover more":"اكتشف المزيد","Our Approach":"نهجنا"},"ha":{"Explore":"Bincika","Our products":"Kayayyakinmu","Get in touch":"Tuntuɓe mu","About LXPHERE":"Game da LXPHERE","Contact LXPHERE":"Tuntuɓi LXPHERE","Explore our products":"Binciki kayayyakinmu","Back to top ↑":"Komawa sama ↑","All rights reserved.":"An kiyaye duk haƙƙoƙi.","Read more":"Karanta ƙari","Learn more":"Ƙara sani","Discover more":"Gano ƙari","Our Approach":"Hanyarmu"},"ig":{"Explore":"Chọpụta","Our products":"Ngwaahịa anyị","Get in touch":"Kpọtụrụ anyị","About LXPHERE":"Maka LXPHERE","Contact LXPHERE":"Kpọtụrụ LXPHERE","Explore our products":"Chọpụta ngwaahịa anyị","Back to top ↑":"Laghachi n'elu ↑","All rights reserved.":"Echekwara ikike niile.","Read more":"Gụkwuo","Learn more":"Mụtakwuo","Discover more":"Chọpụta ọzọ","Our Approach":"Ụzọ anyị"},"yo":{"Explore":"Ṣàwárí","Our products":"Àwọn ọjà wa","Get in touch":"Kàn sí wa","About LXPHERE":"Nípa LXPHERE","Contact LXPHERE":"Kàn sí LXPHERE","Explore our products":"Ṣàwárí àwọn ọjà wa","Back to top ↑":"Padà sí òkè ↑","All rights reserved.":"Gbogbo ẹ̀tọ́ ni a pamọ́.","Read more":"Ka sí i","Learn more":"Kọ́ sí i","Discover more":"Ṣàwárí sí i","Our Approach":"Ọ̀nà wa"}};function run(){const lang=document.documentElement.lang||"en";const map=words[lang]||words.en;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);nodes.forEach(n=>{const raw=n.nodeValue;const key=raw.trim();if(map[key])n.nodeValue=raw.replace(key,map[key])});document.querySelectorAll("a,button").forEach(el=>{const key=(el.textContent||"").trim();if(map[key])el.setAttribute("aria-label",map[key])})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(run,0));else setTimeout(run,0)})();

/* Common footer/action translations. */
(()=>{const D={fr:{"Explore":"Explorer","Our products":"Nos produits","Get in touch":"Nous contacter","About LXPHERE":"À propos de LXPHERE","Contact LXPHERE":"Contacter LXPHERE","Explore our products":"Découvrir nos produits","Back to top ↑":"Retour en haut ↑","Read more":"Lire la suite","Learn more":"En savoir plus","Discover more":"Découvrir"},ar:{"Explore":"استكشف","Our products":"منتجاتنا","Get in touch":"تواصل معنا","About LXPHERE":"عن LXPHERE","Contact LXPHERE":"اتصل بـ LXPHERE","Explore our products":"استكشف منتجاتنا","Back to top ↑":"العودة إلى الأعلى ↑","Read more":"اقرأ المزيد","Learn more":"اعرف المزيد","Discover more":"اكتشف المزيد"},ha:{"Explore":"Bincika","Our products":"Kayayyakinmu","Get in touch":"Tuntuɓe mu","About LXPHERE":"Game da LXPHERE","Contact LXPHERE":"Tuntuɓi LXPHERE","Explore our products":"Binciki kayayyakinmu","Back to top ↑":"Komawa sama ↑","Read more":"Karanta ƙari","Learn more":"Ƙara sani","Discover more":"Gano ƙari"},ig:{"Explore":"Chọpụta","Our products":"Ngwaahịa anyị","Get in touch":"Kpọtụrụ anyị","About LXPHERE":"Maka LXPHERE","Contact LXPHERE":"Kpọtụrụ LXPHERE","Explore our products":"Chọpụta ngwaahịa anyị","Back to top ↑":"Laghachi n'elu ↑","Read more":"Gụkwuo","Learn more":"Mụtakwuo","Discover more":"Chọpụta ọzọ"},yo:{"Explore":"Ṣàwárí","Our products":"Àwọn ọjà wa","Get in touch":"Kàn sí wa","About LXPHERE":"Nípa LXPHERE","Contact LXPHERE":"Kàn sí LXPHERE","Explore our products":"Ṣàwárí àwọn ọjà wa","Back to top ↑":"Padà sí òkè ↑","Read more":"Ka sí i","Learn more":"Kọ́ sí i","Discover more":"Ṣàwárí sí i"}};function run(){const m=D[document.documentElement.lang];if(!m)return;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(n=>{const k=n.nodeValue.trim();if(m[k])n.nodeValue=n.nodeValue.replace(k,m[k])})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(run,0));else setTimeout(run,0)})();
