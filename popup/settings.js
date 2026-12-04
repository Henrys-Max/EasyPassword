/**
 * EasyPassword 意见反馈页脚本 V3.0
 *
 * 功能：
 *   1. 展示产品名称与版本（从 manifest.json 动态读取）
 *   2. 提供反馈表单：类型选择 + 反馈内容，含必填校验与字数统计
 *   3. 提交事件暂未接入后端/上报通道，校验通过后仅提示成功
 */

// ==============================
// i18n 快捷方法
// ==============================
const t = (key, ...args) => {
    if (window.i18n) {
        return args.length ? window.i18n.formatTranslation(key, ...args) : window.i18n.getTranslation(key);
    }
    return key;
};

// ==============================
// 产品信息
// ==============================
function displayProductInfo() {
    const manifest = chrome.runtime.getManifest();

    const nameEl = document.getElementById('aboutProductName');
    const versionEl = document.getElementById('aboutVersion');

    if (nameEl) {
        nameEl.textContent = manifest.name || 'Easy Password';
    }
    if (versionEl) {
        versionEl.textContent = 'v' + (manifest.version || '2.0');
    }
}

// ==============================
// 表单提示
// ==============================
function showMessage(text, type) {
    const messageEl = document.getElementById('feedbackMessage');
    if (!messageEl) return;

    messageEl.textContent = text;
    messageEl.classList.remove('is-success', 'is-error');
    if (type) {
        messageEl.classList.add('is-' + type);
    }
    messageEl.hidden = false;
}

function clearMessage() {
    const messageEl = document.getElementById('feedbackMessage');
    if (!messageEl) return;

    messageEl.textContent = '';
    messageEl.classList.remove('is-success', 'is-error');
    messageEl.hidden = true;
}

// ==============================
// 表单交互
// ==============================
function setupFeedbackForm() {
    const form = document.getElementById('feedbackForm');
    const typeEl = document.getElementById('feedbackType');
    const contentEl = document.getElementById('feedbackContent');
    const countEl = document.getElementById('feedbackCount');
    const submitBtn = document.getElementById('feedbackSubmit');
    const hintEl = document.querySelector('.field-hint');

    if (!form || !typeEl || !contentEl || !countEl || !submitBtn) return;

    // 字数统计
    const updateCount = () => {
        countEl.textContent = contentEl.value.length + '/' + contentEl.maxLength;
    };
    contentEl.addEventListener('input', () => {
        updateCount();
        contentEl.classList.remove('is-invalid');
        if (hintEl) {
            hintEl.classList.remove('is-error');
            hintEl.textContent = t('feedbackContentHint');
        }
        clearMessage();
    });
    updateCount();

    // 提交
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        clearMessage();

        const content = contentEl.value.trim();
        if (!content) {
            contentEl.classList.add('is-invalid');
            contentEl.focus();
            if (hintEl) {
                hintEl.classList.add('is-error');
                hintEl.textContent = t('feedbackErrorEmpty');
            }
            showMessage(t('feedbackErrorEmpty'), 'error');
            return;
        }

        // TODO: 反馈提交事件暂置空，后续在此处接入上报通道
        // 待上报数据结构：{ type: typeEl.value, content, createdAt }
        submitBtn.disabled = true;
        showMessage(t('feedbackSuccess'), 'success');

        // 提交后重置表单
        form.reset();
        updateCount();
        window.setTimeout(() => {
            submitBtn.disabled = false;
        }, 800);
    });
}

// ==============================
// 启动
// ==============================
// i18n.js 与 settings.js 均为模块脚本，按文档顺序执行，
// 执行到此处时 window.i18n 已就绪
function init() {
    document.title = t('settingsTitle');
    displayProductInfo();
    setupFeedbackForm();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
