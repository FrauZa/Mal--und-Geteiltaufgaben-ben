console.log("Igel-Rechen-Abenteuer gestartet!");

const state = {
    view: 'START', // START, SELECTION, GAME, RESULT
    mode: 'MULT', // MULT, DIV, MIXED
    selectedRows: [],
    score: { correct: 0, total: 0 },
    timer: 180,
    currentQuestion: null,
    timerInterval: null,
    attempts: 1,
    hint: '',
    lastQuestionKey: null,
    solvedWithCheat: 0,
    solvedWithoutCheat: 0,
    usedCheatOnCurrent: false
};

const app = document.getElementById('app');

function init() {
    render();
}

function render() {
    app.innerHTML = '';

    switch (state.view) {
        case 'START':
            renderStart();
            break;
        case 'SELECTION':
            renderSelection();
            break;
        case 'GAME':
            renderGame();
            break;
        case 'RESULT':
            renderResult();
            break;
    }
}

function renderStart() {
    const container = document.createElement('div');
    container.className = 'screen start-screen';

    container.innerHTML = `
        <h1>Mal- und Geteilt Trainer</h1>
        <div class="hedgehog-hero">
            <!-- Igel entfernt -->
        </div>
        <div class="menu-buttons">
            <button onclick="selectMode('MULT')" style="background: #A5D6A7; font-size: 20px; padding: 20px; border-radius: 15px; margin: 10px; width: 100%;">
                ✖️ 1×1 üben
            </button>
            <button onclick="selectMode('DIV')" style="background: #90CAF9; font-size: 20px; padding: 20px; border-radius: 15px; margin: 10px; width: 100%;">
                ➗ 1÷1 üben
            </button>
            <button onclick="selectMode('MIXED')" style="background: #FFF59D; font-size: 20px; padding: 20px; border-radius: 15px; margin: 10px; width: 100%;">
                🎯 Gemischt üben
            </button>
        </div>
    `;

    app.appendChild(container);
}

function selectMode(mode) {
    state.mode = mode;
    state.view = 'SELECTION';
    // Default selection: empty to allow specific choice
    state.selectedRows = [];
    render();
}

function renderSelection() {
    const container = document.createElement('div');
    container.className = 'screen selection-screen';

    // Rows grid
    let rowsHtml = '<div class="rows-grid" style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px;">';
    for (let i = 1; i <= 10; i++) {
        const isSelected = state.selectedRows.includes(i);
        rowsHtml += `
            <button 
                onclick="toggleRow(${i})" 
                style="
                    background: ${isSelected ? '#FFCC80' : '#ECEFF1'}; 
                    font-size: 24px; 
                    padding: 10px; 
                    border-radius: 50%; 
                    width: 50px; 
                    height: 50px;
                    border: 2px solid ${isSelected ? '#F57C00' : 'transparent'};
                "
            >
                ${i}
            </button>
        `;
    }
    rowsHtml += '</div>';

    const hasSelection = state.selectedRows.length > 0;

    container.innerHTML = `
        <h2>Welche Reihen?</h2>
        
        <div style="margin-bottom: 20px; display: flex; gap: 10px; justify-content: center;">
             <button onclick="selectAllRows()" style="background: #E0E0E0; font-size: 16px; padding: 8px 15px; border-radius: 10px;">Alle Reihen</button>
             <button onclick="clearAllRows()" style="background: #E0E0E0; font-size: 16px; padding: 8px 15px; border-radius: 10px;">Keine</button>
             <button onclick="toggleTable()" style="background: #E1BEE7; font-size: 16px; padding: 8px 15px; border-radius: 10px;">📋 Spickzettel</button>
        </div>

        ${rowsHtml}
        
        <div style="margin-top: 20px; color: #555; height: 1.2em;">
            ${hasSelection ? `Reihen: ${state.selectedRows.sort((a, b) => a - b).join(', ')}` : 'Bitte mindestens eine Reihe wählen!'}
        </div>

        <button 
            onclick="startGame()" 
            class="${hasSelection ? '' : 'disabled'}"
            ${hasSelection ? '' : 'disabled'}
            style="
                background: ${hasSelection ? '#4CAF50' : '#BDBDBD'}; 
                color: white; 
                font-size: 24px; 
                padding: 15px 40px; 
                border-radius: 30px; 
                margin-top: auto;
                cursor: ${hasSelection ? 'pointer' : 'not-allowed'};
            "
        >
            🚀 Los geht's!
        </button>
    `;
    app.appendChild(container);
}

