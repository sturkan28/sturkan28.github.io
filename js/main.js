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

const visitedPlacesStorageKey = "visitedPlaces";
const legacyProgressStorageKeys = [
  "turkan-world-progress-v1",
  "turkan-world-progress-last-shown-v1",
];
const worldPlaceNames = {
  home: "Home",
  about: "About",
  projects: "Projects",
  blog: "Blog",
};
const worldDestinationKeys = Object.keys(worldPlaceNames);
const validVisitedPlaceNames = Object.values(worldPlaceNames);
let memoryVisitedPlaces = [];
let worldStorageWarningShown = false;

const warnWorldStorageUnavailable = (error) => {
  if (!worldStorageWarningShown) {
    worldStorageWarningShown = true;
    console.warn("Local storage is unavailable; world progress will remain in memory.", error);
  }
};

const normalizeVisitedPlaces = (savedPlaces) => {
  if (!Array.isArray(savedPlaces)) {
    console.warn("Invalid saved visited places were ignored.");
    return [];
  }

  return [...new Set(savedPlaces.filter((place) => validVisitedPlaceNames.includes(place)))];
};

const removeLegacyProgressKeys = () => {
  try {
    legacyProgressStorageKeys.forEach((key) => window.localStorage.removeItem(key));
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }
};

const saveVisitedPlaces = (places) => {
  memoryVisitedPlaces = normalizeVisitedPlaces(places);
  try {
    window.localStorage.setItem(visitedPlacesStorageKey, JSON.stringify(memoryVisitedPlaces));
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }

  removeLegacyProgressKeys();
  return memoryVisitedPlaces;
};

const readVisitedPlaces = () => {
  let serializedPlaces;
  try {
    serializedPlaces = window.localStorage.getItem(visitedPlacesStorageKey);
  } catch (error) {
    warnWorldStorageUnavailable(error);
    return memoryVisitedPlaces;
  }

  if (serializedPlaces === null) {
    return saveVisitedPlaces([]);
  }

  try {
    return saveVisitedPlaces(normalizeVisitedPlaces(JSON.parse(serializedPlaces)));
  } catch (error) {
    console.warn("Saved visited places could not be read.", error);
    return saveVisitedPlaces([]);
  }
};

const pageName = window.location.pathname.split("/").pop().toLowerCase();
const isWorldPage = pageName === "index.html" || pageName === "/" || pageName === "";
const pageDestination = {
  "about.html": "about",
  "projects.html": "projects",
  "blog.html": "blog",
  "home.html": "home",
}[pageName];
let visitedPlaces = readVisitedPlaces();
let newlyVisitedPlace = null;

if (pageDestination) {
  const currentPlace = worldPlaceNames[pageDestination];
  if (!visitedPlaces.includes(currentPlace)) {
    newlyVisitedPlace = pageDestination;
    visitedPlaces = saveVisitedPlaces([...visitedPlaces, currentPlace]);
  }
}

console.log("Visited places:", [...visitedPlaces]);

const createExploreProgressRing = () => {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.classList.add("explore-progress-ring");
  svg.setAttribute("viewBox", "0 0 36 36");
  svg.setAttribute("aria-hidden", "true");

  const track = document.createElementNS(svgNamespace, "circle");
  track.classList.add("explore-progress-ring-track");
  track.setAttribute("cx", "18");
  track.setAttribute("cy", "18");
  track.setAttribute("r", "15.5");

  const fill = document.createElementNS(svgNamespace, "circle");
  fill.classList.add("explore-progress-ring-fill");
  fill.setAttribute("cx", "18");
  fill.setAttribute("cy", "18");
  fill.setAttribute("r", "15.5");

  svg.append(track, fill);
  return svg;
};

const createExploreCompass = () => {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.classList.add("explore-progress-compass");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS(svgNamespace, "path");
  path.setAttribute("d", "M12 2 9.5 9.5 2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5L12 2Zm0 7.4 1 1.6-1 1.6-1-1.6 1-1.6Z");
  svg.append(path);
  return svg;
};

