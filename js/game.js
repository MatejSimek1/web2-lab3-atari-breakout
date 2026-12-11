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

/** Starting ball speed (pixels per frame along the direction of movement) -> at start: diagonally (45° top-left or top-right) */
const BALL_START_SPEED = 4;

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

    ctx.fillStyle = "white";
    ctx.textAlign = "center";   // horizontally centered (in the aspect to "x" which is equivalent to "|" )

    ctx.font = `bold 36px ${FONT_FAMILY}`;
    ctx.textBaseLine = "middle"; // vertically centered (in the aspect to "y" which is equivalent to "-" )
    ctx.fillText("BREAKOUT", centerX, centerY);

    ctx.font = `italic bold 18px ${FONT_FAMILY}`;
    ctx.textBaseLine = "top";   // hanging from second coordinate/line: "f(y) = centerY + 36 / 2 + 10"
    ctx.fillText("Press SPACE to begin", centerX, centerY + 36 / 2 + 10)    // "BREAKOUT" is right at the middle -> we need to jump 36/2 px down; +10 -> distance between two texts
}

/**
 * ----------------------------------------------------------------------
 * PROGRAM START
 * ----------------------------------------------------------------------
 */

// Clear the canvas and show the start screen when page loads.
clearCanvas();
drawStartScreen();