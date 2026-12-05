/**
 * 密码生成工具函数
 * 提供安全随机数、字符打乱、键盘序列/重复字符/弱模式检测、
 * 复杂度校验与熵值计算
 */

/**
 * 使用Web Crypto API生成密码学安全的随机数
 * @param {number} min - 最小值（包含）
 * @param {number} max - 最大值（包含）
 * @returns {number} 生成的随机整数
 */
function getSecureRandom(min, max) {
    const range = max - min + 1;
    const bytes = new Uint32Array(1);
    // 拒绝采样上限：Uint32 取值空间为 [0, 0x100000000)，
    // 截断到 range 的整数倍可保证模运算后分布严格均匀（无模偏差）
    const maxNum = Math.floor(0x100000000 / range) * range;
    // 在Web Worker中使用self.crypto，在主线程中使用window.crypto
    const cryptoObj = typeof self !== 'undefined' ? self.crypto : window.crypto;

    do {
        cryptoObj.getRandomValues(bytes);
    } while (bytes[0] >= maxNum);

    return min + (bytes[0] % range);
}

/**
 * 检查密码是否包含键盘序列
 * @param {string} password - 待检查的密码
 * @param {Array<string>} sequences - 键盘序列列表
 * @returns {boolean} 是否包含键盘序列
 */
function hasKeyboardSequence(password, sequences) {
    const lowerPass = password.toLowerCase();
    return sequences.some(seq => lowerPass.includes(seq));
}

/**
 * 检查密码是否包含连续重复字符
 * @param {string} password - 待检查的密码
 * @returns {boolean} 是否包含连续重复字符
 */
function hasRepeatingChars(password) {
    // 任意字符连续出现 3 次及以上都视为重复模式（不再用白名单字符类，避免漏检 - # 等符号）
    return /(.)\1{2,}/.test(password);
}

/**
 * 检查密码是否匹配弱密码模式
 * @param {string} password - 待检查的密码
 * @param {Array<RegExp>} patterns - 弱密码模式列表
 * @returns {boolean} 是否匹配弱密码模式
 */
function matchesWeakPattern(password, patterns) {
    return patterns.some(pattern => pattern.test(password));
}

/**
 * 检查密码复杂度：大小写字母必含，数字/符号按开关要求必含
 * @param {string} password - 待检查的密码
 * @param {{includeNumbers?: boolean, includeSymbols?: boolean}} options - 字符类型开关
 * @returns {boolean} 是否满足全部已启用的字符类别要求
 */
function checkComplexity(password, options = {}) {
    const {
        includeNumbers = PASSWORD_POLICY.defaultIncludeNumbers,
        includeSymbols = PASSWORD_POLICY.defaultIncludeSymbols
    } = options;

    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);

    const hasNumber = !includeNumbers || /[0-9]/.test(password);
    // 由 CHARSET.symbols 构造字符类，避免两处维护符号集合；转义正则元字符
    const symbolPattern = new RegExp(`[${CHARSET.symbols.replace(/[\\\]^-]/g, '\\$&')}]`);
    const hasSymbol = !includeSymbols || symbolPattern.test(password);

    return hasUpper && hasLower && hasNumber && hasSymbol;
}

// 在全局作用域中暴露变量
self.getSecureRandom = getSecureRandom;
self.hasKeyboardSequence = hasKeyboardSequence;
self.hasRepeatingChars = hasRepeatingChars;
self.matchesWeakPattern = matchesWeakPattern;
self.checkComplexity = checkComplexity;