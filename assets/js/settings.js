document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('settings-form');
    if (!form) return;
    const bgTypeRadios = document.querySelectorAll('input[name="bgType"]');
    const solidBgOptions = document.getElementById('solid-bg-options');

    bgTypeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            solidBgOptions.style.display = this.value === 'solid' ? 'block' : 'none';
        });
    });

    // 初始化
    const bgType = localStorage.getItem('bgType') || 'default';
    document.querySelector(`input[name="bgType"][value="${bgType}"]`).checked = true;
    solidBgOptions.style.display = bgType === 'solid' ? 'block' : 'none';

    // 初始化主题设置
    const themeSelect = document.querySelector('select[name="theme"]');
    const savedTheme = localStorage.getItem('theme') || 'system';
    themeSelect.value = ['system', 'light', 'dark'].includes(savedTheme) ? savedTheme : 'system';

    // 初始化上下篇导航设置
    const postNavSelect = document.querySelector('select[name="postNav"]');
    const savedPostNav = localStorage.getItem('postNav');
    postNavSelect.value = ['on', 'partial', 'off'].includes(savedPostNav) ? savedPostNav : 'on';

    // 初始化缩放设置
    const zoomLevel = localStorage.getItem('zoomLevel') || '100';
    document.querySelector('input[name="zoomLevel"]').value = zoomLevel;
    document.getElementById('zoomValue').textContent = `${zoomLevel}%`;

    // 缩放滑块事件
    document.getElementById('zoomSlider').addEventListener('input', function() {
        const zoomValue = this.value;
        document.getElementById('zoomValue').textContent = `${zoomValue}%`;
        applyZoom(zoomValue);
    });

    // 初始化字体设置
    const textFontChinese = localStorage.getItem('textFontChinese') || 'JiangChengHei';
    const textFontWestern = localStorage.getItem('textFontWestern') || 'Inter';
    const codeFontChinese = localStorage.getItem('codeFontChinese') || 'JiangChengHei';
    const codeFontWestern = localStorage.getItem('codeFontWestern') || 'CascadiaMono';

    // 设置字体选择器的值
    document.querySelector('select[name="textFontChinese"]').value = textFontChinese;
    document.querySelector('select[name="textFontWestern"]').value = textFontWestern;
    document.querySelector('select[name="codeFontChinese"]').value = codeFontChinese;
    document.querySelector('select[name="codeFontWestern"]').value = codeFontWestern;

    // 初始化颜色选择器
    if (bgType === 'solid') {
        document.querySelector('input[name="bgColorLight"]').value = localStorage.getItem('bgColorLight') || '#bcd5da';
        document.querySelector('input[name="bgColorDark"]').value = localStorage.getItem('bgColorDark') || '#1d446b';
    }

    // 自定义字体设置
    const fontSettings = [
        { select: 'textFontChinese', input: 'textFontChineseCustom' },
        { select: 'textFontWestern', input: 'textFontWesternCustom' },
        { select: 'codeFontChinese', input: 'codeFontChineseCustom' },
        { select: 'codeFontWestern', input: 'codeFontWesternCustom' }
    ];

    // 初始化自定义字体显示状态
    fontSettings.forEach(setting => {
        const select = document.querySelector(`select[name="${setting.select}"]`);
        const input = document.querySelector(`input[name="${setting.input}"]`);

        // 检查是否有保存的自定义字体
        const customValue = localStorage.getItem(`${setting.select}Custom`);
        if (customValue) {
            // 设置选择器为"自定义"选项
            select.value = 'custom';
            input.value = customValue;
            input.style.display = 'block';
        }

        // 添加change事件监听
        select.addEventListener('change', function() {
            input.style.display = this.value === 'custom' ? 'block' : 'none';
        });
    });

    // 保存设置
    form.addEventListener('submit', function(event) {
        event.preventDefault();
        const formData = new FormData(form);
        const zoomLevel = formData.get('zoomLevel');

        fontSettings.forEach(setting => {
            const selectValue = formData.get(setting.select);
            const inputElement = document.querySelector(`input[name="${setting.input}"]`);

            if (selectValue === 'custom') {
                const customValue = formData.get(setting.input);
                if (customValue) {
                    localStorage.setItem(`${setting.select}Custom`, customValue);
                }
            } else {
                // 保存预设值
                localStorage.setItem(setting.select, selectValue);
                // 清除自定义值
                localStorage.removeItem(`${setting.select}Custom`);
                inputElement.value = '';
                inputElement.style.display = 'none';
            }
        });

        localStorage.setItem('zoomLevel', zoomLevel);
        localStorage.setItem('textFontChinese', formData.get('textFontChinese'));
        localStorage.setItem('textFontWestern', formData.get('textFontWestern'));
        localStorage.setItem('codeFontChinese', formData.get('codeFontChinese'));
        localStorage.setItem('codeFontWestern', formData.get('codeFontWestern'));
        localStorage.setItem('bgType', formData.get('bgType'));
        localStorage.setItem('theme', formData.get('theme') || 'system');
        const postNavValue = formData.get('postNav');
        localStorage.setItem('postNav', ['on', 'partial', 'off'].includes(postNavValue) ? postNavValue : 'on');

        if (formData.get('bgType') === 'solid') {
            localStorage.setItem('bgColorLight', formData.get('bgColorLight'));
            localStorage.setItem('bgColorDark', formData.get('bgColorDark'));
        }

        applySettings();
        showToast('设置已保存！', { type: 'success' });
    });

    // 重置设置
    document.getElementById('reset-settings').addEventListener('click', function() {
        localStorage.removeItem('zoomLevel');
        document.querySelector('input[name="zoomLevel"]').value = '100';
        document.getElementById('zoomValue').textContent = '100%';
        applyZoom('100');

        const fontTypes = [
            'textFontChinese', 'textFontWestern',
            'codeFontChinese', 'codeFontWestern'
        ];
        fontTypes.forEach(type => {
            localStorage.removeItem(type);
            localStorage.removeItem(`${type}Custom`);
        });
        localStorage.removeItem('bgType');
        localStorage.removeItem('bgColorLight');
        localStorage.removeItem('bgColorDark');
        localStorage.removeItem('theme');
        localStorage.removeItem('postNav');
        form.reset();
        themeSelect.value = 'system';
        postNavSelect.value = 'on';

        fontSettings.forEach(setting => {
            const input = document.querySelector(`input[name="${setting.input}"]`);
            input.value = '';
            input.style.display = 'none';
        });

        solidBgOptions.style.display = 'none';
        applySettings();
        showToast('已重置为默认设置！', { type: 'success' });
    });

    applySettings();
    applyZoom(zoomLevel);

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
});
