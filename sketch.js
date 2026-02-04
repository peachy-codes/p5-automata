let resolution = 5; 
let cols;
let rows;
let grid;
let isPaused = true;
let numSims = 3;
let activeLayer = 0;
let layerColors = [];
let animFrame = 0;
let history = [];
let maxHistory = 50;
let historyInterval = 1;


function setup() {
  createCanvas(600, 400, WEBGL);
  frameRate(60);

  colorMode(HSB, 360, 255, 255);
  layerColors = [];

  for (let i = 0; i < numSims; i++) {
    let hue = (i / numSims) * 360;
    let c = color(hue, 255, 255);
    layerColors.push({
      r: red(c),
      g: green(c),
      b: blue(c)
    });
  }
  colorMode(RGB, 255, 255, 255)


  cols = width / resolution;
  rows = height / resolution;

  grid = create3DArray(cols, rows, numSims);
  nextGrid = create3DArray(cols, rows, numSims);

  randomState();

  for (let i = 0; i< cols; i++) {
    for (let j = 0; j < rows; j++) {
      grid[i][j] = new Array(numSims).fill(0);
    }
  }
  
}

function randomState() {
    for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      for (let k = 0; k < numSims; k++) {
        grid[i][j][k] = floor(random(2));
      }
    }
  }
}


function clearGrid() {
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      for (let k = 0; k < numSims; k++) {
        grid[i][j][k] = 0;
      }
    }
  }
}

// ARRAYS

// Original 2d array
function make2DArray(cols, rows) {
  let arr = new Array(cols);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = new Array(rows);
  }
  return arr;
}

// Updated 3d Array
function create3DArray(cols, rows, depth) {
  let arr = new Array(cols);
  for (let i = 0; i < cols; i++) {
    arr[i] = new Array(rows);
    for (let j = 0; j < rows; j++) {
      arr[i][j] = new Array(depth).fill(0);
  }
}
return arr;
}

function computeNextGrid() {
  let next = make2DArray(cols, rows);

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      
      next[i][j] = new Array(numSims);
      for (let k = 0; k < numSims; k++) {

        let state = grid[i][j][k];

        let neighbors = countNeighbors(grid, i, j, k);


        // Game of Life Ruleset
        if (state == 0 && neighbors == 3) {
          next[i][j][k] = 1; 
        } else if (state == 1 && (neighbors < 2 || neighbors > 3)) {
          next[i][j][k] = 0;
        } else {
          next[i][j][k] = state;
        }
       }
     }
    }
  grid = next;
}


function countNeighbors(grid, x, y, layer) {
  let sum = 0;
  for (let i = -1; i < 2; i++) {
    for (let j = -1; j < 2; j++) {
      // Wrap around edges using modulo (%)
      let col = (x + i + cols) % cols;
      let row = (y + j + rows) % rows;
      sum += grid[col][row][layer];
    }
  }
  sum -= grid[x][y][layer]; // Subtract self from the count
  return sum;
}



function keyPressed() {
  let temp_key = key.toLowerCase();
  if (temp_key == 'p') {
    isPaused = !isPaused;
  }
  if (temp_key == 'r') {
    randomState();
    animFrame = 0;
  }
}


function draw() {
  background(0);

  let targetRotX = -PI / 6;
  let targetRotY = PI /4;
  let currentZoom = -400;

  let rX = 0;
  let rY = 0;
  let zDist = 0;

  if (!isPaused) {
    animFrame++;
  }

  if (animFrame > 100) {
    rX = map(animFrame, 100, 200, 0, targetRotX, true);
    rY = map(animFrame, 100, 200, 0, targetRotY, true);
  }

  if (animFrame > 200 && animFrame < 400) {
    let zoomSpeed = 1.0;
    zDist = (animFrame - 200) * -zoomSpeed
  }

  translate(-width / 2, -height / 3, currentZoom + zDist);
  rotateX(rX);
  rotateY(rY);

  strokeWeight(resolution - 1);

  for (let t = history.length - 1; t >= 0; t--) {
    let zOffset = -5 * (t +1);
    drawSlice(history[t], zOffset, t);
  }

  drawSlice(grid,0, false);

  if (!isPaused) {
    if (frameCount % historyInterval == 0) {
      history.unshift(snapshotGrid());

      if (history.length > maxHistory) {
        history.pop();
      }
    }
    computeNextGrid();
  }
  
}

function drawSlice(dataGrid, z, timeIndex) {

  let isHistoryLayer = (typeof timeIndex === 'number');

  if (isHistoryLayer) {
    let alpha = map(timeIndex, 0, maxHistory, 100, 0);
    stroke(200,alpha);
    beginShape(POINTS);
  }
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let activeCount = 0;
      let totalR = 0; 
      let totalG = 0; 
      let totalB = 0;

      for (let k = 0; k < numSims; k++) {
        if (dataGrid[i][j][k] == 1) {
          if(!isHistoryLayer) {
           totalR += layerColors[k].r;
           totalG += layerColors[k].g;
           totalB += layerColors[k].b;
          }
           activeCount++;
        }
      }

      if (activeCount > 0) {
                
        let x = i * resolution;
        let y = j * resolution;

        if (isHistoryLayer) {
          vertex(x, y, z);
        } 
        else {
          // --- CURRENT STYLE ---
          stroke(constrain(totalR, 0, 255), constrain(totalG, 0, 255), constrain(totalB, 0, 255));
          point(x, y, z); 
        }

        

      }
    }
  }
  if (isHistoryLayer) {
    endShape();
  }
}


function snapshotGrid() {
  let snap = new Array(cols);
  for (let i = 0; i < cols; i++) {
    snap[i] = new Array(rows);
    for (let j = 0; j < rows; j++) {
      snap[i][j] = [...grid[i][j]]
    }
  }
  return snap;
}