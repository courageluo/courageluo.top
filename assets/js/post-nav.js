// 文章底部上一篇 / 下一篇导航
(function () {
    const container = document.querySelector('.content-container');
    if (!container) return;

    const match = window.location.pathname.match(/^\/blog\/posts\/([^/]+)\//);
    if (!match) return;
    const currentSlug = match[1];

    fetch('/blog/articles.json')
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return response.json();
        })
        .then(articles => {
            if (!Array.isArray(articles)) return;
            const currentUrl = `posts/${currentSlug}/`;
            const index = articles.findIndex(article => article.url === currentUrl);
            if (index === -1) return;

            const previous = articles[index - 1];
            const next = articles[index + 1];

            const nav = document.createElement('nav');
            nav.className = 'post-nav';
            nav.setAttribute('aria-label', '文章导航');

            if (previous) {
                const link = document.createElement('a');
                link.href = `/blog/${previous.url}`;
                link.textContent = `← 上一篇：${previous.title}`;
                nav.appendChild(link);
            } else {
                const placeholder = document.createElement('span');
                placeholder.className = 'post-nav-placeholder';
                placeholder.textContent = '← 上一篇';
                nav.appendChild(placeholder);
            }

            if (next) {
                const link = document.createElement('a');
                link.href = `/blog/${next.url}`;
                link.textContent = `下一篇：${next.title} →`;
                nav.appendChild(link);
            } else {
                const placeholder = document.createElement('span');
                placeholder.className = 'post-nav-placeholder';
                placeholder.textContent = '下一篇 →';
                nav.appendChild(placeholder);
            }

            container.appendChild(nav);
        })
        .catch(error => {
            console.error('文章导航加载失败:', error);
        });
})();
