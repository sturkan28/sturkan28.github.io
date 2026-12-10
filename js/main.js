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

const worldProgressStorageKey = "turkan-world-progress-v1";
const worldCompletionStorageKey = "turkan-world-completion-shown-v1";
const worldDestinationKeys = ["home", "about", "projects", "blog"];
let memoryVisitedPages = [];
let memoryCompletionShown = false;
let worldStorageWarningShown = false;

const warnWorldStorageUnavailable = (error) => {
  if (!worldStorageWarningShown) {
    worldStorageWarningShown = true;
    console.warn("Local storage is unavailable; world progress will remain in memory.", error);
  }
};

const normalizeVisitedPages = (savedPages) => {
  const pages = Array.isArray(savedPages)
    ? savedPages
    : savedPages && typeof savedPages === "object" && Array.isArray(savedPages.visitedPages)
      ? savedPages.visitedPages
      : null;

  if (!pages) {
    console.warn("Invalid saved world progress was ignored.");
    return [];
  }

  return [...new Set(pages.filter((page) => worldDestinationKeys.includes(page)))];
};

const readVisitedPages = () => {
  let serializedPages;
  try {
    serializedPages = window.localStorage.getItem(worldProgressStorageKey);
  } catch (error) {
    warnWorldStorageUnavailable(error);
    return memoryVisitedPages;
  }

  if (!serializedPages) {
    return memoryVisitedPages;
  }

  try {
    return normalizeVisitedPages(JSON.parse(serializedPages));
  } catch (error) {
    console.warn("Saved world progress could not be read.", error);
    return memoryVisitedPages;
  }
};

const saveVisitedPages = (pages) => {
  memoryVisitedPages = normalizeVisitedPages(pages);
  try {
    window.localStorage.setItem(worldProgressStorageKey, JSON.stringify(memoryVisitedPages));
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }

  return memoryVisitedPages;
};

const clearWorldProgress = () => {
  memoryVisitedPages = [];
  memoryCompletionShown = false;
  try {
    window.localStorage.removeItem(worldProgressStorageKey);
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }
  try {
    window.localStorage.removeItem(worldCompletionStorageKey);
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }
};

const hasWorldCompletionBeenShown = () => {
  try {
    return memoryCompletionShown || window.localStorage.getItem(worldCompletionStorageKey) === "true";
  } catch (error) {
    warnWorldStorageUnavailable(error);
    return memoryCompletionShown;
  }
};

const markWorldCompletionShown = () => {
  memoryCompletionShown = true;
  try {
    window.localStorage.setItem(worldCompletionStorageKey, "true");
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }
};

const pageName = window.location.pathname.split("/").pop().toLowerCase();
const pageDestination = {
  "about.html": "about",
  "projects.html": "projects",
  "blog.html": "blog",
  "home.html": "home",
}[pageName];
let visitedPages = readVisitedPages();

if (pageDestination && !visitedPages.includes(pageDestination)) {
  visitedPages = saveVisitedPages([...visitedPages, pageDestination]);
}

const worldScene = document.querySelector(".world-scene");

