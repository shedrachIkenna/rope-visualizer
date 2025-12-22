// Configuration
const CONFIG = {
  sentence: "Rotary embeddings are like gears in a clock",
  dimensions: 16, // Total dimensions (d)
  clockRadius: 30,
  cellSize: 80,
  transitionDuration: 400,
  margin: { top: 60, right: 20, bottom: 20, left: 20 }
};

// Detect mobile device
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

// Adjust config for mobile
if (isMobile || window.innerWidth < 768) {
  CONFIG.clockRadius = 20;
  CONFIG.cellSize = 60;
  CONFIG.margin = { top: 50, right: 10, bottom: 10, left: 10 };
}

// Parse tokens
const tokens = CONFIG.sentence.split(' ');
const numClocks = CONFIG.dimensions / 2; // 8 clocks per row

// Calculate RoPE frequencies: θ_i = 10000^(-2i/d)
const frequencies = d3.range(numClocks).map(i => {
  return Math.pow(10000, -2 * i / CONFIG.dimensions);
});

// State management
let currentPosition = 0;
let previousAngles = {}; // Store cumulative angles for smooth transitions

// Initialize data structure
const clockData = [];
tokens.forEach((token, tokenIdx) => {
  frequencies.forEach((freq, freqIdx) => {
    clockData.push({
      id: `${tokenIdx}-${freqIdx}`,
      token,
      tokenIdx,
      freqIdx,
      frequency: freq
    });
  });
});

// Setup SVG
const svgWidth = numClocks * CONFIG.cellSize + CONFIG.margin.left + CONFIG.margin.right;
const svgHeight = tokens.length * CONFIG.cellSize + CONFIG.margin.top + CONFIG.margin.bottom;

const svg = d3.select('#matrix-svg')
  .attr('width', svgWidth)
  .attr('height', svgHeight);

const g = svg.append('g')
  .attr('transform', `translate(${CONFIG.margin.left}, ${CONFIG.margin.top})`);

// Add column labels
const columnLabels = g.append('g').attr('class', 'column-labels');

columnLabels.selectAll('.column-label')
  .data(frequencies)
  .join('text')
  .attr('class', 'column-label')
  .attr('x', (d, i) => i * CONFIG.cellSize + CONFIG.cellSize / 2)
  .attr('y', -35)
  .text((d, i) => `Dim ${i * 2}-${i * 2 + 1}`);

columnLabels.selectAll('.freq-label')
  .data(frequencies)
  .join('text')
  .attr('class', 'freq-label')
  .attr('x', (d, i) => i * CONFIG.cellSize + CONFIG.cellSize / 2)
  .attr('y', -20)
  .text(d => `θ=${d.toFixed(4)}`);

// Add speed indicators
columnLabels.selectAll('.speed-indicator')
  .data([0, numClocks - 1])
  .join('text')
  .attr('class', 'speed-indicator')
  .attr('x', d => d * CONFIG.cellSize + CONFIG.cellSize / 2)
  .attr('y', -5)
  .text((d, i) => i === 0 ? '⚡ FAST' : '🐌 SLOW');

// Create clock groups
const clocks = g.selectAll('.clock-cell')
  .data(clockData, d => d.id)
  .join('g')
  .attr('class', 'clock-cell')
  .attr('transform', d => {
    const x = d.freqIdx * CONFIG.cellSize + CONFIG.cellSize / 2;
    const y = d.tokenIdx * CONFIG.cellSize + CONFIG.cellSize / 2;
    return `translate(${x}, ${y})`;
  });

// Draw clock faces
clocks.append('circle')
  .attr('class', 'clock-face')
  .attr('r', CONFIG.clockRadius);

// Draw original hand (position 0) - dashed grey line
clocks.append('line')
  .attr('class', 'clock-hand-original')
  .attr('x1', 0)
  .attr('y1', 0)
  .attr('x2', 0)
  .attr('y2', -CONFIG.clockRadius * 0.8);

// Draw current hand - cyan line
clocks.append('line')
  .attr('class', 'clock-hand-current')
  .attr('x1', 0)
  .attr('y1', 0)
  .attr('x2', 0)
  .attr('y2', -CONFIG.clockRadius * 0.8);

// Draw center dot
clocks.append('circle')
  .attr('class', 'clock-center')
  .attr('r', 4);

// Initialize previous angles at 0
clockData.forEach(d => {
  previousAngles[d.id] = 0;
});

// Tooltip setup
const tooltip = d3.select('.tooltip');

