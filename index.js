// Global Application State
let selectedNumbers = new Set();
let pendingGames = []; // Maximum 5 games per ticket
let activeTickets = [];  // Currently purchased tickets for the current draw
let drawHistory = [];    // Cumulative draw history
let isDrawing = false;
let isFastMode = false;

// Statistics
let totalSpent = 0;
let totalWon = 0;
let drawCount = 0;
let rankCounts = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    none: 0
};
let numberFrequency = Array(46).fill(0); // 1-indexed (1 to 45)

// Prize definitions (in Korean Won)
const PRIZES = {
    1: 2000000000, // 20억
    2: 50000000,   // 5000만
    3: 1500000,    // 150만
    4: 50000,      // 5만
    5: 5000,       // 5천
    none: 0
};

// DOM Elements
const numpadEl = document.getElementById('numpad');
const btnAutoSelectEl = document.getElementById('btn-auto-select');
const btnClearSelectionEl = document.getElementById('btn-clear-selection');
const btnAddGameEl = document.getElementById('btn-add-game');
const slotsContainerEl = document.getElementById('slots-container');
const slotCountEl = document.getElementById('slot-count');
const btnBuyAuto5El = document.getElementById('btn-buy-auto-5');
const btnPurchaseTicketEl = document.getElementById('btn-purchase-ticket');
const totalPriceEl = document.getElementById('total-price');

const btnFastModeEl = document.getElementById('btn-fast-mode');
const btnStartDrawEl = document.getElementById('btn-start-draw');
const btnResetDrawEl = document.getElementById('btn-reset-draw');
const winningBallsEl = document.getElementById('winning-balls');
const bonusBallEl = document.getElementById('bonus-ball');
const glassSphereEl = document.getElementById('glass-sphere');

const historyContainerEl = document.getElementById('history-container');
const drawCountBadgeEl = document.getElementById('draw-count-badge');

const statTotalSpentEl = document.getElementById('stat-total-spent');
const statTotalWonEl = document.getElementById('stat-total-won');
const statRoiEl = document.getElementById('stat-roi');
const btnResetStatsEl = document.getElementById('btn-reset-stats');

const countRank1El = document.getElementById('count-rank-1');
const countRank2El = document.getElementById('count-rank-2');
const countRank3El = document.getElementById('count-rank-3');
const countRank4El = document.getElementById('count-rank-4');
const countRank5El = document.getElementById('count-rank-5');
const countRankNoneEl = document.getElementById('count-rank-none');
const frequencyChartEl = document.getElementById('frequency-chart');

/* Initialize Application */
document.addEventListener('DOMContentLoaded', () => {
    initNumpad();
    initMachineBalls();
    setupEventListeners();
    updateUI();
});

/* 1. Number Selection & Numpad Logic */
function initNumpad() {
    numpadEl.innerHTML = '';
    for (let i = 1; i <= 45; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.classList.add('num-btn');
        btn.innerText = i;
        btn.dataset.num = i;
        
        btn.addEventListener('click', () => toggleNumber(i));
        numpadEl.appendChild(btn);
    }
}

function getBallColorClass(num) {
    if (num <= 10) return 'lotto-yellow';
    if (num <= 20) return 'lotto-blue';
    if (num <= 30) return 'lotto-red';
    if (num <= 40) return 'lotto-grey';
    return 'lotto-green';
}

function toggleNumber(num) {
    if (isDrawing) return;
    
    const btn = numpadEl.querySelector(`[data-num="${num}"]`);
    const colorClass = getBallColorClass(num);

    if (selectedNumbers.has(num)) {
        selectedNumbers.delete(num);
        btn.classList.remove('selected', colorClass);
        btn.style.color = '';
    } else {
        if (selectedNumbers.size >= 6) {
            alert('로또 번호는 최대 6개까지 선택할 수 있습니다.');
            return;
        }
        selectedNumbers.add(num);
        btn.classList.add('selected', colorClass);
        // Special color handle for yellow ball which is too light for white text
        if (colorClass === 'lotto-yellow') {
            btn.style.color = '#000';
        } else {
            btn.style.color = '#fff';
        }
    }
    updateAddGameButtonState();
}

function updateAddGameButtonState() {
    btnAddGameEl.disabled = selectedNumbers.size !== 6 || pendingGames.length >= 5;
}