if (worldScene) {
  const worldMap = worldScene.querySelector(".world-map");
  const exploreButton = worldScene.querySelector("#world-explore-button");
  const worldAvatar = worldScene.querySelector(".world-avatar");
  const worldStatus = worldScene.querySelector(".world-status");
  const worldExpTrack = worldScene.querySelector("#world-exp-track");
  const worldExpValue = worldScene.querySelector("#world-exp-value");
  const worldExpCount = worldScene.querySelector("#world-exp-count");
  const worldCompleteMessage = worldScene.querySelector("#world-complete-message");
  const achievementsButton = worldScene.querySelector("#world-achievements-button");
  const resetProgressButton = worldScene.querySelector("#world-reset-progress");
  const achievementsModal = worldScene.querySelector("#world-achievements-modal");
  const achievementsCloseButton = achievementsModal?.querySelector(".world-achievements-close");

  const renderWorldProgress = (pages, animate = false) => {
    const exploredCount = pages.length;
    const experience = exploredCount * 25;
    if (worldExpTrack && worldExpValue) {
      worldExpTrack.setAttribute("aria-valuenow", String(experience));
      worldExpValue.textContent = `${experience}%`;
      worldExpTrack.dataset.expLevel = animate ? "0" : String(experience);
      if (animate) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            worldExpTrack.dataset.expLevel = String(experience);
          });
        });
      }
    }

    if (worldExpCount) {
      worldExpCount.textContent = `${exploredCount} of ${worldDestinationKeys.length} places explored`;
    }

    if (worldStatus && worldCompleteMessage) {
      const isComplete = exploredCount === worldDestinationKeys.length;
      worldStatus.classList.toggle("is-complete", isComplete);
      worldCompleteMessage.hidden = !isComplete;
      worldStatus.classList.remove("is-celebrating");
      if (isComplete && !hasWorldCompletionBeenShown()) {
        worldStatus.classList.add("is-celebrating");
        markWorldCompletionShown();
        window.setTimeout(() => {
          worldStatus.classList.remove("is-celebrating");
        }, 1300);
      }
    }
  };

  const renderAchievements = (pages) => {
    if (!achievementsModal) {
      return;
    }

    achievementsModal.querySelectorAll("[data-world-achievement]").forEach((badge) => {
      const place = badge.dataset.worldAchievement;
      const isUnlocked = pages.includes(place);
      badge.classList.toggle("is-unlocked", isUnlocked);
      const state = badge.querySelector(".world-achievement-state");
      if (state) {
        state.textContent = isUnlocked ? "Unlocked" : "Locked";
      }
    });
  };

  renderWorldProgress(visitedPages, true);
  renderAchievements(visitedPages);

  if (resetProgressButton) {
    resetProgressButton.addEventListener("click", () => {
      clearWorldProgress();
      visitedPages = [];
      renderWorldProgress(visitedPages);
      renderAchievements(visitedPages);
    });
  }

  if (worldMap && exploreButton) {
    let highlightTimeout;
    exploreButton.addEventListener("click", () => {
      window.clearTimeout(highlightTimeout);
      worldMap.classList.add("is-highlighting");
      highlightTimeout = window.setTimeout(() => {
        worldMap.classList.remove("is-highlighting");
      }, 2000);
    });
  }

  if (worldMap) {
    worldMap.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const pin = target.closest(".world-pin");
      if (!(pin instanceof HTMLAnchorElement)) {
        return;
      }

      const destination = pin.dataset.destination;
      if (!worldDestinationKeys.includes(destination)) {
        console.warn("A world map pin has an unknown destination.", pin);
        return;
      }

      const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (event.button !== 0 || hasModifier || reduceMotion || !worldAvatar) {
        return;
      }

      event.preventDefault();
      if (worldAvatar.classList.contains("is-walking")) {
        return;
      }

      worldAvatar.classList.add("is-walking", `is-walking-to-${destination}`);
      window.setTimeout(() => {
        window.location.assign(pin.href);
      }, 900);
    });
  }

  if (achievementsButton && achievementsModal && achievementsCloseButton) {
    const closeAchievements = () => {
      achievementsModal.hidden = true;
      document.body.classList.remove("world-achievements-open");
      achievementsButton.setAttribute("aria-expanded", "false");
      achievementsButton.focus();
    };

    achievementsButton.addEventListener("click", () => {
      visitedPages = readVisitedPages();
      renderAchievements(visitedPages);
      achievementsModal.hidden = false;
      document.body.classList.add("world-achievements-open");
      achievementsButton.setAttribute("aria-expanded", "true");
      achievementsCloseButton.focus();
    });

    achievementsCloseButton.addEventListener("click", closeAchievements);

    achievementsModal.addEventListener("click", (event) => {
      if (event.target === achievementsModal) {
        closeAchievements();
      }
    });

    achievementsModal.addEventListener("keydown", (event) => {
      if (event.key === "Tab") {
        event.preventDefault();
        achievementsCloseButton.focus();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !achievementsModal.hidden) {
        closeAchievements();
      }
    });
  }
}

const blogBook = document.querySelector("#blog-book");

