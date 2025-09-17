const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 20;
const ROWS = 21;
const COLS = 19;

canvas.width = COLS * TILE_SIZE;
canvas.height = ROWS * TILE_SIZE;

// Map Layout: 1 = Wall, 0 = Path, 2 = Dot, 3 = Power Pellet
const map = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,3,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,3,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,0,1,1,0,1,1,0,1,2,1,1,1,1],
    [0,0,0,0,2,0,0,1,0,0,0,1,0,0,2,0,0,0,0],
    [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,3,2,2,2,2,2,2,2,0,2,2,2,2,2,2,2,3,1],
    [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,2,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

// Game Objects
const player = {
    x: 9,
    y: 15,
    dx: 0,
    dy: 0,
    speed: 1 / 8, // Tiles per frame
    radius: TILE_SIZE / 2 - 2,
    mouthOpen: 0.75,
    mouthSpeed: 0.05,
    nextDx: 0,
    nextDy: 0,
    initialX: 9,
    initialY: 15
};

const ghostSpeed = 1 / 9;
const frightenedSpeed = 1 / 12;
const eatenSpeed = 1 / 4;
const ghostHouse = { x: 9, y: 9 };

function createGhost(id, x, y, dx, dy, color) {
    return {
        id,
        x, y, dx, dy, color,
        initialX: x, initialY: y,
        speed: ghostSpeed,
        state: 'chase', // chase, frightened, eaten
        originalColor: color
    };
}

const ghosts = [
    createGhost(0, 8, 9, 1, 0, '#FF0000'), // Blinky
    createGhost(1, 9, 8, -1, 0, '#FFB8FF'), // Pinky
    createGhost(2, 10, 9, 1, 0, '#00FFFF'), // Inky
    createGhost(3, 9, 10, -1, 0, '#FFB852')  // Clyde
];

let score = 0;
let lives = 3;
let dotCount = 0;
let frightenedTimer = 0;
const frightenedDuration = 400; // frames

// --- Initialization ---
function init() {
    dotCount = 0;
    map.forEach(row => {
        row.forEach(tile => {
            if (tile === 2) dotCount++;
        });
    });
}

// --- Drawing Functions ---
function drawMap() {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const tile = map[row][col];
            if (tile === 1) { // Wall
                ctx.fillStyle = '#0000FF';
                ctx.fillRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            } else if (tile === 2) { // Dot
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE + TILE_SIZE / 2, 2, 0, 2 * Math.PI);
                ctx.fill();
            } else if (tile === 3) { // Power Pellet
                ctx.fillStyle = '#FFFF00';
                ctx.beginPath();
                ctx.arc(col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE + TILE_SIZE / 2, 5, 0, 2 * Math.PI);
                ctx.fill();
            }
        }
    }
}

function drawPlayer() {
    if (player.dx !== 0 || player.dy !== 0) {
        player.mouthOpen += player.mouthSpeed;
        if (player.mouthOpen > 1 || player.mouthOpen < 0.5) player.mouthSpeed *= -1;
    }
    
    ctx.save();
    ctx.translate(player.x * TILE_SIZE + TILE_SIZE / 2, player.y * TILE_SIZE + TILE_SIZE / 2);
    
    let angle = 0;
    if (player.dx === 1) angle = 0;
    else if (player.dx === -1) angle = Math.PI;
    else if (player.dy === 1) angle = 0.5 * Math.PI;
    else if (player.dy === -1) angle = 1.5 * Math.PI;
    ctx.rotate(angle);

    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, player.mouthOpen * 0.2 * Math.PI, (2 - player.mouthOpen * 0.2) * Math.PI);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
}

function drawGhosts() {
    ghosts.forEach(ghost => {
        const x = ghost.x * TILE_SIZE + TILE_SIZE / 2;
        const y = ghost.y * TILE_SIZE + TILE_SIZE / 2;

        if (ghost.state === 'eaten') {
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.arc(x - 3, y, 2, 0, 2 * Math.PI); // Left eye
            ctx.arc(x + 3, y, 2, 0, 2 * Math.PI); // Right eye
            ctx.fill();
        } else {
            if (ghost.state === 'frightened') {
                ctx.fillStyle = (frightenedTimer < 100 && frightenedTimer % 20 < 10) ? '#FFF' : '#2121DE';
            } else {
                ctx.fillStyle = ghost.color;
            }
            ctx.beginPath();
            ctx.arc(x, y, player.radius, Math.PI, 0);
            ctx.lineTo(x + player.radius, y + player.radius);
            ctx.lineTo(x - player.radius, y + player.radius);
            ctx.closePath();
            ctx.fill();
        }
    });
}

function drawScoreAndLives() {
    ctx.fillStyle = 'white';
    ctx.font = '16px Arial';
    ctx.fillText('Score: ' + score, 10, canvas.height - 10);
    
    for (let i = 0; i < lives - 1; i++) {
        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.arc(canvas.width - 30 - (i * TILE_SIZE), canvas.height - 15, player.radius, 0.25 * Math.PI, 1.75 * Math.PI);
        ctx.lineTo(canvas.width - 30 - (i * TILE_SIZE), canvas.height - 15);
        ctx.fill();
    }
}

// --- Update Functions ---
function isWall(x, y) {
    const row = Math.floor(y);
    const col = Math.floor(x);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return true;
    return map[row] && map[row][col] === 1;
}

