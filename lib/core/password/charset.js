/**
 * 字符集与安全规则常量
 * 字符集排除易混淆字符（I/l/1、O/0），符号兼顾安全与输入便利
 */

const CHARSET = {
    uppercase: 'ABCDEFGHJKLMNPQRSTUVWXYZ',  // 排除易混淆的I和O
    lowercase: 'abcdefghijkmnpqrstuvwxyz',   // 排除易混淆的l和o
    numbers: '23456789',                     // 排除易混淆的0和1
    symbols: '!@#$%^&*_+-=?'                 // 精选的特殊符号
};

// 键盘序列模式（用于检测和防止）
const KEYBOARD_SEQUENCES = [
    'qwe', 'wer', 'ert', 'rty', 'tyu', 'yui', 'uio', 'iop',
    'asd', 'sdf', 'dfg', 'fgh', 'ghj', 'hjk', 'jkl',
    'zxc', 'xcv', 'cvb', 'vbn', 'bnm'
];

// 弱密码模式（简化版，实际应用中应该使用更完整的弱密码库）
const WEAK_PATTERNS = [
    /^123/, /^abc/, /password/i, /admin/i, /user/i, /login/i
];

// 生成策略：UI、配置存储与 Worker 共用的唯一事实来源
const PASSWORD_POLICY = Object.freeze({
    minLength: 8,
    maxLength: 26,
    defaultLength: 15,
    defaultIncludeNumbers: true,
    defaultIncludeSymbols: false,
    maxGenerationAttempts: 100
});

/**
 * 将任意输入归一化为合法长度；非法值回退默认长度，越界值钳制到边界
 * @param {*} value - 原始长度
 * @returns {number} 8–26 之间的整数
 */
function normalizePasswordLength(value) {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return PASSWORD_POLICY.defaultLength;
    return Math.min(PASSWORD_POLICY.maxLength, Math.max(PASSWORD_POLICY.minLength, parsed));
}

// 在全局作用域中暴露变量（Worker 通过 importScripts 使用，弹出页通过普通 script 引入）
self.CHARSET = CHARSET;
self.KEYBOARD_SEQUENCES = KEYBOARD_SEQUENCES;
self.WEAK_PATTERNS = WEAK_PATTERNS;
self.PASSWORD_POLICY = PASSWORD_POLICY;
self.normalizePasswordLength = normalizePasswordLength;