import { extension_settings } from "/scripts/extensions.js";
import { saveSettingsDebounced } from "/script.js";

console.log('🔧 ConfigManager模块加载中...');

const EXTENSION_NAME = '需要修改设置储存方式的扩展';
const STORAGE_KEY = 'smart_assistant_config_v2';

export class ConfigManager {
    constructor() {
        console.log('🔧 ConfigManager构造函数执行中...');
        this.config = this.loadConfig();
        console.log('🔧 ConfigManager初始化完成');
    }
    
    loadConfig() {
        try {
            console.log('🔧 ConfigManager加载配置中...');
            // 首先尝试从 SillyTavern 的 extension_settings 中加载配置
            if (extension_settings[EXTENSION_NAME]) {
                console.log('🔧 从extension_settings加载配置');
                const saved = extension_settings[EXTENSION_NAME];
                const defaultConfig = this.getDefaultConfig();
                
                // 深度合并配置
                return this.deepMerge(defaultConfig, saved);
            }
            
            // 如果没有找到扩展设置，尝试从 localStorage 加载（向后兼容）
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                console.log('🔧 从localStorage加载配置');
                const parsed = JSON.parse(saved);
                const defaultConfig = this.getDefaultConfig();
                
                // 深度合并配置
                return this.deepMerge(defaultConfig, parsed);
            }
        } catch (e) {
            console.error('加载配置失败:', e);
        }
        