function updatePlayer() {
    if (Number.isInteger(player.x) && Number.isInteger(player.y)) {
        if (player.nextDx !== 0 || player.nextDy !== 0) {
            if (!isWall(player.x + player.nextDx, player.y + player.nextDy)) {
                player.dx = player.nextDx; player.dy = player.nextDy;
                player.nextDx = 0; player.nextDy = 0;
            }
        }
        if (isWall(player.x + player.dx, player.y + player.dy)) {
            player.dx = 0;
            player.dy = 0;
        }
    }

    player.x = parseFloat((player.x + player.dx * player.speed).toFixed(4));
    player.y = parseFloat((player.y + player.dy * player.speed).toFixed(4));

    if (player.x < -1) player.x = COLS;
    else if (player.x > COLS) player.x = -1;

    const gridX = Math.round(player.x); const gridY = Math.round(player.y);
    if (map[gridY] && map[gridY][gridX] === 2) {
        map[gridY][gridX] = 0; score += 10; dotCount--;
        if (dotCount === 0) gameWon();
    } else if (map[gridY] && map[gridY][gridX] === 3) {
        map[gridY][gridX] = 0; score += 50;
        frightenedTimer = frightenedDuration;
        ghosts.forEach(g => { if(g.state !== 'eaten') g.state = 'frightened'; });
    }
}

function getValidMoves(character) {
    const possibleMoves = [];
    const directions = [{dx:1,dy:0}, {dx:-1,dy:0}, {dx:0,dy:1}, {dx:0,dy:-1}];
    directions.forEach(dir => {
        if (dir.dx !== -character.dx || dir.dy !== -character.dy) { // No reversing
            if (!isWall(character.x + dir.dx, character.y + dir.dy)) {
                possibleMoves.push(dir);
            }
        }
    });
    if (possibleMoves.length === 0){
        // If no other options, must reverse (dead end)
        possibleMoves.push({dx: -character.dx, dy: -character.dy});
    }
    return possibleMoves;
}

function updateGhosts() {
    if (frightenedTimer > 0) {
        frightenedTimer--;
        if (frightenedTimer === 0) {
            ghosts.forEach(g => { if(g.state === 'frightened') g.state = 'chase'; });
        }
    }

    ghosts.forEach(ghost => {
        ghost.speed = ghost.state === 'eaten' ? eatenSpeed : (ghost.state === 'frightened' ? frightenedSpeed : ghostSpeed);

        if (Number.isInteger(ghost.x) && Number.isInteger(ghost.y)) {
            if (ghost.state === 'eaten') {
                if (ghost.x === ghostHouse.x && ghost.y === ghostHouse.y) {
                    ghost.state = 'chase';
                } else {
                    // Pathfind back to house
                    const move = getValidMoves(ghost)[0]; // Just take the first valid move towards house for now
                    let bestMove = move;
                    let minDistance = Infinity;

                    getValidMoves(ghost).forEach(m => {
                        const newDist = Math.hypot((ghost.x + m.dx) - ghostHouse.x, (ghost.y + m.dy) - ghostHouse.y);
                        if(newDist < minDistance){
                            minDistance = newDist;
                            bestMove = m;
                        }
                    });
                    ghost.dx = bestMove.dx;
                    ghost.dy = bestMove.dy;
                }
            } else { // Chase or Frightened
                const validMoves = getValidMoves(ghost);
                if (validMoves.length > 0) {
                    const move = validMoves[Math.floor(Math.random() * validMoves.length)];
                    ghost.dx = move.dx;
                    ghost.dy = move.dy;
                }
            }
        }

        // Final check to prevent moving into a wall, which causes disappearance
        const nextX = parseFloat((ghost.x + ghost.dx * ghost.speed).toFixed(4));
        const nextY = parseFloat((ghost.y + ghost.dy * ghost.speed).toFixed(4));
        
        // Need to check the corners of the ghost's hitbox
        const collisionMargin = 0.5;
        const nextGridX = Math.floor(nextX + collisionMargin * Math.sign(ghost.dx));
        const nextGridY = Math.floor(nextY + collisionMargin * Math.sign(ghost.dy));

        if (!isWall(nextGridX, nextGridY)) {
            ghost.x = nextX;
            ghost.y = nextY;
        }

        // Handle screen wrap (tunnels)
        if (ghost.x < -1) ghost.x = COLS;
        else if (ghost.x > COLS) ghost.x = -1;
    });
}

function checkCollisions() {
    ghosts.forEach(ghost => {
        if (ghost.state === 'eaten') return;
        const dist = Math.hypot(player.x - ghost.x, player.y - ghost.y);
        if (dist < 0.75) {
            if (ghost.state === 'frightened') {
                score += 200;
                ghost.state = 'eaten';
            } else { // Chase state
                lives--;
                if (lives > 0) {
                    resetPositions();
                } else {
                    gameOver();
                }
            }
        }
    });
}

function resetPositions() {
    player.x = player.initialX; player.y = player.initialY;
    player.dx = 0; player.dy = 0; player.nextDx = 0; player.nextDy = 0;
    ghosts.forEach(g => { 
        g.x = g.initialX; g.y = g.initialY; 
        g.state = 'chase'; 
    });
}

function gameOver() {
    alert("Game Over! Final Score: " + score);
    document.location.reload();
}

function gameWon() {
    alert("You Win! Final Score: " + score);
    document.location.reload();
}

// --- Game Loop ---
function gameLoop() {
    updatePlayer();
    updateGhosts();
    checkCollisions();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawMap();
    drawPlayer();
    drawGhosts();
    drawScoreAndLives();

    requestAnimationFrame(gameLoop);
}

// --- Input Handling ---
window.addEventListener('keydown', (e) => {
    e.preventDefault();
    switch (e.key) {
        case 'ArrowUp': player.nextDx = 0; player.nextDy = -1; break;
        case 'ArrowDown': player.nextDx = 0; player.nextDy = 1; break;
        case 'ArrowLeft': player.nextDx = -1; player.nextDy = 0; break;
        case 'ArrowRight': player.nextDx = 1; player.nextDy = 0; break;
    }
});

// Start the game
init();
gameLoop();
