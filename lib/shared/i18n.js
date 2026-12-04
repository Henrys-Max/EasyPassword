/**
 * 国际化支持模块 V2.0
 * 提供多语言支持功能，支持中英文切换
 *
 * 更新说明：
 * 1. V2.0 移除易记模式（记忆种子/变形强度/站点标记）相关词条
 * 2. 保留 data-i18n / data-i18n-title / data-i18n-aria-label /
 *    data-i18n-placeholder / data-i18n-alt 属性驱动
 */

// 语言配置
const translations = {
    'zh_CN': {
        appName: 'Easy Password',
        appDescription: '不联网、不存密码的强口令生成器',
        refreshTooltip: '生成新密码',
        copyTooltip: '复制密码',
        passwordLength: '长度',
        includeNumbers: '数字',
        includeSymbols: '符号',
        copied: '已复制！',
        copiedToClipboard: '已复制到剪贴板',
        copyFailed: '复制失败',
        copy: '复制',
        entropy: '熵值',
        weak: '弱',
        medium: '中',
        strong: '强',
        'very-strong': '极强',

        // 反馈页面
        feedbackTitle: '意见反馈',
        feedbackDesc: '告诉我们你的想法，帮助 Easy Password 变得更好',
        feedbackTypeLabel: '反馈类型',
        feedbackTypeSuggestion: '功能建议',
        feedbackTypeBug: '问题反馈',
        feedbackTypeOther: '其他',
        feedbackContentLabel: '反馈内容',
        feedbackContentPlaceholder: '请描述你遇到的问题或建议...',
        feedbackContentHint: '反馈内容为必填项',
        feedbackSubmit: '提交反馈',
        feedbackSuccess: '感谢反馈，我们会认真阅读',
        feedbackErrorEmpty: '请输入反馈内容',
        settingsProductName: '产品名称',
        settingsVersion: '产品版本',
        settingsTitle: 'EasyPassword - 反馈',
        settingsButtonTitle: '反馈',
        settingsButtonAlt: '反馈',
        refreshButtonAlt: '刷新',
        aboutPrivacyNote: '本扩展在本机生成密码，不联网、不上传，也不会保存任何生成的密码。',

        // 弹出窗口
        popupTitle: 'EasyPassword - 密码生成器',

        // 通用
        initializing: '正在初始化...',
        initFailed: '初始化失败：{0}',
        generatingPassword: '正在生成{0}密码...',
        generatingRandom: '随机',
        generationFailed: '生成失败: {0}',
        generationRetry: '生成失败，请重试',
        copyInvalidPassword: '无法复制：密码无效',
        copyUnavailable: '复制功能暂时不可用，请稍后再试',
        errorOccurred: '出现错误：{0}',
        unknownError: '未知错误',
        strengthEmptyPassword: '请输入密码',
        strengthSuggestion: '建议使用12位以上的密码，包含大小写字母、数字和特殊符号',
        workerError: '密码生成服务异常，请刷新页面重试',
        workerTimeout: '密码生成超时，请刷新页面重试',
        errorUnsupportedType: '不支持的密码生成类型',
        errorGenerationFailed: '密码生成失败，请重试'
    },
    'en_US': {
        appName: 'Easy Password',
        appDescription: 'A strong password generator that runs offline and stores nothing',
        refreshTooltip: 'Generate New Password',
        copyTooltip: 'Copy Password',
        passwordLength: 'Length',
        includeNumbers: 'Numbers',
        includeSymbols: 'Symbols',
        copied: 'Copied!',
        copiedToClipboard: 'Copied to clipboard',
        copyFailed: 'Copy Failed',
        copy: 'Copy',
        entropy: 'Entropy',
        weak: 'Weak',
        medium: 'Medium',
        strong: 'Strong',
        'very-strong': 'Very Strong',

        // Feedback Page
        feedbackTitle: 'Feedback',
        feedbackDesc: 'Tell us what you think and help make Easy Password better',
        feedbackTypeLabel: 'Feedback Type',
        feedbackTypeSuggestion: 'Suggestion',
        feedbackTypeBug: 'Bug Report',
        feedbackTypeOther: 'Other',
        feedbackContentLabel: 'Feedback',
        feedbackContentPlaceholder: 'Describe the issue or suggestion...',
        feedbackContentHint: 'Feedback content is required',
        feedbackSubmit: 'Submit Feedback',
        feedbackSuccess: 'Thanks for your feedback — we read every message',
        feedbackErrorEmpty: 'Please enter your feedback content',
        settingsProductName: 'Product Name',
        settingsVersion: 'Version',
        settingsTitle: 'EasyPassword - Feedback',
        settingsButtonTitle: 'Feedback',
        settingsButtonAlt: 'Feedback',
        refreshButtonAlt: 'Refresh',
        aboutPrivacyNote: 'Passwords are generated locally on this device. Nothing is sent over the network, and no generated password is ever stored.',

        // Popup
        popupTitle: 'EasyPassword - Password Generator',

        // Common
        initializing: 'Initializing...',
        initFailed: 'Initialization failed: {0}',
        generatingPassword: 'Generating {0} password...',
        generatingRandom: 'Random',
        generationFailed: 'Generation failed: {0}',
        generationRetry: 'Generation failed, please retry',
        copyInvalidPassword: 'Cannot copy: invalid password',
        copyUnavailable: 'Copy is temporarily unavailable, please try later',
        errorOccurred: 'Error occurred: {0}',
        unknownError: 'Unknown error',
        strengthEmptyPassword: 'Please enter a password',
        strengthSuggestion: 'Use at least 12 characters with upper/lower case letters, numbers and symbols',
        workerError: 'Password service error, please refresh and retry',
        workerTimeout: 'Password generation timed out, please refresh and retry',
        errorUnsupportedType: 'Unsupported password generation type',
        errorGenerationFailed: 'Password generation failed, please retry'
    }
};

