// LXPHERE TECHNOLOGY — PAGE NAVIGATION

document.addEventListener("DOMContentLoaded", function () {

const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

const homeSection = document.getElementById("home");
const aboutSection = document.getElementById("about");
const productsSection = document.getElementById("products");
const innovationSection = document.getElementById("innovation");
const newsSection = document.getElementById("news");
const contactSection = document.getElementById("contact");

const pages = [
    homeSection,
    aboutSection,
    innovationSection,
    newsSection,
    contactSection
];

function showPage(pageId) {

    pages.forEach(function (page) {
        if (page) {
            page.style.display = "none";
        }
    });

    if (pageId === "home") {
        if (homeSection) homeSection.style.display = "";
        if (productsSection) productsSection.style.display = "";
    }

    else {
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

        menuBtn.setAttribute("aria-expanded", String(isOpen));

    });

    navLinks.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            const pageId = link.getAttribute("href").replace("#", "");

            showPage(pageId);

        });

    });

}

// Logo returns to homepage

document.querySelectorAll(".logo").forEach(function (logo) {

    logo.addEventListener("click", function (event) {

        event.preventDefault();
        showPage("home");

    });

});

// Initial homepage

showPage("home");

// Automatic footer year

const footerText = document.querySelector("footer p:last-child");

if (footerText) {
    footerText.textContent =
        "© " + new Date().getFullYear() +
        " LXPHERE Technology. All rights reserved.";
}

console.log("LXPHERE website loaded successfully!");

});