        console.log('🔧 使用默认配置');
        return this.getDefaultConfig();
    }
    
    getDefaultConfig() {
        return {
            defaultSceneTypes: [
                { value: "", label: "(留空)" },
                { value: "时间流逝", label: "时间流逝" },
                { value: "事件", label: "事件" },
                { value: "{{user}}动作", label: "{{user}}动作" },
                { value: "{{user}}发言", label: "{{user}}发言" },
                { value: "环境描述", label: "环境描述" },
                { value: "{{char}}动作", label: "{{char}}动作" },
                { value: "{{char}}发言", label: "{{char}}发言" },
                { value: "心理活动", label: "心理活动" },
                { value: "其他内容", label: "其他内容" }
            ],
            customSceneTypes: [],
            hiddenDefaultTypes: [],
            maxSceneRows: 8,
            
            imageGen: {
                // 自动生图设置
                auto_generate: false, // 是否开启自动生图
                auto_gen_mode: 'always', // 'always' = 总是生成, 'tag_only' = 仅标签生成
                
                extract_count: 5,
                extract_tag: '',
                tag_replace_mode: 'replace',
                swipe_mode: false,
                api_config: {
                    endpoint: '',
                    api_key: '',
                    model_name: '',
                    prompt_template: `{{tag_content}}\n{{custom_prompt}}\n\n请生成一张图片并返回Markdown格式的图片链接：![image](URL)`,
                    temperature: 0.7,
                    max_tokens: 1000,
                    custom_headers: {}
                },
                custom_prompts: ['高清，大师级作品，细节丰富'],
                current_prompt_index: 0
            },
            
            // 相册图片URL列表
            galleryImages: [],
            
            ui: {
                theme: 'auto',
                primaryColor: '#56ab2f',
                autoReset: true,
                mobileAdaptive: true
            }
        };
    }
    
    deepMerge(target, source) {
        const output = { ...target };
        
        if (this.isObject(target) && this.isObject(source)) {
            Object.keys(source).forEach(key => {
                if (this.isObject(source[key])) {
                    if (!(key in target)) {
                        output[key] = source[key];
                    } else {
                        output[key] = this.deepMerge(target[key], source[key]);
                    }
                } else if (Array.isArray(source[key])) {
                    output[key] = [...source[key]];
                } else {
                    output[key] = source[key];
                }
            });
        }
        
        return output;
    }
    
    isObject(item) {
        return item && typeof item === 'object' && !Array.isArray(item);
    }
    
    saveConfig() {
        try {
            // 使用 SillyTavern 的 extension_settings 系统保存配置
            extension_settings[EXTENSION_NAME] = this.config;
            saveSettingsDebounced();
            
            // 同时保存到 localStorage 以保持向后兼容性
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
            return true;
        } catch (e) {
            console.error('保存配置失败:', e);
            return false;
        }
    }
    
    getSceneTypes() {
        const allTypes = [];
        const hiddenDefaultTypes = this.config.hiddenDefaultTypes || [];
        
        this.config.defaultSceneTypes.forEach((type, index) => {
            if (!hiddenDefaultTypes.includes(index)) {
                allTypes.push({ ...type, isDefault: true });
            }
        });
        
        this.config.customSceneTypes.forEach((type, index) => {
            allTypes.push({ ...type, isDefault: false });
        });
        
        return allTypes;
    }
    
    addCustomSceneType(type, label) {
        if (!this.config.customSceneTypes) {
            this.config.customSceneTypes = [];
        }
        this.config.customSceneTypes.push({ value: type, label });
        return this.saveConfig();
    }
    
    removeCustomSceneType(index) {
        if (this.config.customSceneTypes && this.config.customSceneTypes.length > index) {
            this.config.customSceneTypes.splice(index, 1);
            return this.saveConfig();
        }
        return false;
    }
    
    toggleDefaultTypeVisibility(index) {
        if (!this.config.hiddenDefaultTypes) {
            this.config.hiddenDefaultTypes = [];
        }
        
        const hiddenIndex = this.config.hiddenDefaultTypes.indexOf(index);
        if (hiddenIndex === -1) {
            this.config.hiddenDefaultTypes.push(index);
        } else {
            this.config.hiddenDefaultTypes.splice(hiddenIndex, 1);
        }
        return this.saveConfig();
    }
    
    resetDefaultTypes() {
        if (confirm('确定要重置所有默认场景类型吗？')) {
            if (this.configManager.resetDefaultTypes()) {
                this.renderSettingsTab();
                this.refreshSceneTypes();
                this.showStatus('默认类型已重置', 'success', 'settings');
            }
        }
    }
    
    removeDefaultSceneType(index) {
        return this.configManager.removeDefaultSceneType(index);
    }
    
    updateDefaultSceneType(index, newValue, newLabel) {
        return this.configManager.updateDefaultSceneType(index, newValue, newLabel);
    }
    
    async fetchModelList() {
        const apiEndpoint = document.getElementById('api-endpoint').value.trim();
        const apiKey = document.getElementById('api-key').value.trim();
        
        if (!apiEndpoint) {
            this.showStatus('请先输入API地址', 'error', 'settings');
            return;
        }
        
        // 尝试常用的模型列表路径
        const modelPaths = [
            '/v1/models',
            '/models',
            '/api/v1/models'
        ];
        
        let models = null;
        let workingPath = null;
        
        for (const path of modelPaths) {
            try {
                // 移除可能的聊天完成路径并添加模型路径
                let basePath = apiEndpoint.replace(/\/v1\/chat\/completions$/, '');
                // 确保基础路径不以斜杠结尾
                if (basePath.endsWith('/')) {
                    basePath = basePath.slice(0, -1);
                }
                // 确保路径以斜杠开头
                const normalizedPath = path.startsWith('/') ? path : '/' + path;
                const fullPath = basePath + normalizedPath;
                
                console.log(`尝试获取模型列表，路径: ${fullPath}`);
                
                const response = await fetch(fullPath, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (response.ok) {
                    const contentType = response.headers.get('content-type');
                    if (contentType && contentType.includes('application/json')) {
                        const data = await response.json();
                        models = data;
                        workingPath = fullPath;
                        console.log(`成功获取模型列表，路径: ${fullPath}`);
                        break;
                    } else {
                        const text = await response.text();
                        console.log(`路径 ${fullPath} 返回非JSON数据:`, text.substring(0, 200));
                    }
                } else {
                    console.log(`路径 ${fullPath} 请求失败，状态码: ${response.status}`);
                }
            } catch (error) {
                console.log(`尝试路径 ${path} 失败:`, error);
            }
        }
        
        if (!models) {
            this.showStatus('无法获取模型列表，请检查API地址和密钥', 'error', 'settings');
            return;
        }
        
        // 解析模型列表
        let modelList = [];
        if (models.data && Array.isArray(models.data)) {
            modelList = models.data.map(model => 
                typeof model === 'string' ? model : 
                (model.id || model.name || JSON.stringify(model))
            );
        } else if (models.models && Array.isArray(models.models)) {
            modelList = models.models;
        } else if (Array.isArray(models)) {
            modelList = models.map(model => 
                typeof model === 'string' ? model : 
                (model.id || model.name || JSON.stringify(model))
            );
        }
        
        if (modelList.length === 0) {
            this.showStatus('未找到可用模型', 'warning', 'settings');
            return;
        }
        
        // 更新模型选择下拉框
        const modelSelect = document.getElementById('model-select');
        modelSelect.innerHTML = '<option value="">选择模型</option>';
        
        modelList.forEach(model => {
            const option = document.createElement('option');
            option.value = model;
            option.textContent = model;
            modelSelect.appendChild(option);
        });
        
        this.showStatus(`成功获取到 ${modelList.length} 个模型`, 'success', 'settings');
    }
}