/**
 * 界面交互模块
 * 绑定复制、重新生成、长度滑块与字符类型开关的事件
 */

import { getDOMElements } from './init.js';
import { saveConfig } from './config.js';
import { generatePassword, showSecurityWarning } from './password-manager.js';

// 滑块连续拖动时合并保存与生成，避免高频写 storage.sync 和堆积 Worker 任务
let saveTimer = null;
let generateTimer = null;

const scheduleSaveConfig = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        saveTimer = null;
        saveConfig();
    }, 300);
};

const scheduleGeneratePassword = () => {
    clearTimeout(generateTimer);
    generateTimer = setTimeout(() => {
        generateTimer = null;
        generatePassword();
    }, 120);
};

// 初始化事件监听器
export const initializeEventListeners = async () => {
    try {
        const {
            copyButton,
            refreshButton,
            passwordLength,
            includeNumbers,
            includeSymbols
        } = getDOMElements();

        // 复制按钮事件监听
        copyButton.addEventListener('click', handleCopyPassword);

        // 刷新按钮事件监听
        refreshButton.addEventListener('click', handleRefreshPassword);

        // 密码长度滑块事件监听
        passwordLength.addEventListener('input', handlePasswordLengthChange);

        // 选项更改事件监听
        includeNumbers.addEventListener('change', handleOptionChange);
        includeSymbols.addEventListener('change', handleOptionChange);

        // 密码服务事件的订阅统一放在 password-manager.js，避免重复注册
    } catch (error) {
        console.error('Failed to initialize event listeners:', error);
    }
};

// 处理密码复制按钮点击
const handleCopyPassword = () => {
    const { passwordOutput, copyButton } = getDOMElements();

    // 验证密码状态（使用状态标志替代字符串匹配，避免语言切换导致误判）
    if (!window.__passwordValid || !passwordOutput.value) {
        showSecurityWarning(true, window.i18n.getTranslation('copyInvalidPassword'));
        return;
    }

    try {
        // 复制到剪贴板
        passwordOutput.select();
        document.execCommand('copy');

        // 更新按钮文本指示
        const originalText = copyButton.textContent;
        copyButton.textContent = window.i18n.getTranslation('copied');

        // 显示成功提示
        showSecurityWarning(true, window.i18n.getTranslation('copiedToClipboard'), 'success');

        // 重置按钮文本
        setTimeout(() => {
            copyButton.textContent = originalText;
        }, 2000);
    } catch (error) {
        console.error('Copy password failed:', error);
        showSecurityWarning(true, window.i18n.getTranslation('copyFailed'));
    }
};

// 处理刷新密码按钮点击
const handleRefreshPassword = () => {
    const { refreshButton } = getDOMElements();
    const icon = refreshButton?.querySelector('.refresh-icon');

    // 取消尚未触发的防抖任务，立即响应刷新
    clearTimeout(generateTimer);
    generateTimer = null;

    if (icon) {
        // 重启动画：移除类并强制回流后再添加
        icon.classList.remove('rotate');
        void icon.offsetWidth;
        icon.classList.add('rotate');
        icon.addEventListener('animationend', () => icon.classList.remove('rotate'), { once: true });
    }

    generatePassword();
};

// 处理密码长度变化
const handlePasswordLengthChange = (event) => {
    const { lengthValue } = getDOMElements();
    // 数值标签即时反馈，保存与生成合并到拖动停顿后执行
    lengthValue.textContent = event.target.value;
    scheduleSaveConfig();
    scheduleGeneratePassword();
};

// 处理密码选项更改
const handleOptionChange = () => {
    scheduleSaveConfig();
    scheduleGeneratePassword();
};
