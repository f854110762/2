import { getContext, extension_settings } from "/scripts/extensions.js";
import { SmartAssistant } from "./modules/SmartAssistant.js";

console.log('🎨 智能创作助手加载中...');

// ===================== 启动 =====================
jQuery(async () => {
    console.log('🚀 智能创作助手开始加载...');
    
    try {
        // 等待页面加载完成
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const assistant = new SmartAssistant();
        await assistant.initialize();
        
        // 全局访问
        window.SmartAssistant = assistant;
        
        console.log('🎉 智能创作助手已就绪');
    } catch (error) {
        console.error('❌ 智能创作助手加载失败:', error);
    }
});