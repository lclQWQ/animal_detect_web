document.addEventListener('DOMContentLoaded', function () {
    // 获取注册相关DOM元素
    const registerBtn = document.getElementById('registerBtn');
    const registerModal = document.getElementById('registerModal');
    const loginModal = document.getElementById('loginModal');
    const closeRegisterModal = document.getElementById('closeRegisterModal');
    const registerForm = document.getElementById('registerForm');
    const toLogin = document.getElementById('toLogin');

// 注册表单字段
    const regUsername = document.getElementById('regUsername');
    const regPhone = document.getElementById('regPhone');
    const regPassword = document.getElementById('regPassword');
    const regConfirmPassword = document.getElementById('regConfirmPassword');

// 错误提示元素
    const regUsernameError = document.getElementById('regUsernameError');
    const regPhoneError = document.getElementById('regPhoneError');
    const regPasswordError = document.getElementById('regPasswordError');
    const regConfirmPasswordError = document.getElementById('regConfirmPasswordError');

// 提交按钮和加载动画
    const submitRegister = document.getElementById('submitRegister');
    const registerSpinner = document.getElementById('registerSpinner');

// 注册按钮点击事件
    registerBtn.addEventListener('click', function () {
        registerModal.classList.add('active');
        regUsername.focus();
    });

// 关闭注册模态框
    closeRegisterModal.addEventListener('click', function () {
        registerModal.classList.remove('active');
        resetRegisterForm();
    });

// 点击模态框外部关闭
    registerModal.addEventListener('click', function (e) {
        if (e.target === registerModal) {
            registerModal.classList.remove('active');
            resetRegisterForm();
        }
    });

// 去登录链接
    toLogin.addEventListener('click', function (e) {
        e.preventDefault();
        registerModal.classList.remove('active');
        loginModal.classList.add('active');
        resetRegisterForm();
    });

// 重置注册表单
    function resetRegisterForm() {
        registerForm.reset();
        regUsernameError.textContent = '';
        regPhoneError.textContent = '';
        regPasswordError.textContent = '';
        regConfirmPasswordError.textContent = '';
    }


// 注册表单验证
    function validateRegisterForm() {
        let isValid = true;

        // 重置错误信息
        regUsernameError.textContent = '';
        regPhoneError.textContent = '';
        regPasswordError.textContent = '';
        regConfirmPasswordError.textContent = '';

        // 验证用户名
        const username = regUsername.value.trim();
        if (!username) {
            regUsernameError.textContent = '用户名不能为空';
            isValid = false;
        } else if (username.length < 4 || username.length > 20) {
            regUsernameError.textContent = '用户名长度需在4-20个字符之间';
            isValid = false;
        }

        // 验证手机号
        const phone = regPhone.value.trim();
        const phonePattern = /^1[3-9]\d{9}$/;
        if (!phone) {
            regPhoneError.textContent = '手机号不能为空';
            isValid = false;
        } else if (!phonePattern.test(phone)) {
            regPhoneError.textContent = '手机号格式不正确';
            isValid = false;
        }

        // 验证密码
        const password = regPassword.value;
        if (!password) {
            regPasswordError.textContent = '密码不能为空';
            isValid = false;
        } else if (password.length < 6) {
            regPasswordError.textContent = '密码长度至少为6位';
            isValid = false;
        }

        // 验证确认密码
        const confirmPassword = regConfirmPassword.value;
        if (!confirmPassword) {
            regConfirmPasswordError.textContent = '请确认密码';
            isValid = false;
        } else if (password !== confirmPassword) {
            regConfirmPasswordError.textContent = '两次输入的密码不一致';
            isValid = false;
        }

        return isValid;
    }

// 注册表单提交事件
    registerForm.addEventListener('submit', function (e) {
        e.preventDefault();

        if (!validateRegisterForm()) return;

        // 显示加载状态
        submitRegister.disabled = true;
        registerSpinner.style.display = 'block';
        submitRegister.querySelector('span').textContent = '注册中...';

        const username = regUsername.value.trim();
        const phone = regPhone.value.trim();
        const password = regPassword.value;
        const confirmPassword = regConfirmPassword.value;

        // 构建请求数据
        const requestData = {
            username: username,
            phone_number: phone,
            password: password,
            confirm_password: confirmPassword
        };

        // 发送注册请求到Django后端 - 使用正确的URL路径
        fetch('/users/register/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')  // 获取CSRF token
            },
            body: JSON.stringify(requestData)
        })
            .then(response => {
                if (!response.ok) {
                    // 如果响应不是2xx，尝试解析错误信息
                    return response.json().then(err => {
                        throw err;
                    });
                }
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    // 注册成功处理
                    alert(`注册成功！欢迎 ${username}，请登录您的账户。`);
                    registerModal.classList.remove('active');
                    resetRegisterForm();
                    // 自动跳转到登录
                    loginModal.classList.add('active');
                } else {
                    // 根据错误类型精细化处理
                    if (data.message.includes('用户名已被注册')) {
                        regUsernameError.textContent = data.message;
                        regUsername.focus();
                    } else if (data.message.includes('手机号已被注册')) {
                        regPhoneError.textContent = data.message;
                        regPhone.focus();
                    } else if (data.message.includes('密码不一致')) {
                        regConfirmPasswordError.textContent = data.message;
                        regConfirmPassword.focus();
                    } else {
                        // 其他错误统一处理
                        alert(`注册失败: ${data.message}`);
                    }
                }
            })
            .catch(error => {
                // 处理网络错误或服务器错误
                console.error('注册错误:', error);
                alert(`注册失败: ${error.message || '服务器错误'}`);
            })
            .finally(() => {
                // 重置按钮状态
                submitRegister.disabled = false;
                registerSpinner.style.display = 'none';
                submitRegister.querySelector('span').textContent = '注册';
            });
    });

// 获取CSRF token的辅助函数
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }
});