function clearSelection() {
    selectedNumbers.clear();
    const buttons = numpadEl.querySelectorAll('.num-btn');
    buttons.forEach(btn => {
        btn.className = 'num-btn';
        btn.style.color = '';
    });
    updateAddGameButtonState();
}

function generateRandom6() {
    const nums = new Set();
    while (nums.size < 6) {
        nums.add(Math.floor(Math.random() * 45) + 1);
    }
    return Array.from(nums).sort((a, b) => a - b);
}

function autoSelect() {
    clearSelection();
    const randomNums = generateRandom6();
    randomNums.forEach(n => toggleNumber(n));
}

/* 2. Cart / Slot Management */
function addGameToSlots(numbers, type = 'manual') {
    if (pendingGames.length >= 5) {
        alert('한 티켓에 최대 5게임까지만 구매할 수 있습니다.');
        return;
    }
    
    pendingGames.push({
        numbers: [...numbers].sort((a, b) => a - b),
        type: type // 'manual' or 'auto'
    });
    
    clearSelection();
    renderSlots();
    updateUI();
}

function removeGameFromSlots(index) {
    pendingGames.splice(index, 1);
    renderSlots();
    updateUI();
}

function renderSlots() {
    slotsContainerEl.innerHTML = '';
    
    if (pendingGames.length === 0) {
        slotsContainerEl.innerHTML = `<div class="empty-slot-msg">번호를 선택하여 슬롯에 추가하거나 자동 번호로 구매하세요.</div>`;
        return;
    }
    
    pendingGames.forEach((game, index) => {
        const slotDiv = document.createElement('div');
        slotDiv.classList.add('slot-game');
        
        const infoDiv = document.createElement('div');
        infoDiv.classList.add('slot-game-info');
        
        const typeSpan = document.createElement('span');
        typeSpan.classList.add('slot-type', game.type);
        typeSpan.innerText = game.type === 'auto' ? '자동' : '수동';
        
        const ballsDiv = document.createElement('div');
        ballsDiv.classList.add('slot-balls');
        
        game.numbers.forEach(num => {
            const ball = document.createElement('span');
            ball.classList.add('mini-ball', getBallColorClass(num));
            ball.innerText = num;
            ballsDiv.appendChild(ball);
        });
        
        infoDiv.appendChild(typeSpan);
        infoDiv.appendChild(ballsDiv);
        
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.classList.add('btn-remove-slot');
        removeBtn.innerHTML = '<ion-icon name="close-circle-outline"></ion-icon>';
        removeBtn.addEventListener('click', () => removeGameFromSlots(index));
        
        slotDiv.appendChild(infoDiv);
        slotDiv.appendChild(removeBtn);
        slotsContainerEl.appendChild(slotDiv);
    });
}

function buyAuto5() {
    if (pendingGames.length > 0) {
        if (!confirm('이미 슬롯에 담긴 번호가 있습니다. 초기화하고 5게임 자동 번호로 채우시겠습니까?')) {
            return;
        }
        pendingGames = [];
    }
    
    for (let i = 0; i < 5; i++) {
        addGameToSlots(generateRandom6(), 'auto');
    }
}

function purchaseTicket() {
    if (pendingGames.length === 0) return;
    if (isDrawing) return;
    
    // Purchase process
    const ticketCost = pendingGames.length * 1000;
    totalSpent += ticketCost;
    
    const newTicket = {
        id: drawCount + 1,
        games: [...pendingGames],
        drawn: false,
        results: [] // Will hold match results after draw
    };
    
    activeTickets.push(newTicket);
    pendingGames = [];
    renderSlots();
    
    // Render purchased ticket in history (with question marks for matches)
    renderActiveTickets();
    
    // Enable draw button
    btnStartDrawEl.disabled = false;
    
    updateUI();
}

