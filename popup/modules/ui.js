/**
 * UI交互模块 V2.0
 * 负责处理界面交互和事件监听
 *
 * V2.0 变更：移除密码模式切换与易记模式相关控件的事件绑定
 */

import { getDOMElements } from './init.js';
import { saveConfig } from './config.js';
import { generatePassword, showSecurityWarning } from './password-manager.js';

// 初始化事件监听器，返回 Promise（等待种子列表加载完成）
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
    // 更新长度值显示
    lengthValue.textContent = event.target.value;
    // 更新配置
    saveConfig();
    // 生成新密码
    generatePassword();
};

// 处理密码选项更改
const handleOptionChange = () => {
    // 保存新配置
    saveConfig();
    // 生成新密码
    generatePassword();
};
