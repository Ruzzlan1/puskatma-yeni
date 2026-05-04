const teams = [
  { name: "Al market", aliases: ["almarket", "al market"] },
  { name: "Araz market", aliases: ["araz", "araz market"] },
  { name: "Megastore", aliases: ["megastore"] },
  { name: "Bolmart", aliases: ["bolmart"] },
  { name: "Rossman", aliases: ["rossman", "rossmann"] },
  { name: "Bravo", aliases: ["bravo"] },
  { name: "Neptun", aliases: ["neptun"] },
  { name: "Oba", aliases: ["oba"] },
  { name: "Rahat market", aliases: ["rahat", "rahat market"] },
  { name: "Tamstore", aliases: ["tamstore"] },
  { name: "Word telecom", aliases: ["word telecom", "wt logo", "wt"] },
  { name: "Baku Electronics", aliases: ["baku electronics"] },
];

const fileExtensions = ["png", "jpg", "jpeg", "webp", "svg"];

const teamsGrid = document.getElementById("teamsGrid");
const liveMatches = document.getElementById("liveMatches");
const matchCount = document.getElementById("matchCount");
const undoBtn = document.getElementById("undoBtn");
const resetBtn = document.getElementById("resetBtn");
const celebrationOverlay = document.getElementById("celebrationOverlay");
const celebrationCloseBtn = document.getElementById("celebrationCloseBtn");
const confettiLayer = document.getElementById("confettiLayer");
const teamCardTemplate = document.getElementById("teamCardTemplate");
const matchRowTemplate = document.getElementById("matchRowTemplate");

const usedTeams = new Set();
const matches = [];
const pickHistory = [];
let pendingMatch = null;
let hasCelebrated = false;

function toInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function createFallbackBadge(name) {
  const badge = document.createElement("span");
  badge.className = "logo-fallback";
  badge.textContent = toInitials(name);
  badge.setAttribute("aria-hidden", "true");
  return badge;
}

function createWaitingSpinner() {
  const spinner = document.createElement("span");
  spinner.className = "waiting-spinner";
  spinner.setAttribute("aria-hidden", "true");
  return spinner;
}

function buildLogoCandidates(team) {
  const normalized = team.name.toLowerCase();
  const compact = normalized.replace(/\s+/g, "");
  const dashed = normalized.replace(/\s+/g, "-");
  const underscored = normalized.replace(/\s+/g, "_");

  const names = new Set([team.name, normalized, compact, dashed, underscored]);

  team.aliases.forEach((alias) => {
    const lowered = alias.toLowerCase();
    names.add(lowered);
    names.add(lowered.replace(/\s+/g, ""));
    names.add(lowered.replace(/\s+/g, "-"));
    names.add(lowered.replace(/\s+/g, "_"));
  });

  const candidates = [];
  const basePaths = ["./assets/yeni-logolar", "./assets"];
  names.forEach((baseName) => {
    basePaths.forEach((basePath) => {
      fileExtensions.forEach((ext) => {
        candidates.push(`${basePath}/${baseName}.${ext}`);
      });
    });
  });
  return candidates;
}

function loadTeamLogo(imgElement, teamName) {
  const team = teams.find((item) => item.name === teamName);
  const logoWrap = imgElement.parentElement;
  const candidates = buildLogoCandidates(team);
  let index = 0;

  const tryNext = () => {
    if (index >= candidates.length) {
      imgElement.remove();
      if (!logoWrap.querySelector(".logo-fallback")) {
        logoWrap.appendChild(createFallbackBadge(teamName));
      }
      return;
    }
    imgElement.src = candidates[index];
    index += 1;
  };

  imgElement.onerror = tryNext;
  tryNext();
}

function updateMatchCount() {
  const completeMatches = matches.filter((m) => m.away).length;
  matchCount.textContent = `${matches.length} Oyun (${completeMatches} tamamlanıb)`;
}

function updateActionButtons() {
  undoBtn.disabled = pickHistory.length === 0;
  resetBtn.disabled = pickHistory.length === 0;
}

function hideCelebration() {
  celebrationOverlay.classList.remove("show");
  celebrationOverlay.setAttribute("aria-hidden", "true");
  confettiLayer.innerHTML = "";
}

