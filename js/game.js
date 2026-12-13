/**
 * Game logic.
 * HTML5 canvas element with id="gameCanvas"
 * The ball and paddle/stick are controlled with keyboard only (left and right arrow)
 * The game starts/restarts when "space" is pressed
 */


/**
 * ----------------------------------------------------------------------
 * GAME CONSTANTS (the same every time the game runs)
 * ----------------------------------------------------------------------
 */

/** Canvas size in pixels (CAUTION: must match the width/height attributes in index.html) */
const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 500;

/** Number of brick rows and columns */
const BRICK_ROWS = 5;
const BRICK_COLS = 10;

/** Total brick count (5 x 10 = 50) */
const BRICK_COUNT = BRICK_ROWS * BRICK_COLS;

/** Size of one brick in pixels (width and height) */
const BRICK_WIDTH = 30;
const BRICK_HEIGHT = 10;

/** Distance of the brick block from the left/right edge and from the top edge */
const BRICK_OFFSET_SIDE = 15;
const BRICK_OFFSET_TOP = 60;

/** Horizontal gap between bricks (>= 30 px) */
const BRICK_GAP_X = 30;

/** Vertical gap between bricks (>= 15 px) */
const BRICK_GAP_Y = 15;

/** Brick colors; each row -> one color */
const BRICK_COLORS = [
    "rgb(153, 51, 0)",    // 1st row: brown
    "rgb(255, 0, 0)",     // 2nd row: red
    "rgb(255, 153, 204)", // 3rd row: pink
    "rgb(0, 255, 0)",     // 4th row: green
    "rgb(255, 255, 153)"  // 5th row: yellow
];

/** Stick (paddle) size in pixels (width + height) */
const PADDLE_WIDTH = 60;
const PADDLE_HEIGHT = 10;

/** Stick (paddle) movement speed in pixels per frame */
const PADDLE_SPEED = 5;

/** Distance of the paddle from the bottom edge of the canvas */
const PADDLE_OFFSET_BOTTOM = 15;

/** Side length of the square ball in pixels -> meaning: surface of a ball is BALL_SIZE * BALL_SIZE */
const BALL_SIZE = 10;

/** Starting ball speed per axis (pixels per frame). The ball starts at 45° top-left or top-right. */
const BALL_START_SPEED = 3;

/** Factor the ball speed is multiplied by when the ball hits a brick corner */
const BALL_SPEED_MULTIPLIER = 1.1;

/** Font family for all text */
const FONT_FAMILY = "Verdana";

/** localStorage key under which the best score is saved */
const HIGH_SCORE_KEY = "highScore";


/**
 * ----------------------------------------------------------------------
 * CANVAS AND DRAWING CONTEXT
 * ----------------------------------------------------------------------
 */

/** Reference to the canvas element from index.html */
const canvas = document.getElementById("gameCanvas");

/** 2D drawing context. Everything is drawn through it (even text). */
const ctx = canvas.getContext("2d");

/**
 * ----------------------------------------------------------------------
 * GAME STATE (variables that change while the game is running)
 * ----------------------------------------------------------------------
 */

/** 
 * Array of all brick objects
 * Each brick is an object: { x, y, width, height, color, alive }.  
 * Brick properties:
 *  - x, y -> bricks' coordinates
 *  - width, height -> bricks' width and height
 *  - color -> brick color
 *  - alive -> says whether the brick is still on screen (false = destroyed).
 * 
 * Filled by createBricks().
 * */
let bricks = [];

/**
 * Paddle object of type { x:number, y:number, width:number, height:number }  
 * Where:
 *  - x, y -> paddle's coordinates
 *  - width, height -> paddle's width and height
 * 
 * Filled by createPaddle().
 */
let paddle = null;

/** 
 * Ball object of type { x:number, y:number, size:number, speed_x:number, speed_y:number }
 * Where:
 *  - x, y -> ball coordinates
 *  - size -> ball size
 *  - speed_x, speed_y -> ball speed separated on 2 components: x_axis and y_axis
 * 
 * Filled by createBall().
 * */
let ball = null;

/** Current score: 1 destroyed brick = 1 point */
let score = 0;

/** Overall best score (loaded from localStorage) */
let highScore = 0;

/**
 * All possible game states (used like an enum).
 *  - START     -> start screen, waiting for SPACE
 *  - PLAYING   -> game is running
 *  - GAME_OVER -> ball left the bottom of the screen (you lost)
 *  - GAME_WON  -> all bricks destroyed (you won)
 * 
 * Object.freeze -> ensures that the states are immutable (READ-ONLY)
 */
const GameState = Object.freeze({
    START: "start",
    PLAYING: "playing",
    GAME_OVER: "gameOver",
    GAME_WON: "gameWon"
});

/** Current game state (one of the GameState values) */
let gameState = GameState.START;