function renderActiveTickets() {
    // If it's a new draw cycle and active tickets are newly purchased, display them at the top of history
    const emptyMsg = historyContainerEl.querySelector('.empty-history-msg');
    if (emptyMsg) {
        historyContainerEl.innerHTML = '';
    }
    
    activeTickets.forEach(ticket => {
        // Check if ticket card already exists to avoid duplication
        let ticketCard = document.getElementById(`ticket-${ticket.id}`);
        if (!ticketCard) {
            ticketCard = document.createElement('div');
            ticketCard.id = `ticket-${ticket.id}`;
            ticketCard.classList.add('ticket-result-card');
            
            const header = document.createElement('div');
            header.classList.add('ticket-header-small');
            header.innerHTML = `
                <span class="draw-no">제 ${ticket.id}회차 대기중</span>
                <span>티켓 (${ticket.games.length}게임)</span>
            `;
            
            const rowsContainer = document.createElement('div');
            rowsContainer.classList.add('ticket-rows');
            
            ticket.games.forEach((game, gIdx) => {
                const row = document.createElement('div');
                row.classList.add('ticket-row-game');
                
                const typeBadge = game.type === 'auto' ? '<span class="slot-type auto">자동</span>' : '<span class="slot-type manual">수동</span>';
                
                let ballsHtml = '<div class="row-balls-display">';
                game.numbers.forEach(num => {
                    ballsHtml += `<span class="row-ball ${getBallColorClass(num)}">${num}</span>`;
                });
                ballsHtml += '</div>';
                
                row.innerHTML = `
                    <div class="slot-game-info">
                        ${typeBadge}
                        ${ballsHtml}
                    </div>
                    <span class="match-result-badge rank-none" id="result-${ticket.id}-${gIdx}">대기</span>
                `;
                rowsContainer.appendChild(row);
            });
            
            ticketCard.appendChild(header);
            ticketCard.appendChild(rowsContainer);
            
            // Insert at the top of history list
            historyContainerEl.insertBefore(ticketCard, historyContainerEl.firstChild);
        }
    });
}

/* 3. Drawing Machine Bouncing Animation */
let machineBallInterval;

function initMachineBalls() {
    const inner = glassSphereEl.querySelector('.sphere-inner');
    // Clear old simulated balls
    const existing = inner.querySelectorAll('.simulated-ball');
    existing.forEach(e => e.remove());
    
    // Generate 35 small colorful bouncing balls inside the lottery machine
    for (let i = 1; i <= 35; i++) {
        const ball = document.createElement('div');
        ball.classList.add('simulated-ball', getBallColorClass(i));
        
        // Random dimensions for 3D physics effect
        const size = 18 + Math.random() * 8;
        ball.style.width = `${size}px`;
        ball.style.height = `${size}px`;
        
        // Set random animation endpoints (bouncing paths)
        ball.style.setProperty('--mx1', `${-60 + Math.random() * 120}px`);
        ball.style.setProperty('--my1', `${-60 + Math.random() * 120}px`);
        ball.style.setProperty('--mx2', `${-60 + Math.random() * 120}px`);
        ball.style.setProperty('--my2', `${-60 + Math.random() * 120}px`);
        ball.style.setProperty('--mx3', `${-60 + Math.random() * 120}px`);
        ball.style.setProperty('--my3', `${-60 + Math.random() * 120}px`);
        
        // Random positions inside center
        ball.style.top = `${40 + Math.random() * 40}%`;
        ball.style.left = `${40 + Math.random() * 40}%`;
        
        // Random animation duration and delay
        ball.style.animationDuration = `${1.5 + Math.random() * 1.5}s`;
        ball.style.animationDelay = `${-Math.random() * 2}s`;
        
        inner.appendChild(ball);
    }
}

function startMachineVibration() {
    const balls = glassSphereEl.querySelectorAll('.simulated-ball');
    balls.forEach(ball => {
        // Speeds up and vibrates violently
        ball.style.animationDuration = `${0.3 + Math.random() * 0.4}s`;
        ball.style.animationName = 'mixBall';
    });
    
    // Machine sphere glowing pulses
    glassSphereEl.style.boxShadow = 'inset 0 20px 30px rgba(255,255,255,0.2), inset 0 -20px 30px rgba(0,0,0,0.6), 0 15px 35px rgba(0,0,0,0.5), 0 0 40px var(--primary-glow)';
}

function stopMachineVibration() {
    const balls = glassSphereEl.querySelectorAll('.simulated-ball');
    balls.forEach((ball, idx) => {
        ball.style.animationDuration = `${1.5 + Math.random() * 1.5}s`;
        // Restore initial coordinates
        ball.style.setProperty('--mx1', `${-60 + Math.random() * 120}px`);
        ball.style.setProperty('--my1', `${-60 + Math.random() * 120}px`);
    });
    glassSphereEl.style.boxShadow = '';
}

