// DOM refs
const playBoard = document.querySelector(".play-board");
const scoreEL = document.querySelector(".score");
const highScoreEL = document.querySelector(".high-score");
const controls = document.querySelectorAll(".controls i");
const levelBtns = document.querySelectorAll(".level-selector button");
const resetBtn = document.getElementById("resetBtn");
const pauseBtn = document.getElementById("pauseBtn");
const themeBtn = document.getElementById("themeBtn");

// Game state
let gameOver = false, started = false, paused = false;
let foodX = 10, foodY = 10, poisonX = -1, poisonY = -1, poisonTimer = null;
let snakeX = 5, snakeY = 5, velocityX = 0, velocityY = 0, snakeBody = [];
let intervalId = null, score = 0, speed = 150;
let highScore = Number(localStorage.getItem("high-score")) || 0;
if (highScoreEL) highScoreEL.textContent = "High Score: " + highScore;

// Apply saved theme and wire the toggle
function  applyTheme(light) {
    document.body.classList.toggle("light", light);
    if (themeBtn) themeBtn.innerHTML = light ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
}
applyTheme(localStorage.getItem("theme") === "light");
if (themeBtn) themeBtn.addEventListener("click", function() {
    const light = !document.body.classList.contains("light");
    localStorage.setItem("theme", light ? "light" : "dark");
    applyTheme(light);
});

// Check if a cell is occupied by the snake 
function onSnake(x, y) {
    if(snakeX === x && snakeY === y) return true;
    return snakeBody.some(function (s) { return s[0] === x && s[1] === y; });
}

// Ensure a new item does not overlap snake or other items
function freeCell(x, y) {
    if (onSnake(x, y) || (x === foodX && y === foodY)) return false;
    return !(poisonX !== -1 && x === poisonX && y === poisonY);
}

function randPos() {
    let x, y;
    do {
        x = Math.floor(Math.random() * 30) + 1;
        y = Math.floor(Math.random() * 30) + 1;
    }  while (!freeCell(x, y));
    return[x, y];
}
function placeFood() {
    const p = randPos();
    foodX = p[0]; foodY = p[1];
}

// Spawn poison next to normal food; it vanishes after 10s
function spawnPoison() {
    if (poisonX !== -1) return;
    const p = randPos();
    poisonX = p[0]; poisonY = p[1];
    poisonTimer = setTimeout(function() {
        poisonX = -1; poisonY = -1; poisonTimer=null;
        draw();
    }, 10000);

}
function clearPoison() {
    if(poisonTimer) clearTimeout(poisonTimer);
    poisonX = -1; poisonY = -1; poisonTimer = null;
}
function clearTimer() {
    if ( intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
    }
}
// Render the board
function draw() {
let html = '<div class="food-green" style="grid-area:' + foodY + '/' + foodX + '"></div>';
if (poisonX !== -1) html += '<div class="food-poison" style="grid-area:' + poisonY + '/' + poisonX + '"></div>' ;
html += '<div class="head" style="grid-area:' + snakeY + '/' + snakeX + '"></div>';
for(let i = 0; i < snakeBody.length; i++) {
    html += '<div class="body" style="grid-area:' +snakeBody[i][1] + '/' + snakeBody[i][0] + '"></div>';
}
playBoard.innerHTML = html;
}

// Reset state and restart the round
function resetGame() {
    gameOver = paused = started = false;
    velocityX = velocityY = 0; snakeX = snakeY = 5;
    snakeBody = []; score = 0;
    if (scoreEL) scoreEL.textContent = "Score: 0";
    clearPoison(); placeFood(); clearTimer(); draw();
    if (pauseBtn) pauseBtn.textContent = "Pause";
}

// Show game-over dialog
function gameOverAction() {
    gameOver = true;
    clearTimer(); clearPoison();
    Swal.fire( {
        title: "Game Over",
        text: "Score: " + score,
        icon: "error",
        confirmButtonText: "OK",
        width: 320,
        buttonsStyling: false,
        customClass: { popup: "swal-popup-custom", title: "swal-title-custom",confirmButton: "swal-confirm-custom"}
    }).then(function () {location.reload();});
}

// Handle direction input and start movement
function changeDir(e) {
    if (paused || gameOver) return;
    const k = e.key;
    if (k === "ArrowUp" && velocityY !== 1) { velocityX = 0; velocityY = -1;}
    else if (k === "ArrowDown" && velocityY !== -1) {velocityX = 0; velocityY = 1;}
    else if (k === "ArrowLeft" && velocityX !== 1) {velocityX = -1; velocityY = 0;}
    else if (k === "ArrowRight" && velocityX !== -1)  {velocityX = 1; velocityY = 0;}
    if (!started && (velocityX || velocityY)) {
        started = true; clearTimer(); intervalId = setInterval(step, speed);
    }

}

// Advance the snake one tick
function step() {
    if (gameOver || paused) return;
    const px = snakeX, py = snakeY, nx = px +velocityX, ny = py + velocityY;
    if (poisonX !== -1 && nx === poisonX && ny === poisonY) return gameOverAction();
    let ate = false;
    if (nx === foodX && ny === foodY) {
        ate = true; score++;
        if (scoreEL) scoreEL.textContent = "Score: " + score;
        if (score > highScore) {
            highScore = score;
            localStorage.setItem("high-score", highScore);
            if (highScoreEL) highScoreEL.textContent = "High Score: " + highScore;
        }
        placeFood();
        if (poisonX === -1 && Math.random() < 0.35) spawnPoison();
    }
    snakeX = nx; snakeY = ny;
    let tail = snakeBody.length ? [snakeBody[snakeBody.length - 1][0], snakeBody[snakeBody.length - 1][1]] : [px, py];
    for (let i = snakeBody.length - 1; i > 0; i--) snakeBody[i] = snakeBody[i - 1];
    if (snakeBody.length) snakeBody[0] = [px, py];
    if (ate) snakeBody.push(tail);
    if (snakeX < 1 || snakeX > 30 || snakeY < 1 || snakeY > 30) return gameOverAction();
    if (snakeBody.some(function(s) { return s[0] === snakeX && s[1] === snakeY;})) return gameOverAction();
    draw();
}

 // Input and UI bindings
 controls.forEach(function (btn) {
    btn.addEventListener("click", function (){ changeDir({ key: btn.dataset.key }); });
 });
 levelBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        speed = Number(btn.dataset.speed);
        levelBtns.forEach(function (b) {b.classList.remove("active"); });
        btn.classList.add("active");
        if (!paused && !gameOver && started) {clearTimer(); intervalId = setInterval(step, speed); }
    });
 });
 if (resetBtn) resetBtn.addEventListener("click", resetGame);
 if (pauseBtn) pauseBtn.addEventListener("click", function() {
    if (gameOver) return;
    if (!started) {
        if (!velocityX && !velocityY) return;
        started = true; clearTimer(); intervalId = setInterval(step, speed);
    } else if (paused) {
        paused = false; pauseBtn.textContent = "Pause"; clearTimer();
        intervalId = setInterval(step, speed);
    } else {
        paused = true; pauseBtn.textContent = "Resume"; clearTimer();
    }
 });
 document.addEventListener("keydown", function(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) !== -1) {
        e.preventDefault();
        changeDir(e);
    }
 });

 // Initial render
 placeFood(); draw();
 levelBtns[1].classList.add("active");