function toggleRow(num) {
    if (state.selectedRows.includes(num)) {
        state.selectedRows = state.selectedRows.filter(n => n !== num);
    } else {
        state.selectedRows.push(num);
    }
    render();
}

function selectAllRows() {
    state.selectedRows = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    render();
}

function clearAllRows() {
    state.selectedRows = [];
    render();
}


// function toggleTable() content removed and moved below nextQuestion


function startGame() {
    state.view = 'GAME';
    state.score = { correct: 0, total: 0 };
    state.solvedWithCheat = 0;
    state.solvedWithoutCheat = 0;
    state.timer = 180;
    startTimer();
    nextQuestion();
    render();
}

function renderGame() {
    const container = document.createElement('div');
    container.className = 'screen game-screen';

    // Format timer
    const mins = Math.floor(state.timer / 60);
    const secs = state.timer % 60;
    const timeString = `${mins}:${secs.toString().padStart(2, '0')}`;

    container.innerHTML = `
        <div class="game-header">
            <div class="header-placeholder"></div>
            <div id="timer-display" class="timer ${state.timer < 30 ? 'pulse' : ''}">⏰ ${timeString}</div>
        </div>

        <div class="question-container">
            <div class="question-text">
                ${state.currentQuestion ? state.currentQuestion.display : 'Bereit?'}
            </div>
            <div class="input-container" id="input-box" style="border-radius: 15px; padding: 10px;">
                <input type="number" id="answer-input" autocomplete="off" autofocus>
                <button onclick="checkAnswer()">↵</button>
            </div>
            <div class="hint-text" id="hint-display">${state.hint}</div>
        </div>

        <div class="num-pad">
            <button onclick="addDigit(1)">1</button>
            <button onclick="addDigit(2)">2</button>
            <button onclick="addDigit(3)">3</button>
            <button onclick="addDigit(4)">4</button>
            <button onclick="addDigit(5)">5</button>
            <button onclick="addDigit(6)">6</button>
            <button onclick="addDigit(7)">7</button>
            <button onclick="addDigit(8)">8</button>
            <button onclick="addDigit(9)">9</button>
            <button class="action-btn" onclick="deleteDigit()">⌫</button>
            <button onclick="addDigit(0)">0</button>
            <button class="enter-btn" onclick="checkAnswer()">↵</button>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; margin-top: auto;">
            <div class="score-display">richtig: ${state.score.correct}/${state.score.total}</div>
            <button onclick="toggleTable()" style="background: #E1BEE7; padding: 10px 15px; border-radius: 12px; font-size: 16px;">📋 Spickzettel</button>
        </div>
    `;
    app.appendChild(container);

    // Auto-focus input
    setTimeout(() => {
        const input = document.getElementById('answer-input');
        if (input) {
            input.focus();
            input.addEventListener('keypress', function (e) {
                if (e.key === 'Enter') {
                    checkAnswer();
                }
            });
        }
    }, 50);
}

