export class ImageGenerator {
    constructor(context, configManager) {
        this.context = context;
        this.configManager = configManager;
        this.logs = [];
    }
    
    // 添加日志记录
    addLog(type, message, data = null) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            type: type, // 'request', 'response', 'info', 'error'
            message: message,
            data: data
        };
        
        this.logs.push(logEntry);
        
        // 限制日志数量，只保留最近的100条
        if (this.logs.length > 100) {
            this.logs.shift();
        }
        
        console.log(`[ImageGenerator][${type}] ${message}`, data);
    }
    
    // 获取所有日志
    getLogs() {
        return this.logs;
    }
    
    // 清空日志
    clearLogs() {
        this.logs = [];
    }
    
    extractRecentMessages(count) {
        const chat = this.context.chat;
        if (!chat || chat.length === 0) return [];
        
        const startIndex = Math.max(0, chat.length - count);
        return chat.slice(startIndex).map(msg => ({
            role: msg.is_user ? 'user' : 'assistant',
            content: msg.mes,
            index: chat.indexOf(msg)
        }));
    }
    
    extractTagContents(messages, tagName) {
        if (!tagName.trim()) return [];
        
        const results = [];
        const tagRegex = new RegExp(`<${tagName}>(.*?)</${tagName}>`, 'g');
        
        messages.forEach((msg, msgIndex) => {
            const lines = msg.content.split('\n');
            lines.forEach((line, lineIndex) => {
                let match;
                while ((match = tagRegex.exec(line)) !== null) {
                    results.push({
                        messageIndex: msgIndex,
                        lineIndex: lineIndex,
                        fullLine: line,
                        tagContent: match[1],
                        fullTag: match[0]
                    });
                }
            });
        });
        
        return results;
    }
    
    buildPrompt(tagContent = null) {
        const config = this.configManager.config.imageGen;
        
        // 获取所有选中的提示词
        let selectedPrompts = [];
        const promptItems = document.querySelectorAll('.prompt-item');
        
        // 如果能找到UI元素，则使用UI中的选中状态
        if (promptItems.length > 0) {
            promptItems.forEach(item => {
                const checkbox = item.querySelector('.prompt-checkbox');
                const textarea = item.querySelector('.prompt-textarea');
                
                if (checkbox && checkbox.checked && textarea) {
                    selectedPrompts.push(textarea.value.trim());
                }
            });
        } else {
            // 否则使用配置中保存的勾选状态
            const prompts = config.custom_prompts || [];
            const checkedStates = config.prompt_checked_states || [];
            
            prompts.forEach((prompt, index) => {
                // 如果对应位置的勾选状态为true，则使用该提示词
                if (checkedStates[index]) {
                    selectedPrompts.push(prompt);
                }
            });
        }
        
        // 将所有选中的提示词组合成一个字符串
        const combinedPrompt = selectedPrompts.join(', ');
        
        let prompt = config.api_config.prompt_template;
        if (!prompt || prompt.trim() === '') {
            prompt = `{{tag_content}}\n{{custom_prompt}}\n\n请生成一张图片并返回Markdown格式的图片链接：![image](URL)`;
        }
        
        if (tagContent) {
            prompt = prompt.replace('{{tag_content}}', tagContent);
        } else {
            const recentMessages = this.extractRecentMessages(config.extract_count);
            const chatHistory = recentMessages.map(msg => `${msg.role}: ${msg.content}`).join('\n');
            prompt = prompt.replace('{{tag_content}}', chatHistory);
        }
        
        prompt = prompt.replace('{{custom_prompt}}', combinedPrompt || '');
        return prompt.trim();
    }
    
    async generateImage(prompt) {
        const config = this.configManager.config.imageGen.api_config;
        
        if (!config.endpoint) throw new Error('API地址未配置');
        if (!config.api_key) throw new Error('API密钥未配置');
        if (!config.model_name) throw new Error('模型名称未配置');
        if (!prompt || prompt.trim() === '') throw new Error('提示词不能为空');
        
        // 清空之前的日志，只保留当前请求的记录
        this.clearLogs();
        
        // 确保使用正确的API端点，去除可能附加的路径
        let baseUrl = config.endpoint;
        if (baseUrl.endsWith('/v1/chat/completions')) {
            baseUrl = baseUrl.replace(/\/v1\/chat\/completions$/, '');
        } else if (baseUrl.endsWith('/chat/completions')) {
            baseUrl = baseUrl.replace(/\/chat\/completions$/, '');
        }
        
        // 确保基础URL末尾没有斜杠
        if (baseUrl.endsWith('/')) {
            baseUrl = baseUrl.slice(0, -1);
        }
        
        // 构造正确的聊天完成API端点
        const apiEndpoint = baseUrl + '/v1/chat/completions';
        
        const requestData = {
            model: config.model_name,
            messages: [{ role: 'user', content: prompt }],
            temperature: config.temperature || 0.7,
            max_tokens: config.max_tokens || 1000,
            stream: false
        };
        
        // 记录请求日志
        this.addLog('info', '开始发送图片生成请求');
        this.addLog('request', '请求配置', {
            endpoint: apiEndpoint,
            model: config.model_name,
            temperature: config.temperature,
            max_tokens: config.max_tokens
        });
        this.addLog('request', '请求数据', requestData);
        
        try {
            const response = await fetch(apiEndpoint, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${config.api_key}`,
                    'Content-Type': 'application/json',
                    ...config.custom_headers
                },
                body: JSON.stringify(requestData)
            });
            
            // 记录响应状态
            this.addLog('info', `收到响应，状态码: ${response.status}`);
            
            if (!response.ok) {
                const errorText = await response.text();
                this.addLog('error', `API请求失败 (${response.status})`, errorText);
                throw new Error(`API请求失败 (${response.status}): ${errorText}`);
            }
            
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const errorText = await response.text();
                this.addLog('error', 'API返回非JSON格式数据', {
                    contentType: contentType,
                    responsePreview: errorText.substring(0, 500) + (errorText.length > 500 ? '...' : '')
                });
                throw new Error(`API返回非JSON格式数据 (Content-Type: ${contentType}): ${errorText.substring(0, 200)}${errorText.length > 200 ? '...' : ''}`);
            }
            
            const data = await response.json();
            this.addLog('response', '原始响应数据', data);
            
            let responseText = '';
            
            if (data.choices && data.choices[0] && data.choices[0].message) {
                responseText = data.choices[0].message.content;
            } else if (data.content) {
                responseText = data.content;
            } else {
                this.addLog('error', 'API返回格式异常', data);
                throw new Error('API返回格式异常');
            }
            
            const imageUrls = this.extractImageUrls(responseText);
            this.addLog('info', `提取到 ${imageUrls.length} 个图片URL`);
            
            if (!imageUrls || imageUrls.length === 0) {
                this.addLog('error', '未找到有效的图片URL', responseText);
                throw new Error('未找到有效的图片URL');
            }
            
            // 将图片URL添加到相册
            this.addToGallery(imageUrls);
            
            this.addLog('info', '图片生成成功');
            
            return {
                success: true,
                imageUrls: imageUrls,
                fullResponse: responseText
            };
        } catch (error) {
            this.addLog('error', '图片生成过程中发生错误', error.message);
            throw error;
        }
    }
    
    extractImageUrls(text) {
        if (!text) return [];
        const urls = [];
        
        // 提取Markdown图片链接
        const markdownMatches = text.match(/!\[.*?\]\((https?:\/\/[^\s)]+)\)/gi);
        if (markdownMatches) {
            for (const match of markdownMatches) {
                const urlMatch = match.match(/!\[.*?\]\((https?:\/\/[^\s)]+)\)/i);
                if (urlMatch && urlMatch[1]) {
                    urls.push(urlMatch[1]);
                }
            }
        }
        
        // 如果没找到Markdown格式，尝试提取纯URL
        if (urls.length === 0) {
            const urlMatches = text.match(/(https?:\/\/[^\s]+\.(jpg|jpeg|png|gif|webp|bmp))/gi);
            if (urlMatches) {
                urls.push(...urlMatches);
            }
        }
        
        return urls;
    }
    
    addToGallery(imageUrls) {
        // 获取现有的图片URL列表
        let galleryImages = this.configManager.config.galleryImages || [];
        
        // 添加新图片URL到列表开头
        galleryImages = [...imageUrls, ...galleryImages];
        
        // 限制相册大小，最多保存100张图片
        if (galleryImages.length > 100) {
            galleryImages = galleryImages.slice(0, 100);
        }
        
        // 保存到配置
        this.configManager.config.galleryImages = galleryImages;
        this.configManager.saveConfig();
    }
    
    async insertImages(messageIndex, tagInfo, imageUrls, isSwipeMode, replaceMode) {
        const chat = this.context.chat;
        if (!chat || messageIndex >= chat.length) {
            throw new Error('消息索引无效');
        }
        
        const message = chat[messageIndex];
        
        // 修改swipe模式逻辑：无论多少张图都写入一个新的swipe
        if (isSwipeMode) {
            // 确保swipes数组存在
            if (!message.swipes) {
                message.swipes = [message.mes || ''];
                message.swipe_id = 0;
            }
            
            // 将所有图片URL作为一个整体添加到新swipe中
            let newContent = message.swipes[0]; // 基于原始消息内容
            
            if (tagInfo && replaceMode === 'replace') {
                const lines = newContent.split('\n');
                const imageLines = imageUrls.map(url => `![image](${url})`);
                lines[tagInfo.lineIndex] = imageLines.join('\n');
                newContent = lines.join('\n');
            } else if (tagInfo && replaceMode === 'append') {
                const lines = newContent.split('\n');
                const imageMarkdown = imageUrls.map(url => `![image](${url})`).join('');
                lines[tagInfo.lineIndex] = lines[tagInfo.lineIndex].replace(tagInfo.fullTag, tagInfo.fullTag + imageMarkdown);
                newContent = lines.join('\n');
            } else {
                newContent += '\n' + imageUrls.map(url => `![image](${url})`).join('\n');
            }
            
            // 添加包含所有图片的新swipe
            message.swipes.push(newContent);
            message.swipe_id = message.swipes.length - 1;
            message.mes = newContent;
        } else {
            if (tagInfo && replaceMode === 'replace') {
                const lines = message.mes.split('\n');
                const imageLines = imageUrls.map(url => `![image](${url})`);
                lines[tagInfo.lineIndex] = imageLines.join('\n');
                message.mes = lines.join('\n');
            } else if (tagInfo && replaceMode === 'append') {
                const lines = message.mes.split('\n');
                const imageMarkdown = imageUrls.map(url => `![image](${url})`).join('');
                lines[tagInfo.lineIndex] = lines[tagInfo.lineIndex].replace(tagInfo.fullTag, tagInfo.fullTag + imageMarkdown);
                message.mes = lines.join('\n');
            } else {
                message.mes += '\n' + imageUrls.map(url => `![image](${url})`).join('\n');
            }
        }
        
        return message;
    }
    
    async saveChat() {
        try {
            await this.context.saveChat();
            await this.context.reloadCurrentChat();
            return true;
        } catch (e) {
            console.error('保存聊天失败:', e);
            return false;
        }
    }
}