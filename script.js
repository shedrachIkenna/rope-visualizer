// Configuration
const CONFIG = {
    sentence: "Rotary embeddings are like gears in a clock",
    dimensions: 16,
    clockRadius: 22,
    transitionDuration: 400
};

// Parse tokens
const tokens = CONFIG.sentence.split(' ');
const numClocks = CONFIG.dimensions / 2;

// Calculate RoPE frequencies
const frequencies = d3.range(numClocks).map(i => {
    return Math.pow(10000, -2 * i / CONFIG.dimensions);
});

// State
let currentPosition = 0;
let previousAngles = {};

// Initialize previous angles
tokens.forEach((token, tokenIdx) => {
    frequencies.forEach((freq, freqIdx) => {
        previousAngles[`${tokenIdx}-${freqIdx}`] = 0;
    });
});

// Create dimension headers
const headersRow = d3.select('#headers-row');
headersRow.selectAll('.dim-header')
    .data(frequencies)
    .join('div')
    .attr('class', 'dim-header')
    .html((d, i) => `
        <span class="dim-label">Dim ${i * 2}-${i * 2 + 1}</span>
        <span class="dim-freq">θ=${d.toFixed(4)}</span>
        ${i === 0 ? '<span class="speed-label">⚡ FAST</span>' : ''}
        ${i === numClocks - 1 ? '<span class="speed-label">🐌 SLOW</span>' : ''}
    `);

// Create token rows
const tokenRows = d3.select('#token-rows');
const rows = tokenRows.selectAll('.token-row')
    .data(tokens)
    .join('div')
    .attr('class', 'token-row')
    .attr('data-index', (d, i) => i)
    .classed('active', (d, i) => i === 0)
    .on('click', function(event, d) {
        const idx = +this.dataset.index;
        d3.select('#position-slider').property('value', idx);
        updateVisualization(idx);
    });

// Add token info
rows.append('div')
    .attr('class', 'token-info')
    .html((d, i) => `
        <div class="token-index">Position ${i}</div>
        <div class="token-word">${d}</div>
    `);

// Add clocks container
const clocksContainers = rows.append('div')
    .attr('class', 'clocks-container');

// Add individual clock wrappers and SVGs
frequencies.forEach((freq, freqIdx) => {
    const wrappers = clocksContainers.append('div')
        .attr('class', 'clock-wrapper');
    
    const svgs = wrappers.append('svg')
        .attr('class', 'clock')
        .attr('viewBox', '-25 -25 50 50');
    
    // Clock face
    svgs.append('circle')
        .attr('class', 'clock-face')
        .attr('r', CONFIG.clockRadius);
    
    // Original hand (dashed)
    svgs.append('line')
        .attr('class', 'clock-hand-original')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', 0)
        .attr('y2', -CONFIG.clockRadius * 0.75);
    
    // Current hand
    svgs.append('line')
        .attr('class', 'clock-hand-current')
        .attr('data-token-idx', (d, tokenIdx) => tokenIdx)
        .attr('data-freq-idx', freqIdx)
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', 0)
        .attr('y2', -CONFIG.clockRadius * 0.75);
    
    // Center dot
    svgs.append('circle')
        .attr('class', 'clock-center')
        .attr('r', 3);
    
    // Add tooltips
    svgs.on('mouseenter', function(event, d) {
        const hand = this.querySelector('.clock-hand-current');
        const tokenIdx = +hand.dataset.tokenIdx;
        const angle = tokenIdx * freq;
        const degrees = ((angle * 180 / Math.PI) % 360).toFixed(1);
        const rotations = Math.floor(angle / (2 * Math.PI));
        
        d3.select('.tooltip')
            .html(`
                <div class="tooltip-row">
                    <span class="tooltip-label">Word:</span>
                    <span class="tooltip-value">${tokens[tokenIdx]}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Position:</span>
                    <span class="tooltip-value">${tokenIdx}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Dimension:</span>
                    <span class="tooltip-value">${freqIdx * 2}-${freqIdx * 2 + 1}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Frequency:</span>
                    <span class="tooltip-value">${freq.toFixed(4)}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Rotations:</span>
                    <span class="tooltip-value">${rotations}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Angle:</span>
                    <span class="tooltip-value">${degrees}°</span>
                </div>
            `)
            .style('left', (event.pageX + 15) + 'px')
            .style('top', (event.pageY + 15) + 'px')
            .classed('visible', true);
    })
    .on('mouseleave', function() {
        d3.select('.tooltip').classed('visible', false);
    });
});

// Update visualization
function updateVisualization(newPosition) {
    currentPosition = newPosition;
    
    // Update position display
    d3.select('#position-value').text(currentPosition);
    
    // Update row highlighting
    d3.selectAll('.token-row')
        .classed('active', function() {
            return +this.dataset.index === currentPosition;
        })
        .classed('past', function() {
            return +this.dataset.index < currentPosition;
        });
    
    // Update all clock hands
    d3.selectAll('.clock-hand-current').each(function() {
        const hand = d3.select(this);
        const tokenIdx = +this.dataset.tokenIdx;
        const freqIdx = +this.dataset.freqIdx;
        const freq = frequencies[freqIdx];
        const id = `${tokenIdx}-${freqIdx}`;
        
        let targetAngle;
        if (tokenIdx <= currentPosition) {
            targetAngle = tokenIdx * freq;
        } else {
            targetAngle = 0;
        }
        
        const prevAngle = previousAngles[id];
        const interpolator = d3.interpolateNumber(prevAngle, targetAngle);
        
        hand.transition()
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
                previousAngles[id] = targetAngle;
            });
    });
}

// Setup slider
const slider = d3.select('#position-slider');
slider.attr('max', tokens.length - 1);
slider.on('input', function() {
    updateVisualization(+this.value);
});

// Initialize
updateVisualization(0);