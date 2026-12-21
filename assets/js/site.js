// 获取页脚内容（页面无需重复写页脚占位元素）
let footerRoot = document.getElementById('footer');
if (!footerRoot) {
    footerRoot = document.createElement('div');
    footerRoot.id = 'footer';
    document.body.appendChild(footerRoot);
}

fetch("/partials/footer.html")
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return response.text();
    })
    .then(data => {
        footerRoot.innerHTML = data;
    })
    .catch(error => {
        console.error('页脚加载失败:', error);
        showToast('页脚加载失败，请刷新重试', { type: 'error', duration: 3000 });
    });

// 优化锚点跳转
document.addEventListener('click', function(e) {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;

    e.preventDefault();
    const hash = anchor.getAttribute('href');
    const target = document.querySelector(hash);

    if (target) {
        target.scrollIntoView({ behavior: 'smooth' });

        const newUrl = window.location.pathname + hash;
        history.replaceState(null, document.title, newUrl);
    }
});

window.addEventListener('load', function() {
    if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    }
});

// 背景图片定义
const bgConfig = {
    "/": {
        "light": "/assets/img/background/day/main.svg",
        "dark": "/assets/img/background/night/main.svg"
    },
    "/404.html": {
        "light": "/assets/img/background/day/guessnum.svg",
        "dark": "/assets/img/background/night/guessnum.svg"
    },
    "/pages/about.html": {
        "light": "/assets/img/background/day/update.svg",
        "dark": "/assets/img/background/night/update.svg"
    },
    "/pages/guessnum.html": {
        "light": "/assets/img/background/day/guessnum.svg",
        "dark": "/assets/img/background/night/guessnum.svg"
    },
    "/pages/factorize.html": {
        "light": "/assets/img/background/day/factorize.svg",
        "dark": "/assets/img/background/night/factorize.svg"
    },
    "/pages/settings.html": {
        "light": "/assets/img/background/day/settings.svg",
        "dark": "/assets/img/background/night/settings.svg"
    },
    "/blog/": {
        "light": "/assets/img/background/day/blog.svg",
        "dark": "/assets/img/background/night/blog.svg"
    }
};

// 在 DOM 加载时初始化
document.addEventListener('DOMContentLoaded', function() {
    if (!document.querySelector('.background-layer')) {
        const bgLayer = document.createElement('div');
        bgLayer.className = 'background-layer';
        document.body.insertBefore(bgLayer, document.body.firstChild);
    }
    applySettings();
});

let font21CssPromise = null;

function ensureFont21Css() {
    if (document.getElementById('font-21-css')) {
        return Promise.resolve();
    }
    if (!font21CssPromise) {
        font21CssPromise = new Promise(resolve => {
            const link = document.createElement('link');
            link.id = 'font-21-css';
            link.rel = 'stylesheet';
            link.href = '/assets/css/fonts-21.css';
            link.onload = () => resolve();
            link.onerror = () => {
                console.error('江城黑体 2.1 字体样式表加载失败');
                resolve();
            };
            document.head.appendChild(link);
        });
    }
    return font21CssPromise;
}

// 主题设置：system / light / dark
function getThemeSetting() {
    const theme = localStorage.getItem('theme');
    return (theme === 'light' || theme === 'dark') ? theme : 'system';
}

function getEffectiveTheme() {
    const setting = getThemeSetting();
    if (setting === 'system') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return setting;
}

let themeTransitionTimer = null;
let lastAppliedTheme = null;

function applyTheme() {
    const setting = getThemeSetting();
    if (setting === 'system') {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.dataset.theme = setting;
    }

    const effectiveTheme = getEffectiveTheme();
    if (lastAppliedTheme !== null && lastAppliedTheme !== effectiveTheme) {
        document.documentElement.classList.add('theme-transition');
        clearTimeout(themeTransitionTimer);
        themeTransitionTimer = setTimeout(() => {
            document.documentElement.classList.remove('theme-transition');
        }, 300);
    }
    lastAppliedTheme = effectiveTheme;

    const isDark = effectiveTheme === 'dark';
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
        meta.setAttribute('content', isDark ? '#1d446b' : '#bcd5da');
    });
}

