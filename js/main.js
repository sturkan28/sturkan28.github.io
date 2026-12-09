const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    navLinks.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Open menu" : "Close menu");
    navLinks.classList.toggle("is-open", !isExpanded);
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menuToggle.focus();
    }
  });
}

const videoModal = document.querySelector("#video-modal");

if (videoModal) {
  const videoFrame = videoModal.querySelector(".video-modal-frame");
  const closeButton = videoModal.querySelector(".video-modal-close");
  let triggerButton = null;

  const closeVideoModal = () => {
    videoModal.hidden = true;
    videoFrame.replaceChildren();
    document.body.classList.remove("modal-open");
    if (triggerButton) {
      triggerButton.focus();
      triggerButton = null;
    }
  };

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    const playButton = target.closest(".project-video");
    if (playButton instanceof HTMLButtonElement) {
      const videoId = playButton.dataset.videoId;
      if (!videoId) {
        return;
      }

      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1`;
      iframe.title = playButton.dataset.videoTitle || "Project video";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      videoFrame.replaceChildren(iframe);

      triggerButton = playButton;
      videoModal.hidden = false;
      document.body.classList.add("modal-open");
      closeButton.focus();
      return;
    }

    if (target === videoModal) {
      closeVideoModal();
    }
  });

  closeButton.addEventListener("click", closeVideoModal);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !videoModal.hidden) {
      closeVideoModal();
    }
  });
}