function renderResult() {
    const container = document.createElement('div');
    container.className = 'screen result-screen';

    const correct = state.score.correct;
    const total = state.score.total;
    const percentage = total > 0 ? (correct / total) * 100 : 0;

    let stars = 0;
    let message = "Bleib dran!";

    // Logic based on percentage for stars, but specific messages as requested
    if (percentage >= 95) {
        stars = 5;
        message = "Unglaublich! Du bist ein Mathe-Profi! 🏆";
    } else if (percentage >= 80) {
        stars = 4;
        message = "Super! Das hast du spitze gemacht! ✨";
    } else if (percentage >= 60) {
        stars = 3;
        message = "Prima! Eine tolle Leistung! ⭐";
    } else if (percentage >= 40) {
        stars = 2;
        message = "Das war schon gut! Übe fleißig weiter! 💪";
    } else {
        stars = 1;
        message = "Übe fleißig weiter, du schaffst das! 🦔";
    }

    const starsDisplay = "⭐".repeat(stars) + "☆".repeat(5 - stars);

    container.innerHTML = `
        <h1>${message}</h1>
        <div class="result-card">
            <p>Du hast <strong>${correct}</strong> von <strong>${total}</strong> richtig gelöst!</p>
            <div style="margin-top: 15px; font-size: 20px; display: flex; flex-direction: column; gap: 5px;">
                <span>🧠 Ohne Spickzettel: <strong>${state.solvedWithoutCheat}</strong></span>
                <span>📋 Mit Spickzettel: <strong>${state.solvedWithCheat}</strong></span>
            </div>
            <div class="stars" style="font-size: 40px; margin: 20px 0;">${starsDisplay}</div>
        </div>
        <button onclick="restartGame()" style="background: #4CAF50; color: white; font-size: 24px; padding: 15px 40px; border-radius: 30px; margin-top: 20px;">
            🔄 Noch einmal
        </button>
    `;
    app.appendChild(container);
}

function restartGame() {
    state.view = 'START';
    render();
}

function startTimer() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(() => {
        state.timer--;
        if (state.timer <= 0) {
            endGame();
        } else {
            const timerDisplay = document.getElementById('timer-display');
            if (timerDisplay) {
                const mins = Math.floor(state.timer / 60);
                const secs = state.timer % 60;
                timerDisplay.textContent = `⏰ ${mins}:${secs.toString().padStart(2, '0')}`;
                if (state.timer < 30) timerDisplay.classList.add('pulse');
            }
        }
    }, 1000);
}

function endGame() {
    clearInterval(state.timerInterval);
    state.view = 'RESULT';
    render();
}

function nextQuestion() {
    state.attempts = 1;
    state.hint = '';

    let newQuestion, questionKey;
    const maxRetries = 10;
    let retries = 0;

    do {
        let type = state.mode;
        if (state.mode === 'MIXED') {
            type = Math.random() < 0.5 ? 'MULT' : 'DIV';
        }

        const row = state.selectedRows[Math.floor(Math.random() * state.selectedRows.length)];
        const other = Math.floor(Math.random() * 10) + 1; // 1-10

        if (type === 'MULT') {
            newQuestion = {
                display: `${row} × ${other} = ?`,
                answer: row * other,
                row: row,
                other: other,
                type: 'MULT'
            };
            questionKey = `MULT-${row}-${other}`;
        } else {
            const product = row * other;
            newQuestion = {
                display: `${product} ÷ ${row} = ?`,
                answer: other,
                row: row,
                product: product,
                type: 'DIV'
            };
            questionKey = `DIV-${product}-${row}`;
        }
        retries++;
    } while (questionKey === state.lastQuestionKey && retries < maxRetries);

    state.currentQuestion = newQuestion;
    state.lastQuestionKey = questionKey;
    state.usedCheatOnCurrent = false;
}

