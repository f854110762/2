export class SceneBuilder {
    constructor(context, configManager) {
        this.context = context;
        this.configManager = configManager;
    }
    
    async sendScene(sceneData) {
        try {
            if (typeof window.quickReplyApi === 'undefined') {
                console.error('QuickReplyApi 未找到');
                this.showToast('快速回复扩展未加载', 'error');
                return false;
            }
            
            let sceneText = '';
            sceneData.forEach(row => {
                if (row.type && row.content) {
                    sceneText += `${row.type}：${row.content}\n`;
                }
            });
            
            if (!sceneText.trim()) {
                this.showToast('请至少填写一个场景内容', 'error');
                return false;
            }
            
            const tempName = 'scene_' + Date.now();
            
            await window.quickReplyApi.createQuickReply('Default', tempName, {
                message: sceneText.trim(),
                title: '场景构建',
                isHidden: true,
                executeOnStartup: false,
                executeOnUser: false,
                executeOnAi: false
            });
            
            await window.quickReplyApi.executeQuickReply('Default', tempName);
            
            setTimeout(() => {
                try {
                    window.quickReplyApi.deleteQuickReply('Default', tempName);
                } catch (e) {}
            }, 1000);
            
            return true;
            
        } catch (error) {
            console.error('发送场景失败:', error);
            this.showToast('发送场景失败: ' + error.message, 'error');
            return false;
        }
    }
    
    showToast(message, type = 'info') {
        if (typeof toastr !== 'undefined') {
            const options = { timeOut: 3000 };
            if (type === 'error') toastr.error(message, '错误', options);
            else if (type === 'success') toastr.success(message, '成功', options);
            else toastr.info(message, '提示', options);
        } else {
            console.log(`${type}: ${message}`);
        }
    }
}