(function () {
    'use strict';

    const byId = id => document.getElementById(id);
    const networkCondition = byId('network-condition');
    const onlineStatus = byId('online-status');
    const deviceType = byId('device-type');
    const browserType = byId('browser-type');
    const osPlatform = byId('os-platform');
    const windowSize = byId('windowSize');
    const ipAddress = byId('ip-address');
    const fetchIpButton = byId('fetch-ip-button');
    const settingsInfo = byId('settings-info');
    const fontInfo = byId('font-info');

    if (!settingsInfo || !fontInfo) return;

    const FONT_LABELS = {
        JiangChengHei: '江城黑体 1.0',
        JiangChengHei21: '江城黑体 2.1',
        Inter: 'Inter',
        Geist: 'Geist',
        CascadiaMono: 'Cascadia Mono',
        CascadiaCode: 'Cascadia Code',
        GeistMono: 'Geist Mono',
        MapleMono: 'Maple Mono',
        JetBrainsMono: 'JetBrains Mono',
        IntelOneMono: 'Intel One Mono',
        copyright: '版权栏字体（JetBrains Mono）',
        browser: '浏览器默认',
        'system-ui': '系统默认'
    };

    const CHUNK_FAMILIES = ['JiangChengHei', 'JiangChengHei21', 'title'];
    const CHUNK_FAMILY_LABELS = {
        JiangChengHei: '江城黑体 1.0 分片',
        JiangChengHei21: '江城黑体 2.1 分片',
        title: '得意黑标题分片'
    };

    let ipLoading = false;

    function notify(message, options) {
        if (typeof showToast === 'function') {
            showToast(message, options || {});
        } else {
            console.log(message);
        }
    }

    function appendRow(container, label, value) {
        const row = document.createElement('p');
        row.className = 'info-row';
        const strong = document.createElement('strong');
        strong.textContent = `${label}：`;
        row.appendChild(strong);
        if (value instanceof Node) {
            row.appendChild(value);
        } else {
            row.appendChild(document.createTextNode(String(value)));
        }
        container.appendChild(row);
        return row;
    }

    function formatBytes(bytes) {
        if (!bytes) return '0 KB';
        if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
        const kb = bytes / 1024;
        return `${kb >= 10 ? Math.round(kb) : kb.toFixed(1)} KB`;
    }

    function getEffectiveFontValue(key, fallback) {
        const custom = localStorage.getItem(`${key}Custom`);
        if (custom) return `自定义：${custom}`;
        const value = localStorage.getItem(key) || fallback;
        const label = FONT_LABELS[value] || value;
        const suffix = value === fallback ? '（默认）' : (label === value ? '' : `（${value}）`);
        return `${label}${suffix}`;
    }

    function updateNetworkInfo() {
        const online = navigator.onLine;
        onlineStatus.textContent = online ? '在线' : '离线';

        if (!online) {
            networkCondition.textContent = '网络状态：离线';
            return;
        }

        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!connection) {
            networkCondition.textContent = '网络状态：在线（当前浏览器不支持带宽/延迟信息）';
            return;
        }

        const parts = [];
        if (typeof connection.downlink === 'number') {
            parts.push(`带宽：${connection.downlink} Mb/s`);
        }
        if (typeof connection.rtt === 'number') {
            parts.push(`延迟：${connection.rtt} ms`);
        }
        if (connection.effectiveType) {
            parts.push(`网络类型：${connection.effectiveType}`);
        }
        if (connection.saveData) {
            parts.push('省流量模式：已开启');
        }
        networkCondition.textContent = parts.length > 0 ? parts.join('，') : '网络状态：在线';
    }

    function getDeviceType() {
        const ua = navigator.userAgent;
        if (/android/i.test(ua)) return 'Android';
        if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iOS';
        if (/Win/i.test(ua)) return 'Windows';
        if (/Mac/i.test(ua)) return 'MacOS';
        if (/Linux/i.test(ua)) return 'Linux';
        return 'Unknown';
    }

    function getBrowserType() {
        const ua = navigator.userAgent;
        if (/Edg\/|Edge\//.test(ua)) return 'Edge';
        if (/OPR\/|Opera/.test(ua)) return 'Opera';
        if (/Firefox\//.test(ua)) return 'Firefox';
        if (/Chrome\/|CriOS\//.test(ua)) return 'Chrome';
        if (/Safari\//.test(ua)) return 'Safari';
        if (/MSIE|Trident\//.test(ua)) return 'Internet Explorer';
        return 'Unknown';
    }

    function updateDeviceInfo() {
        deviceType.textContent = getDeviceType();
        browserType.textContent = getBrowserType();
        osPlatform.textContent = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '未知';
    }

    function updateWindowSize() {
        const width = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;
        const height = window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight;
        const screenText = window.screen ? `${screen.width}×${screen.height}` : '未知';
        const dpr = window.devicePixelRatio || 1;
        windowSize.textContent = `视口 ${width}×${height}，屏幕 ${screenText}，像素比 ${dpr}`;
    }

    async function fetchIp() {
        if (ipLoading) return;
        ipLoading = true;
        fetchIpButton.disabled = true;
        fetchIpButton.textContent = '获取中…';
        ipAddress.textContent = '请求中…';
        notify('正在获取 IP 地址…', { type: 'loading', duration: 0 });

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);

        try {
            const response = await fetch('https://api.ipify.org?format=json', {
                signal: controller.signal,
                cache: 'no-store'
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const ip = typeof data.ip === 'string' ? data.ip.trim() : '';
            if (!ip || !/^[0-9a-fA-F:.]+$/.test(ip)) {
                throw new Error('返回的 IP 格式无效');
            }
            ipAddress.textContent = ip;
            notify('IP 地址获取成功', { type: 'success', duration: 1500 });
        } catch (error) {
            console.error('获取 IP 失败:', error);
            ipAddress.textContent = '获取失败';
            notify(
                error.name === 'AbortError' ? '获取 IP 超时，请稍后重试' : '获取 IP 地址失败，请检查网络',
                { type: 'error', duration: 3000 }
            );
        } finally {
            clearTimeout(timer);
            ipLoading = false;
            fetchIpButton.disabled = false;
            fetchIpButton.textContent = '获取 IP';
        }
    }

    function renderSettings() {
        settingsInfo.replaceChildren();

        const storedTheme = localStorage.getItem('theme');
        const themeSetting = (storedTheme === 'light' || storedTheme === 'dark') ? storedTheme : 'system';
        const dark = typeof getEffectiveTheme === 'function'
            ? getEffectiveTheme() === 'dark'
            : window.matchMedia('(prefers-color-scheme: dark)').matches;
        const themeSource = themeSetting === 'system'
            ? '跟随系统'
            : (themeSetting === 'dark' ? '固定深色' : '固定浅色');
        const bgType = localStorage.getItem('bgType') || 'default';
        const lightColor = localStorage.getItem('bgColorLight') || '#bcd5da';
        const darkColor = localStorage.getItem('bgColorDark') || '#1d446b';

        let backgroundText;
        if (bgType === 'solid') {
            backgroundText = `纯色背景（浅色 ${lightColor}，深色 ${darkColor}，当前 ${dark ? darkColor : lightColor}）`;
        } else {
            const bgLayer = document.querySelector('.background-layer');
            const bgImage = bgLayer ? bgLayer.style.backgroundImage : '';
            const match = bgImage && bgImage.match(/url\(["']?(.*?)["']?\)/);
            backgroundText = `默认背景${match ? `（当前：${match[1]}）` : ''}`;
        }

        const zoomStored = localStorage.getItem('zoomLevel') || '100';
        const contentElement = document.querySelector('.content');
        const zoomActual = (contentElement && contentElement.style.zoom) || '100%';
        const rootStyle = getComputedStyle(document.documentElement);
        const bodyStyle = getComputedStyle(document.body);
        const heading = document.querySelector('h1, h2, h3, h4, h5, h6');
        const headingStyle = getComputedStyle(heading || document.body);
        const textStack = rootStyle.getPropertyValue('--font-text').trim() || bodyStyle.fontFamily;
        const codeStack = rootStyle.getPropertyValue('--font-code').trim() || '—';

        appendRow(settingsInfo, '主题', `${dark ? '深色模式' : '浅色模式'}（${themeSource}）`);
        appendRow(settingsInfo, '背景', backgroundText);
        appendRow(settingsInfo, '页面缩放', `设置值 ${zoomStored}%，实际 ${zoomActual}`);
        appendRow(settingsInfo, '正文字体（中文）', getEffectiveFontValue('textFontChinese', 'JiangChengHei'));
        appendRow(settingsInfo, '正文字体（西文）', getEffectiveFontValue('textFontWestern', 'Inter'));
        appendRow(settingsInfo, '代码字体（中文）', getEffectiveFontValue('codeFontChinese', 'JiangChengHei'));
        appendRow(settingsInfo, '代码字体（西文）', getEffectiveFontValue('codeFontWestern', 'CascadiaMono'));
        const postNavMode = localStorage.getItem('postNav') || 'on';
        appendRow(settingsInfo, '上下篇导航', postNavMode === 'off' ? '关闭' : (postNavMode === 'partial' ? '部分开启（小项目隐藏）' : '开启（默认）'));
        appendRow(settingsInfo, '实际正文 CSS 字体栈', textStack);
        appendRow(settingsInfo, '实际代码 CSS 字体栈', codeStack);
        appendRow(settingsInfo, '计算字号', `正文 ${bodyStyle.fontSize}，标题 ${headingStyle.fontSize}`);
    }

    function normalizeFamily(family) {
        return String(family || '').replace(/^['"]|['"]$/g, '');
    }

    function renderFontInfo() {
        fontInfo.replaceChildren();

        if (typeof document.fonts === 'undefined' || !document.fonts) {
            appendRow(fontInfo, '字体信息', '当前浏览器不支持 Font Loading API');
            return;
        }

        const groups = new Map();
        for (const face of document.fonts) {
            const family = normalizeFamily(face.family);
            if (!groups.has(family)) {
                groups.set(family, { total: 0, loaded: 0, loading: 0, unloaded: 0, error: 0 });
            }
            const group = groups.get(family);
            group.total += 1;
            const status = face.status || 'unloaded';
            if (status in group) {
                group[status] += 1;
            }
        }

        for (const family of CHUNK_FAMILIES) {
            const group = groups.get(family);
            if (!group) {
                if (family === 'JiangChengHei21') {
                    appendRow(fontInfo, CHUNK_FAMILY_LABELS[family], '未加载（选择该字体后按需加载）');
                }
                continue;
            }
            const details = [`已加载 ${group.loaded} / ${group.total}`];
            if (group.loading) details.push(`加载中 ${group.loading}`);
            if (group.error) details.push(`失败 ${group.error}`);
            if (group.unloaded) details.push(`未加载 ${group.unloaded}`);
            appendRow(fontInfo, CHUNK_FAMILY_LABELS[family] || family, details.join('，'));
        }

        const otherLoaded = Array.from(groups.entries())
            .filter(([family, group]) => !CHUNK_FAMILIES.includes(family) && group.loaded > 0)
            .map(([family, group]) => `${FONT_LABELS[family] || family}（已加载 ${group.loaded}）`);
        if (otherLoaded.length > 0) {
            appendRow(fontInfo, '其他已加载字体', otherLoaded.join('、'));
        }

        const resources = typeof performance.getEntriesByType === 'function'
            ? performance.getEntriesByType('resource').filter(entry => /\.woff2(?:\?|$)/i.test(entry.name))
            : [];
        const uniqueResources = Array.from(new Map(resources.map(entry => [entry.name, entry])).values());
        const subsetResources = uniqueResources
            .filter(entry => entry.name.includes('/fonts/subsets/'))
            .sort((a, b) => a.name.localeCompare(b.name));
        const otherResources = uniqueResources
            .filter(entry => !entry.name.includes('/fonts/subsets/'))
            .sort((a, b) => a.name.localeCompare(b.name));

        function appendResourceList(label, entries) {
            const totalBytes = entries.reduce((sum, entry) => sum + (entry.transferSize || entry.encodedBodySize || 0), 0);
            appendRow(fontInfo, label, `${entries.length} 个，共 ${formatBytes(totalBytes)}`);
            if (entries.length === 0) return;
            const list = document.createElement('ul');
            list.className = 'info-list';
            for (const entry of entries) {
                const item = document.createElement('li');
                const name = entry.name.split('/').pop();
                const size = entry.transferSize || entry.encodedBodySize || 0;
                const duration = typeof entry.duration === 'number' ? `${Math.round(entry.duration)} ms` : '';
                item.textContent = `${name}${size ? ` · ${formatBytes(size)}` : ''}${duration ? ` · ${duration}` : ''}`;
                list.appendChild(item);
            }
            fontInfo.appendChild(list);
        }

        appendResourceList('已请求分片文件', subsetResources);
        if (otherResources.length > 0) {
            appendResourceList('其他已请求字体文件', otherResources);
        }
    }

    function renderAll() {
        updateNetworkInfo();
        updateDeviceInfo();
        updateWindowSize();
        renderSettings();
        renderFontInfo();
    }

    function init() {
        fetchIpButton.addEventListener('click', fetchIp);

        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        window.addEventListener('online', updateNetworkInfo);
        window.addEventListener('offline', updateNetworkInfo);
        if (connection && typeof connection.addEventListener === 'function') {
            connection.addEventListener('change', updateNetworkInfo);
        }
        window.addEventListener('resize', updateWindowSize);
        window.addEventListener('storage', renderAll);
        window.addEventListener('pageshow', renderAll);
        window.addEventListener('load', renderAll);

        const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
        if (typeof colorScheme.addEventListener === 'function') {
            colorScheme.addEventListener('change', renderAll);
        }

        if (document.fonts && typeof document.fonts.addEventListener === 'function') {
            document.fonts.addEventListener('loadingdone', renderFontInfo);
            document.fonts.addEventListener('loadingerror', renderFontInfo);
        }
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(renderFontInfo).catch(() => {});
        }

        renderAll();
        setTimeout(renderAll, 600);
    }

    document.addEventListener('DOMContentLoaded', init);
})();
