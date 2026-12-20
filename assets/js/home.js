// 首页按钮与问候语
(function () {
    var button1 = document.getElementById("button1");
    var button2 = document.getElementById("button2");
    var button3 = document.getElementById("button3");
    var button4 = document.getElementById("button4");

    if (button1) {
        button1.addEventListener("click", function () {
            window.location.href = "/pages/guessnum.html";
        });
    }

    if (button2) {
        button2.addEventListener("click", function () {
            window.location.href = "/pages/factorize.html";
        });
    }

    if (button3) {
        button3.addEventListener("click", function () {
            window.location.href = "/blog/";
        });
    }

    if (button4) {
        button4.addEventListener("click", function () {
            window.location.href = "https://vdse.bdstatic.com//192d9a98d782d9c74c96f09db9378d93.mp4";
        });
    }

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
