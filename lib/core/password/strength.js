/**
 * 密码强度评估工具类 V2.0
 * 提供密码强度评估、诊断和优化建议功能
 */

// 翻译辅助：优先使用全局 i18n，未初始化时回退为翻译键
const translate = (key) => (
    typeof window !== 'undefined' && typeof window.t === 'function' ? window.t(key) : key
);

/**
 * 构造键盘连续序列正则
 *
 * 注意：旧实现写成 /[qwerty|asdf|zxcv]{4,}/ 是字符类而非序列选择，
 * 只要出现 4 个来自该字符集合的字符就会命中（"west"/"qwea"/"dsaz" 全部误判）。
 * 这里改为「行内连续子串」的真实序列检测，并同时覆盖倒序与数字行。
 *
 * @param {string[]} rows - 键盘行（按物理相邻顺序书写）
 * @param {number} minRun - 触发检测的最短连续长度
 * @returns {RegExp}
 */
function buildKeyboardPattern(rows, minRun = 4) {
    const parts = [];
    for (const row of rows) {
        for (const seq of [row, row.split('').reverse().join('')]) {
            for (let i = 0; i + minRun <= seq.length; i++) {
                parts.push(seq.slice(i, i + minRun));
            }
        }
    }
    return new RegExp(`(${parts.join('|')})`, 'i');
}

// QWERTY 三行字母 + 数字行（数字 0/1 虽被生成器排除，仍用于评估外部密码）
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '234567890'];

class PasswordStrength {
    // 密码强度等级定义
    static STRENGTH_LEVELS = [
        { threshold: 40, label: "weak" },
        { threshold: 60, label: "medium" },
        { threshold: 80, label: "strong" },
        { threshold: 95, label: "very-strong" }
    ];

    // 评分维度权重
    static SCORE_WEIGHTS = {
        characterDiversity: 0.35,  // 字符多样性
        effectiveLength: 0.35,    // 有效长度
        patternSecurity: 0.30,    // 模式安全性
    };

    /**
     * 评估密码强度
     * @param {string} password - 待评估的密码
     * @returns {Object} 评估结果
     */
    static evaluateStrength(password) {
        if (!password) {
            return {
                score: 0,
                level: this.STRENGTH_LEVELS[0],
                suggestions: [translate('strengthEmptyPassword')],
                entropy: 0
            };
        }

        // 计算各维度得分
        const characterDiversityScore = this.evaluateCharacterDiversity(password);
        const effectiveLengthScore = this.evaluateEffectiveLength(password);
        const patternSecurityResult = this.evaluatePatternSecurity(password);

        // 使用预定义的权重计算综合得分
        const score = (
            characterDiversityScore * this.SCORE_WEIGHTS.characterDiversity +
            effectiveLengthScore * this.SCORE_WEIGHTS.effectiveLength +
            patternSecurityResult.score * this.SCORE_WEIGHTS.patternSecurity
        );

        // 获取强度等级
        const level = this.getStrengthLevel(score);

        // 使用固定的通用建议
        const suggestions = [translate('strengthSuggestion')];

        return {
            score: Math.round(Math.min(100, score)),
            level,
            suggestions,
            entropy: this.calculateEntropy(password)
        };
    }

    /**
     * 评估字符多样性得分
     * @private
     */
    static evaluateCharacterDiversity(password) {
        const typeStats = {
            upper: (password.match(/[A-Z]/g) || []).length,
            lower: (password.match(/[a-z]/g) || []).length,
            number: (password.match(/[0-9]/g) || []).length,
            // 符号集合与 charset.js 的 CHARSET.symbols 保持一致（- 为合法符号）
            symbol: (password.match(/[!@#$%^&*_+=?-]/g) || []).length
        };

        // 类型存在性得分（0-40分）
        const existenceScore = Object.values(typeStats).filter(v => v > 0).length * 10;

        // 分布均衡性得分（0-60分）
        const totalChars = password.length;
        const distributionScore = Object.values(typeStats).reduce((score, count) => 
            score + (count / totalChars >= 0.15 ? 15 : 0), 0);

        return Math.min(100, existenceScore + distributionScore);
    }

    /**
     * 评估有效长度得分
     * @private
     */
    static evaluateEffectiveLength(password) {
        const length = password.length;
        if (length >= 15) return 100;
        if (length <= 8) return 0;
        return ((length - 8) / 7) * 100;
    }

    /**
     * 评估模式安全性得分
     * @private
     */
    static PATTERN_DEFINITIONS = {
        KEYBOARD_SEQUENCE: [buildKeyboardPattern(KEYBOARD_ROWS), "keyboardSequence"],
        DATE_FORMAT: [/(19|20)\d{2}[-\/](0[1-9]|1[0-2])[-\/](0[1-9]|[12][0-9]|3[01])/, "dateFormat"],
        REPEATED_CHARS: [/(.)\1{3,}/, "repeatedChars"]
    };

    // 常见弱单词（用于检测字典词攻击风险）
    static WEAK_WORDS = [
        'password', 'admin', 'welcome', 'login', 'user', 'name',
        'beijing', 'shanghai', 'guangzhou', 'shenzhen',
        'hello', 'world', 'love', 'money', 'happy',
        'dragon', 'monkey', 'master', 'super', 'secret',
        'iloveyou', 'letmein', 'abc123', '123456', '654321'
    ];

    /**
     * 将谐音替换字符还原为字母，用于检测变形后的字典词
     * 例：be1jing → beijing, p@ssw0rd → password
     */
    static reverseLeet(text) {
        return text
            .replace(/0/g, 'o')
            .replace(/1/g, 'i')
            .replace(/3/g, 'e')
            .replace(/\$/g, 's')
            .replace(/@/g, 'a')
            .replace(/8/g, 'b')
            .replace(/9/g, 'g')
            .replace(/7/g, 't')
            .replace(/2/g, 'z')
            .toLowerCase();
    }

    static evaluatePatternSecurity(password) {
        let score = 100;
        const risks = [];

        // 检查各种模式
        for (const [key, [pattern, label]] of Object.entries(this.PATTERN_DEFINITIONS)) {
            if (pattern.test(password)) {
                score -= 25;
                risks.push(label);
            }
        }

        // 检测常见弱单词（还原谐音替换后检测）
        const normalized = this.reverseLeet(password);
        for (const word of this.WEAK_WORDS) {
            if (normalized.includes(word)) {
                score -= 12;
                risks.push('weakWord');
                break; // 只扣一次，避免过度惩罚
            }
        }

        return {
            score: Math.max(0, score),
            risks
        };
    }

    /**
     * 获取密码强度等级
     * @private
     */
    static getStrengthLevel(score) {
        for (const level of this.STRENGTH_LEVELS) {
            if (score <= level.threshold) {
                return level;
            }
        }
        return this.STRENGTH_LEVELS[this.STRENGTH_LEVELS.length - 1];
    }

    /**
     * 计算密码熵值
     * @private
     */
    static calculateEntropy(password) {
        // 只累加密码中实际出现的字符类别，
        // 旧实现用 Math.max(26, size) 会把纯数字密码按 26 字符集计算，明显高估
        let size = 0;
        if (/[a-z]/.test(password)) size += 26;
        if (/[A-Z]/.test(password)) size += 26;
        if (/[0-9]/.test(password)) size += 10;
        if (/[^a-zA-Z0-9]/.test(password)) size += 12;
        // 用乘法形式等价表达 len * log2(size)，避免 Math.pow 在长密码下溢出为 Infinity
        return password.length * Math.log2(Math.max(2, size));
    }
}

export default PasswordStrength; 