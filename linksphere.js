// ==========================================
// LINKSPHERE — JAVASCRIPT V1.0
// LXPHERE TECHNOLOGY
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    // ======================================
    // 1. FEATURE ACCORDION
    // ======================================

    const details = document.querySelectorAll(".ls-details");

    details.forEach(function (item) {

        item.addEventListener("toggle", function () {

            if (item.open) {

                details.forEach(function (other) {

                    if (other !== item) {
                        other.open = false;
                    }

                });

            }

        });

    });


    // ======================================
    // 2. SMOOTH SCROLL
    // ======================================

    document.querySelectorAll(
        'a[href^="#"]'
    ).forEach(function (link) {

        link.addEventListener("click", function (event) {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (target) {

                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            }

        });

    });


    // ======================================
    // 3. IMAGE LOADING
    // ======================================

    const images = document.querySelectorAll(
        ".ls-story-image img, .ls-intro-image img, .ls-other-image img"
    );

    images.forEach(function (img) {

        img.addEventListener("error", function () {

            img.style.opacity = "0.4";

        });

    });


    // ======================================
    // 4. SCROLL REVEAL
    // ======================================

    const revealElements = document.querySelectorAll(
        ".ls-story, .ls-introduction, .ls-other-card"
    );

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(

            function (entries) {

                entries.forEach(function (entry) {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("ls-visible");

                        observer.unobserve(entry.target);

                    }

                });

            },

            {
                threshold: 0.12
            }

        );

        revealElements.forEach(function (element) {

            observer.observe(element);

        });

    }

});