/** True while the left arrow key is held down */
let leftPressed = false;

/** True while the right arrow key is held down */
let rightPressed = false;


/**
 * ----------------------------------------------------------------------
 * GAME OBJECT CREATION functions
 * ----------------------------------------------------------------------
 */

/**
 * Creates all bricks (BRICK_ROWS x BRICK_COLS = BRICK_COUNT) and places them in a grid.
 * Each brick is an object: { x, y, width, height, color, alive }.  
 * Brick properties:
 *  - x, y -> bricks' coordinates
 *  - width, height -> bricks' width and height
 *  - color -> brick color
 *  - alive -> says whether the brick is still on screen (false = destroyed).
 * @returns {Array} flat array of brick objects (row by row)
 */
function createBricks() {
    const result = [];
    for (let row = 0; row < BRICK_ROWS; row++) {
        for (let col = 0; col < BRICK_COLS; col++) {
            result.push({
                x: BRICK_OFFSET_SIDE + col * (BRICK_WIDTH + BRICK_GAP_X),  // each column moves right by brick width + gap
                y: BRICK_OFFSET_TOP + row * (BRICK_HEIGHT + BRICK_GAP_Y),  // each row moves down by brick height + gap
                width: BRICK_WIDTH,
                height: BRICK_HEIGHT,
                color: BRICK_COLORS[row],                                   // every row has its own color
                alive: true
            });
        }
    }
    return result;
}

/**
 * Creates the paddle/stick, horizontally centered near the bottom edge of the canvas.
 * @returns {{x:number, y:number, width:number, height:number}} paddle object
 */
function createPaddle() {
    return {
        x: (CANVAS_WIDTH - PADDLE_WIDTH) / 2,
        y: CANVAS_HEIGHT - PADDLE_OFFSET_BOTTOM - PADDLE_HEIGHT,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT
    };
}

/**
 * Creates the ball, placed at the horizontal center of the paddle and sitting right on top of it.  
 * speed_x/speed_y (movement per frame) in regard to x and y axis; 0 for now; later will be set at starting direction
 * @param {{x:number, y:number, width:number}} p paddle the ball starts on
 * @returns {{x:number, y:number, size:number, speed_x:number, speed_y:number}} ball object
 */
function createBall(p) {
    return {
        x: p.x + p.width / 2 - BALL_SIZE / 2,
        y: p.y - BALL_SIZE,
        size: BALL_SIZE,
        speed_x: 0,
        speed_y: 0
    };
}

/**
 * ----------------------------------------------------------------------
 * DRAWING FUNCTIONS
 * ----------------------------------------------------------------------
 */

/**
 * Clears the whole canvas.
 * Always must be run before the next frame is drawn.
 * Since canvas background color and border settings are set in style.css file, clearing is enough to get empty black canvas.
 */
