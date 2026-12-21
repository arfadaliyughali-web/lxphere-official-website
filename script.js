// =====================================================
// LXPHERE TECHNOLOGY
// JAVASCRIPT VERSION 5.0
// Navigation + Global Search + Responsive Experience
// =====================================================

document.addEventListener("DOMContentLoaded", function () {

    "use strict";

    // =================================================
    // 1. WEBSITE ELEMENTS
    // =================================================

    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    const searchForm = document.getElementById("siteSearchForm");
    const searchInput = document.getElementById("siteSearch");
    const searchResults = document.getElementById("searchResults");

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

    // =================================================
    // 2. NAVIGATION MENU
    // =================================================

    function closeMenu() {

        if (!menuBtn || !navLinks) return;

        navLinks.classList.remove("active");

        menuBtn.innerHTML = "☰";

        menuBtn.setAttribute("aria-expanded", "false");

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

    }


    // =================================================
    // 3. PAGE NAVIGATION SYSTEM
    // =================================================

    function showPage(pageId, shouldScroll = true) {

        if (!pageIds.includes(pageId)) return;

        // Hide all main sections first.

        pageIds.forEach(function (id) {

            const section = document.getElementById(id);

            if (section) {
                section.style.display = "none";
            }

        });


        // HOME AND PRODUCTS

        if (pageId === "home" || pageId === "products") {

            if (homeSection) {
                homeSection.style.display = "";
            }

            if (productsSection) {
                productsSection.style.display = "";
            }

            if (shouldScroll) {

                if (pageId === "products" && productsSection) {

                    productsSection.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });

                } else {

                    window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                    });

                }

            }

        }

        // OTHER WEBSITE SECTIONS

        else {

            const selectedSection = document.getElementById(pageId);

            if (selectedSection) {

                selectedSection.style.display = "";

            }

            if (shouldScroll) {

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });

            }

        }


        closeMenu();

        closeSearch();

    }


    // =================================================
    // 4. NAVIGATION LINKS
    // =================================================

    if (navLinks) {

        navLinks.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function (event) {

                const href = link.getAttribute("href");

                // External pages such as Leadership.

                if (!href || !href.startsWith("#")) {
                    closeMenu();
                    return;
                }

                event.preventDefault();

                const pageId = href.substring(1);

                if (!pageIds.includes(pageId)) return;

                showPage(pageId);

                history.pushState(
                    { page: pageId },
                    "",
                    "#" + pageId
                );

            });

        });

    }


    // =================================================
    // 5. LOGO NAVIGATION
    // =================================================

    document.querySelectorAll(".logo").forEach(function (logo) {

        logo.addEventListener("click", function (event) {

            const href = logo.getAttribute("href");

            if (
                href === "index.html" ||
                href === "#home" ||
                href === "/"
            ) {

                event.preventDefault();

                showPage("home");

                history.pushState(
                    { page: "home" },
                    "",
                    "index.html#home"
                );

            }

        });

    });


    // =================================================
    // 6. BROWSER BACK AND FORWARD
    // =================================================

    window.addEventListener("popstate", function () {

        const pageId = window.location.hash.substring(1);

        if (pageIds.includes(pageId)) {

            showPage(pageId, false);

        } else {

            showPage("home", false);

        }

    });


    // =================================================
    // 7. INITIAL WEBSITE PAGE
    // =================================================

    const initialPage = window.location.hash.substring(1);

    if (pageIds.includes(initialPage)) {

        showPage(initialPage, false);

        if (initialPage === "products" && productsSection) {

            setTimeout(function () {

                productsSection.scrollIntoView({
                    behavior: "auto",
                    block: "start"
                });

            }, 100);

        }

    } else {

        showPage("home", false);

    }


    // =================================================
    // 8. SEARCH DATABASE
    // =================================================

    let websitePages = [];

    let searchReady = false;


    // =================================================
    // 9. CLOSE SEARCH
    // =================================================

    function closeSearch() {

        if (!searchResults) return;

        searchResults.style.display = "none";

        searchResults.classList.remove("active");

    }


    // =================================================
    // 10. LOAD GLOBAL SEARCH DATABASE
    // =================================================

    async function loadWebsitePages() {

        if (!searchForm || !searchInput || !searchResults) {
            return;
        }

        try {

            const response = await fetch(
                new URL("pages.json", document.baseURI).href,
                {
                    cache: "no-cache"
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Search database could not be loaded."
                );

            }

            const data = await response.json();

            if (!data || !Array.isArray(data.pages)) {

                throw new Error(
                    "Invalid search database."
                );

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
                "LXPHERE SEARCH V5.0 READY:",
                websitePages.length,
                "pages loaded."
            );

            if (searchInput.value.trim()) {

                searchWebsite(searchInput.value);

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


    // =================================================
    // 11. SEARCH ENGINE
    // =================================================

    function searchWebsite(query) {

        if (!searchResults) return;

        const searchTerm = query.toLowerCase().trim();

        if (!searchTerm) {

            closeSearch();

            return;

        }

        searchResults.style.display = "block";

        searchResults.classList.add("active");

        if (!searchReady) {

            searchResults.innerHTML = `
                <div class="no-results">
                    Loading LXPHERE search...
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


    // =================================================
    // 12. DISPLAY SEARCH RESULTS
    // =================================================

    function displayResults(results) {

        searchResults.innerHTML = "";

        if (results.length === 0) {

            searchResults.innerHTML = `
                <div class="no-results">
                    <p>No results found.</p>
                    <small>
                        Try another LXPHERE search term.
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


            // HANDLE INTERNAL WEBSITE LINKS

            result.addEventListener("click", function (event) {

                if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                ) {
                    return;
                }

                const destination = new URL(
                    page.url,
                    window.location.href
                );

                const isSamePage =
                    destination.origin === window.location.origin &&
                    destination.pathname === window.location.pathname;

                if (isSamePage && destination.hash) {

                    const sectionId = destination.hash.substring(1);

                    if (pageIds.includes(sectionId)) {

                        event.preventDefault();

                        showPage(sectionId);

                        history.pushState(
                            { page: sectionId },
                            "",
                            destination.hash
                        );

                        searchInput.value = "";

                    }

                }

            });

            searchResults.appendChild(result);

        });

    }


    // =================================================
    // 13. SEARCH INPUT EVENTS
    // =================================================

    if (searchInput && searchForm && searchResults) {

        // LIVE SEARCH

        searchInput.addEventListener("input", function () {

            searchWebsite(searchInput.value);

        });


        // SEARCH BUTTON

        searchForm.addEventListener("submit", function (event) {

            event.preventDefault();

            searchWebsite(searchInput.value);

        });


        // OPEN SEARCH AGAIN

        searchInput.addEventListener("focus", function () {

            if (searchInput.value.trim()) {

                searchWebsite(searchInput.value);

            }

        });


        // CLOSE WHEN CLICKING OUTSIDE

        document.addEventListener("click", function (event) {

            if (!event.target.closest(".search-container")) {

                closeSearch();

            }

        });


        // ESCAPE KEY

        searchInput.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {

                closeSearch();

                searchInput.blur();

            }

        });

    }


    // =================================================
    // 14. FOOTER COPYRIGHT
    // =================================================

    const footerText = document.querySelector(
        "footer p:last-child"
    );

    if (footerText) {

        footerText.textContent =
            "© " +
            new Date().getFullYear() +
            " LXPHERE Technology. All rights reserved.";

    }


    // =================================================
    // 15. START WEBSITE SEARCH
    // =================================================

    loadWebsitePages();


    // =================================================
    // 16. SYSTEM READY
    // =================================================

    console.log(
        "LXPHERE TECHNOLOGY JAVASCRIPT V5.0 LOADED SUCCESSFULLY."
    );

});
