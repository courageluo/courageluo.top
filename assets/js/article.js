// 重新画标题
(function () {
    if (window.bannerTitleDone) return;
    window.bannerTitleDone = true;

    var banner = document.createElement('div');
    banner.className = 'title';

    var img = document.createElement('img');
    img.className = 'title-image';
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        img.src = '/assets/img/title/title-night.svg';
    } else {
        img.src = '/assets/img/title/title-day.svg';
    }
    img.alt = '标题图片';
    banner.appendChild(img);

    var box = document.querySelector('main .rounded-box1');
    var titleText = document.querySelector('h1').innerText;

    const titleContainer = document.createElement('div');
    titleContainer.className = 'title-content';

    const h1 = document.createElement('h1');
    h1.style.textAlign = 'center';
    h1.textContent = titleText;

    const info = document.createElement('p');
    info.id = 'article-info';
    info.innerHTML = `<span id="modified-date"></span>&nbsp;&nbsp;<span id="word-count"></span>`;

    titleContainer.appendChild(h1);
    titleContainer.appendChild(info);
    box.innerHTML = '';
    box.appendChild(titleContainer);

    if (box) {
        banner.appendChild(box);
    }

    document.body.insertBefore(banner, document.body.firstChild);
})();

// 获取修改时间
const currentPath = window.location.pathname;

const pathSegments = currentPath.split('/');
const contentIndex = pathSegments.indexOf('posts');

if (contentIndex !== -1 && contentIndex < pathSegments.length - 1) {
    const articleDir = pathSegments[contentIndex + 1];
    const modifiedElement = document.getElementById('modified-date');
    const modifiedMeta = document.querySelector('meta[name="modified"]');

    if (modifiedElement) {
        if (modifiedMeta && modifiedMeta.content) {
            modifiedElement.textContent = modifiedMeta.content;
        } else {
            const targetUrl = `posts/${articleDir}/`;

            fetch('/blog/articles.json')
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Network response was not ok');
                    }
                    return response.json();
                })
                .then(articles => {
                    const matchedArticle = articles.find(article =>
                        article.url === targetUrl
                    );

                    if (matchedArticle) {
                        modifiedElement.textContent = `${matchedArticle.modified}`;
                    }
                })
                .catch(error => {
                    console.error('Load error:', error);
                });
        }
    }
}

// 字数统计
document.addEventListener('DOMContentLoaded', function () {
    const contentElement = document.querySelector('.content-container');

    if (!contentElement) {
        console.error("No content container found");
        return;
    }

    const cloneElement = contentElement.cloneNode(true);
    // cloneElement.querySelectorAll('pre').forEach(el => el.remove());
    const text = cloneElement.textContent;

    const cleanedText = text
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[\u200B-\u200D\uFEFF]/g, '');

    const cnCharCount = cleanedText.match(/[\u4E00-\u9FA5]/g)?.length || 0;
    const total = cleanedText.split(/\s+/).length + cnCharCount;

    document.getElementById('word-count').textContent = `${total} 字`;
});