// 动态应用设置
function applySettings() {
    applyTheme();
    const defaultBgLight = getDefaultBgLight();
    const defaultBgDark = getDefaultBgDark();
    const bgType = localStorage.getItem('bgType') || 'default';

    const getFontValue = (settingName, defaultValue) => {
        // 先尝试获取自定义字体值
        const customValue = localStorage.getItem(`${settingName}Custom`);
        if (customValue) return customValue;

        // 然后尝试获取预设字体值
        const presetValue = localStorage.getItem(settingName);
        return presetValue || defaultValue;
    };

    // 解析CSS内容获取字体名称
    function parseFontFamily(cssText) {
        const match = cssText.match(/font-family:\s*'([^']+)'|font-family:\s*"([^"]+)"/);
        return match ? (match[1] || match[2]) : null;
    }

    async function loadWebFont(fontValue) {
        try {
            // 处理 URL 类型的字体
            if (fontValue && fontValue.startsWith('http')) {
                const response = await fetch(fontValue);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                const cssText = await response.text();

                const fontFamily = parseFontFamily(cssText);
                if (!fontFamily) {
                    throw new Error('无法解析字体名称');
                }

                const style = document.createElement('style');
                style.textContent = cssText;
                document.head.appendChild(style);

                return fontFamily;
            } else { // 处理本地字体
                return fontValue;
            }
        } catch (error) {
            console.error('字体加载失败:', error);
            return null;
        }
    }

    // 异步加载字体并应用
    async function applyFontSettings() {
        const fontValues = [
            getFontValue('textFontChinese', 'JiangChengHei'),
            getFontValue('textFontWestern', 'Inter'),
            getFontValue('codeFontChinese', 'JiangChengHei'),
            getFontValue('codeFontWestern', 'CascadiaMono')
        ];
        const externalValues = fontValues.filter(value => value && value.startsWith('http'));

        if (externalValues.length > 0) {
            showToast(`正在加载 ${externalValues.length} 个外部字体…`, { type: 'loading', duration: 0 });
        }

        const fonts = await Promise.all(fontValues.map(loadWebFont));

        if (fontValues.includes('JiangChengHei21') || fonts.includes('JiangChengHei21')) {
            await ensureFont21Css();
        }

        if (externalValues.length > 0) {
            const failedCount = fontValues.filter((value, i) => value && value.startsWith('http') && !fonts[i]).length;
            if (failedCount > 0) {
                showToast(`有 ${failedCount} 个外部字体加载失败`, { type: 'error', duration: 3000 });
            } else {
                showToast('外部字体加载完成', { type: 'success', duration: 2000 });
            }
        }

        const [textFontChinese, textFontWestern, codeFontChinese, codeFontWestern] = fonts;

        // 通过 CSS 变量应用字体设置，避免逐元素写入内联样式
        const rootStyle = document.documentElement.style;
        rootStyle.setProperty('--font-text', `${textFontWestern || 'Inter'}, ${textFontChinese || 'JiangChengHei'}`);
        rootStyle.setProperty('--font-code', `${codeFontWestern || 'CascadiaMono'}, ${codeFontChinese || 'JiangChengHei'}`);
    }

    applyFontSettings();

    // 应用缩放设置
    const zoomLevel = localStorage.getItem('zoomLevel') || '100';
    applyZoom(zoomLevel);

    // 设置背景
    let bgLayer = document.querySelector('.background-layer');
    if (!bgLayer) {
        bgLayer = document.createElement('div');
        bgLayer.className = 'background-layer';
        document.body.insertBefore(bgLayer, document.body.firstChild);
    }

    const isDark = getEffectiveTheme() === 'dark';

    if (bgType === 'solid') {
        bgLayer.style.display = 'none';
        const bgColorLight = localStorage.getItem('bgColorLight') || '#bcd5da';
        const bgColorDark = localStorage.getItem('bgColorDark') || '#1d446b';
        if (isDark) {
            document.body.style.backgroundColor = bgColorDark;
            document.documentElement.style.backgroundColor = bgColorDark;
        } else {
            document.body.style.backgroundColor = bgColorLight;
            document.documentElement.style.backgroundColor = bgColorLight;
        }
    } else {
        bgLayer.style.display = 'block';
        if (isDark) {
            bgLayer.style.backgroundImage = `url(${defaultBgDark})`;
        } else {
            bgLayer.style.backgroundImage = `url(${defaultBgLight})`;
        }
        document.body.style.backgroundColor = 'transparent';
    }
}

