// LXPHERE TECHNOLOGY — NAVIGATION AND PAGE INTERACTIONS

document.addEventListener("DOMContentLoaded", function () {
    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    function closeMenu() {
        if (!menuBtn || !navLinks) return;
        navLinks.classList.remove("active");
        menuBtn.innerHTML = "☰";
        menuBtn.setAttribute("aria-expanded", "false");
    }

    if (menuBtn && navLinks) {
        closeMenu();

        menuBtn.addEventListener("click", function (event) {
            event.stopPropagation();
            const isOpen = navLinks.classList.toggle("active");
            menuBtn.innerHTML = isOpen ? "✕" : "☰";
            menuBtn.setAttribute("aria-expanded", String(isOpen));
        });

        navLinks.addEventListener("click", function (event) {
            event.stopPropagation();
        });

        navLinks.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", closeMenu);
        });

        document.addEventListener("click", function (event) {
            if (!navLinks.contains(event.target) && !menuBtn.contains(event.target)) {
                closeMenu();
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeMenu();
        });
    }

    // Scroll reveal animations
    const animatedElements = document.querySelectorAll(".section, .product-card");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        animatedElements.forEach(function (element) {
            element.classList.add("reveal");
            observer.observe(element);
        });
    }

    // Automatic footer year
    const footerText = document.querySelector("footer p:last-child");
    if (footerText) {
        footerText.textContent =
            "© " + new Date().getFullYear() +
            " LXPHERE Technology. All rights reserved.";
    }

    console.log("LXPHERE Technology website loaded successfully!");
});
