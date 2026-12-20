// ==========================================
// LXPHERE TECHNOLOGY — JAVASCRIPT V3.0
// Navigation + Global Website Search
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // ======================================
    // NAVIGATION
    // ======================================

    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    const homeSection = document.getElementById("home");
    const productsSection = document.getElementById("products");

    const pages = [
        "home",
        "about",
        "innovation",
        "news",
        "contact"
    ];

    function closeMenu() {

        if (!menuBtn || !navLinks) return;

        navLinks.classList.remove("active");

        menuBtn.innerHTML = "☰";

        menuBtn.setAttribute("aria-expanded", "false");

    }

    function showPage(pageId) {

        pages.forEach(function (id) {

            const section = document.getElementById(id);

            if (section) {
                section.style.display = "none";
            }

        });

        if (pageId === "home") {

            if (homeSection) homeSection.style.display = "";

            if (productsSection) productsSection.style.display = "";

        } else {

            if (productsSection) productsSection.style.display = "none";

            const selectedPage = document.getElementById(pageId);

            if (selectedPage) {
                selectedPage.style.display = "";
            }

        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        closeMenu();

    }

    if (menuBtn && navLinks) {

        menuBtn.addEventListener("click", function () {

            const isOpen = navLinks.classList.toggle("active");

            menuBtn.innerHTML = isOpen ? "✕" : "☰";

            menuBtn.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });

        navLinks.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function (event) {

                event.preventDefault();

                const pageId = link.getAttribute("href").replace("#", "");

                showPage(pageId);

            });

        });

    }

    // Logo navigation

    document.querySelectorAll(".logo").forEach(function (logo) {

        logo.addEventListener("click", function (event) {

            const href = logo.getAttribute("href");

            if (href === "index.html" || href === "#home") {

                event.preventDefault();

                showPage("home");

            }

        });

    });

    // Initial homepage

    showPage("home");


    // ======================================
    // LXPHERE GLOBAL SEARCH
    // ======================================

    const searchForm = document.getElementById("siteSearchForm");

    const searchInput = document.getElementById("siteSearch");

    const searchResults = document.getElementById("searchResults");


    // REGISTER WEBSITE PAGES HERE
    // Add new HTML pages to this list.

    const websitePages = [

        {
            title: "LXPHERE Home",
            description: "Official homepage of LXPHERE Technology.",
            url: "index.html",
            keywords: "home company technology"
        },

        {
            title: "About LXPHERE",
            description: "Learn about our technology company.",
            url: "index.html#about",
            keywords: "about who we are company"
        },

        {
            title: "LinkSphere",
            description: "A digital social platform connecting people and communities.",
            url: "https://linkspherechat.lovable.app/",
            keywords: "linksphere social chat community messaging"
        },

        {
            title: "LXCT Game",
            description: "Explore the LXPHERE gaming project.",
            url: "lxct-game.html",
            keywords: "lxct game gaming entertainment"
        },

        {
            title: "LXPHERE AI",
            description: "Explore artificial intelligence projects.",
            url: "lxphere-ai.html",
            keywords: "ai artificial intelligence"
        },

        {
            title: "Innovation",
            description: "Discover our technology vision and innovation.",
            url: "index.html#innovation",
            keywords: "innovation future ideas"
        },

        {
            title: "Newsroom",
            description: "Latest company news and announcements.",
            url: "index.html#news",
            keywords: "news updates announcements"
        },

        {
            title: "Contact LXPHERE",
            description: "Get in touch with LXPHERE Technology.",
            url: "index.html#contact",
            keywords: "contact email support"
        }

    ];


    // ======================================
    // SEARCH ENGINE
    // ======================================

    function searchWebsite(query) {

        const searchTerm = query.toLowerCase().trim();

        if (!searchTerm) {

            searchResults.innerHTML = "";

            return;

        }

        const results = websitePages.filter(function (page) {

            const searchableText = (

                page.title + " " +
                page.description + " " +
                page.keywords

            ).toLowerCase();

            return searchableText.includes(searchTerm);

        });

        displayResults(results);

    }


    // ======================================
    // DISPLAY SEARCH RESULTS
    // ======================================

    function displayResults(results) {

        searchResults.innerHTML = "";

        searchResults.style.display = "block";

        if (results.length === 0) {

            searchResults.innerHTML = `
                <div class="no-results">
                    <p>No results found.</p>
                    <small>Try another search.</small>
                </div>
            `;

            return;

        }

        results.forEach(function (page) {

            const result = document.createElement("a");

            result.className = "search-result-item";

            result.href = page.url;

            const title = document.createElement("strong");

            title.textContent = page.title;

            const description = document.createElement("small");

            description.textContent = page.description;

            result.appendChild(title);

            result.appendChild(description);

            result.addEventListener("click", function (event) {

                if (page.url.startsWith("index.html#")) {

                    event.preventDefault();

                    const sectionId = page.url.split("#")[1];

                    showPage(sectionId);

                    searchResults.style.display = "none";

                    searchInput.value = "";

                }

            });

            searchResults.appendChild(result);

        });

    }


    // ======================================
    // SEARCH EVENTS
    // ======================================

    if (searchForm && searchInput && searchResults) {

        searchInput.addEventListener("input", function () {

            searchWebsite(searchInput.value);

        });

        searchForm.addEventListener("submit", function (event) {

            event.preventDefault();

            searchWebsite(searchInput.value);

        });

        document.addEventListener("click", function (event) {

            if (!event.target.closest(".search-container")) {

                searchResults.style.display = "none";

            }

        });

        searchInput.addEventListener("focus", function () {

            if (searchInput.value.trim()) {

                searchWebsite(searchInput.value);

            }

        });

        searchInput.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {

                searchResults.style.display = "none";

                searchInput.blur();

            }

        });

    }


    // ======================================
    // FOOTER YEAR
    // ======================================

    const footerText = document.querySelector("footer p:last-child");

    if (footerText) {

        footerText.textContent =
            "© " + new Date().getFullYear() +
            " LXPHERE Technology. All rights reserved.";

    }


    console.log("LXPHERE Technology V3.0 loaded successfully!");

});
