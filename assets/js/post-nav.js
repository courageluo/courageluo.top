// 文章底部上一篇 / 下一篇导航
(function () {
    const match = window.location.pathname.match(/^\/blog\/posts\/([^/]+)\//);
    if (!match) return;
    const postNavMode = localStorage.getItem('postNav') || 'on';
    if (postNavMode === 'off') return;
    const sidebar = document.querySelector('.sidebar');
    // 没有侧边栏的页面按小项目处理（如时钟、画板、音乐播放器等）
    if (postNavMode === 'partial' && !sidebar) return;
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

            const container = document.querySelector('.content-container');
            const contentRoot = document.querySelector('.content');
            const host = (sidebar && container) ? container : (contentRoot || container || document.body);
            if (!host) return;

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

            host.classList.add('has-post-nav');
            host.appendChild(nav);

            function findReferenceBox() {
                const cardSelector = '.rounded-box1, .rounded-box2, .rounded-box3, .rounded-box3p, .rounded-box4, .rounded-box5, .rounded-box6, .rounded-box7';
                let scope = host;
                if (!host.matches('.content-container')) {
                    const directContainer = host.querySelector(':scope > .content-container');
                    if (directContainer) {
                        scope = directContainer;
                    } else {
                        const directWrapper = host.querySelector(':scope > .container');
                        if (directWrapper) scope = directWrapper;
                    }
                }
                const direct = Array.from(scope.children).filter(el => el.matches && el.matches(cardSelector) && el.getClientRects().length > 0);
                if (direct.length > 0) return direct[direct.length - 1];
                const all = Array.from(scope.querySelectorAll(cardSelector)).filter(el => el.getClientRects().length > 0);
                return all.length > 0 ? all[all.length - 1] : null;
            }

            let lastSpace = '';

            function updateLayout() {
                const navHeight = nav.offsetHeight;
                const space = `${navHeight + 10}px`;
                if (space !== lastSpace) {
                    lastSpace = space;
                    host.style.setProperty('--post-nav-space', space);
                }

                const hostRect = host.getBoundingClientRect();
                if (hostRect.width <= 0) return;

                const reference = findReferenceBox();
                if (!reference) {
                    nav.style.left = '10px';
                    nav.style.width = 'calc(100% - 20px)';
                    return;
                }
                const refRect = reference.getBoundingClientRect();
                if (refRect.width <= 0) return;
                nav.style.left = `${((refRect.left - hostRect.left) / hostRect.width) * 100}%`;
                nav.style.width = `${(refRect.width / hostRect.width) * 100}%`;
            }

            updateLayout();
            requestAnimationFrame(updateLayout);
            window.addEventListener('resize', updateLayout);
            window.addEventListener('load', updateLayout);
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(updateLayout).catch(() => {});
            }
            if (typeof ResizeObserver !== 'undefined') {
                const observer = new ResizeObserver(updateLayout);
                observer.observe(host);
                observer.observe(nav);
            }
        })
        .catch(error => {
            console.error('文章导航加载失败:', error);
        });
})();
