import { getContext } from "/scripts/extensions.js";
import { event_types, eventSource } from "/script.js";
import { ConfigManager } from "./ConfigManager.js";
import { SceneBuilder } from "./SceneBuilder.js";
import { ImageGenerator } from "./ImageGenerator.js";
import { UIManager } from "./UIManager.js";

console.log('🤖 SmartAssistant模块加载中...');

export class SmartAssistant {
    constructor() {
        console.log('🤖 SmartAssistant构造函数执行中...');
        this.initialized = false;
    }
    
    async initialize() {
        if (this.initialized) {
            console.log('🤖 SmartAssistant已初始化');
            return;
        }
        
        try {
            console.log('🤖 SmartAssistant开始初始化...');
            this.context = getContext();
            
            // 等待必要的依赖
            await this.waitForDependencies();
            
            console.log('🤖 初始化ConfigManager...');
            this.configManager = new ConfigManager();
            
            console.log('🤖 初始化SceneBuilder...');
            this.sceneBuilder = new SceneBuilder(this.context, this.configManager);
            
            console.log('🤖 初始化ImageGenerator...');
            this.imageGenerator = new ImageGenerator(this.context, this.configManager);
            
            console.log('🤖 初始化UIManager...');
            this.uiManager = new UIManager(
                this.context,
                this.configManager,
                this.sceneBuilder,
                this.imageGenerator
            );
            
            // 添加自动生图事件监听
            setTimeout(() => {
                this.addAutoImageGenListener();
            }, 1000);
            
            this.initialized = true;
            console.log('✅ 智能创作助手加载完成');
            
        } catch (error) {
            console.error('❌ 智能创作助手初始化失败:', error);
            this.showError('扩展初始化失败', error.message);
        }
    }
    
    async waitForDependencies() {
        return new Promise((resolve) => {
            const check = () => {
                if (typeof getContext !== 'undefined') {
                    resolve();
                } else {
                    setTimeout(check, 100);
                }
            };
            check();
        });
    }
    
    showError(title, message) {
        console.error(title + ':', message);
        if (typeof toastr !== 'undefined') {
            toastr.error(message, title);
        }
    }
    
    // 添加自动生图事件监听
    addAutoImageGenListener() {
        try {
            // 监听消息接收事件
            if (eventSource && event_types && event_types.MESSAGE_RECEIVED) {
                eventSource.on(event_types.MESSAGE_RECEIVED, (messageId) => {
                    this.handleNewMessage(messageId);
                });
                console.log('✅ 自动生图事件监听器已注册');
            } else {
                console.warn('⚠️ 事件系统不可用，自动生图功能可能无法正常工作');
            }
        } catch (error) {
            console.error('❌ 注册自动生图事件监听器失败:', error);
        }
    }
    
    // 处理新消息
    async handleNewMessage(messageId) {
        try {
            // 检查是否启用了自动生成功能
            const config = this.configManager.config;
            if (!config.imageGen.auto_generate) {
                return; // 自动生成功能未启用
            }
            
            // 获取最新消息
            const chat = this.context.chat;
            if (!chat || chat.length === 0) return;
            
            const latestMessage = chat[chat.length - 1];
            
            // 检查是否为AI消息
            if (latestMessage.is_user) return; // 用户消息不处理
            
            // 检查生图模式
            if (config.imageGen.auto_gen_mode === 'tag_only') {
                // 仅当消息包含<>标签时生成图片
                const tagRegex = /<[^>]+>.*?<\/[^>]+>/;
                if (!tagRegex.test(latestMessage.mes)) {
                    return; // 没有标签，不生成图片
                }
            }
            
            console.log('🤖 触发自动生图功能');
            
            // 延迟一点时间确保消息完全渲染
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 生成图片提示词
            const prompt = this.imageGenerator.buildPrompt();
            
            // 检查API配置
            const apiConfig = this.configManager.config.imageGen.api_config;
            if (!apiConfig.endpoint) {
                throw new Error('API地址未配置');
            }
            
            // 生成图片
            const result = await this.imageGenerator.generateImage(prompt);
            
            if (result.success && result.imageUrls.length > 0) {
                // 将图片插入到消息中
                const imageMarkdown = result.imageUrls.map(url => `![image](${url})`).join('\n');
                
                // 更新消息内容
                latestMessage.mes += '\n\n' + imageMarkdown;
                
                // 触发界面更新 - 修复：使用正确的保存方法而不是不存在的updateChat()
                await this.imageGenerator.saveChat();
                
                console.log('✅ 图片已成功生成并插入到消息中');
            }
        } catch (error) {
            console.error('❌ 自动生图过程中发生错误:', error);
            // 显示错误提示给用户
            if (typeof toastr !== 'undefined') {
                toastr.error(`自动生图失败: ${error.message}`, '错误');
            } else {
                alert(`自动生图失败: ${error.message}`);
            }
        }
    }
}