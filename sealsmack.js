function startSealSmack() {
  openGame(
    "Seal Smack",
    "Arcade",
    `
      <div class="game-layout">
        <div class="game-topline">
          <span class="game-stat" id="smackScore">Score: 0</span>
          <span class="game-stat" id="smackStreak">Streak: 0</span>
          <span class="game-stat" id="smackTime">Time: 30</span>
          <span class="game-stat" id="smackBest">Best: 0</span>
        </div>
        <p class="game-message" id="smackMessage">Bonk the seals 🦭 — but spare the penguins 🐧, they're friends. Keys 1-9 work too.</p>
        <div class="smack-grid" id="smackGrid" aria-label="Ice hole grid"></div>
        <div class="game-actions">
          <button class="game-action" id="smackStart" type="button">Start round</button>
        </div>
      </div>
    `
  );

  const ROUND_LEN = 30;
  let score = 0;
  let best = 0;
  try {
    best = Number((readScores() || {}).sealsmack) || 0;
  } catch (err) {}
  let streak = 0;
  let time = ROUND_LEN;
  let running = false;
  let hits = 0;
  let activeIdx = -1;
  let activeKind = null; // "seal" | "penguin"
  let gen = 0;
  let countTimer = 0;
  let popTimer = 0;
  let hideTimer = 0;

  const grid = document.querySelector("#smackGrid");
  const holes = [];
  for (let index = 0; index < 9; index += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "smack-hole";
    button.textContent = "🕳️";
    button.setAttribute("aria-label", `Ice hole ${index + 1}`);
    button.addEventListener("click", () => whack(index));
    holes.push(button);
    grid.append(button);
  }

  function gapMs() {
    return Math.max(550, 1100 - hits * 22);
  }

  function visibleMs() {
    return Math.max(650, 1400 - hits * 20);
  }

  function clearCritter() {
    if (activeIdx < 0) return;
    holes[activeIdx].textContent = "🕳️";
    holes[activeIdx].classList.remove("up-seal", "up-penguin");
    activeIdx = -1;
    activeKind = null;
  }

  function pop() {
    if (!running) return;
    const myGen = gen;
    clearCritter();
    let next = Math.floor(Math.random() * holes.length);
    if (next === activeIdx) next = (next + 1) % holes.length;
    activeIdx = next;
    activeKind = Math.random() < 0.72 ? "seal" : "penguin";
    const hole = holes[next];
    hole.textContent = activeKind === "seal" ? "🦭" : "🐧";
    hole.classList.add(activeKind === "seal" ? "up-seal" : "up-penguin");
    hideTimer = setTimeout(() => {
      if (running && myGen === gen) {
        clearCritter();
        render();
      }
    }, visibleMs());
    popTimer = setTimeout(() => {
      if (running && myGen === gen) pop();
    }, gapMs());
  }

  function flash(index, cls, emoji) {
    const hole = holes[index];
    hole.classList.add(cls);
    const prev = hole.textContent;
    hole.textContent = emoji;
    setTimeout(() => {
      hole.classList.remove(cls);
      if (hole.textContent === emoji) hole.textContent = prev === "🦭" || prev === "🐧" ? "🕳️" : prev;
    }, 160);
  }

  function whack(index) {
    if (!running) return;
    if (index === activeIdx) {
      if (activeKind === "seal") {
        streak += 1;
        hits += 1;
        const gained = 10 + Math.min(streak, 10);
        score += gained;
        flash(index, "bonked-good", "💥");
        document.querySelector("#smackMessage").textContent = `Bonk! +${gained}. Streak ${streak}.`;
      } else {
        streak = 0;
        score = Math.max(0, score - 15);
        flash(index, "bonked-bad", "💢");
        document.querySelector("#smackMessage").textContent = "Hey — penguins are friends! −15.";
      }
      clearCritter();
      clearTimeout(popTimer);
      clearTimeout(hideTimer);
      const myGen = gen;
      popTimer = setTimeout(() => {
        if (running && myGen === gen) pop();
      }, Math.max(220, gapMs() * 0.6));
    } else {
      if (streak > 0) document.querySelector("#smackMessage").textContent = "Whiffed the water. Streak reset.";
      streak = 0;
    }
    render();
  }

  function render() {
    document.querySelector("#smackScore").textContent = `Score: ${score}`;
    document.querySelector("#smackStreak").textContent = `Streak: ${streak}`;
    document.querySelector("#smackTime").textContent = `Time: ${time}`;
    document.querySelector("#smackBest").textContent = `Best: ${Math.max(best, score)}`;
    setSnapshot({
      mode: running ? "playing" : "ready",
      game: "Seal Smack",
      score,
      streak,
      time
    });
  }

  function endRound() {
    running = false;
    gen += 1;
    clearTimeout(countTimer);
    clearTimeout(popTimer);
    clearTimeout(hideTimer);
    clearCritter();
    const result = recordScore("sealsmack", score, "high");
    best = Math.max(best, result.best, score);
    const startButton = document.querySelector("#smackStart");
    startButton.disabled = false;
    startButton.textContent = "Play again";
    document.querySelector("#smackMessage").textContent =
      `Round over. Score: ${score}.` + (result.isNew && score > 0 ? " New best!" : ` Best: ${best}.`);
    render();
  }

  function start() {
    clearTimeout(countTimer);
    clearTimeout(popTimer);
    clearTimeout(hideTimer);
    gen += 1;
    score = 0;
    streak = 0;
    hits = 0;
    time = ROUND_LEN;
    running = true;
    clearCritter();
    document.querySelector("#smackStart").disabled = true;
    document.querySelector("#smackMessage").textContent = "Go — bonk!";
    pop();
    countTimer = setInterval(() => {
      time -= 1;
      if (time <= 0) {
        endRound();
        return;
      }
      render();
    }, 1000);
    render();
  }

  function keydown(event) {
    const number = Number(event.key);
    if (number >= 1 && number <= 9) {
      whack(number - 1);
    }
  }

  document.querySelector("#smackStart").addEventListener("click", start);
  document.addEventListener("keydown", keydown);
  activeAdvance = (ms) => {
    if (!running) return;
    time = Math.max(0, time - Math.floor(ms / 1000));
    if (time === 0) {
      endRound();
      return;
    }
    render();
  };
  activeCleanup = () => {
    gen += 1;
    clearInterval(countTimer);
    clearTimeout(countTimer);
    clearTimeout(popTimer);
    clearTimeout(hideTimer);
    document.removeEventListener("keydown", keydown);
  };
  render();
}

Object.assign(gameStarters, { sealsmack: startSealSmack });
