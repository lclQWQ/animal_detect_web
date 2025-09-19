document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.section-content');

    // 初始状态：只显示首页内容
    contentSections.forEach(section => {
        if (section.id !== 'home-section') {
            section.style.display = 'none';
        } else {
            section.style.display = 'block';
        }
    });

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();

            // 更新导航激活状态
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');

            // 显示目标内容区域
            const targetId = this.getAttribute('data-target');
            showContentSection(targetId);
        });
    });

    // 页面切换函数
    function showContentSection(sectionId) {
        contentSections.forEach(section => {
            section.style.display = 'none';
            section.classList.remove('active');
        });

        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.style.display = 'block';
            targetSection.classList.add('active');

            // 特殊处理：如果是识别页面，尝试加载历史记录（但不强制）
            if (sectionId === 'recognition-section' && typeof loadRecognitionHistory === 'function') {
                loadRecognitionHistory();
            }
        } else {
            // 如果找不到目标区域，默认显示首页
            document.getElementById('home-section').style.display = 'block';
            document.getElementById('home-section').classList.add('active');
        }
    }

    // 暴露函数到全局作用域
    window.showContentSection = showContentSection;
});