const createExploreProgressCard = () => {
  if (document.querySelector(".explore-progress")) {
    return null;
  }

  const card = document.createElement("aside");
  card.className = "explore-progress";
  card.setAttribute("role", "region");
  card.setAttribute("aria-label", "Explore progress");

  const toggleButton = document.createElement("button");
  toggleButton.className = "explore-progress-toggle";
  toggleButton.type = "button";
  toggleButton.setAttribute("aria-controls", "explore-progress-panel");
  toggleButton.setAttribute("aria-expanded", "true");
  toggleButton.setAttribute("aria-label", "Minimize Explore progress");

  const minimizeIcon = document.createElement("span");
  minimizeIcon.className = "explore-progress-minimize";
  minimizeIcon.setAttribute("aria-hidden", "true");
  minimizeIcon.textContent = "−";
  toggleButton.append(minimizeIcon);

  const badge = document.createElement("span");
  badge.className = "explore-progress-badge";
  badge.setAttribute("aria-hidden", "true");
  badge.append(createExploreProgressRing());

  const badgeCount = document.createElement("span");
  badgeCount.className = "explore-progress-badge-count";
  badge.append(badgeCount);
  toggleButton.append(badge);

  const panel = document.createElement("div");
  panel.className = "explore-progress-panel";
  panel.id = "explore-progress-panel";

  const heading = document.createElement("h2");
  heading.className = "explore-progress-heading";
  heading.append(createExploreCompass());
  const headingText = document.createElement("span");
  headingText.textContent = "Explore";
  heading.append(headingText);

  const completeStar = document.createElement("span");
  completeStar.className = "explore-progress-complete-star";
  completeStar.setAttribute("aria-hidden", "true");
  completeStar.textContent = "★";
  completeStar.hidden = true;
  heading.append(completeStar);

  const total = document.createElement("div");
  total.className = "explore-progress-total";
  total.append(createExploreProgressRing());
  const count = document.createElement("p");
  count.className = "explore-progress-count";
  const countNumber = document.createElement("strong");
  countNumber.className = "explore-progress-count-number";
  const countLabel = document.createElement("span");
  countLabel.textContent = " of 4 completed";
  count.append(countNumber, countLabel);
  total.append(count);

  const placeList = document.createElement("ul");
  placeList.className = "explore-progress-places";

  worldDestinationKeys.forEach((place) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "explore-progress-place";
    link.href = `${place}.html`;
    link.dataset.place = place;

    const status = document.createElement("span");
    status.className = "explore-progress-place-status";
    status.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = worldPlaceNames[place];
    link.append(status, label);
    if (place === pageDestination) {
      link.classList.add("is-current");
      link.setAttribute("aria-current", "page");
    }

    item.append(link);
    placeList.append(item);
  });

  const hint = document.createElement("p");
  hint.className = "explore-progress-hint";
  const liveRegion = document.createElement("span");
  liveRegion.className = "explore-progress-live";
  liveRegion.setAttribute("aria-live", "polite");
  liveRegion.setAttribute("aria-atomic", "true");

  panel.append(heading, total, placeList, hint);
  card.append(toggleButton, panel, liveRegion);
  document.body.append(card);

  return {
    card,
    toggleButton,
    badgeCount,
    countNumber,
    completeStar,
    placeList,
    hint,
    liveRegion,
  };
};

