/**
 * 密码生成 Web Worker
 * 在后台线程使用 Web Crypto API 生成随机密码，并执行复杂度、
 * 键盘序列、连续重复、弱词与熵值校验
 */

// 使用传统方式加载依赖（字符集与安全工具）
importScripts(
    '/lib/core/password/charset.js',
    '/lib/core/password/utils.js'
);

/**
 * 生成符合安全要求的随机密码
 * @param {Object} options - 密码生成选项
 * @param {number} options.length - 密码长度（会被归一化到策略允许范围）
 * @param {boolean} options.includeNumbers - 是否包含数字
 * @param {boolean} options.includeSymbols - 是否包含符号
 * @returns {string} 生成的密码
 */
function generateSecurePassword(options = {}) {
    const length = normalizePasswordLength(options.length);
    const includeNumbers = options.includeNumbers === true;
    const includeSymbols = options.includeSymbols === true;

    // 确保至少包含一个大写字母、一个小写字母
    let requiredChars = [
        CHARSET.uppercase[getSecureRandom(0, CHARSET.uppercase.length - 1)],
        CHARSET.lowercase[getSecureRandom(0, CHARSET.lowercase.length - 1)]
    ];

    // 根据选项添加必需的数字和符号
    if (includeNumbers) {
        requiredChars.push(CHARSET.numbers[getSecureRandom(0, CHARSET.numbers.length - 1)]);
    }
    if (includeSymbols) {
        requiredChars.push(CHARSET.symbols[getSecureRandom(0, CHARSET.symbols.length - 1)]);
    }

    // 计算剩余需要生成的字符数（归一化后的长度必然 >= 必填字符数）
    const remainingLength = length - requiredChars.length;

    // 构建完整字符集
    let charset = CHARSET.uppercase + CHARSET.lowercase;
    if (includeNumbers) charset += CHARSET.numbers;
    if (includeSymbols) charset += CHARSET.symbols;

    // 安全规则自检；超过最大尝试次数仍不满足时抛出错误，避免极端条件下无限重试
    for (let attempt = 0; attempt < PASSWORD_POLICY.maxGenerationAttempts; attempt++) {
        // 生成剩余字符
        let remainingChars = '';
        for (let i = 0; i < remainingLength; i++) {
            const index = getSecureRandom(0, charset.length - 1);
            remainingChars += charset[index];
        }

        // 将必需字符和剩余字符合并并打乱顺序
        let password = [...requiredChars, ...remainingChars];
        for (let i = password.length - 1; i > 0; i--) {
            const j = getSecureRandom(0, i);
            [password[i], password[j]] = [password[j], password[i]];
        }
        password = password.join('');

        const passed =
            !hasKeyboardSequence(password, KEYBOARD_SEQUENCES) &&
            !hasRepeatingChars(password) &&
            !matchesWeakPattern(password, WEAK_PATTERNS) &&
            checkComplexity(password, { includeNumbers, includeSymbols });

        if (passed) return password;
    }

    const error = new Error('Failed to generate a password satisfying safety rules');
    error.code = 'generationFailed';
    throw error;
}

// 监听主线程消息
self.addEventListener('message', (e) => {
    const { type, options, requestId } = e.data;

    try {
        if (type !== 'generate') {
            const error = new Error(`Unsupported generation type: ${type}`);
            error.code = 'unsupportedType';
            throw error;
        }
        self.postMessage({ type: 'success', requestId, password: generateSecurePassword(options) });
    } catch (error) {
        self.postMessage({
            type: 'error',
            requestId,
            code: error.code || 'generationFailed',
            message: error.message
        });
    }
});
