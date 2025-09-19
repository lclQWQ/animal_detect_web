document.addEventListener('DOMContentLoaded', function () {
    // 获取页面元素
    const recognitionUploadTrigger = document.getElementById('recognitionUploadTrigger');
    const recognitionFileInput = document.getElementById('recognitionFileInput');
    const homepageFileInput = document.getElementById('fileInput');
    const homepageUploadTrigger = document.getElementById('uploadTrigger');

    // 检查用户登录状态
    function checkLoginStatus() {
        const userData = sessionStorage.getItem('animal_user');
        return !!userData;
    }

    // 通用文件上传处理函数
    function handleFileUpload(fileInput) {
        return new Promise((resolve) => {
            fileInput.click();

            fileInput.addEventListener('change', function (e) {
                if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];

                    // 验证文件类型和大小
                    if (!file.type.match('image.*')) {
                        alert('请上传图片文件（JPG/PNG格式）');
                        return;
                    }

                    if (file.size > 5 * 1024 * 1024) {
                        alert('图片大小不能超过5MB');
                        return;
                    }

                    const reader = new FileReader();

                    reader.onload = function (event) {
                        resolve({
                            file: file,
                            dataUrl: event.target.result
                        });
                    };

                    reader.readAsDataURL(file);
                }
            });
        });
    }

    // 识别页面上传处理
    recognitionUploadTrigger.addEventListener('click', async function () {
        // 检查登录状态
        if (!checkLoginStatus()) {
            alert('请先登录后再上传图片');
            return;
        }

        const fileData = await handleFileUpload(recognitionFileInput);
        if (!fileData) return;

        // 确保切换到识别页面
        if (!document.getElementById('recognition-section').classList.contains('active')) {
            document.querySelector('.nav-link[data-target="recognition-section"]').click();
        }

        // 延迟执行以确保页面切换完成
        setTimeout(() => {
            displayUploadedImage(fileData.dataUrl);
            startRecognition(fileData.file);
        }, 100);
    });

    // 首页上传处理
    if (homepageUploadTrigger) {
        homepageUploadTrigger.addEventListener('click', async function () {
            // 检查登录状态
            if (!checkLoginStatus()) {
                alert('请先登录后再上传图片');
                return;
            }

            const fileData = await handleFileUpload(homepageFileInput);
            if (!fileData) return;

            // 切换到识别页面
            document.querySelector('.nav-link[data-target="recognition-section"]').click();

            // 延迟执行以确保页面切换完成
            setTimeout(() => {
                displayUploadedImage(fileData.dataUrl);
                startRecognition(fileData.file);
            }, 100);
        });
    }

    // 显示上传的图片
    function displayUploadedImage(dataUrl) {
        const previewPlaceholder = document.getElementById('previewPlaceholder');
        const recognitionImage = document.getElementById('recognitionImage');
        const resultPlaceholder = document.getElementById('resultPlaceholder');

        // 隐藏占位符
        previewPlaceholder.style.display = 'none';
        if (resultPlaceholder) resultPlaceholder.style.display = 'none';

        // 显示图片
        recognitionImage.src = dataUrl;
        recognitionImage.style.display = 'block';
    }

    // 开始识别过程
    function startRecognition(file) {
        // 显示加载状态
        document.getElementById('recognitionLoading').style.display = 'flex';
        document.getElementById('animalDetails').style.display = 'none';

        // 获取当前用户信息
        const userData = sessionStorage.getItem('animal_user');
        if (!userData) {
            alert('用户信息丢失，请重新登录');
            // 隐藏加载状态
            document.getElementById('recognitionLoading').style.display = 'none';
            return;
        }

        const user = JSON.parse(userData);
        // 调试输出：检查用户信息
        console.log("用户信息:", user);
        console.log("用户ID:", user.id, typeof user.id);

        // 转换图片为base64
        const reader = new FileReader();

        reader.onload = function (event) {
            const imageData = event.target.result;

            fetch('/recognition/upload/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCSRFToken()
                },
                body: JSON.stringify({
                    id: user.id,  // 确保是数字ID
                    image: imageData
                })
            })
                .then(response => {
                    // 首先检查HTTP状态码
                    if (response.status === 400) {
                        // 如果是400错误，尝试获取详细的错误信息
                        return response.json().then(errorData => {
                            throw new Error(errorData.message || '请求参数错误');
                        });
                    }
                    if (!response.ok) {
                        throw new Error(`HTTP错误! 状态码: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    if (data.success) {
                        // 显示识别结果
                        displayRecognitionResult(data.recognition_result);
                    } else {
                        // 显示错误信息
                        alert('识别失败: ' + data.message);
                        resetPreview();
                    }
                })
                .catch(error => {
                    console.error('识别请求出错:', error);
                    alert('错误: ' + error.message);
                    resetPreview();
                });
        };

        reader.readAsDataURL(file);
    }

    // 重置预览区域
    function resetPreview() {
        document.getElementById('previewPlaceholder').style.display = 'block';
        document.getElementById('recognitionImage').style.display = 'none';
        document.getElementById('recognitionLoading').style.display = 'none';
    }

    // 添加获取CSRF token的函数
    function getCSRFToken() {
        // 从cookie中获取CSRF token
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue || '';
    }

    // 显示识别结果
    function displayRecognitionResult(result) {
        // 隐藏加载状态
        document.getElementById('recognitionLoading').style.display = 'none';

        const animalDetails = document.getElementById('animalDetails');
        animalDetails.style.display = 'block';

        // 填充结果数据
        animalDetails.innerHTML = `
        <h2 class="animal-name">${result.animal_name}</h2>
        
        <div class="animal-confidence">
            <span class="confidence-text">识别置信度：</span>
            <span class="confidence-percent">${Math.round(result.confidence * 100)}%</span>
            <div class="confidence-bar">
                <div class="confidence-value" style="width: ${result.confidence * 100}%"></div>
            </div>
        </div>
        
        <div class="animal-info-section">
            <h3 class="info-title">物种信息</h3>
            <p class="info-content">${result.description}</p>
        </div>
    `;

        // 添加动画效果
        setTimeout(() => {
            const confidenceValue = document.querySelector('.confidence-value');
            confidenceValue.style.width = `${Math.round(result.confidence * 100)}%`;
        }, 100);
    }

    // 如果当前是识别页面，初始化状态
    if (document.getElementById('recognition-section').classList.contains('active')) {
        // 确保占位符可见
        document.getElementById('previewPlaceholder').style.display = 'block';
        document.getElementById('resultPlaceholder').style.display = 'block';
    }


});