const exploreProgress = !isWorldPage && pageDestination ? createExploreProgressCard() : null;
let progressCountAnimationFrame = 0;
let progressCollapseTimeout = 0;
let collapseAfterBookInteraction = false;
const reducedProgressMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const updateExploreProgress = (progress, previousProgress, newlyCompletedPlace = null) => {
  if (!exploreProgress) {
    return;
  }

  const { card, badgeCount, countNumber, completeStar, placeList, hint, liveRegion } = exploreProgress;
  window.cancelAnimationFrame(progressCountAnimationFrame);
  const boundedProgress = Math.max(0, Math.min(progress, worldDestinationKeys.length));
  const boundedPreviousProgress = Math.max(0, Math.min(previousProgress, worldDestinationKeys.length));
  card.dataset.progress = String(boundedPreviousProgress);
  countNumber.textContent = String(boundedPreviousProgress);
  badgeCount.textContent = `${boundedPreviousProgress}/4`;
  completeStar.hidden = boundedProgress < worldDestinationKeys.length;
  card.classList.toggle("is-complete", boundedProgress === worldDestinationKeys.length);

  const nextPlace = worldDestinationKeys.find((place) => !visitedPlaces.includes(worldPlaceNames[place]));
  hint.textContent = nextPlace ? `Next: ${worldPlaceNames[nextPlace]}` : "All places explored!";
  liveRegion.textContent = `${boundedProgress} of 4 places completed`;

  placeList.querySelectorAll(".explore-progress-place").forEach((link) => {
    const place = link.dataset.place;
    const isVisited = visitedPlaces.includes(worldPlaceNames[place]);
    link.classList.toggle("is-complete", isVisited);
    link.classList.toggle("is-newly-completed", place === newlyCompletedPlace && isVisited);
    link.querySelector(".explore-progress-place-status").textContent = isVisited ? "✓" : "";
  });

  const animateProgress = () => {
    card.dataset.progress = String(boundedProgress);
    if (reducedProgressMotion || boundedPreviousProgress === boundedProgress) {
      countNumber.textContent = String(boundedProgress);
      badgeCount.textContent = `${boundedProgress}/4`;
      return;
    }

    const animationStart = performance.now();
    const animationDuration = 800;
    const animateCount = (now) => {
      const progressRatio = Math.min((now - animationStart) / animationDuration, 1);
      const easedProgress = 1 - (1 - progressRatio) ** 3;
      const currentCount = Math.round(
        boundedPreviousProgress + (boundedProgress - boundedPreviousProgress) * easedProgress,
      );
      countNumber.textContent = String(currentCount);
      badgeCount.textContent = `${currentCount}/4`;

      if (progressRatio < 1) {
        progressCountAnimationFrame = window.requestAnimationFrame(animateCount);
      }
    };

    progressCountAnimationFrame = window.requestAnimationFrame(animateCount);
  };

  progressCountAnimationFrame = window.requestAnimationFrame(animateProgress);
};

const collapseExploreProgressCard = () => {
  if (!exploreProgress) {
    return;
  }

  const { card, toggleButton } = exploreProgress;
  if (card.classList.contains("is-book-dragging")) {
    collapseAfterBookInteraction = true;
    return;
  }

  if (card.contains(document.activeElement)) {
    toggleButton.focus();
  }
  card.classList.add("is-collapsed");
  toggleButton.setAttribute("aria-expanded", "false");
  toggleButton.setAttribute("aria-label", "Expand Explore progress");
};

if (exploreProgress) {
  const { card, toggleButton } = exploreProgress;
  const previousProgress = newlyVisitedPlace
    ? Math.max(0, visitedPlaces.length - 1)
    : visitedPlaces.length;
  updateExploreProgress(visitedPlaces.length, previousProgress, newlyVisitedPlace);
  toggleButton.addEventListener("click", () => {
    const isExpanded = toggleButton.getAttribute("aria-expanded") === "true";
    if (isExpanded) {
      card.classList.add("is-collapsed");
      toggleButton.setAttribute("aria-expanded", "false");
      toggleButton.setAttribute("aria-label", "Expand Explore progress");
      window.clearTimeout(progressCollapseTimeout);
      return;
    }

    card.classList.remove("is-collapsed");
    toggleButton.setAttribute("aria-expanded", "true");
    toggleButton.setAttribute("aria-label", "Minimize Explore progress");
  });

  card.classList.add("is-entering");
  const collapseDelay = window.matchMedia("(max-width: 43.75rem)").matches ? 3000 : 4000;
  progressCollapseTimeout = window.setTimeout(collapseExploreProgressCard, collapseDelay);
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  const restartButton = target.closest("button");
  const isRestartAction = restartButton && (
    restartButton.matches('[data-game-action="restart"], .restart-game, #restart-game')
    || restartButton.textContent.trim().toLowerCase() === "restart game"
  );
  if (!isRestartAction) {
    return;
  }

  visitedPlaces = saveVisitedPlaces([]);
  newlyVisitedPlace = null;
  updateExploreProgress(0, 0);
});

