// 首页问候语
(function () {
    // 获取当前时间
    var now = new Date();
    var hours = now.getHours();

    // 根据时间设置问候语
    var greetingElement = document.getElementById('greeting');
    var welcomeText = "";

    if (hours >= 7 && hours < 11) {
        welcomeText = "早上好";
    } else if (hours >= 11 && hours < 12) {
        welcomeText = "中午好";
    } else if (hours >= 12 && hours < 18) {
        welcomeText = "下午好";
    } else {
        welcomeText = "晚上好";
    }

    greetingElement.innerText = welcomeText + "! 欢迎来到我的网站";
    document.title = "Courage Luo 的网站 - " + welcomeText;
})();
