document.addEventListener('DOMContentLoaded', function () {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const loginModal = document.getElementById('loginModal');
    const registerModal = document.getElementById('registerModal');
    const closeModal = document.getElementById('closeModal');
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const login_usernameError = document.getElementById('login_usernameError');
    const login_passwordError = document.getElementById('login_passwordError');
    const submitLogin = document.getElementById('submitLogin');
    const loginSpinner = document.getElementById('loginSpinner');
    const toRegister = document.getElementById('toRegister');
    const userDropdown = document.getElementById('userDropdown');
    const usernameDisplay = document.getElementById('usernameDisplay');
    const authButtons = document.getElementById('authButtons');
    const logoutBtn = document.getElementById('logoutBtn');


    // 检查登录状态
    function checkLoginStatus() {

        const userData = sessionStorage.getItem('animal_user');
        if (userData) {
            try {
                const user = JSON.parse(userData);
                updateUserUI(user.username);
                return true;
            } catch (e) {
                console.error('解析用户信息失败:', e);
                sessionStorage.removeItem('animal_user');
            }
        }
        return false;
    }

// 更新用户界面
    function updateUserUI(username) {
        // 隐藏登录按钮
        authButtons.style.display = 'none';

        // 更新下拉菜单显示
        usernameDisplay.textContent = username;
        userDropdown.style.display = 'block';


    }

    // 注销用户
    function logoutUser() {
        sessionStorage.removeItem('animal_user');

        // 恢复原始按钮显示
        authButtons.style.display = 'block';
        userDropdown.style.display = 'none';


        // 显示注销成功消息
        showNotification('您已成功注销');
        //刷新页面
        location.reload();
    }

    // 添加注销按钮事件监听
    logoutBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (confirm('确定要注销吗？')) {
            logoutUser();
        }
    });

    // 显示通知
    function showNotification(message, isSuccess = true) {
        // 实际项目中可以用更美观的通知组件
        alert(message);
    }

    // 登录按钮点击事件
    loginBtn.addEventListener('click', function () {
        loginModal.classList.add('active');
        usernameInput.focus();
        resetLoginForm();
    });

    // 注册按钮点击事件
    registerBtn.addEventListener('click', function () {
        // 如果是注销按钮状态
        if (registerBtn.classList.contains('btn-logout')) {
            if (confirm('确定要注销吗？')) {
                logoutUser();
            }
            return;
        }

        // 否则显示注册模态框
        const registerModal = document.getElementById('registerModal');
        registerModal.classList.add('active');
    });

    // 关闭模态框
    closeModal.addEventListener('click', function () {
        loginModal.classList.remove('active');
        resetLoginForm();
    });

    // 点击模态框外部关闭
    loginModal.addEventListener('click', function (e) {
        if (e.target === loginModal) {
            loginModal.classList.remove('active');
            resetLoginForm();
        }
    });
    // 注册链接
    toRegister.addEventListener('click', function (e) {
        e.preventDefault();
        loginModal.classList.remove('active');
        registerModal.classList.add('active');
        resetLoginForm();
    });

    // 表单验证
    function validateForm() {
        let isValid = true;

        // 重置错误信息
        login_usernameError.style.display = 'none';
        login_passwordError.style.display = 'none';

        // 验证用户名
        const identifier = usernameInput.value.trim();
        if (!identifier) {
            login_usernameError.textContent = '请输入用户名或手机号';
            login_usernameError.style.display = 'block';
            isValid = false;
        } else if (identifier.length < 4) {
            login_usernameError.textContent = '用户名或手机号格式不正确';
            login_usernameError.style.display = 'block';
            isValid = false;
        }

        // 验证密码
        const password = passwordInput.value;
        if (!password) {
            login_passwordError.textContent = '请输入密码';
            login_passwordError.style.display = 'block';
            isValid = false;
        } else if (password.length < 6) {
            login_passwordError.textContent = '密码长度至少为6位';
            login_passwordError.style.display = 'block';
            isValid = false;
        }

        return isValid;
    }

    // 重置表单
    function resetLoginForm() {
        loginForm.reset();
        login_usernameError.style.display = 'none';
        login_passwordError.style.display = 'none';
    }

    // 登录API
    async function loginUser(identifier, password) {
        const csrfToken = getCsrfToken();
        const response = await fetch('/users/login/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrfToken
            },
            body: JSON.stringify({
                identifier: identifier,
                password: password
            })
        });

        // 如果响应状态不是 200，尝试解析错误信息
        if (!response.ok) {
            let errorData;
            try {
                errorData = await response.json();
            } catch (e) {
                // 如果无法解析 JSON，抛出通用错误
                throw new Error('服务器响应异常，请稍后重试');
            }

            // 抛出后端返回的具体错误信息
            throw new Error(errorData.message || '登录失败，请重试');
        }

        // 解析成功响应
        return await response.json();
    }

    // 获取CSRF token
    function getCsrfToken() {
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue;
    }

    // 表单提交事件
    loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        if (!validateForm()) return;

        // 显示加载状态
        submitLogin.disabled = true;
        loginSpinner.style.display = 'block';
        submitLogin.querySelector('span').textContent = '登录中...';

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        try {
            // 调用登录API
            const response = await loginUser(username, password);

            if (response.success) {
                // 保存用户信息到sessionStorage
                sessionStorage.setItem('animal_user', JSON.stringify({
                    id: response.id,
                    username: response.username,
                    email: response.email
                }));


                // 更新UI
                updateUserUI(response.username);

                // 关闭登录模态框
                loginModal.classList.remove('active');

                // 显示登录成功消息（实际项目中可能需要更友好的UI反馈）
                showNotification('登录成功！欢迎回来，' + response.username);

                // 重置表单
                resetLoginForm();

                // 可能需要刷新页面或重定向
                // window.location.href = '/dashboard/';
            } else {
                // 登录失败处理
                handleLoginError(response.message);
            }
        } catch (error) {
            // 处理登录过程中的错误
            handleLoginError(error.message);
        } finally {
            // 重置按钮状态
            submitLogin.disabled = false;
            loginSpinner.style.display = 'none';
            submitLogin.querySelector('span').textContent = '登录';
        }
    });

    // 处理登录过程中的错误
    function handleLoginError(message) {
        //清除之前的错误信息
        login_usernameError.textContent = '';
        login_usernameError.style.display = 'none';
        login_passwordError.textContent = '';
        login_passwordError.style.display = 'none';

        // 根据错误类型显示不同的错误信息
        if (message.includes('用户不存在') || message.includes('用户名') || message.includes('手机号')) {
            login_usernameError.textContent = message;
            login_usernameError.style.display = 'block';
            usernameInput.focus();
        } else if (message.includes('密码')) {
            login_passwordError.textContent = message;
            login_passwordError.style.display = 'block';
            passwordInput.focus();
        } else {
            login_usernameError.textContent = message;
            login_usernameError.style.display = 'block';
        }
    }


    // 页面加载时检查登录状态
    checkLoginStatus();
});