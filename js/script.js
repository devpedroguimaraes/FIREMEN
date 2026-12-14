(() => {
  "use strict";

  // Número oficial encontrado na versão anterior do site.
  // Formato internacional: código do país + DDD + número, somente dígitos.
  const WHATSAPP_NUMBER = "5584987589497";

  function openWhatsApp(message) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  document.querySelectorAll(".interest-button").forEach((button) => {
    button.addEventListener("click", () => {
      const course = button.dataset.course;
      openWhatsApp(`Olá! Acessei o site da FIREMEN CURSOS e tenho interesse no curso ${course}. Gostaria de receber mais informações sobre inscrição, próximas turmas e formas de pagamento.`);
    });
  });

  const generalMessage = "Olá! Acessei o site da FIREMEN CURSOS e gostaria de obter mais informações sobre os cursos disponíveis.";
  ["general-whatsapp", "floating-whatsapp"].forEach((id) => {
    const link = document.getElementById(id);
    if (link) link.addEventListener("click", (event) => {
      event.preventDefault();
      openWhatsApp(generalMessage);
    });
  });

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
      toggle.textContent = isOpen ? "×" : "☰";
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu");
      toggle.textContent = "☰";
    }));
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();