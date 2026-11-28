// Tourest — accessible navigation, destination discovery and booking interactions.
"use strict";

const header = document.querySelector("[data-header]");
const navToggle = document.querySelector("[data-nav-toggle-btn]");
const navLinks = document.querySelectorAll(".navbar-link, .nav-booking");
const backToTop = document.querySelector("[data-back-to-top]");

function closeNavigation() {
  header?.classList.remove("active");
  navToggle?.classList.remove("active");
  navToggle?.setAttribute("aria-expanded", "false");
  navToggle?.setAttribute("aria-label", "Open menu");
}

navToggle?.addEventListener("click", () => {
  const isOpen = header?.classList.toggle("active") ?? false;

  navToggle.classList.toggle("active", isOpen);
  navToggle.setAttribute("aria-expanded", String(isOpen));
  navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
});

navLinks.forEach((link) => {
  link.addEventListener("click", closeNavigation);
});

// Close menu when clicking outside the header
document.addEventListener("click", (event) => {
  if (
    header &&
    !header.contains(event.target) &&
    header.classList.contains("active")
  ) {
    closeNavigation();
  }
});

const updateScrollUI = () => {
  backToTop?.classList.toggle("active", window.scrollY > 350);
  header?.classList.toggle("scrolled", window.scrollY > 20);
};
window.addEventListener("scroll", updateScrollUI, { passive: true });
updateScrollUI();

backToTop?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

const year = document.querySelector("[data-year]");
if (year) year.textContent = new Date().getFullYear();

// Progressive reveal animations.
const revealSections = document.querySelectorAll(".reveal-section");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  revealSections.forEach((section) => revealObserver.observe(section));
} else {
  revealSections.forEach((section) => section.classList.add("is-visible"));
}

// 3D card tilt is enabled only for mouse/trackpad devices.
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 7}deg) translateY(-3px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

// Destination search and region filter.
const destinationSearch = document.querySelector("#destination-search");
const destinationRegion = document.querySelector("#destination-region");
const destinationCards = [...document.querySelectorAll("[data-destination]")];
const destinationResults = document.querySelector("#destination-results");
const destinationGrid = document.querySelector(".destination-grid");
let emptyMessage;

function filterDestinations() {
  const query = destinationSearch?.value.trim().toLowerCase() ?? "";
  const region = destinationRegion?.value ?? "all";
  let visibleCount = 0;

  destinationCards.forEach((card) => {
    const searchableText =
      `${card.dataset.search ?? ""} ${card.textContent}`.toLowerCase();
    const matchesQuery = searchableText.includes(query);
    const matchesRegion = region === "all" || card.dataset.region === region;
    const visible = matchesQuery && matchesRegion;
    card.classList.toggle("is-hidden", !visible);
    if (visible) visibleCount += 1;
  });

  if (destinationResults) {
    destinationResults.textContent = `${visibleCount} ${visibleCount === 1 ? "destination" : "destinations"} found`;
  }
  if (destinationGrid) {
    if (visibleCount === 0 && !emptyMessage) {
      emptyMessage = document.createElement("p");
      emptyMessage.className = "destination-empty";
      emptyMessage.textContent =
        "No destinations match your search. Try another place or region.";
      destinationGrid.append(emptyMessage);
    } else if (visibleCount > 0 && emptyMessage) {
      emptyMessage.remove();
      emptyMessage = null;
    }
  }
}
destinationSearch?.addEventListener("input", filterDestinations);
destinationRegion?.addEventListener("change", filterDestinations);
if (destinationCards.length) filterDestinations();

// Booking dialog: opens from navigation and tour calls-to-action.
const bookingDialog = document.querySelector("#booking-dialog");
const bookingForm = document.querySelector("#booking-form");
const bookingFeedback = document.querySelector("#booking-feedback");
const bookingDestination = document.querySelector("#booking-destination");
const bookingDate = document.querySelector("#booking-date");

function openBooking(destination = "") {
  if (!bookingDialog) return;
  if (destination && bookingDestination) {
    const normalized = destination.toLowerCase();
    const option = [...bookingDestination.options].find((item) =>
      item.textContent.toLowerCase().includes(normalized.split(",")[0]),
    );
    if (option) bookingDestination.value = option.value;
  }
  if (bookingFeedback) bookingFeedback.textContent = "";
  if (typeof bookingDialog.showModal === "function") {
    bookingDialog.showModal();
    document.body.classList.add("dialog-open");
  } else {
    bookingDialog.setAttribute("open", "");
  }
}

function closeBooking() {
  if (!bookingDialog) return;
  if (typeof bookingDialog.close === "function") bookingDialog.close();
  else bookingDialog.removeAttribute("open");
  document.body.classList.remove("dialog-open");
}

document.querySelectorAll("[data-open-booking]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    closeNavigation();
    openBooking();
  });
});

document.querySelectorAll("[data-book-tour]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    openBooking(link.dataset.bookTour);
  });
});

document
  .querySelector("[data-close-booking]")
  ?.addEventListener("click", closeBooking);
bookingDialog?.addEventListener("click", (event) => {
  if (event.target === bookingDialog) closeBooking();
});
bookingDialog?.addEventListener("close", () =>
  document.body.classList.remove("dialog-open"),
);

// Prevent selecting a date in the past.
if (bookingDate) {
  const today = new Date();
  const localToday = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000,
  )
    .toISOString()
    .split("T")[0];
  bookingDate.min = localToday;
}

// Demo-only booking request validation. No data is transmitted or stored.
bookingForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;
  const formData = new FormData(bookingForm);
  const firstName = String(formData.get("name")).trim().split(/\s+/)[0];
  if (bookingFeedback) {
    bookingFeedback.textContent = `Thanks, ${firstName}! Your trip request passed validation. Connect a backend to receive real bookings.`;
  }
  bookingForm.reset();
  if (bookingDate) {
    const today = new Date();
    bookingDate.min = new Date(
      today.getTime() - today.getTimezoneOffset() * 60000,
    )
      .toISOString()
      .split("T")[0];
  }
});

// Newsletter front-end validation only; no mailing list service is connected.
const newsletterForm = document.querySelector("[data-newsletter-form]");
const formMessage = document.querySelector("[data-form-message]");
newsletterForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const emailInput = newsletterForm.querySelector('input[type="email"]');
  if (!emailInput?.checkValidity()) {
    emailInput?.reportValidity();
    return;
  }
  if (formMessage)
    formMessage.textContent = "Thank you! The demo form is working.";
  newsletterForm.reset();
});