// Enhanced tooltip for touch devices
if (isTouchDevice) {
  clocks.on('touchstart', function(event, d) {
    event.preventDefault();
    const angle = d.tokenIdx * d.frequency;
    const degrees = ((angle * 180 / Math.PI) % 360).toFixed(1);
    const rotations = Math.floor(angle / (2 * Math.PI));
    
    tooltip.html(`
      <div class="tooltip-row">
        <span class="tooltip-label">Word:</span>
        <span class="tooltip-value">${d.token}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Position:</span>
        <span class="tooltip-value">${d.tokenIdx}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Frequency:</span>
        <span class="tooltip-value">${d.frequency.toFixed(4)}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Rotations:</span>
        <span class="tooltip-value">${rotations}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Current Angle:</span>
        <span class="tooltip-value">${degrees}°</span>
      </div>
    `)
      .style('left', (event.touches[0].pageX + 15) + 'px')
      .style('top', (event.touches[0].pageY + 15) + 'px')
      .classed('visible', true);
    
    // Auto-hide tooltip after 3 seconds on touch
    setTimeout(() => {
      tooltip.classed('visible', false);
    }, 3000);
  });
} else {
  clocks.on('mouseenter', function(event, d) {
    const angle = d.tokenIdx * d.frequency;
    const degrees = ((angle * 180 / Math.PI) % 360).toFixed(1);
    const rotations = Math.floor(angle / (2 * Math.PI));
    
    tooltip.html(`
      <div class="tooltip-row">
        <span class="tooltip-label">Word:</span>
        <span class="tooltip-value">${d.token}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Position:</span>
        <span class="tooltip-value">${d.tokenIdx}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Frequency:</span>
        <span class="tooltip-value">${d.frequency.toFixed(4)}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Rotations:</span>
        <span class="tooltip-value">${rotations}</span>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-label">Current Angle:</span>
        <span class="tooltip-value">${degrees}°</span>
      </div>
    `)
      .style('left', (event.pageX + 15) + 'px')
      .style('top', (event.pageY + 15) + 'px')
      .classed('visible', true);
  })
  .on('mouseleave', function() {
    tooltip.classed('visible', false);
  });
}

// Update function
function updateVisualization(newPosition) {
  currentPosition = newPosition;
  
  // Update position display
  d3.select('.position-display').text(currentPosition);
  
  // Update token highlighting
  d3.selectAll('.token-item')
    .classed('active', function() {
      return +this.dataset.index === currentPosition;
    })
    .classed('past', function() {
      return +this.dataset.index < currentPosition;
    });
  
  // Update clock hands with smooth transitions
  // Each clock shows rotation based on its token position AND the current viewing position
  // Only tokens at or before currentPosition should show their full rotation
  clocks.each(function(d) {
    const clock = d3.select(this);
    
    // If this token is at or before the current position, show its rotation
    // Otherwise, keep it at 0
    let targetAngle;
    if (d.tokenIdx <= currentPosition) {
      targetAngle = d.tokenIdx * d.frequency; // Full rotation for this token's position
    } else {
      targetAngle = 0; // Future tokens stay at 0
    }
    
    const prevAngle = previousAngles[d.id];
    
    // Use d3.interpolateNumber for smooth unwinding through full rotations
    const interpolator = d3.interpolateNumber(prevAngle, targetAngle);
    
    clock.select('.clock-hand-current')
      .transition()
      .duration(CONFIG.transitionDuration)
      .ease(d3.easeCubicInOut)
      .attrTween('transform', function() {
        return function(t) {
          const angle = interpolator(t);
          const degrees = angle * 180 / Math.PI;
          return `rotate(${degrees})`;
        };
      })
      .on('end', function() {
        previousAngles[d.id] = targetAngle;
      });
  });
}

// Setup sidebar
const tokenList = d3.select('#token-list');
tokenList.selectAll('.token-item')
  .data(tokens)
  .join('div')
  .attr('class', 'token-item')
  .attr('data-index', (d, i) => i)
  .classed('active', (d, i) => i === 0)
  .html((d, i) => `
    <div class="token-index">Position ${i}</div>
    <div class="token-text">${d}</div>
  `)
  .on('click', function(event, d) {
    const idx = +this.dataset.index;
    d3.select('#position-slider').property('value', idx);
    updateVisualization(idx);
  });

// Setup slider
const slider = d3.select('#position-slider');
slider.attr('max', tokens.length - 1);

slider.on('input', function() {
  updateVisualization(+this.value);
});

// Initialize
updateVisualization(0);

// Handle window resize for responsive adjustments
let resizeTimer;
window.addEventListener('resize', function() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function() {
    // Adjust clock sizes on resize
    const newWidth = window.innerWidth;
    if (newWidth < 768 && CONFIG.cellSize !== 60) {
      location.reload(); // Simple reload for major layout changes
    } else if (newWidth >= 768 && CONFIG.cellSize !== 80) {
      location.reload();
    }
  }, 250);
});

// Prevent zoom on double-tap for iOS
let lastTouchEnd = 0;
document.addEventListener('touchend', function(event) {
  const now = Date.now();
  if (now - lastTouchEnd <= 300) {
    event.preventDefault();
  }
  lastTouchEnd = now;
}, false);

// Add swipe gesture for mobile to change position
if (isTouchDevice) {
  let touchStartX = 0;
  let touchEndX = 0;
  
  document.addEventListener('touchstart', function(event) {
    touchStartX = event.changedTouches[0].screenX;
  }, false);
  
  document.addEventListener('touchend', function(event) {
    touchEndX = event.changedTouches[0].screenX;
    handleSwipe();
  }, false);
  
  function handleSwipe() {
    const swipeThreshold = 50;
    const difference = touchStartX - touchEndX;
    
    if (Math.abs(difference) > swipeThreshold) {
      if (difference > 0 && currentPosition < tokens.length - 1) {
        // Swipe left - next position
        const newPos = currentPosition + 1;
        d3.select('#position-slider').property('value', newPos);
        updateVisualization(newPos);
      } else if (difference < 0 && currentPosition > 0) {
        // Swipe right - previous position
        const newPos = currentPosition - 1;
        d3.select('#position-slider').property('value', newPos);
        updateVisualization(newPos);
      }
    }
  }
}