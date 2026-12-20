// 博客首页：随机句与文章列表
(function () {
    // 随机抽取句子
    function displayRandomSentence() {
        fetch('sentences.json')
            .then(response => response.json())
            .then(data => {
                const sentences = data.sentences;
                const randomIndex = Math.floor(Math.random() * sentences.length);
                const randomSentence = sentences[randomIndex];
                const sentenceElement = document.getElementById('random-sentence');
                sentenceElement.textContent = randomSentence;
            })
            .catch(error => {
                console.error('Error fetching JSON file:', error);
                console.warn('Unable to load the sentence.');
                if (typeof showToast === 'function') {
                    showToast('随机句加载失败', { type: 'error' });
                }
            });
    }

    displayRandomSentence();

    document.getElementById('sentence-box').addEventListener('click', () => {
        displayRandomSentence();
    });

    // 获取排序偏好
    let sortPreference = localStorage.getItem('sortPreference') || 'category';

    // 更新排序文本
    function updateSortText() {
        const sortText = document.getElementById('sort-text');
        sortText.textContent = sortPreference === 'category' ? '按类别' : '按时间';
    }

    // 创建折叠面板
    function createCollapsiblePanel(category, articles) {
        // 创建面板结构
        const panel = document.createElement('div');
        panel.style.width = '100%';
        panel.style.overflow = 'hidden';

        // 创建标题
        const title = document.createElement('div');
        title.classList.add('collapsible-title');
        title.style.cursor = 'pointer';
        title.textContent = '分类 - ' + category;
        panel.appendChild(title);

        // 创建内容容器
        const content = document.createElement('div');
        content.classList.add('collapsible-content');
        content.style.marginTop = '-5px';
        content.style.height = '0px';
        content.style.transition = 'height 0.3s';
        panel.appendChild(content);

        // 占位优化视觉效果
        const placeholder = document.createElement('div');
        placeholder.style.height = '10px';
        content.appendChild(placeholder);

        // 添加文章链接
        articles.forEach(article => {
            const link = document.createElement('a');
            link.href = article.url;
            link.textContent = '\n' + article.title;
            link.style.display = 'block';
            link.style.margin = '0 15px';
            link.classList.add('article-link');
            content.appendChild(link);

            const modified = document.createElement('p');
            modified.textContent = '更新时间：' + article.modified;
            modified.style.textAlign = 'right';
            modified.style.marginRight = '15px';
            modified.style.marginTop = '10px';
            modified.style.fontFeatureSettings = '"tnum"';
            modified.classList.add('modified-time');
            content.appendChild(modified);

            const hr = document.createElement('hr');
            hr.style.margin = '15px';
            content.appendChild(hr);
        });

        // 添加点击事件
        title.addEventListener('click', () => {
            content.style.height = content.offsetHeight === 0 ? content.scrollHeight + 'px' : '0px';
            content.style.borderRadius = content.offsetHeight === 0 ? '0 0 5px 5px' : '';
            content.previousElementSibling.style.borderRadius = content.offsetHeight === 0 ? '5px 5px 0 0' : '5px';
        });

        return panel;
    }

    // 加载文章索引并渲染
    function loadAndRenderArticles() {
        fetch('articles.json')
            .then(response => response.json())
            .then(data => {
                const categories = {};

                // 按分类或时间组织文章
                if (sortPreference === 'category') {
                    data.forEach(article => {
                        const category = article.category || '未分类';
                        if (!categories[category]) {
                            categories[category] = [];
                        }
                        categories[category].push(article);
                    });
                } else {
                    data.sort((a, b) => new Date(b.modified) - new Date(a.modified));
                    categories['按时间'] = data;
                }

                // 清空现有文章列表
                const articleList = document.getElementById('article-list');
                articleList.innerHTML = '';

                // 创建并添加折叠面板或直接列出文章
                if (sortPreference === 'category') {
                    Object.keys(categories).forEach(category => {
                        const panel = createCollapsiblePanel(category, categories[category]);
                        articleList.appendChild(panel);
                    });
                } else {
                    const articleContent = document.createElement('div');
                    articleContent.classList.add('article-content');
                    articleList.appendChild(articleContent);

                    const placeHolder = articleContent.appendChild(document.createElement('div'));
                    placeHolder.style.height = '15px';

                    categories['按时间'].forEach(article => {
                        const link = document.createElement('a');
                        link.href = article.url;
                        link.textContent = article.title;
                        link.style.display = 'block';
                        link.style.margin = '0 15px';
                        articleContent.appendChild(link);

                        const modified = document.createElement('p');
                        modified.innerHTML = '更新时间：' + article.modified;
                        modified.style.textAlign = 'right';
                        modified.style.marginRight = '15px';
                        modified.style.marginTop = '10px';
                        modified.style.fontFeatureSettings = '"tnum"';
                        modified.classList.add('modified-time');
                        articleContent.appendChild(modified);

                        const hr = document.createElement('hr');
                        hr.style.margin = '15px';
                        articleContent.appendChild(hr);
                    });
                }
            })
            .catch(error => {
                console.error('Error fetching JSON file:', error);
                console.warn('Unable to load the article index.');
                if (typeof showToast === 'function') {
                    showToast('文章列表加载失败', { type: 'error' });
                }
            });
    }

    // 切换排序方式
    document.getElementById('sort-toggle').addEventListener('click', () => {
        sortPreference = sortPreference === 'category' ? 'time' : 'category';
        localStorage.setItem('sortPreference', sortPreference);
        updateSortText();
        loadAndRenderArticles();
    });

    // 初始化
    updateSortText();
    loadAndRenderArticles();
})();
