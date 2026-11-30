const themeToggle = document.getElementById("theme-toggle");

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "light") {
    document.body.classList.add("light-mode");
}

function updateThemeIcon() {
    const isLight = document.body.classList.contains("light-mode");

    themeToggle.textContent = isLight ? "☾" : "☀";

    themeToggle.setAttribute(
        "aria-label",
        isLight ? "Switch to dark mode" : "Switch to light mode"
    );
}

if (themeToggle) {
    updateThemeIcon();

    themeToggle.addEventListener("click", function () {

        document.body.classList.toggle("light-mode");

        const isLight = document.body.classList.contains("light-mode");

        localStorage.setItem("theme", isLight ? "light" : "dark");

        updateThemeIcon();
    });
}

// Mobile navigation

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

if (menuToggle && navLinks) {

    function closeMenu() {
        navLinks.classList.remove("active");
        menuToggle.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open menu");
    }

    menuToggle.addEventListener("click", function () {

        const isOpen = navLinks.classList.toggle("active");

        menuToggle.classList.toggle("active", isOpen);

        menuToggle.setAttribute("aria-expanded", String(isOpen));

        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close menu" : "Open menu"
        );
    });

    // Close when a navigation link is clicked

    navLinks.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeMenu);
    });

    // Close when clicking outside the menu

    document.addEventListener("click", function (event) {
        if (!navLinks.contains(event.target) &&
            !menuToggle.contains(event.target)) {
            closeMenu();
        }
    });

    // Close when pressing Escape

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeMenu();
        }
    });

    // Reset menu when switching to desktop

    window.addEventListener("resize", function () {
        if (window.innerWidth > 768) {
            closeMenu();
        }
    });
}

// Automatically update footer year

const currentYear = document.getElementById("current-year");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

// Meet the Duo popup

const meetDuoButton = document.getElementById("meet-duo-button");
const duoPopup = document.getElementById("duo-popup");
const closeDuoPopup = document.getElementById("close-duo-popup");

if (meetDuoButton && duoPopup && closeDuoPopup) {

    meetDuoButton.addEventListener("click", () => {
        duoPopup.showModal();
    });

    closeDuoPopup.addEventListener("click", () => {
        duoPopup.close();
    });

    duoPopup.addEventListener("click", (event) => {
        if (event.target === duoPopup) {
            duoPopup.close();
        }
    });
}