function clearCanvas(){
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

/**
 * Draws the start screen.
 */
function drawStartScreen(){
    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;

    ctx.save();                 // remember the current context settings (restored at the end)

    ctx.fillStyle = "white";
    ctx.textAlign = "center";   // horizontally centered (in the aspect to "x" which is equivalent to "|" )

    ctx.font = `bold 36px ${FONT_FAMILY}`;
    ctx.textBaseline = "middle"; // vertically centered (in the aspect to "y" which is equivalent to "-" )
    ctx.fillText("BREAKOUT", centerX, centerY);

    ctx.font = `italic bold 18px ${FONT_FAMILY}`;
    ctx.textBaseline = "top";   // hanging from second coordinate/line: "f(y) = centerY + 36 / 2 + 10"
    ctx.fillText("Press SPACE to begin", centerX, centerY + 36 / 2 + 10);    // "BREAKOUT" is right at the middle -> we need to jump 36/2 px down; +10 px gap

    ctx.restore();
}

/**
 * Draws a filled rectangle with a shadow.
 * Since background is black, dark shadow would be invisible; transparent gray is used instead.
 * @param {number} x x coordinate of a rectangle (left edge)
 * @param {number} y y coordinate of a rectangle (top edge)
 * @param {number} width rectangle width
 * @param {number} height rectangle height
 * @param {string} color fill color
 */
function drawShadedRect(x, y, width, height, color) {
    ctx.save();

    ctx.shadowBlur = 4;
    ctx.shadowColor = "rgba(200, 200, 200, 0.6)";
    ctx.fillStyle = color;
    ctx.shadowOffsetX = 2;  // shadow is only visible from right side (without left)
    ctx.shadowOffsetY = 2;  // shadow is only visible from bottom side (without top)
    ctx.fillRect(x, y, width, height);
    
    ctx.restore();
}

/** Draws all alive bricks (destroyed bricks are skipped) */
function drawBricks() {
    for (const brick of bricks) {
        if (brick.alive) {
            drawShadedRect(brick.x, brick.y, brick.width, brick.height, brick.color);
        }
    }
}

/** Draws the paddle */
function drawPaddle() {
    drawShadedRect(paddle.x, paddle.y, paddle.width, paddle.height, "white");
}

/** Draws the ball */
function drawBall() {
    drawShadedRect(ball.x, ball.y, ball.size, ball.size, "white");
}

/**
 * Draws the score texts:
 *  - current score: 20 px from the left edge, 20 px from the top, align left
 *  - best score: 100 px from the right edge, 20 px from the top, align right
 */
function drawScore() {
    ctx.save();

    ctx.fillStyle = "white";
    ctx.font = `16px ${FONT_FAMILY}`;
    ctx.textBaseline = "top";

    ctx.textAlign = "left";
    ctx.fillText(`Score: ${score}`, 20, 20);

    ctx.textAlign = "right";
    ctx.fillText(`HighScore: ${highScore}`, CANVAS_WIDTH - 100, 20);
    
    ctx.restore();
}

/**
 * Draws one complete game frame: empty canvas, bricks, paddle, ball and score.
 */
function drawGameFrame() {
    clearCanvas();
    drawBricks();
    drawPaddle();
    drawBall();
    drawScore();
}

/**
 * ----------------------------------------------------------------------
 * GAME LOGIC functions
 * ----------------------------------------------------------------------
 */

/** Starts a new game: creates fresh bricks, paddle and ball, resets the score and launches the ball. */
function startGame() {
    // Creating fresh game objects
    bricks = createBricks();
    paddle = createPaddle();
    ball = createBall(paddle);
    score = 0;

    // Setting starting speed and direction -> direction is 45° top-left or top-right (randomly)
    ball.speed_x = Math.random() < 0.5 ? -BALL_START_SPEED : BALL_START_SPEED;
    ball.speed_y = -BALL_START_SPEED;   // negative y = upwards on canvas

    gameState = GameState.PLAYING;
}

/**
 * Moves the paddle left/right according to the pressed arrow keys.
 * CAUTION: keep paddle inside the canvas.
 */
function movePaddle() {
    if (leftPressed) {
        paddle.x -= PADDLE_SPEED;
    }
    if (rightPressed) {
        paddle.x += PADDLE_SPEED;
    }

    // Keeping paddle inside canvas -> x coord. must stay between 0 and (canvas width - paddle width)
    paddle.x = Math.max(0, Math.min(paddle.x, CANVAS_WIDTH - paddle.width));
}

/** Moves the ball by its current speed per axis (one animation step) */
function moveBall() {
    ball.x += ball.speed_x;
    ball.y += ball.speed_y;
}

/**
 * Updates the whole game state for one animation step.
 * (Collision detection is added later.)
 */
function update() {
    movePaddle();   // move the paddle according to the keyboard
    moveBall();     // move the ball along its direction
}

/**
 * Main game loop, called by the browser before every screen repaint.
 * While the game is running it updates and redraws the frame.
 * In other states the last drawn screen stays as it is (start / end screen).
 */
function gameLoop() {
    if (gameState === GameState.PLAYING) {
        update();           // calculate the new positions
        drawGameFrame();    // draw the new frame
    }
}

/**
 * ----------------------------------------------------------------------
 * KEYBOARD INPUT
 * ----------------------------------------------------------------------
 */

/**
 * Keydown handler:
 *  - SPACE starts/restarts a new game (only when the game is not already running)
 *  - left/right arrow sets the movement flag
 * @param {KeyboardEvent} event
 */
function handleKeyDown(event) {
    if (event.code === "Space") {
        event.preventDefault(); // stops default Space button action
        if (gameState !== GameState.PLAYING) {
            startGame();    // start a new game (also restarts after game over / game win)
        }
    } else if (event.code === "ArrowLeft") {
        event.preventDefault(); // stops default left arrow button action
        leftPressed = true;
    } else if (event.code === "ArrowRight") {
        event.preventDefault(); // stops default right arrow button action
        rightPressed = true;
    }
}

/**
 * Keyup handler: clears the movement flag when an arrow key is released.
 * @param {KeyboardEvent} event
 */
function handleKeyUp(event) {
    if (event.code === "ArrowLeft") {
        leftPressed = false;
    } else if (event.code === "ArrowRight") {
        rightPressed = false;
    }
}

/**
 * ----------------------------------------------------------------------
 * PROGRAM START
 * ----------------------------------------------------------------------
 */

// Registering keyboard listeners on the whole document (keys work without clicking the canvas)
document.addEventListener("keydown", handleKeyDown);
document.addEventListener("keyup", handleKeyUp);

// Clearing the canvas and showing the start screen when the page loads.
clearCanvas();
drawStartScreen();

// Starting the animation loop (it only draws frames once the status is PLAYING)
setInterval(gameLoop, 20);