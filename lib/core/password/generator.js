/**
 * 密码生成器 Worker 封装
 * 负责任务投递、初始化重试、队列与超时保护，并把 Worker 错误码翻译后广播
 */

// 翻译辅助：优先使用全局 i18n，未初始化或缺少词条时回退为提供的默认文案
const translate = (key, fallback) => {
    const text = (typeof window !== 'undefined' && typeof window.t === 'function')
        ? window.t(key)
        : key;
    return (!text || text === key) ? (fallback === undefined ? key : fallback) : text;
};

// Worker 错误码 → i18n 键
// Worker 内没有 i18n 上下文，只能回传稳定的错误码，由主线程负责翻译
const WORKER_ERROR_KEYS = {
    unsupportedType: 'errorUnsupportedType',
    generationFailed: 'errorGenerationFailed'
};

/**
 * 把 Worker 错误码翻译为当前界面语言
 * @param {string} code - Worker 回传的错误码
 * @param {string} fallbackMessage - Worker 提供的开发者兜底信息
 * @returns {string} 面向用户的提示
 */
const translateWorkerError = (code, fallbackMessage) => {
    const key = WORKER_ERROR_KEYS[code];
    if (key) {
        return translate(key, fallbackMessage);
    }
    return translate('errorGenerationFailed', fallbackMessage || 'Password generation failed, please retry');
};

class PasswordGenerator {
    constructor() {
        // 初始化Web Worker
        this.workerInitialized = false;
        this.pendingTasks = [];

        // 任务代次：每次生成请求递增，用于丢弃已被新请求取代的旧结果
        this.requestSeq = 0;
        this.latestRequestId = 0;

        // Worker 构造是同步操作，直接初始化，避免首个任务排队
        this.initWorker();
    }

    /**
     * 初始化Web Worker处理密码生成
     * @private
     */
    initWorker() {
        try {
            this.worker = new Worker('/lib/core/password/worker.js');

            // 处理Web Worker消息
            this.worker.onmessage = (e) => {
                const { type, password, message, code, requestId } = e.data;

                // 过期请求的结果直接丢弃，避免快速调整参数时旧密码覆盖新密码
                if (requestId !== undefined && requestId !== this.latestRequestId) {
                    return;
                }

                if (type === 'success') {
                    // 触发密码生成成功事件
                    const event = new CustomEvent('passwordGenerated', {
                        detail: { password }
                    });
                    window.dispatchEvent(event);
                } else if (type === 'error') {
                    // 错误码在主线程翻译，避免英文界面出现中文提示
                    const userMessage = translateWorkerError(code, message);
                    console.error('Password generation failed:', code || message);
                    // 触发错误事件
                    const event = new CustomEvent('passwordError', {
                        detail: { message: userMessage, code }
                    });
                    window.dispatchEvent(event);
                }
            };

            // 处理Web Worker错误
            this.worker.onerror = (error) => {
                console.error('Web Worker error:', error);
                this._emitError(translate('workerError', 'Password service error, please refresh and retry'));

                // 尝试重新初始化Worker
                this.workerInitialized = false;
                setTimeout(() => {
                    this.initWorker();
                }, 1000);
            };

            // 标记Worker已初始化
            this.workerInitialized = true;

            // 处理等待中的任务
            if (this.pendingTasks.length > 0) {
                this.pendingTasks.forEach(task => {
                    this.worker.postMessage(task);
                });
                this.pendingTasks = [];
            }
        } catch (error) {
            console.error('Failed to initialize Web Worker:', error);
            this._emitError(translate('workerError', 'Password service error, please refresh and retry'));

            // 标记初始化失败，稍后重试
            this.workerInitialized = false;
            setTimeout(() => {
                this.initWorker();
            }, 1000);
        }
    }

    /**
     * 触发密码生成错误事件
     * @private
     * @param {string} message - 面向用户的错误信息
     */
    _emitError(message) {
        window.dispatchEvent(new CustomEvent('passwordError', {
            detail: { message }
        }));
    }

    /**
     * 向Worker发送任务；Worker未就绪时先入队并设置超时保护
     * @private
     * @param {Object} message - Worker任务消息
     */
    _postMessage(message) {
        // 检查Worker是否已初始化
        if (!this.workerInitialized || !this.worker) {
            this.pendingTasks.push(message);

            // 如果Worker完全未初始化，尝试初始化
            if (!this.worker) {
                this.initWorker();
            }

            // 超时保护：避免任务永久滞留
            setTimeout(() => {
                if (this.pendingTasks.includes(message)) {
                    console.warn('Worker initialization timed out');
                    this.pendingTasks = this.pendingTasks.filter(task => task !== message);
                    this._emitError(translate('workerTimeout', 'Password generation timed out, please refresh and retry'));
                }
            }, 3000);

            return;
        }

        // Worker已就绪，直接发送消息
        try {
            this.worker.postMessage(message);
        } catch (error) {
            console.error('Failed to post message to Worker:', error);
            this._emitError(translate('workerError', 'Password service error, please refresh and retry'));
        }
    }

    /**
     * 生成随机密码
     * @param {number} length - 密码长度
     * @param {boolean} includeNumbers - 是否包含数字
     * @param {boolean} includeSymbols - 是否包含符号
     */
    generateRandomPassword(length, includeNumbers, includeSymbols) {
        const requestId = ++this.requestSeq;
        this.latestRequestId = requestId;

        // Worker 尚未就绪时只保留最新任务，避免排队一串过期请求
        if (!this.workerInitialized) {
            this.pendingTasks = [];
        }

        this._postMessage({
            type: 'generate',
            requestId,
            options: { length, includeNumbers, includeSymbols }
        });
    }
}

export default PasswordGenerator;
