// 博客首页：随机句、文章搜索/标签筛选与文章列表
(function () {
    const articleList = document.getElementById('article-list');
    const searchInput = document.getElementById('article-search');
    const tagFilter = document.getElementById('tag-filter');
    const sortToggle = document.getElementById('sort-toggle');
    const sortText = document.getElementById('sort-text');
    const sentenceBox = document.getElementById('sentence-box');

    if (!articleList || !searchInput || !tagFilter || !sortToggle || !sortText) return;

    // 随机抽取句子
    function displayRandomSentence() {
        fetch('sentences.json')
            .then(response => response.json())
            .then(data => {
                const sentences = data.sentences;
                const randomIndex = Math.floor(Math.random() * sentences.length);
                const randomSentence = sentences[randomIndex];
                const sentenceElement = document.getElementById('random-sentence');
                if (sentenceElement) {
                    sentenceElement.textContent = randomSentence;
                }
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

    if (sentenceBox) {
        sentenceBox.addEventListener('click', displayRandomSentence);
        sentenceBox.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                displayRandomSentence();
            }
        });
    }

    // 状态
    let allArticles = [];
    let sortPreference = localStorage.getItem('sortPreference') || 'category';
    let searchQuery = '';
    let selectedTag = '';
    const openCategories = new Set();

    function parseModified(modified) {
        const match = String(modified || '').match(/^(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})/);
        if (!match) return 0;
        const [, y, mo, d, hh, mm] = match;
        return new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mm)).getTime();
    }

    function updateSortText() {
        sortText.textContent = sortPreference === 'category' ? '按类别' : '按时间';
    }

    function getTags(article) {
        return Array.isArray(article.tags) ? article.tags : [];
    }

    function getFilteredArticles() {
        const query = searchQuery.trim().toLowerCase();
        return allArticles.filter(article => {
            const tags = getTags(article);
            if (selectedTag && !tags.includes(selectedTag)) return false;
            if (!query) return true;
            const haystack = [article.title || '', article.category || '', ...tags].join(' ').toLowerCase();
            return haystack.includes(query);
        });
    }

    function createArticleItem(article) {
        const fragment = document.createDocumentFragment();

        const link = document.createElement('a');
        link.href = article.url;
        link.textContent = article.title;
        link.style.display = 'block';
        link.style.margin = '0 15px';
        link.classList.add('article-link');
        fragment.appendChild(link);

        const tags = getTags(article);
        if (tags.length > 0) {
            const tagsElement = document.createElement('div');
            tagsElement.className = 'article-tags';
            const label = document.createElement('span');
            label.className = 'article-tags-label';
            label.textContent = '标签：';
            tagsElement.appendChild(label);
            tags.forEach(tag => {
                const tagElement = document.createElement('span');
                tagElement.className = 'article-tag';
                tagElement.textContent = tag;
                tagsElement.appendChild(tagElement);
            });
            fragment.appendChild(tagsElement);
        }

        const modified = document.createElement('p');
        modified.textContent = `更新时间：${article.modified}`;
        modified.style.textAlign = 'right';
        modified.style.marginRight = '15px';
        modified.style.marginTop = '10px';
        modified.style.fontFeatureSettings = '"tnum"';
        modified.classList.add('modified-time');
        fragment.appendChild(modified);

        const hr = document.createElement('hr');
        hr.style.margin = '15px';
        fragment.appendChild(hr);

        return fragment;
    }

    function setPanelOpen(titleEl, content, open) {
        titleEl.setAttribute('aria-expanded', String(open));
        content.style.height = open ? `${content.scrollHeight}px` : '0px';
        content.style.borderRadius = open ? '0 0 5px 5px' : '';
        titleEl.style.borderRadius = open ? '5px 5px 0 0' : '5px';
    }

    function createCollapsiblePanel(category, articles, defaultOpen) {
        const panel = document.createElement('div');
        panel.style.width = '100%';
        panel.style.overflow = 'hidden';

        const title = document.createElement('div');
        title.classList.add('collapsible-title');
        title.style.cursor = 'pointer';
        title.setAttribute('role', 'button');
        title.setAttribute('tabindex', '0');
        title.setAttribute('aria-expanded', String(defaultOpen));
        title.textContent = `分类 - ${category}`;
        panel.appendChild(title);

        const content = document.createElement('div');
        content.classList.add('collapsible-content');
        content.style.marginTop = '-5px';
        content.style.height = defaultOpen ? 'auto' : '0px';
        content.style.transition = 'height 0.3s';
        panel.appendChild(content);

        const placeholder = document.createElement('div');
        placeholder.style.height = '10px';
        content.appendChild(placeholder);

        articles.forEach(article => {
            content.appendChild(createArticleItem(article));
        });

        if (defaultOpen) {
            title.style.borderRadius = '5px 5px 0 0';
            content.style.borderRadius = '0 0 5px 5px';
        }

        const toggle = () => {
            const isOpen = title.getAttribute('aria-expanded') === 'true';
            if (isOpen) {
                openCategories.delete(category);
                setPanelOpen(title, content, false);
            } else {
                openCategories.add(category);
                setPanelOpen(title, content, true);
            }
        };

        title.addEventListener('click', toggle);
        title.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggle();
            }
        });

        return panel;
    }

    function renderArticles() {
        const articles = getFilteredArticles();
        const categories = {};

        if (sortPreference === 'category') {
            articles.forEach(article => {
                const category = article.category || '未分类';
                if (!categories[category]) {
                    categories[category] = [];
                }
                categories[category].push(article);
            });
        } else {
            articles.sort((a, b) => parseModified(b.modified) - parseModified(a.modified));
            categories['按时间'] = articles;
        }

        articleList.innerHTML = '';

        if (articles.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'article-empty';
            empty.textContent = '没有找到匹配的文章。';
            articleList.appendChild(empty);
            return;
        }

        const isFiltering = searchQuery.trim() !== '' || selectedTag !== '';

        if (sortPreference === 'category') {
            Object.keys(categories).forEach(category => {
                const defaultOpen = isFiltering || openCategories.has(category);
                const panel = createCollapsiblePanel(category, categories[category], defaultOpen);
                articleList.appendChild(panel);
            });
        } else {
            const articleContent = document.createElement('div');
            articleContent.classList.add('article-content');
            articleList.appendChild(articleContent);

            const placeHolder = articleContent.appendChild(document.createElement('div'));
            placeHolder.style.height = '15px';

            categories['按时间'].forEach(article => {
                articleContent.appendChild(createArticleItem(article));
            });
        }
    }

    function loadArticles() {
        fetch('articles.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                allArticles = Array.isArray(data) ? data : [];
                const tags = Array.from(new Set(allArticles.flatMap(getTags))).sort((a, b) => a.localeCompare(b, 'zh-CN'));
                tags.forEach(tag => {
                    const option = document.createElement('option');
                    option.value = tag;
                    option.textContent = tag;
                    tagFilter.appendChild(option);
                });
                renderArticles();
            })
            .catch(error => {
                console.error('Error fetching JSON file:', error);
                console.warn('Unable to load the article index.');
                if (typeof showToast === 'function') {
                    showToast('文章列表加载失败', { type: 'error' });
                }
            });
    }

    searchInput.addEventListener('input', function () {
        searchQuery = this.value;
        renderArticles();
    });

    tagFilter.addEventListener('change', function () {
        selectedTag = this.value;
        renderArticles();
    });

    function toggleSort() {
        sortPreference = sortPreference === 'category' ? 'time' : 'category';
        localStorage.setItem('sortPreference', sortPreference);
        updateSortText();
        renderArticles();
    }

    sortToggle.addEventListener('click', toggleSort);
    sortToggle.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggleSort();
        }
    });

    // 初始化
    updateSortText();
    loadArticles();
})();
