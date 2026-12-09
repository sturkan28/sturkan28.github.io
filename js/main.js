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
const worldDestinationKeys = ["about", "projects", "blog", "home"];
let memoryWorldProgress = { openedPins: [], visitedPages: [] };
let worldStorageWarningShown = false;

const warnWorldStorageUnavailable = (error) => {
  if (!worldStorageWarningShown) {
    worldStorageWarningShown = true;
    console.warn("Local storage is unavailable; world progress will remain in memory.", error);
  }
};

const normalizeWorldProgress = (progress) => {
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
    console.warn("Invalid saved world progress was ignored.");
    return { openedPins: [], visitedPages: [] };
  }

  if (!Array.isArray(progress.openedPins) || !Array.isArray(progress.visitedPages)) {
    console.warn("Saved world progress has an invalid shape and was ignored.");
    return { openedPins: [], visitedPages: [] };
  }

  const normalizeKeys = (keys) => [...new Set(keys.filter((key) => worldDestinationKeys.includes(key)))];

  return {
    openedPins: normalizeKeys(progress.openedPins),
    visitedPages: normalizeKeys(progress.visitedPages),
  };
};

const readWorldProgress = () => {
  let serializedProgress;
  try {
    serializedProgress = window.localStorage.getItem(worldProgressStorageKey);
  } catch (error) {
    warnWorldStorageUnavailable(error);
    return normalizeWorldProgress(memoryWorldProgress);
  }

  if (!serializedProgress) {
    return normalizeWorldProgress(memoryWorldProgress);
  }

  try {
    return normalizeWorldProgress(JSON.parse(serializedProgress));
  } catch (error) {
    console.warn("Saved world progress could not be read.", error);
    return normalizeWorldProgress(memoryWorldProgress);
  }
};

const saveWorldProgress = (progress) => {
  memoryWorldProgress = normalizeWorldProgress(progress);
  try {
    window.localStorage.setItem(worldProgressStorageKey, JSON.stringify(memoryWorldProgress));
  } catch (error) {
    warnWorldStorageUnavailable(error);
  }

  return memoryWorldProgress;
};

const pageName = window.location.pathname.split("/").pop().toLowerCase();
const pageDestination = {
  "about.html": "about",
  "projects.html": "projects",
  "blog.html": "blog",
  "index.html": "home",
  "": "home",
}[pageName];
let worldProgress = readWorldProgress();

if (pageDestination && !worldProgress.visitedPages.includes(pageDestination)) {
  worldProgress.visitedPages.push(pageDestination);
  worldProgress = saveWorldProgress(worldProgress);
}

const worldScene = document.querySelector(".world-scene");

if (worldScene) {
  const worldMap = worldScene.querySelector(".world-map");
  const worldAvatar = worldScene.querySelector(".world-avatar");
  const worldStatus = worldScene.querySelector(".world-status");
  const worldExpTrack = worldScene.querySelector("#world-exp-track");
  const worldExpValue = worldScene.querySelector("#world-exp-value");
  const worldCompleteMessage = worldScene.querySelector("#world-complete-message");
  const achievementsButton = worldScene.querySelector("#world-achievements-button");
  const achievementsModal = worldScene.querySelector("#world-achievements-modal");
  const achievementsCloseButton = achievementsModal?.querySelector(".world-achievements-close");

  const renderWorldProgress = (progress) => {
    const experience = Math.min(progress.openedPins.length * 25, 100);
    if (worldExpTrack && worldExpValue) {
      worldExpTrack.dataset.expLevel = String(experience);
      worldExpTrack.setAttribute("aria-valuenow", String(experience));
      worldExpValue.textContent = `${experience}%`;
    }

    if (worldStatus && worldCompleteMessage) {
      const isComplete = experience === 100;
      worldStatus.classList.toggle("is-complete", isComplete);
      worldCompleteMessage.hidden = !isComplete;
    }
  };

  const renderAchievements = (progress) => {
    if (!achievementsModal) {
      return;
    }

    achievementsModal.querySelectorAll("[data-world-achievement]").forEach((badge) => {
      const place = badge.dataset.worldAchievement;
      const isUnlocked = progress.visitedPages.includes(place);
      badge.classList.toggle("is-unlocked", isUnlocked);
      const state = badge.querySelector(".world-achievement-state");
      if (state) {
        state.textContent = isUnlocked ? "Unlocked" : "Locked";
      }
    });
  };

  renderWorldProgress(worldProgress);
  renderAchievements(worldProgress);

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

      worldProgress = readWorldProgress();
      if (!worldProgress.openedPins.includes(destination)) {
        worldProgress.openedPins.push(destination);
        worldProgress = saveWorldProgress(worldProgress);
        renderWorldProgress(worldProgress);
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
      worldProgress = readWorldProgress();
      renderAchievements(worldProgress);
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
