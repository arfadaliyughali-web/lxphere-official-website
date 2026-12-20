// LXPHERE WEBSITE JAVASCRIPT

document.addEventListener("DOMContentLoaded", function () {

    // Mobile Navigation
    const menuBtn = document.getElementById("menuBtn");
    const navLinks = document.getElementById("navLinks");

    // Open and close menu
    menuBtn.addEventListener("click", function () {

        navLinks.classList.toggle("active");

        const isOpen = navLinks.classList.contains("active");

        menuBtn.setAttribute("aria-expanded", isOpen);

        menuBtn.innerHTML = isOpen ? "✕" : "☰";

    });

    // Close menu after clicking a navigation link
    const links = navLinks.querySelectorAll("a");

    links.forEach(function (link) {

        link.addEventListener("click", function () {

            navLinks.classList.remove("active");

            menuBtn.innerHTML = "☰";

            menuBtn.setAttribute("aria-expanded", "false");

        });

    });

    // Close menu when pressing Escape
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            navLinks.classList.remove("active");

            menuBtn.innerHTML = "☰";

            menuBtn.setAttribute("aria-expanded", "false");

        }

    });

    console.log("LXPHERE website successfully loaded!");

});