/* 4. Drawing Process & Simulation */
async function startDrawing() {
    if (isDrawing || activeTickets.length === 0) return;
    
    isDrawing = true;
    btnStartDrawEl.disabled = true;
    btnResetDrawEl.disabled = true;
    btnPurchaseTicketEl.disabled = true;
    btnBuyAuto5El.disabled = true;
    numpadEl.querySelectorAll('.num-btn').forEach(btn => btn.disabled = true);
    
    // Prepare drawn ball layout
    winningBallsEl.innerHTML = '';
    bonusBallEl.innerHTML = '';
    
    for (let i = 0; i < 6; i++) {
        winningBallsEl.innerHTML += `<div class="ball-placeholder">?</div>`;
    }
    bonusBallEl.innerHTML = `<div class="ball-placeholder bonus">?</div>`;
    
    // Draw winning sequence
    const drawNumbers = [];
    const pool = Array.from({length: 45}, (_, i) => i + 1);
    
    // 6 Main Numbers
    for (let i = 0; i < 6; i++) {
        const randIdx = Math.floor(Math.random() * pool.length);
        drawNumbers.push(pool.splice(randIdx, 1)[0]);
    }
    drawNumbers.sort((a, b) => a - b);
    
    // 1 Bonus Number
    const bonusIdx = Math.floor(Math.random() * pool.length);
    const bonusNumber = pool[bonusIdx];
    
    // Vibrate machine
    startMachineVibration();
    
    const drawSpeed = isFastMode ? 100 : 1200; // Fast mode is 0.1s, normal is 1.2s per ball
    
    // Sequential reveal
    for (let i = 0; i < 6; i++) {
        if (!isFastMode) await delay(drawSpeed);
        revealMainBall(i, drawNumbers[i]);
    }
    
    if (!isFastMode) await delay(drawSpeed);
    revealBonusBall(bonusNumber);
    
    if (!isFastMode) await delay(500);
    stopMachineVibration();
    
    // Tally Results
    drawCount++;
    evaluateWinners(drawNumbers, bonusNumber);
    
    // Save to draw logs
    drawHistory.push({
        id: drawCount,
        numbers: drawNumbers,
        bonus: bonusNumber
    });
    
    // Enable state changes
    isDrawing = false;
    btnResetDrawEl.disabled = false;
    updateUI();
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function revealMainBall(index, number) {
    const placeholders = winningBallsEl.querySelectorAll('.ball-placeholder');
    if (placeholders[index]) {
        const ball = document.createElement('div');
        ball.classList.add('lotto-ball', getBallColorClass(number));
        ball.innerText = number;
        placeholders[index].replaceWith(ball);
    }
    // Update frequency statistics array immediately
    numberFrequency[number]++;
}

function revealBonusBall(number) {
    const placeholder = bonusBallEl.querySelector('.ball-placeholder.bonus');
    if (placeholder) {
        const ball = document.createElement('div');
        ball.classList.add('lotto-ball', getBallColorClass(number));
        ball.innerText = number;
        placeholder.replaceWith(ball);
    }
    // Update frequency statistics array
    numberFrequency[number]++;
}

/* 5. Winner Evaluations & Stats calculations */
function evaluateWinners(winningNumbers, bonusNumber) {
    const winSet = new Set(winningNumbers);
    
    activeTickets.forEach(ticket => {
        // Change header status in history
        const ticketCard = document.getElementById(`ticket-${ticket.id}`);
        if (ticketCard) {
            const headerDrawNo = ticketCard.querySelector('.draw-no');
            if (headerDrawNo) {
                headerDrawNo.innerText = `제 ${ticket.id}회차 당첨결과`;
                headerDrawNo.style.color = 'var(--success)';
            }
        }
        
        ticket.games.forEach((game, gIdx) => {
            let matches = 0;
            let matchedNums = [];
            let bonusMatched = false;
            
            game.numbers.forEach(num => {
                if (winSet.has(num)) {
                    matches++;
                    matchedNums.push(num);
                } else if (num === bonusNumber) {
                    bonusMatched = true;
                }
            });
            
            // Determine Prize tier
            let rank = 'none';
            if (matches === 6) rank = 1;
            else if (matches === 5 && bonusMatched) rank = 2;
            else if (matches === 5) rank = 3;
            else if (matches === 4) rank = 4;
            else if (matches === 3) rank = 5;
            
            // Record result
            ticket.results.push({ rank, matches, bonusMatched });
            
            // Increment statistics counter
            rankCounts[rank]++;
            totalWon += PRIZES[rank];
            
            // Visual highlights on ticket row in history
            const rowGameEl = ticketCard.querySelectorAll('.ticket-row-game')[gIdx];
            const ballEls = rowGameEl.querySelectorAll('.row-ball');
            
            game.numbers.forEach((num, nIdx) => {
                if (winSet.has(num)) {
                    ballEls[nIdx].classList.add('matched');
                } else if (num === bonusNumber) {
                    ballEls[nIdx].classList.add('bonus-matched');
                }
            });
            
            // Update badge text and style
            const badge = document.getElementById(`result-${ticket.id}-${gIdx}`);
            if (badge) {
                badge.className = `match-result-badge rank-${rank}`;
                badge.innerText = getRankLabel(rank);
            }
        });
        ticket.drawn = true;
    });
}

function getRankLabel(rank) {
    if (rank === 1) return '1등 당첨';
    if (rank === 2) return '2등 당첨';
    if (rank === 3) return '3등 당첨';
    if (rank === 4) return '4등';
    if (rank === 5) return '5등';
    return '낙첨';
}

function updateUI() {
    // Enable/Disable ticket buy button
    btnPurchaseTicketEl.disabled = pendingGames.length === 0 || isDrawing;
    totalPriceEl.innerText = (pendingGames.length * 1000).toLocaleString();
    
    // Numpad status updates
    slotCountEl.innerText = `${pendingGames.length}/5`;
    btnAddGameEl.disabled = selectedNumbers.size !== 6 || pendingGames.length >= 5;
    btnBuyAuto5El.disabled = pendingGames.length >= 5 || isDrawing;
    
    // Statistics panel updates
    statTotalSpentEl.innerText = `${totalSpent.toLocaleString()}원`;
    statTotalWonEl.innerText = `${totalWon.toLocaleString()}원`;
    
    // Yield rate ROI calculation
    if (totalSpent === 0) {
        statRoiEl.innerText = '0%';
        statRoiEl.className = 'stat-value';
    } else {
        const roi = (totalWon / totalSpent) * 100;
        statRoiEl.innerText = `${roi.toFixed(2)}%`;
        
        if (roi > 100) {
            statRoiEl.className = 'stat-value success-text';
        } else if (roi < 50 && roi > 0) {
            statRoiEl.className = 'stat-value';
            statRoiEl.style.color = '#FFA726'; // orange warnings
        } else {
            statRoiEl.className = 'stat-value';
            statRoiEl.style.color = '';
        }
    }
    
    // Rank Counters
    countRank1El.innerText = `${rankCounts[1].toLocaleString()}회`;
    countRank2El.innerText = `${rankCounts[2].toLocaleString()}회`;
    countRank3El.innerText = `${rankCounts[3].toLocaleString()}회`;
    countRank4El.innerText = `${rankCounts[4].toLocaleString()}회`;
    countRank5El.innerText = `${rankCounts[5].toLocaleString()}회`;
    countRankNoneEl.innerText = `${rankCounts['none'].toLocaleString()}회`;
    
    // Draw count
    drawCountBadgeEl.innerText = `추첨 ${drawCount}회`;
    
    // Draw buttons
    btnStartDrawEl.disabled = activeTickets.length === 0 || isDrawing || activeTickets.some(t => t.drawn);
    btnResetDrawEl.disabled = isDrawing || !activeTickets.some(t => t.drawn);
    
    // Re-enable numpad buttons when not drawing
    if (!isDrawing) {
        numpadEl.querySelectorAll('.num-btn').forEach(btn => btn.disabled = false);
    }
    
    // Update chart
    renderFrequencyChart();
}

function renderFrequencyChart() {
    frequencyChartEl.innerHTML = '';
    
    // Get all numbers with non-zero frequency
    const list = [];
    for (let i = 1; i <= 45; i++) {
        list.push({ num: i, count: numberFrequency[i] });
    }
    
    // Filter non-zero occurrences if draws occurred
    const activeFreqs = list.filter(item => item.count > 0);
    
    if (activeFreqs.length === 0) {
        frequencyChartEl.innerHTML = `<div class="empty-chart-msg">추첨을 시작하면 번호별 출현 빈도가 집계됩니다.</div>`;
        return;
    }
    
    // Sort descending by frequency, then ascending by number
    activeFreqs.sort((a, b) => b.count - a.count || a.num - b.num);
    
    // Take top 10
    const top10 = activeFreqs.slice(0, 10);
    const maxVal = Math.max(...top10.map(item => item.count));
    
    top10.forEach(item => {
        const percent = maxVal > 0 ? (item.count / maxVal) * 100 : 0;
        
        const row = document.createElement('div');
        row.classList.add('freq-row');
        
        const labelBall = document.createElement('span');
        labelBall.classList.add('freq-ball-label', getBallColorClass(item.num));
        labelBall.innerText = item.num;
        
        const barWrapper = document.createElement('div');
        barWrapper.classList.add('freq-bar-wrapper');
        
        const bar = document.createElement('div');
        bar.classList.add('freq-bar');
        bar.style.width = `0%`; // for slide animation
        
        const countSpan = document.createElement('span');
        countSpan.classList.add('freq-count');
        countSpan.innerText = `${item.count}회`;
        
        barWrapper.appendChild(bar);
        row.appendChild(labelBall);
        row.appendChild(barWrapper);
        row.appendChild(countSpan);
        
        frequencyChartEl.appendChild(row);
        
        // Trigger width transition in next animation frame
        requestAnimationFrame(() => {
            setTimeout(() => {
                bar.style.width = `${percent}%`;
            }, 50);
        });
    });
}

function resetDrawCycle() {
    if (isDrawing) return;
    
    // Clear drawn visual balls
    winningBallsEl.innerHTML = `
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
    `;
    bonusBallEl.innerHTML = `<div class="ball-placeholder bonus">?</div>`;
    
    // Remove active tickets from pool (they remain in HTML history)
    activeTickets = [];
    
    // Re-enable purchase panels
    btnPurchaseTicketEl.disabled = pendingGames.length === 0;
    btnBuyAuto5El.disabled = false;
    
    updateUI();
}

function resetAllStats() {
    if (isDrawing) return;
    if (!confirm('누적 시뮬레이션 통계와 이력을 모두 지우시겠습니까?')) {
        return;
    }
    
    selectedNumbers.clear();
    pendingGames = [];
    activeTickets = [];
    drawHistory = [];
    
    totalSpent = 0;
    totalWon = 0;
    drawCount = 0;
    
    rankCounts = {
        1: 0,
        2: 0,
        3: 0,
        4: 0,
        5: 0,
        none: 0
    };
    numberFrequency = Array(46).fill(0);
    
    clearSelection();
    renderSlots();
    initMachineBalls();
    
    // Reset draw ball placeholders
    winningBallsEl.innerHTML = `
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
        <div class="ball-placeholder">?</div>
    `;
    bonusBallEl.innerHTML = `<div class="ball-placeholder bonus">?</div>`;
    
    // Clear history cards
    historyContainerEl.innerHTML = `<div class="empty-history-msg">구매한 로또 티켓이 여기에 표시됩니다. 먼저 구매를 완료하세요.</div>`;
    
    updateUI();
}

/* Event Listeners setup */
function setupEventListeners() {
    btnAutoSelectEl.addEventListener('click', autoSelect);
    btnClearSelectionEl.addEventListener('click', clearSelection);
    
    btnAddGameEl.addEventListener('click', () => {
        if (selectedNumbers.size === 6) {
            addGameToSlots(selectedNumbers, 'manual');
        }
    });
    
    btnBuyAuto5El.addEventListener('click', buyAuto5);
    btnPurchaseTicketEl.addEventListener('click', purchaseTicket);
    
    // Toggle Fast Mode
    btnFastModeEl.addEventListener('click', () => {
        isFastMode = !isFastMode;
        btnFastModeEl.classList.toggle('active', isFastMode);
    });
    
    btnStartDrawEl.addEventListener('click', startDrawing);
    btnResetDrawEl.addEventListener('click', resetDrawCycle);
    btnResetStatsEl.addEventListener('click', resetAllStats);
}
