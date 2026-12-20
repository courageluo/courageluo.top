(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const polyDisplay = byId('poly');
    const scoreDisplay = byId('scoreDisplay');
    const scoreElement = byId('score');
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
    const singleModeButton = document.querySelector('.left-side');
    const endlessModeButton = document.querySelector('.right-side');

    if (!polyDisplay || !inputs.a) return;

    const DEFAULTS = {
        minCoeff: 1,
        maxCoeff: 10,
        minConst: 1,
        maxConst: 10
    };

    let settings = { ...DEFAULTS };
    let gameMode = 'single';
    let selectedMode = 'single';
    let score = 0;
    let isGameOver = false;
    let isAbandoning = false;
    let abandonTimer = null;
    let settingsOpen = false;
    let settingsTimer = null;
    let gameOverTimer = null;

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

    function showGameOverBox() {
        clearTimeout(gameOverTimer);
        gameOverBox.style.display = 'block';
        requestAnimationFrame(() => {
            gameOverBox.style.opacity = '1';
        });
    }

    function hideGameOverBox() {
        clearTimeout(gameOverTimer);
        gameOverBox.style.opacity = '0';
        gameOverTimer = setTimeout(() => {
            gameOverBox.style.display = 'none';
        }, 300);
    }

    function updateScoreDisplay() {
        scoreDisplay.style.display = gameMode === 'endless' ? 'block' : 'none';
        scoreElement.textContent = String(score);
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
        clearInput();
        hideFeedback();
        hideGameOverBox();
        updateScoreDisplay();
        generateQuestion();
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
            showFeedback('答案错误，请重新尝试。');
            return;
        }

        if (gameMode === 'endless') {
            score += 1;
            updateScoreDisplay();
            showFeedback(`回答正确！当前得分：${score}`);
            notify(`回答正确！当前得分：${score}`, { type: 'success', duration: 1500 });
            clearInput();
            isGameOver = false;
            hideGameOverBox();
            generateQuestion();
            inputs.a.focus();
            return;
        }

        isGameOver = true;
        showFeedback('恭喜你，答案正确！');
        endGameDisplay.textContent = `答案：${formatAnswer(coeff1, const1, coeff2, const2)}`;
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
            settingsBox.style.opacity = '1';
        });
    }

    function closeSettings() {
        settingsOpen = false;
        clearTimeout(settingsTimer);
        settingsBox.style.opacity = '0';
        settingsTimer = setTimeout(() => {
            settingsBox.style.display = 'none';
        }, 300);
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

    // 事件绑定
    byId('submitButton').addEventListener('click', checkGuess);
    byId('toggleButton').addEventListener('click', toggleRules);
    byId('abandonButton').addEventListener('click', abandonGame);
    byId('settingsIcon').addEventListener('click', toggleSettings);
    byId('applySettingsButton').addEventListener('click', applySettings);
    byId('cancelSettingsButton').addEventListener('click', toggleSettings);
    byId('resetSettingsButton').addEventListener('click', resetSettings);
    byId('playAgainButton').addEventListener('click', () => restartSession());
    byId('backHome').addEventListener('click', function () {
        window.location.href = '/';
    });
    singleModeButton.addEventListener('click', () => selectMode('single'));
    endlessModeButton.addEventListener('click', () => selectMode('endless'));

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
        if (event.key === 'Escape' && settingsOpen) {
            toggleSettings();
        }
    });

    // 初始化
    updateModeButtons();
    updateScoreDisplay();
    generateQuestion();
})();
