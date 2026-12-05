/**
 * DOM 引用模块
 * 统一获取并校验弹出窗口所需的元素，供其他模块共享
 */

// DOM元素声明
let passwordOutput, copyButton, refreshButton, passwordLength;
let lengthValue, includeNumbers, includeSymbols;

// 密码强度指示器元素
let strengthBar, strengthLabel;

// 初始化DOM元素
const initializeDOMElements = () => {
    try {
        passwordOutput = document.getElementById('passwordOutput');
        
        if (!passwordOutput) {
            throw new Error('Password output element not found');
        }

        // 立即设置初始状态
        window.__passwordValid = false;
        passwordOutput.value = window.t('initializing');

        // 初始化其他DOM元素
        copyButton = document.getElementById('copyButton');
        refreshButton = document.getElementById('refreshButton');
        passwordLength = document.getElementById('passwordLength');
        lengthValue = document.getElementById('lengthValue');
        includeNumbers = document.getElementById('includeNumbers');
        includeSymbols = document.getElementById('includeSymbols');

        // 长度范围以 PASSWORD_POLICY 为准，避免 HTML 属性与生成逻辑各自维护
        if (passwordLength) {
            passwordLength.min = String(PASSWORD_POLICY.minLength);
            passwordLength.max = String(PASSWORD_POLICY.maxLength);
        }

        // 初始化密码强度相关元素
        strengthBar = document.querySelector('.strength-segments');
        strengthLabel = document.getElementById('strengthLabel');

        // 验证所有必需的DOM元素
        if (!copyButton || !refreshButton || !passwordLength || 
            !lengthValue || !includeNumbers || !includeSymbols || !strengthBar || 
            !strengthLabel) {
            throw new Error('Some required DOM elements not found');
        }

        return {
            passwordOutput,
            copyButton,
            refreshButton,
            passwordLength,
            lengthValue,
            includeNumbers,
            includeSymbols,
            strengthBar,
            strengthLabel
        };
    } catch (error) {
        console.error('DOM element initialization failed:', error);
        if (passwordOutput) {
            passwordOutput.value = window.t('initFailed', error.message);
        }
        throw error;
    }
};

// 导出获取DOM元素的函数
export const getDOMElements = () => {
    if (!passwordOutput) {
        return initializeDOMElements();
    }
    return {
        passwordOutput,
        copyButton,
        refreshButton,
        passwordLength,
        lengthValue,
        includeNumbers,
        includeSymbols,
        strengthBar,
        strengthLabel
    };
};