function launchFootballConfetti() {
  confettiLayer.innerHTML = "";
  const colors = ["#34e07a", "#ffffff", "#99eab9", "#1e7e46"];
  const count = 95;

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement("span");
    const isBall = i % 9 === 0;
    const size = isBall ? 10 + Math.random() * 8 : 6 + Math.random() * 8;

    piece.className = `confetti-piece${isBall ? " ball" : ""}`;
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size}px`;
    piece.style.opacity = `${0.65 + Math.random() * 0.35}`;
    piece.style.animationDuration = `${2.4 + Math.random() * 2.2}s`;
    piece.style.animationDelay = `${Math.random() * 0.35}s`;

    if (!isBall) {
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    }

    confettiLayer.appendChild(piece);
  }

  setTimeout(() => {
    confettiLayer.innerHTML = "";
  }, 5000);
}

function showCompletionCelebration() {
  celebrationOverlay.classList.add("show");
  celebrationOverlay.setAttribute("aria-hidden", "false");
  launchFootballConfetti();
}

function checkDrawCompletion() {
  const isComplete = usedTeams.size === teams.length && pendingMatch === null;
  if (isComplete && !hasCelebrated) {
    hasCelebrated = true;
    showCompletionCelebration();
  }
}

function ensureEmptyState() {
  if (matches.length > 0) return;
  liveMatches.innerHTML = `<p class="empty-message">Hələ canlı oyun yoxdur. Püşkü başlamaq üçün aşağıdan komanda seçin.</p>`;
}

function createTeamCard(team) {
  const fragment = teamCardTemplate.content.cloneNode(true);
  const button = fragment.querySelector(".team-card");
  const name = fragment.querySelector(".team-name");
  const logo = fragment.querySelector(".team-logo");

  name.textContent = team.name;
  logo.alt = `${team.name} logo`;
  loadTeamLogo(logo, team.name);

  button.dataset.team = team.name;
  button.addEventListener("click", () => onTeamClick(team.name));
  return fragment;
}

function setTeamUsed(teamName) {
  usedTeams.add(teamName);
  const button = teamsGrid.querySelector(`[data-team="${teamName}"]`);
  if (button) {
    button.disabled = true;
    button.setAttribute("aria-pressed", "true");
  }
}

function setTeamUnused(teamName) {
  usedTeams.delete(teamName);
  const button = teamsGrid.querySelector(`[data-team="${teamName}"]`);
  if (button) {
    button.disabled = false;
    button.setAttribute("aria-pressed", "false");
  }
}

function createMatchRow(homeTeam) {
  const fragment = matchRowTemplate.content.cloneNode(true);
  const row = fragment.querySelector(".match-row");
  const homeName = fragment.querySelector(".home-name");
  const homeLogo = fragment.querySelector(".home-logo");

  homeName.textContent = homeTeam;
  homeLogo.alt = `${homeTeam} logo`;
  loadTeamLogo(homeLogo, homeTeam);
  setAwayWaitingState(row);
  return row;
}

function setAwayWaitingState(row) {
  const awayName = row.querySelector(".away-name");
  const awayContainer = row.querySelector(".match-team.away");
  const awayLogoWrap = awayContainer.querySelector(".logo-wrap");
  const awayLogo = awayLogoWrap.querySelector(".away-logo");
  const existingFallback = awayLogoWrap.querySelector(".logo-fallback");
  const existingSpinner = awayLogoWrap.querySelector(".waiting-spinner");

  awayName.textContent = "Gözlənilir...";
  awayContainer.classList.add("empty");

  if (awayLogo) {
    awayLogo.removeAttribute("src");
    awayLogo.alt = "";
  }

  if (existingFallback) {
    existingFallback.remove();
  }
  if (existingSpinner) {
    existingSpinner.remove();
  }
  awayLogoWrap.appendChild(createWaitingSpinner());
}

function fillAwayTeam(row, awayTeam) {
  const awayName = row.querySelector(".away-name");
  const awayLogo = row.querySelector(".away-logo");
  const awayContainer = row.querySelector(".match-team.away");
  const awayLogoWrap = awayContainer.querySelector(".logo-wrap");
  const waitingFallback = awayLogoWrap.querySelector(".logo-fallback");
  const waitingSpinner = awayLogoWrap.querySelector(".waiting-spinner");

  if (waitingFallback) {
    waitingFallback.remove();
  }
  if (waitingSpinner) {
    waitingSpinner.remove();
  }

  awayName.textContent = awayTeam;
  awayLogo.alt = `${awayTeam} logo`;
  awayContainer.classList.remove("empty");
  loadTeamLogo(awayLogo, awayTeam);
  row.classList.add("complete");
  setTimeout(() => row.classList.remove("complete"), 460);
}

function onTeamClick(teamName) {
  if (usedTeams.has(teamName)) return;
  if (matches.length === 0) {
    liveMatches.innerHTML = "";
  }

  setTeamUsed(teamName);

  if (!pendingMatch) {
    const row = createMatchRow(teamName);
    liveMatches.appendChild(row);
    pendingMatch = { row, home: teamName, away: null };
    matches.push(pendingMatch);
    pickHistory.push({ team: teamName, side: "home", match: pendingMatch });
  } else {
    fillAwayTeam(pendingMatch.row, teamName);
    pendingMatch.away = teamName;
    pickHistory.push({ team: teamName, side: "away", match: pendingMatch });
    pendingMatch = null;
  }

  updateMatchCount();
  ensureEmptyState();
  updateActionButtons();
  checkDrawCompletion();
}

function undoLastPick() {
  if (pickHistory.length === 0) return;

  const lastPick = pickHistory.pop();
  const { team, side, match } = lastPick;
  setTeamUnused(team);

  if (side === "away") {
    setAwayWaitingState(match.row);
    match.away = null;
    pendingMatch = match;
  } else {
    const matchIndex = matches.indexOf(match);
    if (matchIndex !== -1) {
      matches.splice(matchIndex, 1);
      match.row.remove();
    }
    pendingMatch = null;
  }

  if (matches.length === 0) {
    ensureEmptyState();
  }

  hasCelebrated = false;
  hideCelebration();
  updateMatchCount();
  updateActionButtons();
}

function resetDraw() {
  usedTeams.clear();
  matches.length = 0;
  pickHistory.length = 0;
  pendingMatch = null;
  liveMatches.innerHTML = "";
  ensureEmptyState();
  hasCelebrated = false;
  hideCelebration();
  updateMatchCount();
  updateActionButtons();

  teamsGrid.querySelectorAll(".team-card").forEach((button) => {
    button.disabled = false;
    button.setAttribute("aria-pressed", "false");
  });
}

function initTeamsGrid() {
  teams.forEach((team) => {
    teamsGrid.appendChild(createTeamCard(team));
  });
}

function init() {
  initTeamsGrid();
  ensureEmptyState();
  updateMatchCount();
  updateActionButtons();
  undoBtn.addEventListener("click", undoLastPick);
  resetBtn.addEventListener("click", resetDraw);
  celebrationCloseBtn.addEventListener("click", hideCelebration);
}

init();
