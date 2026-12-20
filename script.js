// LXPHERE TECHNOLOGY — JAVASCRIPT V2.0

document.addEventListener("DOMContentLoaded", function () {

// MOBILE NAVIGATION
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

if (menuBtn && navLinks) {

    menuBtn.setAttribute("aria-expanded", "false");

    menuBtn.addEventListener("click", function () {

        const isOpen = navLinks.classList.toggle("active");

        menuBtn.innerHTML = isOpen ? "✕" : "☰";

        menuBtn.setAttribute("aria-expanded", isOpen);

    });

    // Close menu after selecting a section
    navLinks.querySelectorAll("a").forEach(function (link) {

        link.addEventListener("click", function () {

            navLinks.classList.remove("active");

            menuBtn.innerHTML = "☰";

            menuBtn.setAttribute("aria-expanded", "false");

        });

    });

    // Close menu with Escape
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            navLinks.classList.remove("active");

            menuBtn.innerHTML = "☰";

            menuBtn.setAttribute("aria-expanded", "false");

        }

    });

}

// SCROLL REVEAL ANIMATIONS
const animatedElements = document.querySelectorAll(
    ".section, .product-card"
);

if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver(function (entries) {

        entries.forEach(function (entry) {

            if (entry.isIntersecting) {

                entry.target.classList.add("visible");

                observer.unobserve(entry.target);

            }

        });

    }, {
        threshold: 0.12
    });

    animatedElements.forEach(function (element) {

        element.classList.add("reveal");

        observer.observe(element);

    });

}

// FOOTER YEAR
const footerText = document.querySelector("footer p:last-child");

if (footerText) {

    footerText.textContent =
        "© " + new Date().getFullYear() +
        " LXPHERE Technology. All rights reserved.";

}

console.log("LXPHERE Technology website loaded successfully!");

});