// 当前语言
let currentLanguage = 'en_US';

// 设置语言
function setLanguage(lang) {
    // 标准化语言代码
    const normalizedLang = lang.startsWith('zh') ? 'zh_CN' : 'en_US';
    if (translations[normalizedLang]) {
        currentLanguage = normalizedLang;
        document.documentElement.lang = normalizedLang === 'zh_CN' ? 'zh-CN' : 'en';
        updatePageTranslations();
    }
}

// 获取翻译文本
function getTranslation(key) {
    return translations[currentLanguage][key] || key;
}

// 带参数替换的翻译（{0}, {1} 等占位符）
function formatTranslation(key, ...args) {
    let text = translations[currentLanguage][key] || key;
    args.forEach((arg, i) => {
        text = text.replace(`{${i}}`, arg);
    });
    return text;
}

// 更新页面翻译
function updatePageTranslations() {
    // 更新data-i18n属性的元素
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        element.textContent = getTranslation(key);
    });

    // 更新data-i18n-title属性的元素
    document.querySelectorAll('[data-i18n-title]').forEach(element => {
        const key = element.getAttribute('data-i18n-title');
        element.title = getTranslation(key);
    });

    // 更新data-i18n-aria-label属性的元素（图标按钮等无文本控件）
    document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
        const key = element.getAttribute('data-i18n-aria-label');
        element.setAttribute('aria-label', getTranslation(key));
    });

    // 更新data-i18n-placeholder属性的元素
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
        const key = element.getAttribute('data-i18n-placeholder');
        element.placeholder = getTranslation(key);
    });

    // 更新data-i18n-alt属性的元素
    document.querySelectorAll('[data-i18n-alt]').forEach(element => {
        const key = element.getAttribute('data-i18n-alt');
        element.alt = getTranslation(key);
    });
}

// 初始化国际化
function initI18n() {
    // 检测浏览器语言，默认使用英语
    const browserLang = navigator.language || 'en';
    setLanguage(browserLang);
}

// 模块脚本在 DOM 解析完成后执行：若 DOM 已就绪则立即初始化，
// 保证 popup.js 调用 window.t() 时语言已确定
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
} else {
    initI18n();
}

// t() 快捷方法：支持无参数和有参数两种形式
//   t('key')        → getTranslation(key)
//   t('key', a, b)  → formatTranslation(key, a, b)
const t = (key, ...args) => {
    return args.length ? formatTranslation(key, ...args) : getTranslation(key);
};

// 导出函数
window.i18n = {
    setLanguage,
    getTranslation,
    formatTranslation,
    updatePageTranslations,
    t
};

// 全局快捷方式
window.t = t;
