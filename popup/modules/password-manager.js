/**
 * 密码管理模块 V2.0
 * 负责处理popup界面的密码生成和强度评估
 *
 * V2.0 变更：移除记忆种子选择与易记密码生成逻辑，仅保留随机密码生成
 */

import { getDOMElements } from './init.js';
import passwordService from '../../lib/core/password/passwordService.js';

// 密码服务初始化状态
let isInitialized = false;

/**
 * 初始化密码管理功能
 */
export const initializePasswordManager = () => {
    if (isInitialized) return;

    // 注册密码生成成功回调
    passwordService.onPasswordGenerated((password, strengthResult) => {
        window.__passwordValid = true;
        const { passwordOutput, copyButton } = getDOMElements();
        // 复制按钮可用性集中在此处维护
        if (copyButton) {
            copyButton.disabled = false;
        }
        if (passwordOutput) {
            passwordOutput.value = password;
            // 更新密码强度UI
            updatePasswordStrengthUI(strengthResult);
        }
    });

    // 注册密码生成错误回调
    passwordService.onPasswordError((message) => {
        window.__passwordValid = false;
        const { passwordOutput, copyButton } = getDOMElements();
        if (copyButton) {
            copyButton.disabled = true;
        }
        if (passwordOutput) {
            passwordOutput.value = window.t('generationFailed', message);
            showSecurityWarning(true, window.t('generationFailed', message));
        }
    });

    // 注册强度评估回调
    passwordService.onStrengthEvaluated((strengthResult) => {
        updatePasswordStrengthUI(strengthResult);
    });

    isInitialized = true;
};

/**
 * 生成密码
 */
export const generatePassword = () => {
    const { passwordOutput, passwordLength, includeNumbers, includeSymbols } = getDOMElements();

    // 验证必需的DOM元素是否存在
    if (!passwordOutput) {
        console.error('Password output element not found');
        return;
    }

    // 显示正在生成状态
    window.__passwordValid = false;
    passwordOutput.value = window.t('generatingPassword', window.t('generatingRandom'));

    try {
        // 获取参数，使用默认值防止错误
        const length = parseInt(passwordLength?.value || '12');
        const useNumbers = includeNumbers?.checked !== false; // 默认为true
        const useSymbols = includeSymbols?.checked || false;

        // 验证参数有效性，使用安全的默认值
        const safeLength = (isNaN(length) || length < 8 || length > 26) ? 12 : length;

        // 使用密码服务生成随机密码
        passwordService.generateRandomPassword(safeLength, useNumbers, useSymbols);
    } catch (error) {
        console.error('Password generation error:', error);
        passwordOutput.value = window.t('generationRetry');
        showSecurityWarning(true, window.t('generationRetry'));
    }
};

/**
 * 更新密码强度UI显示
 * @param {Object} strengthResult - 密码强度评估结果
 */
export const updatePasswordStrengthUI = (strengthResult) => {
    const { strengthBar, strengthLabel } = getDOMElements();

    if (!strengthBar || !strengthLabel) {
        console.error('Strength indicator element not found');
        return;
    }

    // 更新强度指示器
    const segments = strengthBar.querySelectorAll('.strength-segment');

    // 根据密码强度评分确定激活的段数与状态
    const score = strengthResult.score;
    let activeSegments = 0;
    if (score <= 40) {
        activeSegments = 1;
    } else if (score <= 60) {
        activeSegments = 2;
    } else if (score <= 80) {
        activeSegments = 3;
    } else {
        activeSegments = 4;
    }

    // 颜色由 CSS 依据 data-state 统一管理，JS 仅切换状态与激活段
    const states = ['weak', 'fair', 'good', 'excellent'];
    strengthBar.dataset.state = states[activeSegments - 1];
    segments.forEach((segment, index) => {
        segment.classList.toggle('active', index < activeSegments);
    });

    // 更新强度标签
    strengthLabel.querySelector('.entropy').textContent = `${window.i18n.getTranslation('entropy')}: ${Math.round(strengthResult.entropy)} bits`;
    strengthLabel.querySelector('.level').textContent = window.i18n.getTranslation(strengthResult.level.label);
};

/**
 * 显示安全警告
 * @param {boolean} show - 是否显示警告
 * @param {string} message - 警告消息
 * @param {string} type - 提示类型：success | error | info
 */
// Toast 状态图标映射
const TOAST_ICONS = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
};

export const showSecurityWarning = (show, message = null, type = 'error') => {
    const securityWarning = document.getElementById('securityWarning');
    // 清除现有的计时器
    if (window.securityWarningTimer) {
        clearTimeout(window.securityWarningTimer);
        window.securityWarningTimer = null;
    }

    if (securityWarning) {
        if (show) {
            // 清理旧状态类
            securityWarning.classList.remove('success', 'error', 'info');
            // 添加当前状态类
            securityWarning.classList.add(type);
            // 注入图标 + 文案
            const icon = TOAST_ICONS[type] || TOAST_ICONS.info;
            securityWarning.innerHTML = `<span class="toast-icon">${icon}</span><span>${message || ''}</span>`;
            securityWarning.classList.add('show');
            // 2秒后自动消失
            window.securityWarningTimer = setTimeout(() => {
                securityWarning.classList.remove('show');
                window.securityWarningTimer = null;
            }, 2000);
        } else {
            securityWarning.classList.remove('show');
        }
    }
};
