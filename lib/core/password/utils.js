/**
 * 共享工具函数 V2.0
 * 提供密码生成器所需的通用工具函数和安全性检查方法
 * 
 * 主要功能：
 * 1. 安全随机数生成：使用Web Crypto API生成高质量随机数
 * 2. 字符串操作：随机字符选择、字符串打乱等
 * 3. 密码安全性检查：包含多重验证机制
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
 * 检查密码复杂度
 * @param {string} password - 待检查的密码
 * @returns {boolean} 密码是否满足复杂度要求
 */
function checkComplexity(password, options = {}) {
    const { includeNumbers = true, includeSymbols = true } = options;
    
    // 基本要求：必须包含大小写字母
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    
    // 根据选项检查数字和符号
    const hasNumber = !includeNumbers || /[0-9]/.test(password);
    // 符号集合必须与 charset.js 的 CHARSET.symbols 保持一致（末尾的 - 需转义或置于末尾）
    const hasSymbol = !includeSymbols || /[!@#$%^&*_+=?-]/.test(password);
    
    // 所有启用的要求都必须满足
    return hasUpper && hasLower && hasNumber && hasSymbol;
}

/**
 * 计算密码熵值
 * @param {string} password - 待计算的密码
 * @param {number} charsetSize - 字符集大小
 * @returns {number} 密码熵值
 */
function calculateEntropy(password, charsetSize) {
    return Math.log2(Math.pow(charsetSize, password.length));
}

// 在全局作用域中暴露变量
self.getSecureRandom = getSecureRandom;
self.hasKeyboardSequence = hasKeyboardSequence;
self.hasRepeatingChars = hasRepeatingChars;
self.matchesWeakPattern = matchesWeakPattern;
self.checkComplexity = checkComplexity;
self.calculateEntropy = calculateEntropy; 