function applyZoom(zoomLevel) {
    const footer = document.querySelector('#footer');
    const content = document.querySelector('.content');
    if (footer) footer.style.zoom = `${zoomLevel}%`;
    if (content) content.style.zoom = `${zoomLevel}%`;
}

// 基于路径获取默认背景
function getDefaultBgLight() {
    return getDefaultBg('light');
}

function getDefaultBgDark() {
    return getDefaultBg('dark');
}

function getDefaultBg(mode) {
    const path = window.location.pathname;

    // 优先精确匹配（bgConfig 中直接定义到具体文件的）
    if (bgConfig[path] && bgConfig[path][mode]) {
        return bgConfig[path][mode];
    }

    // 否则找最符合的路径（bgConfig 中定义到文件夹的）
    let matchingFolder = '';
    Object.keys(bgConfig).forEach(key => {
        if (key.endsWith('/') && path.startsWith(key) && key.length > matchingFolder.length) {
            matchingFolder = key;
        }
    });

    return bgConfig[matchingFolder]?.[mode] || '/assets/img/background/day/main.svg';
}

// 应用深色设置
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
window.addEventListener('storage', function (event) {
    if (event.key === null || event.key === 'theme') {
        applySettings();
    }
});

// 消息显示（支持 info / success / error / loading）
let toastTimer = null;
const toastTypeClasses = ['toast-info', 'toast-success', 'toast-error', 'toast-loading'];

function showToast(message, options = {}) {
    const { type = 'info', duration = 2000 } = options;
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }

    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }

    toast.classList.remove(...toastTypeClasses);
    toast.classList.add(`toast-${type}`);
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
    toast.textContent = message;
    // 先确保元素已参与布局，再添加 show 触发过渡
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    if (duration > 0) {
        toastTimer = setTimeout(() => {
            toast.classList.remove('show');
            toastTimer = null;
        }, duration);
    }
    return toast;
}

// 控制台输出字符画
const fontSize = 10;
const colors = [
    '#ADD8E6', '#A0CCDE', '#93C0D7', '#86B4CF', '#79A8C7',
    '#6C9CBF', '#5F90B7', '#5284AF', '#4578A7', '#386C9F',
    '#2B6097', '#1E548F', '#365878'
];

console.log("%c       _      __    __                     __         \n" +
            "%c      | | __ / /__ / /______  __ _  ___   / /____     \n" +
            "%c      | |/ |/ / -_) / __/ _ \\/  ' \\/ -_) / __/ _ \\    \n" +
            "%c      |__/|__/\\__/_/\\__/\\___/_/_/_/\\__/  \\__/\\___/    \n" +
            "%c  _____                            __            _    \n" +
            "%c / ___/__  __ _________ ____ ____ / /  __ _____ ( )___\n" +
            "%c/ /__/ _ \\/ // / __/ _ `/ _ `/ -_) /__/ // / _ \\|/(_-<\n" +
            "%c\\___/\\___/\\_,_/_/  \\_,_/\\_, /\\__/____/\\_,_/\\___/ /___/\n" +
            "%c                       /___/                          \n" +
            "%c           _      __    __       _ __                 \n" +
            "%c          | | /| / /__ / /  ___ (_) /____             \n" +
            "%c          | |/ |/ / -_) _ \\(_-</ / __/ -_)            \n" +
            "%c          |__/|__/\\__/_.__/___/_/\\__/\\__/             \n",
            `font-size: ${fontSize}pt; color: ${colors[0]}`,
            `font-size: ${fontSize}pt; color: ${colors[1]}`,
            `font-size: ${fontSize}pt; color: ${colors[2]}`,
            `font-size: ${fontSize}pt; color: ${colors[3]}`,
            `font-size: ${fontSize}pt; color: ${colors[4]}`,
            `font-size: ${fontSize}pt; color: ${colors[5]}`,
            `font-size: ${fontSize}pt; color: ${colors[6]}`,
            `font-size: ${fontSize}pt; color: ${colors[7]}`,
            `font-size: ${fontSize}pt; color: ${colors[8]}`,
            `font-size: ${fontSize}pt; color: ${colors[9]}`,
            `font-size: ${fontSize}pt; color: ${colors[10]}`,
            `font-size: ${fontSize}pt; color: ${colors[11]}`,
            `font-size: ${fontSize}pt; color: ${colors[12]}`);