if (blogBook) {
  const bookPages = [...blogBook.querySelectorAll(".blog-book-page")];
  const previousButton = document.querySelector("#blog-previous");
  const nextButton = document.querySelector("#blog-next");
  const contentsButton = document.querySelector("#blog-contents");
  const pageStatus = document.querySelector("#blog-page-status");
  const isMobileBook = window.matchMedia("(max-width: 43.75rem)");
  let currentPageIndex = 0;
  let pageFlip = null;

  const updateBookControls = (pageIndex) => {
    currentPageIndex = Math.max(0, Math.min(pageIndex, bookPages.length - 1));
    if (pageStatus) {
      pageStatus.textContent = `Page ${currentPageIndex + 1} of ${bookPages.length}`;
    }
    if (previousButton) {
      previousButton.disabled = currentPageIndex === 0;
    }
    if (nextButton) {
      nextButton.disabled = currentPageIndex === bookPages.length - 1;
    }
  };

  const renderFallbackPage = (pageIndex, direction = 1) => {
    blogBook.classList.add("is-fallback");
    blogBook.classList.toggle("is-flipping-backward", direction < 0);
    bookPages.forEach((page) => {
      page.classList.remove("is-fallback-visible", "is-fallback-left", "is-fallback-right", "is-fallback-single");
    });

    if (isMobileBook.matches || pageIndex === 0) {
      bookPages[pageIndex].classList.add("is-fallback-visible", "is-fallback-single");
      return;
    }

    const spreadStart = pageIndex % 2 === 1 ? pageIndex : pageIndex - 1;
    bookPages[spreadStart].classList.add("is-fallback-visible", "is-fallback-left");
    if (bookPages[spreadStart + 1]) {
      bookPages[spreadStart + 1].classList.add("is-fallback-visible", "is-fallback-right");
    }
  };

  const goToPage = (pageIndex) => {
    const targetIndex = Math.max(0, Math.min(pageIndex, bookPages.length - 1));
    if (pageFlip) {
      pageFlip.flip(targetIndex);
      return;
    }

    const direction = targetIndex < currentPageIndex ? -1 : 1;
    updateBookControls(targetIndex);
    renderFallbackPage(targetIndex, direction);
  };

  const turnBook = (direction) => {
    let targetIndex;
    if (isMobileBook.matches) {
      targetIndex = currentPageIndex + direction;
    } else if (direction > 0) {
      targetIndex = currentPageIndex === 0
        ? 1
        : currentPageIndex >= bookPages.length - 2
          ? bookPages.length - 1
          : currentPageIndex % 2 === 0
            ? currentPageIndex + 1
            : currentPageIndex + 2;
    } else {
      targetIndex = currentPageIndex === 1 || currentPageIndex === bookPages.length - 1
        ? currentPageIndex - 1
        : currentPageIndex % 2 === 0
          ? currentPageIndex - 1
          : currentPageIndex - 2;
    }

    if (pageFlip) {
      pageFlip.flip(Math.max(0, Math.min(targetIndex, bookPages.length - 1)), direction > 0 ? "top" : "bottom");
    } else {
      goToPage(targetIndex);
    }
  };

  blogBook.querySelectorAll("[data-book-section]").forEach((entry) => {
    const sectionPageIndex = bookPages.findIndex((page) => page.dataset.sectionTitle === entry.dataset.bookSection);
    const pageNumber = entry.querySelector(".blog-contents-number");
    if (sectionPageIndex < 0 || !pageNumber) {
      console.warn("A blog contents entry has no matching section title page.", entry);
      return;
    }

    pageNumber.textContent = String(sectionPageIndex + 1);
    entry.addEventListener("click", () => goToPage(sectionPageIndex));
  });

  const PageFlip = window.St && window.St.PageFlip;
  if (typeof PageFlip === "function") {
    try {
      pageFlip = new PageFlip(blogBook, {
        width: 334,
        height: 430,
        size: "stretch",
        minWidth: 280,
        maxWidth: 500,
        minHeight: 280,
        maxHeight: 640,
        showCover: true,
        usePortrait: true,
        autoSize: false,
        drawShadow: true,
        maxShadowOpacity: 0.32,
        flippingTime: 800,
        mobileScrollSupport: false,
      });
      pageFlip.on("flip", (event) => updateBookControls(Number(event.data)));
      pageFlip.loadFromHTML(bookPages);
      updateBookControls(pageFlip.getCurrentPageIndex());
    } catch (error) {
      console.warn("StPageFlip could not initialize; using the CSS page-flip fallback.", error);
      pageFlip = null;
    }
  } else {
    console.warn("StPageFlip did not load; using the CSS page-flip fallback.");
  }

  if (!pageFlip) {
    updateBookControls(0);
    renderFallbackPage(0);
    isMobileBook.addEventListener("change", () => renderFallbackPage(currentPageIndex));
  }

  previousButton?.addEventListener("click", () => turnBook(-1));
  nextButton?.addEventListener("click", () => turnBook(1));
  contentsButton?.addEventListener("click", () => {
    const contentsPageIndex = bookPages.findIndex((page) => page.querySelector(".blog-contents-page"));
    if (contentsPageIndex >= 0) {
      goToPage(contentsPageIndex);
    }
  });

  blogBook.addEventListener("click", (event) => {
    if (pageFlip || !(event.target instanceof Element) || event.target.closest("button")) {
      return;
    }

    const visiblePage = event.target.closest(".blog-book-page.is-fallback-visible");
    if (!visiblePage) {
      return;
    }

    const bounds = visiblePage.getBoundingClientRect();
    const cornerWidth = Math.min(48, bounds.width * 0.15);
    if (event.clientX >= bounds.right - cornerWidth) {
      turnBook(1);
    } else if (event.clientX <= bounds.left + cornerWidth) {
      turnBook(-1);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
      return;
    }
    if (target instanceof Element && target.closest("a, button")
      && !blogBook.contains(target)
      && !target.closest(".blog-book-controls")) {
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      turnBook(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      turnBook(1);
    }
  });
}
