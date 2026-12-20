// ==========================================
// LXPHERE TECHNOLOGY — JAVASCRIPT V4.0
// Navigation + Global Website Search
// Powered by pages.json
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // ======================================
    // 1. NAVIGATION ELEMENTS
    // ======================================

    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    const homeSection = document.getElementById("home");
    const productsSection = document.getElementById("products");

    const pageIds = [
        "home",
        "about",
        "products",
        "innovation",
        "news",
        "contact"
    ];


    // ======================================
    // 2. CLOSE NAVIGATION MENU
    // ======================================

    function closeMenu() {

        if (!menuBtn || !navLinks) return;

        navLinks.classList.remove("active");

        menuBtn.innerHTML = "☰";

        menuBtn.setAttribute("aria-expanded", "false");

    }


    // ======================================
    // 3. SHOW WEBSITE PAGE
    // ======================================

    function showPage(pageId, shouldScroll = true) {

        if (!pageIds.includes(pageId)) {
            return;
        }

        pageIds.forEach(function (id) {

            const section = document.getElementById(id);

            if (section) {
                section.style.display = "none";
            }

        });


        if (pageId === "home") {

            if (homeSection) {
                homeSection.style.display = "";
            }

            if (productsSection) {
                productsSection.style.display = "";
            }

        } else {

            if (productsSection) {
                productsSection.style.display = "none";
            }

            const selectedPage = document.getElementById(pageId);

            if (selectedPage) {
                selectedPage.style.display = "";
            }

        }


        if (shouldScroll) {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        }

        closeMenu();

    }


    // ======================================
    // 4. MENU BUTTON
    // ======================================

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

                const href = link.getAttribute("href");

                if (!href || !href.startsWith("#")) {
                    return;
                }

                event.preventDefault();

                const pageId = href.substring(1);

                showPage(pageId);

                history.replaceState(null, "", href);

            });

        });

    }


    // ======================================
    // 5. LOGO NAVIGATION
    // ======================================

    document.querySelectorAll(".logo").forEach(function (logo) {

        logo.addEventListener("click", function (event) {

            const href = logo.getAttribute("href");

            if (href === "index.html" || href === "#home") {

                event.preventDefault();

                showPage("home");

                history.replaceState(null, "", "index.html");

            }

        });

    });


    // ======================================
    // 6. INITIAL PAGE
    // ======================================

    const initialHash = window.location.hash.substring(1);

    if (pageIds.includes(initialHash)) {

        showPage(
            initialHash === "products" ? "home" : initialHash,
            false
        );

        if (initialHash === "products" && productsSection) {

            productsSection.scrollIntoView();

        }

    } else {

        showPage("home", false);

    }


    // ======================================
    // 7. SEARCH ELEMENTS
    // ======================================

    const searchForm = document.getElementById("siteSearchForm");

    const searchInput = document.getElementById("siteSearch");

    const searchResults = document.getElementById("searchResults");


    // ======================================
    // 8. GLOBAL SEARCH DATABASE
    // ======================================

    let websitePages = [];

    let searchReady = false;


    // ======================================
    // 9. LOAD pages.json
    // ======================================

    async function loadWebsitePages() {

        if (!searchForm || !searchInput || !searchResults) {
            return;
        }

        searchResults.innerHTML = `
            <div class="no-results">
                Loading LXPHERE search...
            </div>
        `;


        try {

            const response = await fetch(
                new URL("pages.json", document.baseURI).href,
                {
                    cache: "no-cache"
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Unable to load pages.json: " + response.status
                );

            }


            const data = await response.json();


            if (!data || !Array.isArray(data.pages)) {

                throw new Error("Invalid pages.json structure.");

            }


            websitePages = data.pages.filter(function (page) {

                return (
                    page &&
                    typeof page.title === "string" &&
                    typeof page.description === "string" &&
                    typeof page.url === "string"
                );

            });


            searchReady = true;

            console.log(
                "LXPHERE GLOBAL SEARCH V4.0 READY:",
                websitePages.length,
                "pages loaded."
            );


            if (searchInput.value.trim()) {

                searchWebsite(searchInput.value);

            } else {

                searchResults.innerHTML = "";

                searchResults.style.display = "none";

            }


        } catch (error) {

            console.error(
                "LXPHERE SEARCH ERROR:",
                error
            );

            searchReady = false;

            searchResults.innerHTML = `
                <div class="no-results">
                    <p>Search is temporarily unavailable.</p>
                    <small>Please try again later.</small>
                </div>
            `;

        }

    }


    // ======================================
    // 10. SEARCH MATCHING SYSTEM
    // ======================================

    function searchWebsite(query) {

        const searchTerm = query.toLowerCase().trim();

        if (!searchTerm) {

            searchResults.innerHTML = "";

            searchResults.style.display = "none";

            return;

        }


        searchResults.style.display = "block";


        if (!searchReady) {

            searchResults.innerHTML = `
                <div class="no-results">
                    <p>Loading search results...</p>
                </div>
            `;

            return;

        }


        const searchWords = searchTerm.split(/\s+/);


        const results = websitePages.filter(function (page) {

            const searchableText = (

                page.title + " " +
                page.description + " " +
                (page.keywords || "")

            ).toLowerCase();


            return searchWords.every(function (word) {

                return searchableText.includes(word);

            });

        });


        displayResults(results);

    }


    // ======================================
    // 11. DISPLAY SEARCH RESULTS
    // ======================================

    function displayResults(results) {

        searchResults.innerHTML = "";

        searchResults.style.display = "block";


        if (results.length === 0) {

            searchResults.innerHTML = `
                <div class="no-results">

                    <p>No results found.</p>

                    <small>
                        Try searching for another LXPHERE product.
                    </small>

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


            // ==================================
            // HANDLE INTERNAL SECTION RESULTS
            // ==================================

            result.addEventListener("click", function (event) {

                const destination = new URL(
                    page.url,
                    window.location.href
                );


                const currentPage = window.location.pathname;

                const destinationPage = destination.pathname;


                const isHomepageSection =
                    destination.origin === window.location.origin &&
                    destinationPage === currentPage &&
                    destination.hash &&
                    destination.pathname.endsWith("/index.html") ||
                    (
                        destination.origin === window.location.origin &&
                        destinationPage === currentPage &&
                        destination.hash &&
                        destinationPage === window.location.pathname &&
                        destinationPage.endsWith("/")
                    );


                if (isHomepageSection) {

                    const sectionId = destination.hash.substring(1);

                    if (pageIds.includes(sectionId)) {

                        event.preventDefault();

                        showPage(
                            sectionId === "products" ? "home" : sectionId
                        );

                        if (sectionId === "products" && productsSection) {

                            productsSection.scrollIntoView({
                                behavior: "smooth"
                            });

                        }

                        history.replaceState(
                            null,
                            "",
                            destination.hash
                        );

                        searchResults.style.display = "none";

                        searchInput.value = "";

                    }

                }

            });


            searchResults.appendChild(result);

        });

    }


    // ======================================
    // 12. SEARCH INPUT EVENTS
    // ======================================

    if (searchForm && searchInput && searchResults) {


        // Live search

        searchInput.addEventListener("input", function () {

            searchWebsite(searchInput.value);

        });


        // Search button

        searchForm.addEventListener("submit", function (event) {

            event.preventDefault();

            searchWebsite(searchInput.value);

        });


        // Close search when clicking outside

        document.addEventListener("click", function (event) {

            if (!event.target.closest(".search-container")) {

                searchResults.style.display = "none";

            }

        });


        // Reopen results when input receives focus

        searchInput.addEventListener("focus", function () {

            if (searchInput.value.trim()) {

                searchWebsite(searchInput.value);

            }

        });


        // Escape key

        searchInput.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {

                searchResults.style.display = "none";

                searchInput.blur();

            }

        });

    }


    // ======================================
    // 13. FOOTER COPYRIGHT YEAR
    // ======================================

    const footerText = document.querySelector(
        "footer p:last-child"
    );

    if (footerText) {

        footerText.textContent =
            "© " +
            new Date().getFullYear() +
            " LXPHERE Technology. All rights reserved.";

    }


    // ======================================
    // 14. START GLOBAL SEARCH
    // ======================================

    loadWebsitePages();


    console.log(
        "LXPHERE TECHNOLOGY JAVASCRIPT V4.0 LOADED!"
    );

});
