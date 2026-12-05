/**
 * 生成偏好配置模块
 * 负责密码长度、数字开关、符号开关的读取、应用与保存（chrome.storage.sync）
 */

import { getDOMElements } from './init.js';

// 默认配置（与 HTML 初始值、Worker 共用 PASSWORD_POLICY）
const DEFAULT_CONFIG = {
    passwordLength: PASSWORD_POLICY.defaultLength,
    includeNumbers: PASSWORD_POLICY.defaultIncludeNumbers,
    includeSymbols: PASSWORD_POLICY.defaultIncludeSymbols
};

// 保存当前配置到本地存储
export const saveConfig = () => {
    try {
        const {
            passwordLength,
            includeNumbers,
            includeSymbols
        } = getDOMElements();

        const length = normalizePasswordLength(passwordLength?.value);
        const config = {
            // 统一存数字，避免 storage 里出现字符串与数字混用
            passwordLength: length,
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

        const safeLength = normalizePasswordLength(config.passwordLength);
        // 仅接受布尔值，避免 storage 中的字符串 "false" 被 checkbox 当作 truthy
        const safeNumbers = typeof config.includeNumbers === 'boolean'
            ? config.includeNumbers
            : DEFAULT_CONFIG.includeNumbers;
        const safeSymbols = typeof config.includeSymbols === 'boolean'
            ? config.includeSymbols
            : DEFAULT_CONFIG.includeSymbols;

        // 更新密码长度：归一化后同时写入 slider 与数值标签，避免显示不一致
        if (passwordLength && lengthValue) {
            passwordLength.value = safeLength;
            lengthValue.textContent = safeLength;
        }

        // 更新数字/符号选项
        if (includeNumbers) {
            includeNumbers.checked = safeNumbers;
        }
        if (includeSymbols) {
            includeSymbols.checked = safeSymbols;
        }

        // 存储值与归一化结果不一致（越界、类型异常或缺失字段）时静默回写；
        // 必须在所有控件回填完成后执行，避免把旧的复选框状态写入
        const needsWriteBack =
            config.passwordLength !== safeLength ||
            config.includeNumbers !== safeNumbers ||
            config.includeSymbols !== safeSymbols;
        if (needsWriteBack) {
            saveConfig();
        }
    } catch (error) {
        console.error('Failed to apply config:', error);
    }
};
