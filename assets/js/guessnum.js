(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const userGuess = byId('userGuess');
    const submitButton = byId('submitButton');
    const toggleButton = byId('toggleButton');
    const settingsIcon = byId('settingsIcon');
    const settingsBox = byId('settingsBox');
    const minInput = byId('minInput');
    const maxInput = byId('maxInput');
    const randomMethod = byId('randomMethod');
    const errorText = byId('errorText');
    const rangeText = byId('rangeText');
    const hint = byId('hint');
    const bestRecordText = byId('bestRecordText');
    const feedback = byId('feedback');
    const feedbackContainer = byId('feedbackContainer');
    const gameOverBox = byId('gameOverBox');
    const endGameDisplay = byId('endGameDisplay');
    const playAgainButton = byId('playAgainButton');

    if (!userGuess || !submitButton) return;

    const STORAGE_KEYS = {
        best: 'guessnumBestByRange',
        streak: 'guessnumFirstTryStreak',
        method: 'guessnumRandomMethod',
        range: 'guessnumRange'
    };
    const VALID_METHODS = ['crypto', 'mathRandom', 'randomOrg'];

    let rangeMin = 1;
    let rangeMax = 100;
    let hintMin = 1;
    let hintMax = 100;
    let secret = null;
    let checkCount = 0;
    let isGameOver = false;
    let generation = 0;
    let settingsOpen = false;
    let settingsTimer = null;
    let gameOverTimer = null;
    let roundStartTime = 0;
    let lastFocusedBeforeSettings = null;
    let bestByRange = {};
    let firstTryStreak = 0;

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

    function currentRangeKey() {
        return `${rangeMin}:${rangeMax}`;
    }

    function updateBestRecordDisplay() {
        if (!bestRecordText) return;
        const best = bestByRange[currentRangeKey()];
        bestRecordText.textContent = Number.isInteger(best) ? `${best} 次` : '暂无';
    }

    function loadSavedSettings() {
        const savedRange = readJSON(STORAGE_KEYS.range, null);
        if (savedRange && Number.isSafeInteger(savedRange.min) && Number.isSafeInteger(savedRange.max) &&
            savedRange.min < savedRange.max && savedRange.max - savedRange.min <= 1000000000) {
            rangeMin = savedRange.min;
            rangeMax = savedRange.max;
        }
        const savedMethod = localStorage.getItem(STORAGE_KEYS.method);
        if (VALID_METHODS.includes(savedMethod)) {
            randomMethod.value = savedMethod;
        }
        const savedBest = readJSON(STORAGE_KEYS.best, {});
        bestByRange = (savedBest && typeof savedBest === 'object' && !Array.isArray(savedBest)) ? savedBest : {};
        const savedStreak = Number(localStorage.getItem(STORAGE_KEYS.streak));
        firstTryStreak = Number.isFinite(savedStreak) && savedStreak > 0 ? Math.floor(savedStreak) : 0;
    }

    // Math.random
    function getRandomIntInclusiveMath(a, b) {
        return Math.floor(Math.random() * (b - a + 1)) + a;
    }

    // Crypto API（拒绝采样，避免取模偏差）
    function getRandomIntInclusiveCrypto(a, b) {
        const range = b - a + 1;
        if (!window.crypto || typeof window.crypto.getRandomValues !== 'function' || range > 0x100000000) {
            return getRandomIntInclusiveMath(a, b);
        }
        const limit = Math.floor(0x100000000 / range) * range;
        const randomArray = new Uint32Array(1);
        let value;
        do {
            window.crypto.getRandomValues(randomArray);
            value = randomArray[0];
        } while (value >= limit);
        return a + (value % range);
    }

    // random.org API
    async function getRandomIntInclusiveRandomOrg(a, b) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
            const response = await fetch(
                `https://www.random.org/integers/?num=1&min=${a}&max=${b}&col=1&base=10&format=plain&rnd=new`,
                { signal: controller.signal, cache: 'no-store' }
            );
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const text = (await response.text()).trim();
            if (!/^-?\d+$/.test(text)) {
                throw new Error('返回内容不是整数');
            }
            const number = Number(text);
            if (!Number.isSafeInteger(number) || number < a || number > b) {
                throw new Error('返回数字超出范围');
            }
            return number;
        } finally {
            clearTimeout(timer);
        }
    }

    async function generateSecret(a, b) {
        const method = randomMethod.value;
        if (method === 'mathRandom') {
            return getRandomIntInclusiveMath(a, b);
        }
        if (method === 'randomOrg') {
            notify('正在通过 random.org 生成随机数…', { type: 'loading', duration: 0 });
            try {
                const number = await getRandomIntInclusiveRandomOrg(a, b);
                notify('随机数生成完成', { type: 'success', duration: 1500 });
                return number;
            } catch (error) {
                console.error('random.org 生成失败:', error);
                notify('random.org 请求失败，已改用本地随机数', { type: 'error', duration: 3000 });
                return getRandomIntInclusiveCrypto(a, b);
            }
        }
        return getRandomIntInclusiveCrypto(a, b);
    }

    function setBusy(busy) {
        userGuess.disabled = busy;
        submitButton.disabled = busy;
    }

    function updateRangeText() {
        rangeText.textContent = `${rangeMin} 到 ${rangeMax}`;
    }

    function resetHint() {
        hintMin = rangeMin;
        hintMax = rangeMax;
        hint.textContent = `提示：${hintMin}~${hintMax}`;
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

    async function startNewSecret(shouldFocusInput = false) {
        const token = ++generation;
        secret = null;
        setBusy(true);
        try {
            const value = await generateSecret(rangeMin, rangeMax);
            if (token === generation) {
                secret = value;
            }
        } catch (error) {
            console.error('随机数生成失败:', error);
            if (token === generation) {
                notify('随机数生成失败，已改用本地随机数', { type: 'error' });
                secret = getRandomIntInclusiveCrypto(rangeMin, rangeMax);
            }
        } finally {
            if (token === generation) {
                setBusy(false);
                if (shouldFocusInput && !isGameOver) {
                    userGuess.focus();
                }
            }
        }
    }

    function startRound(focusInput = true) {
        checkCount = 0;
        isGameOver = false;
        roundStartTime = Date.now();
        userGuess.value = '';
        userGuess.min = String(rangeMin);
        userGuess.max = String(rangeMax);
        updateRangeText();
        updateBestRecordDisplay();
        resetHint();
        hideFeedback();
        hideGameOverBox();
        startNewSecret(focusInput);
    }

    function checkGuess() {
        if (isGameOver) return;
        if (secret === null) {
            showFeedback('随机数正在生成中，请稍候…');
            return;
        }

        const guess = parseInteger(userGuess.value);
        if (guess === null) {
            showFeedback('请输入整数。');
            userGuess.focus();
            userGuess.select();
            return;
        }
        if (guess < hintMin || guess > hintMax) {
            showFeedback(`请确保猜测在 ${hintMin}~${hintMax} 范围内。`);
            userGuess.focus();
            userGuess.select();
            return;
        }

        if (guess === secret) {
            checkCount += 1;
            isGameOver = true;
            const elapsedSeconds = Math.max(0, Math.round((Date.now() - roundStartTime) / 1000));

            const key = currentRangeKey();
            const previousBest = bestByRange[key];
            const isNewBest = !Number.isInteger(previousBest) || checkCount < previousBest;
            if (isNewBest) {
                bestByRange[key] = checkCount;
                saveJSON(STORAGE_KEYS.best, bestByRange);
            }
            updateBestRecordDisplay();

            if (checkCount === 1) {
                firstTryStreak += 1;
            } else {
                firstTryStreak = 0;
            }
            try {
                localStorage.setItem(STORAGE_KEYS.streak, String(firstTryStreak));
            } catch (error) {
                console.warn('本地存储写入失败:', error);
            }

            hint.textContent = `答案数字为 ${secret}`;
            showFeedback('恭喜你，猜测正确！');
            let resultText = `猜测正确，你共猜了 ${checkCount} 次，用时 ${elapsedSeconds} 秒。`;
            if (isNewBest) {
                resultText += '新纪录！';
            }
            if (firstTryStreak > 0) {
                resultText += ` 一次猜中连胜：${firstTryStreak} 次。`;
            }
            endGameDisplay.textContent = resultText;
            showGameOverBox();
            notify(isNewBest ? '恭喜你，猜测正确！新纪录！' : '恭喜你，猜测正确！', { type: 'success' });
            userGuess.value = '';
        } else {
            checkCount += 1;
            let message;
            if (guess > secret) {
                hintMax = guess - 1;
                message = `猜的数字太大了！已猜测次数：${checkCount}`;
            } else {
                hintMin = guess + 1;
                message = `猜的数字太小了！已猜测次数：${checkCount}`;
            }
            hint.textContent = `提示：${hintMin}~${hintMax}`;
            showFeedback(message);
            userGuess.value = '';
            userGuess.focus();
        }
    }

    function toggleRules() {
        const rulesBox = document.querySelector('.rounded-box2');
        const gameRules = byId('gameRules');
        if (!rulesBox || !gameRules) return;
        const visible = rulesBox.style.display !== 'none';
        rulesBox.style.display = visible ? 'none' : 'block';
        gameRules.style.display = visible ? 'none' : 'block';
        toggleButton.textContent = visible ? '查看玩法' : '隐藏玩法';
    }

    function openSettings() {
        clearTimeout(settingsTimer);
        lastFocusedBeforeSettings = document.activeElement;
        settingsOpen = true;
        minInput.value = rangeMin;
        maxInput.value = rangeMax;
        errorText.textContent = '';
        settingsBox.style.display = 'block';
        requestAnimationFrame(() => {
            if (!settingsOpen) return;
            settingsBox.style.opacity = '1';
            minInput.focus();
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
            closeSettings();
        } else {
            openSettings();
        }
    }

    function applySettings() {
        const newMin = parseInteger(minInput.value);
        const newMax = parseInteger(maxInput.value);
        let error = '';
        if (newMin === null || newMax === null) {
            error = '请输入整数。';
        } else if (newMin >= newMax) {
            error = '最小值必须小于最大值！';
        } else if (newMax - newMin > 1000000000) {
            error = '范围过大，请缩小范围。';
        }
        if (error) {
            errorText.textContent = error;
            return;
        }
        errorText.textContent = '';
        rangeMin = newMin;
        rangeMax = newMax;
        saveJSON(STORAGE_KEYS.range, { min: rangeMin, max: rangeMax });
        try {
            localStorage.setItem(STORAGE_KEYS.method, randomMethod.value);
        } catch (error) {
            console.warn('本地存储写入失败:', error);
        }
        closeSettings();
        notify(`设置已应用：${rangeMin} 到 ${rangeMax}`, { type: 'success' });
        startRound();
    }

    function resetGameButton() {
        rangeMin = 1;
        rangeMax = 100;
        minInput.value = '1';
        maxInput.value = '100';
        randomMethod.value = 'crypto';
        errorText.textContent = '';
        try {
            localStorage.removeItem(STORAGE_KEYS.range);
            localStorage.removeItem(STORAGE_KEYS.method);
        } catch (error) {
            console.warn('本地存储写入失败:', error);
        }
        closeSettings();
        notify('已重置为 1 到 100', { type: 'success' });
        startRound();
    }

    function restartFromGameOver() {
        if (gameOverBox.style.display === 'block') {
            startRound();
        }
    }

    // 事件绑定
    submitButton.addEventListener('click', checkGuess);
    toggleButton.addEventListener('click', toggleRules);
    settingsIcon.addEventListener('click', toggleSettings);
    byId('applySettingsButton').addEventListener('click', applySettings);
    byId('cancelSettingsButton').addEventListener('click', () => closeSettings());
    byId('resetGameButton').addEventListener('click', resetGameButton);
    if (playAgainButton) playAgainButton.addEventListener('click', () => startRound());
    byId('backHome').addEventListener('click', function () {
        window.location.href = '/';
    });

    randomMethod.addEventListener('change', function () {
        try {
            localStorage.setItem(STORAGE_KEYS.method, this.value);
        } catch (error) {
            console.warn('本地存储写入失败:', error);
        }
    });

    userGuess.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            checkGuess();
        }
    });

    [minInput, maxInput].forEach(input => {
        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                applySettings();
            }
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            if (settingsOpen) {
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
            closeSettings();
            return;
        }
        if (gameOverBox.style.display === 'block' && !gameOverBox.contains(event.target)) {
            startRound();
        }
    });

    // 初始化
    loadSavedSettings();
    startRound(false);
})();
