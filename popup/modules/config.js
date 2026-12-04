/**
 * 配置管理模块 V2.0
 * 负责处理用户配置的保存、加载和同步
 *
 * V2.0 变更：移除易记模式相关配置（变形强度、分隔符、站点标记、选中种子），
 * 仅保留随机密码的长度与字符类型配置。
 */

import { getDOMElements } from './init.js';

// 默认配置
const DEFAULT_CONFIG = {
    passwordLength: 15,
    includeNumbers: true,
    includeSymbols: false
};

// 保存当前配置到本地存储
export const saveConfig = () => {
    try {
        const {
            passwordLength,
            includeNumbers,
            includeSymbols
        } = getDOMElements();

        const length = parseInt(passwordLength?.value, 10);
        const config = {
            // 统一存数字，避免 storage 里出现字符串与数字混用
            passwordLength: Number.isNaN(length) ? DEFAULT_CONFIG.passwordLength : length,
            includeNumbers: includeNumbers?.checked ?? DEFAULT_CONFIG.includeNumbers,
            includeSymbols: includeSymbols?.checked ?? DEFAULT_CONFIG.includeSymbols
        };

        // 使用Chrome存储API保存配置
        chrome.storage.sync.set({ passwordConfig: config }, () => {
            if (chrome.runtime.lastError) {
                console.error('Failed to save config:', chrome.runtime.lastError.message);
            }
        });
    } catch (error) {
        console.error('Failed to save config:', error);
    }
};

// 从本地存储加载配置
// 返回 Promise，便于调用方在配置应用完成后再生成密码，避免异步竞态
export const loadSavedConfig = () => {
    return new Promise((resolve) => {
        try {
            chrome.storage.sync.get('passwordConfig', (data) => {
                if (chrome.runtime.lastError) {
                    console.error('Failed to read config:', chrome.runtime.lastError.message);
                    applyConfig(DEFAULT_CONFIG);
                    resolve();
                    return;
                }
                const savedConfig = data.passwordConfig || DEFAULT_CONFIG;
                applyConfig(savedConfig);
                resolve();
            });
        } catch (error) {
            console.error('Failed to load config:', error);
            // 使用默认配置
            applyConfig(DEFAULT_CONFIG);
            resolve();
        }
    });
};

// 应用配置到界面
const applyConfig = (config) => {
    try {
        const {
            passwordLength,
            lengthValue,
            includeNumbers,
            includeSymbols
        } = getDOMElements();

        // 更新密码长度
        if (passwordLength && lengthValue) {
            const length = parseInt(config.passwordLength, 10);
            const safeLength = Number.isNaN(length) ? DEFAULT_CONFIG.passwordLength : length;
            passwordLength.value = safeLength;
            lengthValue.textContent = safeLength;
        }

        // 更新数字选项
        if (includeNumbers) {
            includeNumbers.checked = config.includeNumbers ?? DEFAULT_CONFIG.includeNumbers;
        }

        // 更新符号选项
        if (includeSymbols) {
            includeSymbols.checked = config.includeSymbols ?? DEFAULT_CONFIG.includeSymbols;
        }
    } catch (error) {
        console.error('Failed to apply config:', error);
    }
};