const worldScene = document.querySelector(".world-scene");

if (worldScene) {
  const worldMap = worldScene.querySelector(".world-map");
  const exploreButton = worldScene.querySelector("#world-explore-button");
  const worldAvatar = worldScene.querySelector(".world-avatar");
  const worldSpeechBubble = worldScene.querySelector("#world-speech-bubble");
  const worldSpeechText = worldScene.querySelector("#world-speech-text");
  const achievementsButton = worldScene.querySelector("#world-achievements-button");
  const achievementsModal = worldScene.querySelector("#world-achievements-modal");
  const achievementsCloseButton = achievementsModal?.querySelector(".world-achievements-close");

  const renderAchievements = (places) => {
    if (!achievementsModal) {
      return;
    }

    achievementsModal.querySelectorAll("[data-world-achievement]").forEach((badge) => {
      const place = badge.dataset.worldAchievement;
      const isUnlocked = places.includes(worldPlaceNames[place]);
      badge.classList.toggle("is-unlocked", isUnlocked);
      const state = badge.querySelector(".world-achievement-state");
      if (state) {
        state.textContent = isUnlocked ? "Unlocked" : "Locked";
      }
    });
  };

  renderAchievements(visitedPlaces);

  if (worldSpeechText) {
    const speechMessage = "Where do you want to go?";
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotionQuery.matches) {
      worldSpeechText.textContent = speechMessage;
    } else {
      let characterIndex = 0;
      let typewriterTimeout;
      const typeNextCharacter = () => {
        characterIndex += 1;
        worldSpeechText.textContent = speechMessage.slice(0, characterIndex);
        if (characterIndex < speechMessage.length) {
          typewriterTimeout = window.setTimeout(typeNextCharacter, 55);
        }
      };

      worldSpeechText.textContent = "";
      typeNextCharacter();
      reducedMotionQuery.addEventListener("change", (event) => {
        if (event.matches) {
          window.clearTimeout(typewriterTimeout);
          worldSpeechText.textContent = speechMessage;
        }
      }, { once: true });
    }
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

      worldSpeechBubble?.classList.add("is-fading");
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
      visitedPlaces = readVisitedPlaces();
      renderAchievements(visitedPlaces);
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
  if (exploreProgress) {
    const hideProgressDuringBookDrag = () => {
      exploreProgress.card.classList.add("is-book-dragging");
    };
    const restoreProgressAfterBookDrag = () => {
      exploreProgress.card.classList.remove("is-book-dragging");
      if (collapseAfterBookInteraction) {
        collapseAfterBookInteraction = false;
        collapseExploreProgressCard();
      }
    };

    blogBook.addEventListener("pointerdown", hideProgressDuringBookDrag, true);
    window.addEventListener("pointerup", restoreProgressAfterBookDrag, true);
    window.addEventListener("pointercancel", restoreProgressAfterBookDrag, true);
  }

  const backCover = blogBook.querySelector(".blog-back-cover");
  if (backCover && blogBook.querySelectorAll(".blog-book-page").length % 2 !== 0) {
    const blankPage = document.createElement("div");
    blankPage.className = "page blog-book-page blog-blank-page";
    blankPage.setAttribute("aria-hidden", "true");
    blogBook.insertBefore(blankPage, backCover);
  }

  const bookPages = [...blogBook.querySelectorAll(".blog-book-page")];
  const bookContainer = document.querySelector("#blog-book-container");
  const loadingMessage = document.querySelector("#blog-book-loading");
  const isMobileBook = window.matchMedia("(max-width: 43.75rem)");
  const sectionPageIndexes = new Map();
  let currentPageIndex = 0;
  let pageFlip = null;
  const blogCoverMessage = document.createElement("div");
  blogCoverMessage.className = "blog-cover-message";
  blogCoverMessage.hidden = true;

  const blogCoverMessageText = document.createElement("p");
  blogCoverMessageText.className = "blog-cover-message-text";

  const blogCoverArrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  blogCoverArrow.classList.add("blog-cover-message-arrow");
  blogCoverArrow.setAttribute("viewBox", "0 0 32 20");
  blogCoverArrow.setAttribute("aria-hidden", "true");
  blogCoverArrow.setAttribute("focusable", "false");
  const blogCoverArrowPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  blogCoverArrowPath.setAttribute("d", "M2 10h25m-7-7 7 7-7 7");
  blogCoverArrowPath.setAttribute("fill", "none");
  blogCoverArrowPath.setAttribute("stroke", "currentColor");
  blogCoverArrowPath.setAttribute("stroke-linecap", "round");
  blogCoverArrowPath.setAttribute("stroke-linejoin", "round");
  blogCoverArrowPath.setAttribute("stroke-width", "2");
  blogCoverArrow.append(blogCoverArrowPath);
  blogCoverMessage.append(blogCoverMessageText, blogCoverArrow);
  bookContainer.append(blogCoverMessage);

  const blogCoverMessageContent = "Touch the book to explore my blog";
  const prefersReducedBlogMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let blogCoverMessageIsVisible = false;
  let blogCoverMessageTypeTimeout = 0;
  let blogCoverMessageHideTimeout = 0;

  const typeBlogCoverMessage = () => {
    window.clearTimeout(blogCoverMessageTypeTimeout);
    blogCoverMessageText.textContent = "";
    blogCoverArrow.classList.remove("is-visible");

    if (prefersReducedBlogMotion) {
      blogCoverMessageText.textContent = blogCoverMessageContent;
      blogCoverArrow.classList.add("is-visible");
      return;
    }

    let characterIndex = 0;
    const typeNextCharacter = () => {
      characterIndex += 1;
      blogCoverMessageText.textContent = blogCoverMessageContent.slice(0, characterIndex);
      if (characterIndex < blogCoverMessageContent.length) {
        blogCoverMessageTypeTimeout = window.setTimeout(typeNextCharacter, 42);
      } else {
        blogCoverArrow.classList.add("is-visible");
      }
    };

    typeNextCharacter();
  };

  const showBlogCoverMessage = () => {
    if (blogCoverMessageIsVisible) {
      return;
    }

    window.clearTimeout(blogCoverMessageHideTimeout);
    blogCoverMessageIsVisible = true;
    blogCoverMessage.hidden = false;
    blogCoverMessage.classList.remove("is-fading");
    void blogCoverMessage.offsetWidth;
    blogCoverMessage.classList.add("is-visible");
    typeBlogCoverMessage();
  };

  const hideBlogCoverMessage = () => {
    if (!blogCoverMessageIsVisible) {
      return;
    }

    blogCoverMessageIsVisible = false;
    window.clearTimeout(blogCoverMessageTypeTimeout);
    blogCoverMessage.classList.remove("is-visible");
    blogCoverMessage.classList.add("is-fading");
    blogCoverMessageHideTimeout = window.setTimeout(() => {
      if (!blogCoverMessageIsVisible) {
        blogCoverMessage.hidden = true;
        blogCoverMessage.classList.remove("is-fading");
      }
    }, 300);
  };

  bookPages.forEach((page, index) => {
    if (page.dataset.section) {
      sectionPageIndexes.set(page.dataset.section, index);
    }
  });

  blogBook.querySelectorAll(".blog-contents-entry[data-goto]").forEach((entry) => {
    const sectionPageIndex = sectionPageIndexes.get(entry.dataset.goto);
    const pageNumber = entry.querySelector(".blog-contents-number");
    if (sectionPageIndex === undefined || !pageNumber) {
      console.warn("A blog contents entry has no matching section title page.", entry);
      return;
    }
    pageNumber.textContent = String(sectionPageIndex + 1);
  });

  const updateCurrentPage = (pageIndex) => {
    currentPageIndex = Math.max(0, Math.min(pageIndex, bookPages.length - 1));
    if (currentPageIndex === 0) {
      showBlogCoverMessage();
    } else {
      hideBlogCoverMessage();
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
    if (targetIndex > currentPageIndex) {
      hideBlogCoverMessage();
    }
    if (pageFlip) {
      pageFlip.flip(targetIndex);
      return;
    }

    const direction = targetIndex < currentPageIndex ? -1 : 1;
    updateCurrentPage(targetIndex);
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

    if (targetIndex > currentPageIndex) {
        hideBlogCoverMessage();
    }

    if (pageFlip) {
      pageFlip.flip(Math.max(0, Math.min(targetIndex, bookPages.length - 1)), direction > 0 ? "top" : "bottom");
    } else {
      goToPage(targetIndex);
    }
  };

  const PageFlip = window.St && window.St.PageFlip;
  if (typeof PageFlip === "function") {
    try {
      pageFlip = new PageFlip(blogBook, {
        width: 750,
        height: 1000,
        size: "stretch",
        minWidth: 300,
        maxWidth: 950,
        minHeight: 420,
        maxHeight: 1400,
        showCover: true,
        usePortrait: true,
        autoSize: false,
        drawShadow: false,
        maxShadowOpacity: 0,
        flippingTime: 800,
        mobileScrollSupport: false,
        clickEventForward: true,
      });
      pageFlip.on("changeState", (event) => {
        if (event.data === "flipping" || event.data === "user_fold") {
          hideBlogCoverMessage();
        } else if (event.data === "read" && currentPageIndex === 0) {
          showBlogCoverMessage();
        }
      });
      pageFlip.on("flip", (event) => updateCurrentPage(Number(event.data)));
      pageFlip.loadFromHTML(bookPages);
      updateCurrentPage(pageFlip.getCurrentPageIndex());
    } catch (error) {
      console.warn("StPageFlip could not initialize; using the CSS page-flip fallback.", error);
      pageFlip = null;
    }
  } else {
    console.warn("StPageFlip did not load; using the CSS page-flip fallback.");
  }

  if (!pageFlip) {
    updateCurrentPage(0);
    renderFallbackPage(0);
    isMobileBook.addEventListener("change", () => renderFallbackPage(currentPageIndex));
  }

  if (loadingMessage) {
    loadingMessage.hidden = true;
  }

  let resizeTimeout;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimeout);
    resizeTimeout = window.setTimeout(() => {
      if (pageFlip) {
        pageFlip.updateFromHtml(bookPages);
        updateCurrentPage(pageFlip.getCurrentPageIndex());
      } else {
        renderFallbackPage(currentPageIndex);
      }
    }, 120);
  });

  const stopPageTurnForSectionButton = (event) => {
    if (event.target instanceof Element && event.target.closest("button[data-goto]")) {
      event.stopPropagation();
    }
  };
  bookContainer?.addEventListener("pointerdown", stopPageTurnForSectionButton, true);
  bookContainer?.addEventListener("pointerup", stopPageTurnForSectionButton, true);

  bookContainer?.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const gotoButton = event.target.closest("button[data-goto]");
    if (gotoButton && bookContainer.contains(gotoButton)) {
      const targetIndex = sectionPageIndexes.get(gotoButton.dataset.goto);
      if (targetIndex !== undefined) {
        event.stopPropagation();
        goToPage(targetIndex);
      }
      return;
    }

    if (pageFlip || event.target.closest("button")) {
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
  }, true);

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) {
      return;
    }
    if (target instanceof Element && target.closest("a, button")
      && !blogBook.contains(target)) {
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

const aboutContent = document.querySelector(".about-content");
const aboutExtraSections = aboutContent
  ? [...aboutContent.querySelectorAll(".about-extra-section")]
  : [];
const reduceAboutMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (aboutExtraSections.length && !reduceAboutMotion && "IntersectionObserver" in window) {
  aboutContent.classList.add("has-about-reveal");
  const aboutRevealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      observer.unobserve(entry.target);
      entry.target.querySelectorAll(".about-reveal-target").forEach((target, index) => {
        window.setTimeout(() => target.classList.add("is-visible"), index * 120);
      });
    });
  }, { threshold: 0.12 });

  aboutExtraSections.forEach((section) => aboutRevealObserver.observe(section));
}
