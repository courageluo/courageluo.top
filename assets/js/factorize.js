(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const polyDisplay = byId('poly');
    const scoreDisplay = byId('scoreDisplay');
    const scoreElement = byId('score');
    const bestScoreElement = byId('bestScore');
    const streakElement = byId('streak');
    const timerDisplay = byId('timerDisplay');
    const inputs = {
        a: byId('coeff1'),
        b: byId('factor1'),
        c: byId('coeff2'),
        d: byId('factor2')
    };
    const feedback = byId('feedback');
    const feedbackContainer = byId('feedbackContainer');
    const gameOverBox = byId('gameOverBox');
    const endGameDisplay = byId('endGameDisplay');
    const settingsBox = byId('settingsBox');
    const settingsError = byId('settingsError');
    const minCoeffInput = byId('minCoeffInput');
    const maxCoeffInput = byId('maxCoeffInput');
    const minConstInput = byId('minConstInput');
    const maxConstInput = byId('maxConstInput');
    const settingsIcon = byId('settingsIcon');
    const playAgainButton = byId('playAgainButton');
    const singleModeButton = document.querySelector('.left-side');
    const endlessModeButton = document.querySelector('.right-side');

    if (!polyDisplay || !inputs.a) return;

    const DEFAULTS = {
        minCoeff: 1,
        maxCoeff: 10,
        minConst: 1,
        maxConst: 10
    };
    const STORAGE_KEYS = {
        settings: 'factorizeSettings',
        bestScore: 'factorizeBestScore',
        bestStreak: 'factorizeBestStreak'
    };

    let settings = { ...DEFAULTS };
    let gameMode = 'single';
    let selectedMode = 'single';
    let score = 0;
    let bestScore = 0;
    let streak = 0;
    let bestStreak = 0;
    let isGameOver = false;
    let isAbandoning = false;
    let abandonTimer = null;
    let settingsOpen = false;
    let settingsTimer = null;
    let gameOverTimer = null;
    let timerId = null;
    let sessionStartTime = 0;
    let elapsedSeconds = 0;
    let lastFocusedBeforeSettings = null;

    let coeff1 = 1;
    let coeff2 = 1;
    let const1 = 1;
    let const2 = 1;
    let targetA = 1;
    let targetB = 2;
    let targetC = 1;

    function notify(message, options) {
        if (typeof showToast === 'function') {
            showToast(message, options || {});
        } else {
            console.log(message);
        }
    }

    function parseInteger(value) {
        const text = String(value).trim();
        if (text === '') return null;
        const number = Number(text);
        return Number.isSafeInteger(number) ? number : null;
    }

    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            return fallback;
        }
    }

    function saveJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.warn('本地存储写入失败:', error);
        }
    }

    function loadRecords() {
        const savedBestScore = Number(localStorage.getItem(STORAGE_KEYS.bestScore));
        bestScore = Number.isFinite(savedBestScore) && savedBestScore > 0 ? Math.floor(savedBestScore) : 0;
        const savedBestStreak = Number(localStorage.getItem(STORAGE_KEYS.bestStreak));
        bestStreak = Number.isFinite(savedBestStreak) && savedBestStreak > 0 ? Math.floor(savedBestStreak) : 0;
    }

    function loadSettings() {
        const saved = readJSON(STORAGE_KEYS.settings, null);
        if (!saved || typeof saved !== 'object') return;
        const coeffRange = validateRange(saved.minCoeff, saved.maxCoeff, '系数');
        const constRange = validateRange(saved.minConst, saved.maxConst, '常数');
        if (coeffRange.error || constRange.error) return;
        settings = {
            minCoeff: coeffRange.min,
            maxCoeff: coeffRange.max,
            minConst: constRange.min,
            maxConst: constRange.max
        };
        if (saved.mode === 'single' || saved.mode === 'endless') {
            gameMode = saved.mode;
            selectedMode = saved.mode;
        }
    }

    function saveSettings() {
        saveJSON(STORAGE_KEYS.settings, { ...settings, mode: gameMode });
    }

    function randomInt(a, b) {
        return Math.floor(a + (b - a + 1) * Math.random());
    }

    function formatPolynomial(a, b, c) {
        const parts = [a === 1 ? 'x²' : `${a}x²`];
        if (b !== 0) {
            const sign = b > 0 ? '+' : '-';
            const absB = Math.abs(b);
            parts.push(`${sign}${absB === 1 ? '' : absB}x`);
        }
        if (c !== 0) {
            parts.push(`${c > 0 ? '+' : '-'}${Math.abs(c)}`);
        }
        return parts.join('');
    }

    function formatFactor(a, b) {
        const coef = a === 1 ? 'x' : `${a}x`;
        return b >= 0 ? `(${coef}+${b})` : `(${coef}-${Math.abs(b)})`;
    }

    function formatAnswer(a, b, c, d) {
        return `${formatFactor(a, b)}${formatFactor(c, d)}`;
    }

    function clearInput() {
        Object.values(inputs).forEach(input => {
            input.value = '';
        });
    }

    function showFeedback(message) {
        feedback.textContent = message;
        feedbackContainer.style.display = 'block';
    }

    function hideFeedback() {
        feedback.textContent = '';
        feedbackContainer.style.display = 'none';
    }

    function getFocusable(container) {
        return Array.from(container.querySelectorAll('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'))
            .filter(el => !el.disabled && el.getClientRects().length > 0);
    }

    function trapFocus(event, container) {
        if (event.key !== 'Tab') return;
        const items = getFocusable(container);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function showGameOverBox() {
        clearTimeout(gameOverTimer);
        gameOverBox.style.display = 'block';
        requestAnimationFrame(() => {
            gameOverBox.style.opacity = '1';
            if (playAgainButton) playAgainButton.focus();
        });
    }

    function hideGameOverBox() {
        clearTimeout(gameOverTimer);
        gameOverBox.style.opacity = '0';
        gameOverTimer = setTimeout(() => {
            gameOverBox.style.display = 'none';
        }, 300);
    }

    function updateTimerDisplay() {
        if (timerDisplay) {
            timerDisplay.textContent = `用时：${elapsedSeconds} 秒`;
        }
    }

    function startTimer() {
        clearInterval(timerId);
        sessionStartTime = Date.now();
        elapsedSeconds = 0;
        updateTimerDisplay();
        timerId = setInterval(() => {
            elapsedSeconds = Math.max(0, Math.floor((Date.now() - sessionStartTime) / 1000));
            updateTimerDisplay();
        }, 1000);
    }

    function stopTimer() {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
        elapsedSeconds = Math.max(0, Math.floor((Date.now() - sessionStartTime) / 1000));
        updateTimerDisplay();
    }

    function updateScoreDisplay() {
        scoreDisplay.style.display = gameMode === 'endless' ? 'block' : 'none';
        scoreElement.textContent = String(score);
        bestScoreElement.textContent = String(bestScore);
        streakElement.textContent = String(streak);
    }

    function updateModeButtons() {
        singleModeButton.classList.toggle('active', selectedMode === 'single');
        endlessModeButton.classList.toggle('active', selectedMode === 'endless');
    }

    function generateQuestion() {
        coeff1 = randomInt(settings.minCoeff, settings.maxCoeff);
        coeff2 = randomInt(settings.minCoeff, settings.maxCoeff);
        const1 = randomInt(settings.minConst, settings.maxConst);
        const2 = randomInt(settings.minConst, settings.maxConst);

        targetA = coeff1 * coeff2;
        targetB = coeff1 * const2 + coeff2 * const1;
        targetC = const1 * const2;

        polyDisplay.textContent = formatPolynomial(targetA, targetB, targetC);
    }

    function restartSession(focusInput = true) {
        clearTimeout(abandonTimer);
        abandonTimer = null;
        isAbandoning = false;
        isGameOver = false;
        score = 0;
        streak = 0;
        clearInput();
        hideFeedback();
        hideGameOverBox();
        updateScoreDisplay();
        generateQuestion();
        startTimer();
        if (focusInput) inputs.a.focus();
    }

    function checkGuess() {
        if (isGameOver || isAbandoning) return;

        const a = parseInteger(inputs.a.value);
        const b = parseInteger(inputs.b.value);
        const c = parseInteger(inputs.c.value);
        const d = parseInteger(inputs.d.value);

        if (a === null || b === null || c === null || d === null) {
            showFeedback('请在四个输入框中填写整数。');
            return;
        }

        // 直接比较展开后的二次三项式，接受交换顺序及其他等价分解
        const isCorrect = a * c === targetA && (a * d + b * c) === targetB && b * d === targetC;

        if (!isCorrect) {
            if (gameMode === 'endless') {
                streak = 0;
                updateScoreDisplay();
            }
            showFeedback('答案错误，请重新尝试。');
            return;
        }

        if (gameMode === 'endless') {
            score += 1;
            streak += 1;
            let newBestScore = false;
            let newBestStreak = false;
            if (score > bestScore) {
                bestScore = score;
                newBestScore = true;
                try {
                    localStorage.setItem(STORAGE_KEYS.bestScore, String(bestScore));
                } catch (error) {
                    console.warn('本地存储写入失败:', error);
                }
            }
            if (streak > bestStreak) {
                bestStreak = streak;
                newBestStreak = true;
                try {
                    localStorage.setItem(STORAGE_KEYS.bestStreak, String(bestStreak));
                } catch (error) {
                    console.warn('本地存储写入失败:', error);
                }
            }
            updateScoreDisplay();
            showFeedback(`回答正确！当前得分：${score}`);
            notify(
                newBestScore || newBestStreak ? `回答正确！刷新纪录，当前得分：${score}` : `回答正确！当前得分：${score}`,
                { type: 'success', duration: 1500 }
            );
            clearInput();
            isGameOver = false;
            hideGameOverBox();
            generateQuestion();
            inputs.a.focus();
            return;
        }

        isGameOver = true;
        stopTimer();
        showFeedback('恭喜你，答案正确！');
        endGameDisplay.textContent = `答案：${formatAnswer(coeff1, const1, coeff2, const2)}，用时 ${elapsedSeconds} 秒`;
        showGameOverBox();
        notify('恭喜你，答案正确！', { type: 'success' });
    }

    function toggleRules() {
        const rulesBox = document.querySelector('.rounded-box2');
        const gameRules = byId('gameRules');
        const toggleButton = byId('toggleButton');
        if (!rulesBox || !gameRules) return;
        const visible = rulesBox.style.display !== 'none';
        rulesBox.style.display = visible ? 'none' : 'block';
        gameRules.style.display = visible ? 'none' : 'block';
        toggleButton.textContent = visible ? '查看玩法' : '隐藏玩法';
    }

    function abandonGame() {
        if (isGameOver || isAbandoning) return;
        isAbandoning = true;
        clearTimeout(abandonTimer);
        clearInput();
        showFeedback(`答案是 ${formatAnswer(coeff1, const1, coeff2, const2)}，2.5s 后自动重新开始游戏。`);
        abandonTimer = setTimeout(() => {
            restartSession();
        }, 2500);
    }

    function openSettings() {
        clearTimeout(settingsTimer);
        lastFocusedBeforeSettings = document.activeElement;
        settingsOpen = true;
        minCoeffInput.value = String(settings.minCoeff);
        maxCoeffInput.value = String(settings.maxCoeff);
        minConstInput.value = String(settings.minConst);
        maxConstInput.value = String(settings.maxConst);
        selectedMode = gameMode;
        updateModeButtons();
        settingsError.textContent = '';
        settingsBox.style.display = 'block';
        requestAnimationFrame(() => {
            if (!settingsOpen) return;
            settingsBox.style.opacity = '1';
            minCoeffInput.focus();
        });
    }

    function closeSettings(restoreFocus = true) {
        if (!settingsOpen) return;
        settingsOpen = false;
        clearTimeout(settingsTimer);
        settingsBox.style.opacity = '0';
        settingsTimer = setTimeout(() => {
            settingsBox.style.display = 'none';
        }, 300);
        if (restoreFocus) {
            const target = lastFocusedBeforeSettings && document.contains(lastFocusedBeforeSettings)
                ? lastFocusedBeforeSettings
                : settingsIcon;
            if (target) target.focus();
        }
    }

    function toggleSettings() {
        if (settingsOpen) {
            selectedMode = gameMode;
            updateModeButtons();
            closeSettings();
        } else {
            openSettings();
        }
    }

    function selectMode(mode) {
        if (mode !== 'single' && mode !== 'endless') return;
        selectedMode = mode;
        updateModeButtons();
    }

    function validateRange(minValue, maxValue, label) {
        const min = parseInteger(minValue);
        const max = parseInteger(maxValue);
        if (min === null || max === null) {
            return { error: `${label}的最小值和最大值必须是整数。` };
        }
        if (min < 1 || max > 100) {
            return { error: `${label}的取值范围为 1 到 100。` };
        }
        if (min > max) {
            return { error: `${label}的最小值不能大于最大值。` };
        }
        return { min, max };
    }

    function applySettings() {
        const coeffRange = validateRange(minCoeffInput.value, maxCoeffInput.value, '系数');
        if (coeffRange.error) {
            settingsError.textContent = coeffRange.error;
            return;
        }
        const constRange = validateRange(minConstInput.value, maxConstInput.value, '常数');
        if (constRange.error) {
            settingsError.textContent = constRange.error;
            return;
        }

        settings = {
            minCoeff: coeffRange.min,
            maxCoeff: coeffRange.max,
            minConst: constRange.min,
            maxConst: constRange.max
        };
        gameMode = selectedMode;
        updateModeButtons();
        saveSettings();
        settingsError.textContent = '';
        closeSettings();
        notify('设置已应用', { type: 'success' });
        restartSession();
    }

    function resetSettings() {
        settings = { ...DEFAULTS };
        gameMode = 'single';
        selectedMode = 'single';
        updateModeButtons();
        settingsError.textContent = '';
        try {
            localStorage.removeItem(STORAGE_KEYS.settings);
        } catch (error) {
            console.warn('本地存储写入失败:', error);
        }
        closeSettings();
        notify('已重置游戏', { type: 'success' });
        restartSession();
    }

    function clearValue(input) {
        if (input.id.startsWith('min') && input.value === '1') {
            input.value = '';
        } else if (input.id.startsWith('max') && input.value === '10') {
            input.value = '';
        }
    }

    function resetValue(input) {
        if (input.id.startsWith('min') && input.value === '') {
            input.value = '1';
        } else if (input.id.startsWith('max') && input.value === '') {
            input.value = '10';
        }
    }

    function restartFromGameOver() {
        if (gameOverBox.style.display === 'block') {
            restartSession();
        }
    }

    // 事件绑定
    byId('submitButton').addEventListener('click', checkGuess);
    byId('toggleButton').addEventListener('click', toggleRules);
    byId('abandonButton').addEventListener('click', abandonGame);
    settingsIcon.addEventListener('click', toggleSettings);
    byId('applySettingsButton').addEventListener('click', applySettings);
    byId('cancelSettingsButton').addEventListener('click', function () {
        selectedMode = gameMode;
        updateModeButtons();
        closeSettings();
    });
    byId('resetSettingsButton').addEventListener('click', resetSettings);
    if (playAgainButton) playAgainButton.addEventListener('click', () => restartSession());
    byId('backHome').addEventListener('click', function () {
        window.location.href = '/';
    });

    function bindModeButton(button, mode) {
        button.addEventListener('click', () => selectMode(mode));
        button.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                selectMode(mode);
            }
        });
    }
    bindModeButton(singleModeButton, 'single');
    bindModeButton(endlessModeButton, 'endless');

    [minCoeffInput, maxCoeffInput, minConstInput, maxConstInput].forEach(input => {
        input.addEventListener('focus', function () {
            clearValue(this);
        });
        input.addEventListener('blur', function () {
            resetValue(this);
        });
    });

    Object.values(inputs).forEach(input => {
        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                checkGuess();
            }
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            if (settingsOpen) {
                selectedMode = gameMode;
                updateModeButtons();
                closeSettings();
            } else {
                restartFromGameOver();
            }
        } else if (event.key === 'Tab') {
            if (settingsOpen) {
                trapFocus(event, settingsBox);
            } else if (gameOverBox.style.display === 'block') {
                trapFocus(event, gameOverBox);
            }
        }
    });

    document.addEventListener('pointerdown', function (event) {
        if (settingsOpen && !settingsBox.contains(event.target) && !settingsIcon.contains(event.target)) {
            selectedMode = gameMode;
            updateModeButtons();
            closeSettings();
            return;
        }
        if (gameOverBox.style.display === 'block' && !gameOverBox.contains(event.target)) {
            restartSession();
        }
    });

    // 初始化
    loadRecords();
    loadSettings();
    updateModeButtons();
    updateScoreDisplay();
    generateQuestion();
    startTimer();
})();
