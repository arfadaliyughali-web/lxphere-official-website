/* LXPHERE TECHNOLOGY — site navigation and cross-page search */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";
  const menuBtn=document.getElementById("menuBtn");
  const navLinks=document.getElementById("navLinks");
  const input=document.getElementById("siteSearch");
  const form=document.getElementById("siteSearchForm");
  const resultsBox=document.getElementById("searchResults");
  const year=document.getElementById("copyrightYear");
  if(year) year.textContent=new Date().getFullYear();

  // Subtle entrance reveals and sticky-header polish; respects reduced-motion settings.
  const header=document.querySelector(".site-header");
  const onScroll=()=>{if(header)header.classList.toggle("scrolled",window.scrollY>12);};
  onScroll();window.addEventListener("scroll",onScroll,{passive:true});
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window){
    document.body.classList.add("reveal-ready");
    const revealTargets=document.querySelectorAll("main section, .lx-principles article, .lx-product, .about-photo, .ai-card, .leader-card");
    revealTargets.forEach((el,i)=>{el.classList.add("reveal");el.classList.add("reveal-delay-"+(i%4));});
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target);}
    }),{threshold:.12,rootMargin:"0px 0px -35px 0px"});
    revealTargets.forEach(el=>observer.observe(el));
  }

  const closeMenu=()=>{if(!menuBtn||!navLinks)return;navLinks.classList.remove("active");menuBtn.setAttribute("aria-expanded","false");menuBtn.setAttribute("aria-label","Open navigation menu");};
  if(menuBtn&&navLinks){
    menuBtn.addEventListener("click",()=>{
      const open=navLinks.classList.toggle("active");
      menuBtn.setAttribute("aria-expanded",String(open));
      menuBtn.setAttribute("aria-label",open?"Close navigation menu":"Open navigation menu");
    });
    navLinks.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));
    document.addEventListener("click",e=>{if(!e.target.closest(".navbar"))closeMenu();});
  }

  const closeSearch=()=>{if(resultsBox){resultsBox.classList.remove("active");resultsBox.innerHTML="";}};
  let index=[];
  const normalize=s=>(s||"").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const add=(item)=>{
    if(!item||!item.url||!item.title)return;
    const url=new URL(item.url,document.baseURI);
    if(url.origin!==location.origin && !item.external)return;
    const key=url.href;
    if(index.some(x=>new URL(x.url,document.baseURI).href===key))return;
    index.push({title:item.title,description:item.description||"",url:item.url,keywords:item.keywords||"",type:item.type||"WEBSITE"});
  };
  const loadIndex=async()=>{
    try{
      const response=await fetch(new URL("pages.json",document.baseURI),{cache:"no-store"});
      if(!response.ok)throw new Error("Search index unavailable");
      const data=await response.json();
      (data.pages||[]).forEach(add);
      // Build a searchable text index from each listed same-origin HTML page.
      const localPages=index.filter(p=>new URL(p.url,document.baseURI).origin===location.origin&&/\.html?(?:$|[?#])/i.test(p.url));
      await Promise.all(localPages.map(async page=>{
        try{
          const url=new URL(page.url,document.baseURI);
          const response=await fetch(url.href,{cache:"no-store"});
          if(!response.ok)return;
          const doc=new DOMParser().parseFromString(await response.text(),"text/html");
          doc.querySelectorAll("script,style,noscript,header,footer,nav").forEach(el=>el.remove());
          const bodyText=(doc.body?.innerText||doc.body?.textContent||"").replace(/\s+/g," ").trim().slice(0,12000);
          page.keywords += " "+bodyText;
          if(doc.title)page.description=(page.description+" "+doc.title).trim();
        }catch(_){}
      }));
    }catch(error){console.warn("LXPHERE search index:",error);}
  };
  const showResults=matches=>{
    if(!resultsBox)return;
    resultsBox.innerHTML="";
    if(!matches.length){const empty=document.createElement("div");empty.className="no-results";empty.textContent="No matching pages found. Try another search.";resultsBox.appendChild(empty);return;}
    matches.slice(0,12).forEach(item=>{
      const a=document.createElement("a");a.className="search-result-item";a.href=item.url; a.setAttribute("role","option");
      const title=document.createElement("strong");title.textContent=item.title;
      const desc=document.createElement("small");desc.textContent=item.description||"Explore this LXPHERE page.";
      const type=document.createElement("span");type.className="search-result-type";type.textContent=item.type;
      a.append(title,desc,type);resultsBox.appendChild(a);
    });
  };
  const search=()=>{
    if(!input||!resultsBox)return;
    const q=normalize(input.value.trim());
    if(!q){closeSearch();return;}
    resultsBox.classList.add("active");
    if(!index.length){resultsBox.innerHTML='<div class="no-results">Loading the LXPHERE search index…</div>';return;}
    const words=q.split(/\s+/);
    const matches=index.map(item=>{
      const title=normalize(item.title),all=normalize(item.title+" "+item.description+" "+item.keywords);
      const score=words.reduce((n,w)=>n+(title.includes(w)?5:all.includes(w)?1:0),0);
      return {...item,score};
    }).filter(x=>x.score===words.length*5 || x.score>=words.length).sort((a,b)=>b.score-a.score);
    showResults(matches);
  };
  if(input&&form&&resultsBox){
    input.addEventListener("input",search);
    input.addEventListener("focus",()=>{if(input.value.trim())search();});
    form.addEventListener("submit",e=>{e.preventDefault();search();if(resultsBox.querySelector("a"))resultsBox.querySelector("a").focus();});
    input.addEventListener("keydown",e=>{if(e.key==="Escape")closeSearch();});
    document.addEventListener("click",e=>{if(!e.target.closest(".search-container"))closeSearch();});
  }
  loadIndex().then(()=>{if(input&&input.value.trim())search();});
});