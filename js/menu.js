document.addEventListener("DOMContentLoaded", function () {
    const menuButton = document.querySelector(".mobile-menu-button");
    const mobileNav = document.querySelector(".main-nav");
    if (!menuButton || !mobileNav) return;

    function abrirMenu() {
        mobileNav.classList.add("mobile-menu-open");
        menuButton.classList.add("active");
        menuButton.setAttribute("aria-expanded", "true");
        menuButton.setAttribute("aria-label", "Fechar menu");
        document.body.classList.add("menu-mobile-aberto");
    }

    function fecharMenu() {
        mobileNav.classList.remove("mobile-menu-open");
        menuButton.classList.remove("active");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Abrir menu");
        document.body.classList.remove("menu-mobile-aberto");
    }

    menuButton.addEventListener("click", function (event) {
        event.stopPropagation();
        if (mobileNav.classList.contains("mobile-menu-open")) fecharMenu();
        else abrirMenu();
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", fecharMenu);
    });

    document.addEventListener("click", function (event) {
        if (!mobileNav.contains(event.target) && !menuButton.contains(event.target)) fecharMenu();
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") fecharMenu();
    });

    window.addEventListener("resize", function () {
        if (window.innerWidth > 1024) fecharMenu();
    });
});