function toggleTable() {
    if (state.view === 'GAME') {
        state.usedCheatOnCurrent = true;
    }
    const modal = document.createElement('div');
    modal.id = 'cheat-sheet-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.5); display: flex; justify-content: center;
        align-items: center; z-index: 2000;
    `;

    let rowsHtml = '';
    state.selectedRows.sort((a, b) => a - b).forEach(row => {
        let cells = '';
        for (let i = 1; i <= 10; i++) {
            cells += `<div style="padding: 10px; border: 1px solid #ddd; font-size: 28px; font-weight: bold;">${row * i}</div>`;
        }
        rowsHtml += `
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                <div style="width: 60px; font-size: 32px; font-weight: bold; color: #d32f2f;">${row}er:</div>
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">${cells}</div>
            </div>
        `;
    });

    modal.innerHTML = `
        <div style="background: white; padding: 30px; border-radius: 20px; max-width: 90%; max-height: 90%; overflow-y: auto; text-align: left;">
            <h2 style="margin-top: 0;">Spickzettel 📋</h2>
            ${rowsHtml || '<p>Bitte wähle zuerst Reihen aus!</p>'}
            <button onclick="document.getElementById('cheat-sheet-modal').remove()" style="background: #4CAF50; color: white; padding: 10px 30px; border-radius: 15px; font-size: 20px; margin-top: 20px; width: 100%;">Schließen</button>
        </div>
    `;
    document.body.appendChild(modal);
}


function checkAnswer() {
    const input = document.getElementById('answer-input');
    const val = parseInt(input.value);
    const inputBox = document.getElementById('input-box');

    if (isNaN(val)) return;

    const isCorrect = val === state.currentQuestion.answer;

    if (isCorrect) {
        state.score.total++;
        state.score.correct++;

        if (state.usedCheatOnCurrent) {
            state.solvedWithCheat++;
        } else {
            state.solvedWithoutCheat++;
        }

        if (inputBox) inputBox.classList.add('flash-green');

        // Confetti check
        if (state.score.correct % 5 === 0) {
            triggerConfetti();
        }

        setTimeout(() => {
            nextQuestion();
            render();
        }, 500);

    } else {
        if (inputBox) inputBox.classList.add('flash-red');

        if (state.attempts === 1) {
            state.attempts = 2;
            state.hint = getHint(state.currentQuestion);

            setTimeout(() => {
                if (inputBox) inputBox.classList.remove('flash-red');
                const hintDisplay = document.getElementById('hint-display');
                if (hintDisplay) hintDisplay.textContent = state.hint;
                input.value = '';
                input.focus();
            }, 500);

        } else {
            // Second fail
            state.score.total++;
            setTimeout(() => {
                nextQuestion();
                render();
            }, 500);
        }
    }
}

function getHint(q) {
    if (q.type === 'MULT') {
        return `Tipp: Denk an die ${q.row}er Reihe!`;
    } else {
        return `Tipp: Wie oft passt die ${q.row} in die ${q.product}?`;
    }
}

function showFeedback(isCorrect) {
    // Legacy function, no longer used as logic is inside checkAnswer
}

function triggerConfetti() {
    // Placeholder for confetti
    console.log("Confetti!");
    const confetti = document.createElement('div');
    confetti.textContent = "🎉";
    confetti.style.position = "absolute";
    confetti.style.left = "50%";
    confetti.style.top = "50%";
    confetti.style.fontSize = "100px";
    confetti.style.transform = "translate(-50%, -50%)";
    confetti.style.zIndex = "1000";
    confetti.style.animation = "fadeUp 1s ease-out forwards";
    document.body.appendChild(confetti);
    setTimeout(() => confetti.remove(), 1000);
}

function addDigit(num) {
    const input = document.getElementById('answer-input');
    if (input) {
        input.value += num;
        input.focus();
    }
}

function deleteDigit() {
    const input = document.getElementById('answer-input');
    if (input && input.value.length > 0) {
        input.value = input.value.slice(0, -1);
        input.focus();
    }
}

// Global functions for inline onclick handlers
window.selectMode = selectMode;
window.toggleRow = toggleRow;
window.toggleTable = toggleTable;
window.startGame = startGame;
window.checkAnswer = checkAnswer;
window.restartGame = restartGame;
window.selectAllRows = selectAllRows;
window.clearAllRows = clearAllRows;
window.addDigit = addDigit;
window.deleteDigit = deleteDigit;


init();
