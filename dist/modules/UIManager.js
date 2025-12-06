export class UIManager {
    constructor(context, configManager, sceneBuilder, imageGenerator) {
        this.context = context;
        this.configManager = configManager;
        this.sceneBuilder = sceneBuilder;
        this.imageGenerator = imageGenerator;
        
        this.sceneRowCount = 1;
        this.isGenerating = false;
        this.isClosing = false;
        this.isMobile = false;
        this.currentGalleryPage = 1; // 添加相册当前页属性
        
        this.init();
    }
    
    init() {
        this.checkDeviceType();
        this.createUI();
        this.bindEvents();
        this.applyUISettings();
    }
    
    checkDeviceType() {
        this.isMobile = window.innerWidth <= 480;
    }
    
    createUI() {
        this.removeExistingUI();
        
        const container = document.createElement('div');
        container.id = 'smart-assistant-main';
        container.innerHTML = this.getUITemplate();
        
        document.body.appendChild(container);
        
        this.icon = document.getElementById('assistant-icon');
        this.panel = document.getElementById('assistant-panel');
        this.cancelBtn = document.querySelector('.action-cancel');
        this.actionBtn = document.getElementById('assistant-action-btn');
        
        this.renderSettingsTab();
        this.refreshSceneTypes();
    }
    
    getUITemplate() {
        return `
            <div id="assistant-icon">🎨</div>
            <div id="assistant-panel" class="main-panel">
                <div class="assistant-tabs">
                    <button class="assistant-tab active" data-tab="scene">
                        <span>🎭</span> 场景构建
                    </button>
                    <button class="assistant-tab" data-tab="image">
                        <span>🖼️</span> 智能生图
                    </button>
                    <button class="assistant-tab" data-tab="gallery">
                        <span>📚</span> 相册
                    </button>
                    <button class="assistant-tab" data-tab="settings">
                        <span>⚙️</span> 设置
                    </button>
                </div>
                
                <div class="assistant-content">
                    <div class="tab-content active" id="scene-tab">
                        <div class="tab-scene">
                            <div class="scene-header">
                            </div>
                            <div class="scene-rows" id="scene-rows">
                                <div class="scene-row" data-index="0">
                                    <div class="scene-type">
                                        <select class="scene-type-select"></select>
                                    </div>
                                    <div class="scene-input">
                                        <textarea class="scene-textarea" placeholder="输入内容..." rows="2"></textarea>
                                    </div>
                                    <button class="scene-delete-btn" style="display: none;">删除</button>
                                </div>
                            </div>
                            <button class="scene-add-btn" id="scene-add-row">+ 添加一行</button>
                        </div>
                    </div>
                    
                    <div class="tab-content" id="image-tab">
                        <div class="tab-image">
                            <div class="prompt-editor">
                                <button class="prompt-toggle-btn">
                                    <span>📝</span> 自定义提示词
                                </button>
                                <div class="prompt-editor-content" style="display:none;">
                                    <div class="prompt-list" id="prompt-list">
                                        <!-- 提示词列表将在这里生成 -->
                                    </div>
                                    <button class="prompt-add-btn">+ 添加提示词</button>
                                </div>
                            </div>
                            <div class="image-status-area"></div>
                            <div class="image-progress-bar" style="display:none;">
                                <div class="progress-fill"></div>
                            </div>
                            <div class="image-log-container">
                                <button class="log-toggle-btn" id="image-log-btn">
                                    <span>📋</span> 查看日志
                                </button>
                                <div class="image-log-content" style="display:none;" id="image-log-content">
                                    <div class="log-header">
                                        <h4>🖼️ 生图日志</h4>
                                        <button class="log-close-btn" id="log-close-btn">×</button>
                                    </div>
                                    <div class="log-body" id="log-body">
                                        <!-- 日志内容将在这里显示 -->
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="tab-content" id="gallery-tab">
                        <div class="tab-gallery">
                            <div class="gallery-header">
                                <div class="gallery-switch">
                                    <button class="gallery-switch-btn active" data-gallery="my">我的相册</button>
                                    <button class="gallery-switch-btn" data-gallery="shared">共享相册</button>
                                </div>
                                <button class="gallery-clear-btn small-btn">清空相册</button>
                            </div>
                            <div class="gallery-container" id="my-gallery-container">
                                <!-- 我的相册图片将在这里显示 -->
                            </div>
                            <div class="gallery-container" id="shared-gallery-container" style="display: none;">
                                <!-- 共享相册图片将在这里显示 -->
                            </div>
                            <div class="gallery-empty" id="my-gallery-empty" style="display: none;">
                                <p>我的相册中还没有图片</p>
                            </div>
                            <div class="gallery-empty" id="shared-gallery-empty" style="display: none;">
                                <p>共享相册中还没有图片</p>
                            </div>
                            <div class="gallery-pagination" id="my-gallery-pagination">
                                <!-- 我的相册分页按钮将在这里显示 -->
                            </div>
                            <div class="gallery-pagination" id="shared-gallery-pagination" style="display: none;">
                                <!-- 共享相册分页按钮将在这里显示 -->
                            </div>
                        </div>
                    </div>
                    
                    <div class="tab-content" id="settings-tab">
                        <div class="tab-settings">
                            <div class="settings-loading">加载设置中...</div>
                        </div>
                    </div>
                </div>
                
                <div class="assistant-actions">
                    <button class="action-btn action-cancel" id="cancel-btn">❌ 取消</button>
                    <button class="action-btn action-primary" id="assistant-action-btn">💌 发送场景</button>
                </div>
            </div>
            
            <!-- 图片预览模态框 -->
            <div class="image-modal" id="image-modal" style="display: none;">
                <span class="close-modal">&times;</span>
                <button class="delete-image-btn" id="delete-image-btn" style="display: none;">&times;</button>
                <img class="modal-image" id="modal-image">
                <div class="modal-nav">
                    <button class="prev-image">&lt;</button>
                    <button class="next-image">&gt;</button>
                </div>
            </div>
        `;
    }
    
    bindEvents() {
        // 图标事件
        this.icon.addEventListener('click', (e) => this.handleIconClick(e));
        
        // Tab切换
        document.querySelectorAll('.assistant-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.stopPropagation();
                this.switchTab(tab.dataset.tab);
            });
        });
        
        // 取消按钮 - 直接绑定
        this.cancelBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.closePanel();
            return false;
        };
        
        // 主操作按钮
        this.actionBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.handleAction();
        });
        
        // 面板外部点击关闭
        document.addEventListener('click', (e) => {
            if (!this.panel.classList.contains('show') || this.isClosing) return;
            
            const isClickInside = this.panel.contains(e.target);
            const isClickIcon = this.icon.contains(e.target);
            
            // 排除模态框的点击
            const modal = document.getElementById('image-modal');
            const isClickModal = modal && modal.contains(e.target);
            
            if (!isClickInside && !isClickIcon && !isClickModal) {
                this.closePanel();
            }
        });
        
        // ESC键关闭
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                // 如果模态框打开，先关闭模态框
                const modal = document.getElementById('image-modal');
                if (modal && modal.style.display === 'flex') {
                    modal.style.display = 'none';
                    return;
                }
                
                // 否则关闭面板
                if (this.panel.classList.contains('show')) {
                    this.closePanel();
                }
            }
        });
        
        // 窗口大小变化
        window.addEventListener('resize', () => {
            this.checkDeviceType();
        });
        
        // 场景相关事件
        this.bindSceneEvents();
        // 图片相关事件
        this.bindImageEvents();
        // 相册相关事件
        this.bindGalleryEvents();
        // 设置相关事件
        this.bindSettingsEvents();
    }
    
    handleIconClick(e) {
        e.stopPropagation();
        if (this.panel.classList.contains('show')) {
            this.closePanel();
        } else {
            this.openPanel();
        }
    }
    
    openPanel() {
        if (this.isMobile) {
            // 手机模式：模态居中
            this.panel.classList.add('show');
            this.icon.classList.add('active');
        } else {
            // PC模式：右下角弹出
            this.panel.classList.add('show');
            this.icon.classList.add('active');
        }
    }
    
    closePanel() {
        if (this.isClosing || !this.panel.classList.contains('show')) {
            return;
        }
        
        this.isClosing = true;
        this.panel.classList.remove('show');
        this.icon.classList.remove('active');
        
        setTimeout(() => {
            this.isClosing = false;
        }, 300);
    }
    
    handleAction() {
        const activeTab = document.querySelector('.assistant-tab.active').dataset.tab;
        
        switch(activeTab) {
            case 'scene':
                this.sendScene();
                break;
            case 'image':
                this.generateImage();
                break;
            case 'gallery':
                // 检查当前显示的是哪个相册
                const activeGalleryBtn = document.querySelector('.gallery-switch-btn.active');
                const galleryType = activeGalleryBtn ? activeGalleryBtn.dataset.gallery : 'my';
                
                if (galleryType === 'my') {
                    this.renderGallery();
                } else {
                    this.renderSharedGallery();
                }
                break;
            case 'settings':
                this.saveSettings();
                break;
        }
    }
    
    bindSceneEvents() {
        // 添加行
        document.getElementById('scene-add-row').addEventListener('click', () => {
            this.addSceneRow();
        });
        
        // 删除行
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('scene-delete-btn')) {
                const index = parseInt(e.target.closest('.scene-row').dataset.index);
                this.removeSceneRow(index);
            }
        });
    }
    
    bindImageEvents() {
        // 提示词编辑器
        const toggleBtn = document.querySelector('.prompt-toggle-btn');
        const editorContent = document.querySelector('.prompt-editor-content');
        
        toggleBtn.addEventListener('click', () => {
            const isVisible = editorContent.style.display !== 'none';
            editorContent.style.display = isVisible ? 'none' : 'block';
            toggleBtn.innerHTML = isVisible ? 
                '<span>📝</span> 自定义提示词' : 
                '<span>📝</span> 收起提示词';
        });
        
        // 添加提示词按钮
        document.querySelector('.prompt-add-btn').addEventListener('click', () => {
            this.addCustomPrompt();
        });
        
        // 监听提示词勾选状态变化
        document.addEventListener('change', (e) => {
            if (e.target.classList.contains('prompt-checkbox')) {
                // 勾选状态改变时立即重新排序
                this.reorderPromptItems();
            }
        });
        
        // 保存所有提示词和处理其他按钮事件
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('prompt-save-btn')) {
                this.saveCustomPrompts();
            }
            
            // 删除提示词
            if (e.target.classList.contains('prompt-delete-btn')) {
                e.target.closest('.prompt-item').remove();
            }
        });
        
        // 日志按钮
        const logToggleBtn = document.getElementById('image-log-btn');
        const logContent = document.getElementById('image-log-content');
        const logCloseBtn = document.getElementById('log-close-btn');
        
        if (logToggleBtn) {
            logToggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isVisible = logContent.style.display !== 'none';
                logContent.style.display = isVisible ? 'none' : 'block';
                logToggleBtn.innerHTML = isVisible ? 
                    '<span>📋</span> 查看日志' : 
                    '<span>📋</span> 关闭日志';
                
                // 显示日志内容
                if (!isVisible) {
                    this.displayImageLogs();
                }
            });
        }
        
        if (logCloseBtn) {
            logCloseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                logContent.style.display = 'none';
                logToggleBtn.innerHTML = '<span>📋</span> 查看日志';
            });
        }
    }
    
    bindGalleryEvents() {
        // 清空相册按钮
        const clearBtn = document.querySelector('.gallery-clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (confirm('确定要清空相册吗？此操作不可恢复！')) {
                    this.clearGallery();
                }
            });
        }
        
        // 相册切换按钮
        const switchButtons = document.querySelectorAll('.gallery-switch-btn');
        switchButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const galleryType = e.target.dataset.gallery;
                this.switchGallery(galleryType);
            });
        });
        
        // 图片预览模态框
        const modal = document.getElementById('image-modal');
        const closeModal = document.querySelector('.close-modal');
        const deleteImageBtn = document.getElementById('delete-image-btn');
        
        // 点击我的相册图片时显示大图
        document.getElementById('my-gallery-container').addEventListener('click', (e) => {
            if (e.target.tagName === 'IMG') {
                const imageUrl = e.target.src;
                this.showImageModal(imageUrl);
            }
        });
        
        // 点击共享相册图片时显示大图
        document.getElementById('shared-gallery-container').addEventListener('click', (e) => {
            if (e.target.tagName === 'IMG') {
                const imageUrl = e.target.src;
                this.showImageModal(imageUrl);
            }
        });
        
        // 关闭模态框
        if (closeModal) {
            closeModal.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                e.preventDefault(); // 阻止默认行为
                modal.style.display = 'none';
            });
        }
        
        // 删除图片按钮
        if (deleteImageBtn) {
            deleteImageBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                e.preventDefault(); // 阻止默认行为
                this.deleteCurrentImage();
            });
        }
        
        // 点击模态框背景关闭
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    e.stopPropagation(); // 阻止事件冒泡
                    e.preventDefault(); // 阻止默认行为
                    modal.style.display = 'none';
                }
            });
        }
        
        // 图片导航按钮
        const prevBtn = document.querySelector('.prev-image');
        const nextBtn = document.querySelector('.next-image');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                e.preventDefault(); // 阻止默认行为
                this.navigateImage(-1);
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                e.preventDefault(); // 阻止默认行为
                this.navigateImage(1);
            });
        }
        
        // 移动端手势支持
        if (modal) {
            let touchStartX = 0;
            let touchEndX = 0;
            
            modal.addEventListener('touchstart', (e) => {
                touchStartX = e.changedTouches[0].screenX;
            }, false);
            
            modal.addEventListener('touchend', (e) => {
                touchEndX = e.changedTouches[0].screenX;
                this.handleSwipeGesture();
            }, false);
        }
    }
    
    handleSwipeGesture() {
        const swipeThreshold = 50; // 最小滑动距离阈值
        
        if (touchStartX - touchEndX > swipeThreshold) {
            // 向左滑动 - 下一张图片
            this.navigateImage(1);
        } else if (touchEndX - touchStartX > swipeThreshold) {
            // 向右滑动 - 上一张图片
            this.navigateImage(-1);
        }
    }
    
    bindSettingsEvents() {
        // 使用事件委托处理动态生成的设置项
        document.addEventListener('click', (e) => {
            // 添加自定义类型
            if (e.target.classList.contains('add-type-btn')) {
                const valueInput = document.getElementById('new-type-value');
                const labelInput = document.getElementById('new-type-label');
                
                if (valueInput.value.trim() && labelInput.value.trim()) {
                    this.configManager.addCustomSceneType(valueInput.value.trim(), labelInput.value.trim());
                    valueInput.value = '';
                    labelInput.value = '';
                    this.renderSettingsTab();
                    this.refreshSceneTypes();
                }
            }
            
            // 删除自定义类型
            if (e.target.classList.contains('type-delete-btn')) {
                const index = parseInt(e.target.dataset.index);
                if (this.configManager.removeCustomSceneType(index)) {
                    this.renderSettingsTab();
                    this.refreshSceneTypes();
                }
            }
            
            // 删除默认类型
            if (e.target.classList.contains('type-delete-btn') && e.target.closest('#default-scene-types-list')) {
                const index = parseInt(e.target.dataset.index);
                if (confirm('确定要删除这个默认场景类型吗？此操作不可恢复！')) {
                    if (this.removeDefaultSceneType(index)) {
                        this.renderSettingsTab();
                        this.refreshSceneTypes();
                    }
                }
            }
            
            // 编辑默认类型
            if ((e.target.classList.contains('type-value') || e.target.classList.contains('type-label')) && e.target.closest('#default-scene-types-list')) {
                const input = e.target;
                const index = parseInt(input.dataset.index);
                const oldValue = input.value;
                
                // 延迟执行以确保失去焦点后值已更新
                setTimeout(() => {
                    const newValue = input.classList.contains('type-value') ? input.value.trim() : null;
                    const newLabel = input.classList.contains('type-label') ? input.value.trim() : null;
                    
                    // 只有当值发生变化时才更新
                    if ((input.classList.contains('type-value') && newValue !== oldValue) || 
                        (input.classList.contains('type-label') && newLabel !== oldValue)) {
                        if (this.updateDefaultSceneType(index, newValue, newLabel)) {
                            this.refreshSceneTypes();
                        }
                    }
                }, 100);
            }
            
            // 重置默认类型
            if (e.target.id === 'reset-default-types') {
                if (confirm('确定要重置所有默认场景类型吗？')) {
                    if (this.configManager.resetDefaultTypes()) {
                        this.renderSettingsTab();
                        this.refreshSceneTypes();
                        this.showStatus('默认类型已重置', 'success', 'settings');
                    }
                }
            }
            
            // 显示/隐藏API密钥
            if (e.target.id === 'toggle-api-key') {
                const apiKeyInput = document.getElementById('api-key');
                if (apiKeyInput.type === 'password') {
                    apiKeyInput.type = 'text';
                    e.target.textContent = '隐藏';
                } else {
                    apiKeyInput.type = 'password';
                    e.target.textContent = '显示';
                }
            }
            
            // 获取模型列表
            if (e.target.id === 'fetch-models-btn') {
                this.fetchModelList().catch(error => {
                    console.error('获取模型列表失败:', error);
                    this.showStatus('获取模型列表失败: ' + error.message, 'error', 'settings');
                });
            }
            
            // 设置组标题点击事件（用于折叠/展开）
            if (e.target.classList.contains('settings-group-title')) {
                const group = e.target.closest('.settings-group');
                const content = group.querySelector('.settings-group-content');
                const isCollapsed = group.classList.contains('collapsed');
                
                // 切换折叠状态
                group.classList.toggle('collapsed', !isCollapsed);
                e.target.classList.toggle('collapsed', !isCollapsed);
            }
        });
    }
    
    switchTab(tabName) {
        // 如果是从相册标签切换出去，保持当前页状态
        if (tabName !== 'gallery' && document.querySelector('.assistant-tab[data-tab="gallery"]').classList.contains('active')) {
            // 保存当前页状态
            // 状态已经在this.currentGalleryPage中保存了
        }
        
        // 更新Tab
        document.querySelectorAll('.assistant-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });
        
        // 更新内容
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });
        
        // 更新操作按钮
        const actionBtn = document.getElementById('assistant-action-btn');
        switch(tabName) {
            case 'scene':
                actionBtn.innerHTML = '💌 发送场景';
                actionBtn.style.background = 'var(--primary-color)';
                break;
            case 'image':
                actionBtn.innerHTML = '🖼️ 生成图片';
                actionBtn.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
                break;
            case 'gallery':
                actionBtn.innerHTML = '🔄 刷新相册';
                actionBtn.style.background = 'linear-gradient(135deg, #f59e0b, #f97316)';
                // 默认显示我的相册
                this.switchGallery('my');
                break;
            case 'settings':
                actionBtn.innerHTML = '💾 保存设置';
                actionBtn.style.background = '#3b82f6';
                break;
        }
    }
    
    addSceneRow() {
        const maxRows = this.configManager.config.maxSceneRows;
        if (this.sceneRowCount >= maxRows) {
            this.showToast(`最多只能添加${maxRows}行内容！`);
            return;
        }
        
        const sceneRows = document.getElementById('scene-rows');
        const newRow = document.createElement('div');
        newRow.className = 'scene-row';
        newRow.setAttribute('data-index', this.sceneRowCount);
        newRow.innerHTML = `
            <div class="scene-type">
                <select class="scene-type-select">
                    ${this.configManager.getSceneTypes().map(type => 
                        `<option value="${type.value}">${type.label}</option>`
                    ).join('')}
                </select>
            </div>
            <div class="scene-input">
                <textarea class="scene-textarea" placeholder="输入内容..." rows="2"></textarea>
            </div>
            <button class="scene-delete-btn">删除</button>
        `;
        
        sceneRows.appendChild(newRow);
        this.sceneRowCount++;
        
        // 显示第一行的删除按钮
        if (this.sceneRowCount > 1) {
            document.querySelector('.scene-row[data-index="0"] .scene-delete-btn').style.display = 'block';
        }
    }
    
    removeSceneRow(index) {
        const row = document.querySelector(`.scene-row[data-index="${index}"]`);
        if (row) {
            row.remove();
            this.sceneRowCount--;
            
            // 重新索引
            const rows = document.querySelectorAll('.scene-row');
            rows.forEach((row, idx) => {
                row.setAttribute('data-index', idx);
            });
            
            // 如果只剩一行，隐藏删除按钮
            if (this.sceneRowCount === 1) {
                document.querySelector('.scene-row[data-index="0"] .scene-delete-btn').style.display = 'none';
            }
        }
    }
    
    refreshSceneTypes() {
        const sceneTypes = this.configManager.getSceneTypes();
        document.querySelectorAll('.scene-type-select').forEach(select => {
            select.innerHTML = sceneTypes.map(type => 
                `<option value="${type.value}">${type.label}</option>`
            ).join('');
        });
    }
    
    async sendScene() {
        const rows = document.querySelectorAll('.scene-row');
        const sceneData = [];
        
        rows.forEach(row => {
            const type = row.querySelector('.scene-type-select').value;
            const content = row.querySelector('.scene-textarea').value.trim();
            
            if (type && content) {
                sceneData.push({ type, content });
            }
        });
        
        if (sceneData.length === 0) {
            this.showToast('请至少填写一个场景内容！');
            return;
        }
        
        const success = await this.sceneBuilder.sendScene(sceneData);
        
        if (success && this.configManager.config.ui.autoReset) {
            this.resetSceneTab();
        }
    }
    
    async generateImage() {
        if (this.isGenerating) {
            this.showStatus('正在生成中...', 'warning', 'image');
            return;
        }
        
        this.isGenerating = true;
        this.actionBtn.disabled = true;
        
        try {
            this.showStatus('正在生成图片...', 'loading', 'image');
            this.showProgress(10, 'image');
            
            const config = this.configManager.config.imageGen;
            const chat = this.context.chat;
            
            if (!chat || chat.length === 0) {
                throw new Error('没有聊天内容');
            }
            
            const latestMessageIndex = chat.length - 1;
            const recentMessages = this.imageGenerator.extractRecentMessages(config.extract_count);
            const tagContents = this.imageGenerator.extractTagContents(recentMessages, config.extract_tag);
            
            if (tagContents.length > 0 && config.extract_tag) {
                let totalImages = 0;
                
                for (let i = 0; i < tagContents.length; i++) {
                    const tagInfo = tagContents[i];
                    this.showProgress(10 + (i / tagContents.length) * 80, 'image');
                    
                    try {
                        const prompt = this.imageGenerator.buildPrompt(tagInfo.tagContent);
                        const result = await this.imageGenerator.generateImage(prompt);
                        
                        if (result.imageUrls && result.imageUrls.length > 0) {
                            const actualMessageIndex = latestMessageIndex - (recentMessages.length - 1) + tagInfo.messageIndex;
                            await this.imageGenerator.insertImages(
                                actualMessageIndex,
                                tagInfo,
                                result.imageUrls,
                                config.swipe_mode,
                                config.tag_replace_mode
                            );
                            totalImages += result.imageUrls.length;
                        }
                    } catch (error) {
                        console.error(`处理标签失败:`, error);
                        this.showStatus(`标签处理失败: ${error.message}`, 'error', 'image');
                    }
                }
                
                if (totalImages > 0) {
                    await this.imageGenerator.saveChat();
                    this.showStatus(`成功生成 ${totalImages} 张图片`, 'success', 'image');
                    // 清空日志以便下次使用
                    this.imageGenerator.clearLogs();
                }
            } else {
                try {
                    const prompt = this.imageGenerator.buildPrompt();
                    const result = await this.imageGenerator.generateImage(prompt);
                    
                    if (result.imageUrls && result.imageUrls.length > 0) {
                        await this.imageGenerator.insertImages(
                            latestMessageIndex,
                            null,
                            result.imageUrls,
                            config.swipe_mode,
                            config.tag_replace_mode
                        );
                        this.showProgress(90, 'image');
                    }
                    
                    await this.imageGenerator.saveChat();
                    this.showStatus(`成功生成 ${result.imageUrls?.length || 0} 张图片`, 'success', 'image');
                    // 清空日志以便下次使用
                    this.imageGenerator.clearLogs();
                } catch (error) {
                    console.error('生成图片失败:', error);
                    this.showStatus(`生成失败: ${error.message}`, 'error', 'image');
                }
            }
        } catch (error) {
            console.error('生成过程出错:', error);
            this.showStatus('生成过程出错: ' + error.message, 'error', 'image');
        } finally {
            this.isGenerating = false;
            this.actionBtn.disabled = false;
            this.hideProgress('image');
        }
    }
    
    async saveSettings() {
        try {
            const config = this.configManager.config;
            
            // 场景设置
            config.maxSceneRows = parseInt(document.getElementById('max-scene-rows').value) || 8;
            
            // 生图设置
            config.imageGen.auto_generate = document.getElementById('auto-generate').checked;
            config.imageGen.auto_gen_mode = document.getElementById('auto-gen-mode').value;
            config.imageGen.extract_count = parseInt(document.getElementById('extract-count').value) || 5;
            config.imageGen.extract_tag = document.getElementById('extract-tag').value.trim();
            config.imageGen.tag_replace_mode = document.getElementById('tag-replace-mode').value;
            config.imageGen.swipe_mode = document.getElementById('swipe-mode').checked;
            
            // API配置
            config.imageGen.api_config.endpoint = document.getElementById('api-endpoint').value.trim();
            config.imageGen.api_config.api_key = document.getElementById('api-key').value.trim();
            config.imageGen.api_config.model_name = document.getElementById('model-name-input').value.trim();
            config.imageGen.api_config.prompt_template = document.getElementById('prompt-template').value;
            config.imageGen.api_config.temperature = parseFloat(document.getElementById('temperature').value) || 0.7;
            config.imageGen.api_config.max_tokens = parseInt(document.getElementById('max-tokens').value) || 1000;
            
            try {
                const headersText = document.getElementById('custom-headers').value.trim();
                config.imageGen.api_config.custom_headers = headersText ? JSON.parse(headersText) : {};
            } catch (e) {
                this.showStatus('自定义请求头格式错误', 'error', 'settings');
                return;
            }
            
            // UI设置
            config.ui.theme = document.getElementById('ui-theme').value;
            config.ui.primaryColor = document.getElementById('ui-primary-color').value;
            config.ui.autoReset = document.getElementById('ui-auto-reset').checked;
            config.ui.mobileAdaptive = document.getElementById('ui-mobile-adaptive').checked;
            
            // 保存配置
            if (this.configManager.saveConfig()) {
                this.applyUISettings();
                
                // 更新场景行数限制
                const currentRows = document.querySelectorAll('.scene-row').length;
                if (currentRows > config.maxSceneRows) {
                    for (let i = config.maxSceneRows; i < currentRows; i++) {
                        this.removeSceneRow(i);
                    }
                }
                
                this.showStatus('设置已保存', 'success', 'settings');
                
                // 3秒后自动关闭面板
                setTimeout(() => {
                    this.closePanel();
                }, 1500);
            }
        } catch (error) {
            console.error('保存设置失败:', error);
            this.showStatus('保存失败: ' + error.message, 'error', 'settings');
        }
    }
    
    renderSettingsTab() {
        const config = this.configManager.config;
        const settingsTab = document.querySelector('#settings-tab .tab-settings');
        
        settingsTab.innerHTML = `
            <div class="settings-container">
                <div class="settings-group">
                    <h5 class="settings-group-title"><span>🏮</span> 场景设置</h5>
                    <div class="settings-group-content">
                        <div class="setting-item">
                            <label>默认场景类型管理</label>
                            <div class="default-types-list" id="default-scene-types-list">
                                ${config.defaultSceneTypes.map((type, index) => {
                                    return `
                                        <div class="default-type-item" data-index="${index}">
                                            <input type="text" value="${type.value}" data-index="${index}" placeholder="值" class="type-value">
                                            <input type="text" value="${type.label}" data-index="${index}" placeholder="显示文本" class="type-label">
                                            <button class="type-delete-btn" data-index="${index}">删除</button>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                            <div style="margin-top: 10px;">
                                <button class="small-btn" id="reset-default-types">重置所有默认类型</button>
                            </div>
                        </div>
                        
                        <div class="setting-item">
                            <label>自定义场景类型管理</label>
                            <div class="custom-types-list" id="custom-scene-types-list">
                                ${config.customSceneTypes.map((type, index) => `
                                    <div class="custom-type-item">
                                        <input type="text" value="${type.value}" data-index="${index}" placeholder="值" class="type-value">
                                        <input type="text" value="${type.label}" data-index="${index}" placeholder="显示文本" class="type-label">
                                        <button class="type-delete-btn" data-index="${index}">删除</button>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="add-type-form">
                                <input type="text" id="new-type-value" placeholder="新类型值" class="add-type-input">
                                <input type="text" id="new-type-label" placeholder="显示文本" class="add-type-input">
                                <button class="add-type-btn">添加</button>
                            </div>
                        </div>
                        
                        <div class="setting-item">
                            <label>最大场景行数</label>
                            <input type="number" id="max-scene-rows" min="1" max="10" value="${config.maxSceneRows}">
                        </div>
                    </div>
                </div>
                
                <div class="settings-group">
                    <h5 class="settings-group-title"><span>🖼️</span> 生图设置</h5>
                    <div class="settings-group-content">
                        <div class="setting-item checkbox">
                            <label>
                                <input type="checkbox" id="auto-generate" ${config.imageGen.auto_generate ? 'checked' : ''}>
                                启用自动生图
                            </label>
                        </div>
                        
                        <div class="setting-item">
                            <label>自动生图模式</label>
                            <select id="auto-gen-mode">
                                <option value="always" ${config.imageGen.auto_gen_mode === 'always' ? 'selected' : ''}>总是生成</option>
                                <option value="tag_only" ${config.imageGen.auto_gen_mode === 'tag_only' ? 'selected' : ''}>仅标签生成</option>
                            </select>
                        </div>
                        
                        <div class="setting-item">
                            <label>提取最新消息数</label>
                            <input type="number" id="extract-count" min="1" max="20" value="${config.imageGen.extract_count}">
                        </div>
                        
                        <div class="setting-item">
                            <label>提取标签名</label>
                            <input type="text" id="extract-tag" value="${config.imageGen.extract_tag}" placeholder="例如: img">
                        </div>
                        
                        <div class="setting-item">
                            <label>标签位置贴图</label>
                            <select id="tag-replace-mode">
                                <option value="replace" ${config.imageGen.tag_replace_mode === 'replace' ? 'selected' : ''}>替换标签行</option>
                                <option value="append" ${config.imageGen.tag_replace_mode === 'append' ? 'selected' : ''}>在标签后追加</option>
                            </select>
                        </div>
                        
                        <div class="setting-item checkbox">
                            <label>
                                <input type="checkbox" id="swipe-mode" ${config.imageGen.swipe_mode ? 'checked' : ''}>
                                Swipe模式（每张图新建Swipe）
                            </label>
                        </div>
                        
                        <div class="setting-item">
                            <label>提示词模板</label>
                            <textarea id="prompt-template" rows="4">${config.imageGen.api_config.prompt_template}</textarea>
                        </div>
                    </div>
                </div>
                
                <div class="settings-group">
                    <h5 class="settings-group-title"><span>🔧</span> API配置</h5>
                    <div class="settings-group-content">
                        <div class="setting-item">
                            <label>API地址</label>
                            <input type="text" id="api-endpoint" value="${config.imageGen.api_config.endpoint}" 
                                   placeholder="https://api.example.com/v1/chat/completions">
                        </div>
                        
                        <div class="setting-item">
                            <label>API密钥</label>
                            <div style="display: flex; gap: 10px; align-items: center;">
                                <input type="password" id="api-key" value="${config.imageGen.api_config.api_key}" 
                                       placeholder="输入API密钥" style="flex: 1;">
                                <button type="button" id="toggle-api-key" class="small-btn">显示</button>
                            </div>
                        </div>
                        
                        <div class="setting-item">
                            <label>模型选择</label>
                            <div style="display: flex; gap: 10px; margin-bottom: 8px;">
                                <select id="model-select" style="flex: 1;">
                                    <option value="">选择或输入模型</option>
                                    <option value="grok-3" ${config.imageGen.api_config.model_name === 'grok-3' ? 'selected' : ''}>grok-3</option>
                                    <option value="gpt-4" ${config.imageGen.api_config.model_name === 'gpt-4' ? 'selected' : ''}>GPT-4</option>
                                    <option value="gpt-3.5-turbo" ${config.imageGen.api_config.model_name === 'gpt-3.5-turbo' ? 'selected' : ''}>GPT-3.5 Turbo</option>
                                </select>
                                <button type="button" id="fetch-models-btn" class="small-btn">获取</button>
                            </div>
                            <div style="font-size: 12px; color: #666;">
                                或手动输入: <input type="text" id="model-name-input" value="${config.imageGen.api_config.model_name}" 
                                                placeholder="模型名称" style="width: 200px; margin-left: 5px;">
                            </div>
                        </div>
                        
                        <div class="setting-item" style="display: flex; gap: 20px;">
                            <div>
                                <label>Temperature</label>
                                <input type="number" id="temperature" step="0.1" min="0" max="2" 
                                       value="${config.imageGen.api_config.temperature}" style="width: 100px;">
                            </div>
                            <div>
                                <label>Max Tokens</label>
                                <input type="number" id="max-tokens" min="1" max="4000" 
                                       value="${config.imageGen.api_config.max_tokens}" style="width: 100px;">
                            </div>
                        </div>
                        
                        <div class="setting-item">
                            <label>自定义请求头 (JSON格式)</label>
                            <textarea id="custom-headers" rows="3" placeholder='{"X-Custom-Header": "value"}'></textarea>
                        </div>
                    </div>
                </div>
                
                <div class="settings-group">
                    <h5 class="settings-group-title"><span>🎨</span> UI设置</h5>
                    <div class="settings-group-content">
                        <div class="setting-item">
                            <label>主题选择</label>
                            <select id="ui-theme">
                                <option value="auto" ${config.ui.theme === 'auto' ? 'selected' : ''}>自动</option>
                                <option value="light" ${config.ui.theme === 'light' ? 'selected' : ''}>浅色</option>
                                <option value="dark" ${config.ui.theme === 'dark' ? 'selected' : ''}>深色</option>
                            </select>
                        </div>
                        
                        <div class="setting-item">
                            <label>主色调</label>
                            <input type="color" id="ui-primary-color" value="${config.ui.primaryColor}">
                        </div>
                        
                        <div class="setting-item checkbox">
                            <label>
                                <input type="checkbox" id="ui-auto-reset" ${config.ui.autoReset ? 'checked' : ''}>
                                发送后自动重置
                            </label>
                        </div>
                        
                        <div class="setting-item checkbox">
                            <label>
                                <input type="checkbox" id="ui-mobile-adaptive" ${config.ui.mobileAdaptive ? 'checked' : ''}>
                                移动端自适应
                            </label>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 初始化设置值
        this.loadSettingsValues();
    }
    
    loadSettingsValues() {
        const config = this.configManager.config;
        
        // 初始化提示词列表
        this.initPromptList();
        
        // 自定义请求头
        const customHeaders = document.getElementById('custom-headers');
        if (customHeaders) {
            try {
                customHeaders.value = JSON.stringify(config.imageGen.api_config.custom_headers, null, 2);
            } catch (e) {
                customHeaders.value = '{}';
            }
        }
        
        // 添加模型选择事件监听
        const modelSelect = document.getElementById('model-select');
        if (modelSelect) {
            // 先移除已存在的事件监听器，避免重复绑定
            const clone = modelSelect.cloneNode(true);
            modelSelect.parentNode.replaceChild(clone, modelSelect);
            
            // 添加新的事件监听器
            clone.addEventListener('change', (e) => {
                const selectedModel = e.target.value;
                if (selectedModel) {
                    const modelNameInput = document.getElementById('model-name-input');
                    if (modelNameInput) {
                        modelNameInput.value = selectedModel;
                    }
                }
            });
        }
        
        // 初始化设置组的折叠状态（默认折叠所有）
        const settingGroups = document.querySelectorAll('.settings-group');
        settingGroups.forEach(group => {
            const title = group.querySelector('.settings-group-title');
            if (title) {
                // 默认折叠所有设置组
                group.classList.add('collapsed');
                title.classList.add('collapsed');
            }
        });
    }
    
    applyUISettings() {
        const config = this.configManager.config.ui;
        
        // 应用主题
        if (config.theme === 'dark' || (config.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.body.setAttribute('data-theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
        }
        
        // 应用主色调
        document.documentElement.style.setProperty('--primary-color', config.primaryColor);
    }
    
    resetSceneTab() {
        const sceneRows = document.getElementById('scene-rows');
        sceneRows.innerHTML = `
            <div class="scene-row" data-index="0">
                <div class="scene-type">
                    <select class="scene-type-select">
                        ${this.configManager.getSceneTypes().map(type => 
                            `<option value="${type.value}">${type.label}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="scene-input">
                    <textarea class="scene-textarea" placeholder="输入内容..." rows="2"></textarea>
                </div>
                <button class="scene-delete-btn" style="display: none;">删除</button>
            </div>
        `;
        
        this.sceneRowCount = 1;
    }
    
    showStatus(message, type = 'info', tab = 'image') {
        let statusArea;
        if (tab === 'image') {
            statusArea = document.querySelector('.image-status-area');
        } else if (tab === 'settings') {
            statusArea = document.querySelector('.settings-loading');
        }
        
        if (!statusArea) return;
        
        statusArea.textContent = message;
        statusArea.className = tab === 'image' ? 'image-status-area ' + type : 'settings-loading ' + type;
        
        if (type !== 'loading') {
            setTimeout(() => {
                statusArea.textContent = '';
                statusArea.className = tab === 'image' ? 'image-status-area' : 'settings-loading';
            }, 3000);
        }
    }
    
    showProgress(percent, tab = 'image') {
        const progressBar = document.querySelector(`.${tab === 'image' ? 'image-' : ''}progress-bar`);
        const progressFill = progressBar?.querySelector('.progress-fill');
        
        if (progressBar && progressFill) {
            progressBar.style.display = 'block';
            progressFill.style.width = `${percent}%`;
        }
    }
    
    async fetchModelList() {
        const apiEndpoint = document.getElementById('api-endpoint').value.trim();
        const apiKey = document.getElementById('api-key').value.trim();
        
        if (!apiEndpoint) {
            this.showStatus('请先输入API地址', 'error', 'settings');
            this.showToast('请先输入API地址');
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
                let basePath = apiEndpoint.replace(/\/v1\/chat\/completions$/, '').replace(/\/chat\/completions$/, '');
                // 确保基础路径不以斜杠结尾
                if (basePath.endsWith('/')) {
                    basePath = basePath.slice(0, -1);
                }
                // 确保路径以斜杠开头
                const normalizedPath = path.startsWith('/') ? path : '/' + path;
                const fullPath = basePath + normalizedPath;
                
                const response = await fetch(fullPath, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    models = data;
                    workingPath = fullPath;
                    console.log(`成功获取模型列表，路径: ${fullPath}`);
                    break;
                }
            } catch (error) {
                console.log(`尝试路径 ${path} 失败:`, error);
            }
        }
        
        if (!models) {
            this.showStatus('无法获取模型列表，请检查API地址和密钥', 'error', 'settings');
            this.showToast('❌ 无法获取模型列表，请检查API地址和密钥');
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
            this.showToast('⚠️ 未找到可用模型');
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
        this.showToast(`✅ 成功获取到 ${modelList.length} 个模型`);
    }
    
    hideProgress(tab = 'image') {
        const progressBar = document.querySelector(`.${tab === 'image' ? 'image-' : ''}progress-bar`);
        if (progressBar) {
            progressBar.style.display = 'none';
        }
    }
    
    displayImageLogs() {
        const logBody = document.getElementById('log-body');
        if (!logBody) return;
        
        // 获取日志数据
        const logs = this.imageGenerator.getLogs();
        
        if (logs.length === 0) {
            logBody.innerHTML = `
                <div class="log-entry">
                    <div class="log-content">
                        <p>暂无日志记录</p>
                    </div>
                </div>
            `;
            return;
        }
        
        // 构建日志HTML
        let logHtml = '';
        logs.forEach(log => {
            const timestamp = new Date(log.timestamp).toLocaleString();
            let contentHtml = '';
            
            switch (log.type) {
                case 'request':
                    contentHtml = `
                        <div class="log-request">
                            <strong>📤 请求 [${log.message}]</strong>
                            <pre>${JSON.stringify(log.data, null, 2)}</pre>
                        </div>
                    `;
                    break;
                case 'response':
                    contentHtml = `
                        <div class="log-response">
                            <strong>📥 响应 [${log.message}]</strong>
                            <pre>${JSON.stringify(log.data, null, 2)}</pre>
                        </div>
                    `;
                    break;
                case 'error':
                    contentHtml = `
                        <div class="log-error">
                            <strong>❌ 错误 [${log.message}]</strong>
                            <pre>${typeof log.data === 'string' ? log.data : JSON.stringify(log.data, null, 2)}</pre>
                        </div>
                    `;
                    break;
                default: // info
                    contentHtml = `
                        <div class="log-info">
                            <strong>ℹ️ 信息 [${log.message}]</strong>
                            ${log.data ? `<pre>${typeof log.data === 'string' ? log.data : JSON.stringify(log.data, null, 2)}</pre>` : ''}
                        </div>
                    `;
            }
            
            logHtml += `
                <div class="log-entry">
                    <div class="log-timestamp">${timestamp}</div>
                    <div class="log-content">
                        ${contentHtml}
                    </div>
                </div>
            `;
        });
        
        logBody.innerHTML = logHtml;
    }
    
    showToast(message) {
        if (typeof toastr !== 'undefined') {
            toastr.info(message, '提示', { timeOut: 3000 });
        } else {
            alert(message);
        }
    }
    
    removeExistingUI() {
        const oldUI = document.getElementById('smart-assistant-main');
        if (oldUI) oldUI.remove();
    }
    
    initPromptList() {
        const promptList = document.getElementById('prompt-list');
        if (!promptList) return;
        
        const config = this.configManager.config.imageGen;
        const prompts = config.custom_prompts || ['高清，大师级作品，细节丰富'];
        
        // 清空现有内容
        promptList.innerHTML = '';
        
        // 创建提示词项目
        prompts.forEach((prompt, index) => {
            // 使用配置中保存的勾选状态，如果没有则默认勾选
            const isChecked = config.prompt_checked_states && Array.isArray(config.prompt_checked_states) 
                ? (config.prompt_checked_states[index] || false)
                : true;
            const promptItem = this.createPromptItem(prompt, index, isChecked);
            promptList.appendChild(promptItem);
        });
        
        // 初始排序，将选中的提示词移到顶部
        this.reorderPromptItems();
    }
    
    reorderPromptItems() {
        const promptList = document.getElementById('prompt-list');
        if (!promptList) return;
        
        const promptItems = promptList.querySelectorAll('.prompt-item');
        const checkedItems = [];
        const uncheckedItems = [];
        
        // 分离选中和未选中的项目
        promptItems.forEach(item => {
            const checkbox = item.querySelector('.prompt-checkbox');
            if (checkbox.checked) {
                checkedItems.push(item);
            } else {
                uncheckedItems.push(item);
            }
        });
        
        // 重新排列DOM元素，选中的在前
        promptList.innerHTML = '';
        checkedItems.forEach(item => promptList.appendChild(item));
        uncheckedItems.forEach(item => promptList.appendChild(item));
    }
    
    createPromptItem(promptText, index, isChecked) {
        const item = document.createElement('div');
        item.className = `prompt-item`;
        item.innerHTML = `
            <div class="prompt-item-header">
                <label class="checkbox-label">
                    <input type="checkbox" class="prompt-checkbox" ${isChecked ? 'checked' : ''}>
                    使用此提示词
                </label>
                <div class="prompt-item-actions">
                    <button class="prompt-delete-btn small-btn">删除</button>
                </div>
            </div>
            <textarea class="prompt-textarea" placeholder="输入自定义提示词...">${promptText}</textarea>
            <div class="prompt-item-footer">
                <button class="prompt-save-btn small-btn">保存</button>
            </div>
        `;
        item.dataset.index = index;
        return item;
    }
    
    addCustomPrompt() {
        const promptList = document.getElementById('prompt-list');
        if (!promptList) return;
        
        const newIndex = promptList.children.length;
        const newItem = this.createPromptItem('', newIndex, false);
        promptList.appendChild(newItem);
    }
    
    saveCustomPrompts() {
        const config = this.configManager.config.imageGen;
        const promptItems = document.querySelectorAll('.prompt-item');
        
        const prompts = [];
        const checkedStates = [];
        
        // 分别存储选中和未选中的提示词
        const checkedPrompts = [];
        const uncheckedPrompts = [];
        const checkedStatesChecked = [];
        const checkedStatesUnchecked = [];
        
        promptItems.forEach((item, index) => {
            const checkbox = item.querySelector('.prompt-checkbox');
            const textarea = item.querySelector('.prompt-textarea');
            
            // 保存提示词及其勾选状态
            if (checkbox.checked) {
                checkedPrompts.push(textarea.value.trim());
                checkedStatesChecked.push(true);
            } else {
                uncheckedPrompts.push(textarea.value.trim());
                checkedStatesUnchecked.push(false);
            }
        });
        
        // 合并数组，选中的在前
        const allPrompts = [...checkedPrompts, ...uncheckedPrompts];
        const allCheckedStates = [...checkedStatesChecked, ...checkedStatesUnchecked];
        
        config.custom_prompts = allPrompts;
        // 保存勾选状态
        config.prompt_checked_states = allCheckedStates;
        
        this.configManager.saveConfig();
        this.showStatus('提示词已保存', 'success', 'image');
        
        // 重新初始化提示词列表以反映排序
        this.initPromptList();
    }
    
    renderGallery() {
        const galleryContainer = document.getElementById('my-gallery-container');
        const galleryEmpty = document.getElementById('my-gallery-empty');
        const paginationContainer = document.getElementById('my-gallery-pagination');
        
        if (!galleryContainer || !galleryEmpty || !paginationContainer) return;
        
        // 从配置中获取图片URL列表
        const imageUrls = this.configManager.config.galleryImages || [];
        
        if (imageUrls.length === 0) {
            galleryContainer.style.display = 'none';
            galleryEmpty.style.display = 'flex';
            paginationContainer.style.display = 'none';
            return;
        }
        
        // 分页参数
        const itemsPerPage = 20; // 每页显示20张图片
        const totalPages = Math.ceil(imageUrls.length / itemsPerPage);
        const currentPage = this.currentGalleryPage || 1;
        
        // 确保当前页在有效范围内
        this.currentGalleryPage = Math.max(1, Math.min(currentPage, totalPages));
        
        // 计算当前页的图片范围
        const startIndex = (this.currentGalleryPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, imageUrls.length);
        const currentImages = imageUrls.slice(startIndex, endIndex);
        
        galleryContainer.style.display = 'grid';
        galleryEmpty.style.display = 'none';
        
        // 清空现有内容
        galleryContainer.innerHTML = '';
        
        // 添加图片项
        currentImages.forEach((url, index) => {
            const galleryItem = document.createElement('div');
            galleryItem.className = 'gallery-item';
            galleryItem.innerHTML = `
                <img src="${url}" alt="Gallery Image ${startIndex + index + 1}" loading="lazy">
                <button class="share-btn small-btn" data-url="${url}">分享</button>
            `;
            galleryContainer.appendChild(galleryItem);
        });
        
        // 添加分享按钮事件监听
        galleryContainer.querySelectorAll('.share-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const imageUrl = e.target.dataset.url;
                this.shareImageToServer(imageUrl);
            });
        });
        
        // 渲染分页控件
        this.renderMyPagination(totalPages, this.currentGalleryPage, paginationContainer);
    }
    
    renderMyPagination(totalPages, currentPage, container) {
        container.innerHTML = '';
        
        if (totalPages <= 1) {
            container.style.display = 'none';
            return;
        }
        
        container.style.display = 'flex';
        
        // 上一页按钮
        const prevButton = document.createElement('button');
        prevButton.className = `page-button ${currentPage === 1 ? 'disabled' : ''}`;
        prevButton.innerHTML = '&lt;';
        prevButton.disabled = currentPage === 1;
        prevButton.addEventListener('click', (e) => {
            e.stopPropagation(); // 阻止事件冒泡
            if (currentPage > 1) {
                this.currentGalleryPage = currentPage - 1;
                this.renderGallery();
            }
        });
        container.appendChild(prevButton);
        
        // 页码按钮
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const pageButton = document.createElement('button');
            pageButton.className = `page-button ${i === currentPage ? 'active' : ''}`;
            pageButton.textContent = i;
            pageButton.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                this.currentGalleryPage = i;
                this.renderGallery();
            });
            container.appendChild(pageButton);
        }
        
        // 下一页按钮
        const nextButton = document.createElement('button');
        nextButton.className = `page-button ${currentPage === totalPages ? 'disabled' : ''}`;
        nextButton.innerHTML = '&gt;';
        nextButton.disabled = currentPage === totalPages;
        nextButton.addEventListener('click', (e) => {
            e.stopPropagation(); // 阻止事件冒泡
            if (currentPage < totalPages) {
                this.currentGalleryPage = currentPage + 1;
                this.renderGallery();
            }
        });
        container.appendChild(nextButton);
    }
    
    renderSharedGallery() {
        const galleryContainer = document.getElementById('shared-gallery-container');
        const galleryEmpty = document.getElementById('shared-gallery-empty');
        const paginationContainer = document.getElementById('shared-gallery-pagination');
        
        if (!galleryContainer || !galleryEmpty || !paginationContainer) return;
        
        // 显示加载状态
        galleryContainer.innerHTML = '<div class="gallery-loading">加载中...</div>';
        galleryEmpty.style.display = 'none';
        paginationContainer.style.display = 'none';
        
        // 从服务端获取共享图片URL列表
        this.fetchSharedImages(1)
            .then(result => {
                const { images, totalPages, currentPage } = result;
                
                if (images.length === 0) {
                    galleryContainer.style.display = 'none';
                    galleryEmpty.style.display = 'flex';
                    paginationContainer.style.display = 'none';
                    return;
                }
                
                galleryContainer.style.display = 'grid';
                galleryEmpty.style.display = 'none';
                
                // 清空现有内容
                galleryContainer.innerHTML = '';
                
                // 添加图片项
                images.forEach((url, index) => {
                    const galleryItem = document.createElement('div');
                    galleryItem.className = 'gallery-item';
                    galleryItem.innerHTML = `
                        <img src="${url}" alt="Shared Image ${index + 1}" loading="lazy">
                    `;
                    galleryContainer.appendChild(galleryItem);
                });
                
                // 渲染分页控件
                this.renderSharedPagination(totalPages, currentPage, paginationContainer);
            })
            .catch(error => {
                console.error('Failed to fetch shared images:', error);
                galleryContainer.innerHTML = '<div class="gallery-error">加载失败，请稍后再试</div>';
            });
    }
    
    renderSharedGalleryPage(page) {
        const galleryContainer = document.getElementById('shared-gallery-container');
        const galleryEmpty = document.getElementById('shared-gallery-empty');
        const paginationContainer = document.getElementById('shared-gallery-pagination');
        
        if (!galleryContainer || !galleryEmpty || !paginationContainer) return;
        
        // 显示加载状态
        galleryContainer.innerHTML = '<div class="gallery-loading">加载中...</div>';
        galleryEmpty.style.display = 'none';
        paginationContainer.style.display = 'none';
        
        // 从服务端获取共享图片URL列表
        this.fetchSharedImages(page)
            .then(result => {
                const { images, totalPages, currentPage } = result;
                
                if (images.length === 0) {
                    galleryContainer.style.display = 'none';
                    galleryEmpty.style.display = 'flex';
                    paginationContainer.style.display = 'none';
                    return;
                }
                
                galleryContainer.style.display = 'grid';
                galleryEmpty.style.display = 'none';
                
                // 清空现有内容
                galleryContainer.innerHTML = '';
                
                // 添加图片项（注意：共享相册中的图片不需要分享按钮）
                images.forEach((url, index) => {
                    const galleryItem = document.createElement('div');
                    galleryItem.className = 'gallery-item';
                    galleryItem.innerHTML = `
                        <img src="${url}" alt="Shared Image ${index + 1}" loading="lazy">
                    `;
                    galleryContainer.appendChild(galleryItem);
                });
                
                // 渲染分页控件
                this.renderSharedPagination(totalPages, currentPage, paginationContainer);
            })
            .catch(error => {
                console.error('获取共享图片失败:', error);
                galleryContainer.innerHTML = '<div class="gallery-error">加载失败，请稍后重试</div>';
            });
    }
    
    renderSharedPagination(totalPages, currentPage, container) {
        container.innerHTML = '';
        
        if (totalPages <= 1) {
            container.style.display = 'none';
            return;
        }
        
        container.style.display = 'flex';
        
        // 上一页按钮
        const prevButton = document.createElement('button');
        prevButton.className = `page-button ${currentPage === 1 ? 'disabled' : ''}`;
        prevButton.innerHTML = '&lt;';
        prevButton.disabled = currentPage === 1;
        prevButton.addEventListener('click', (e) => {
            e.stopPropagation(); // 阻止事件冒泡
            if (currentPage > 1) {
                this.renderSharedGalleryPage(currentPage - 1);
            }
        });
        container.appendChild(prevButton);
        
        // 页码按钮
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const pageButton = document.createElement('button');
            pageButton.className = `page-button ${i === currentPage ? 'active' : ''}`;
            pageButton.textContent = i;
            pageButton.addEventListener('click', (e) => {
                e.stopPropagation(); // 阻止事件冒泡
                this.renderSharedGalleryPage(i);
            });
            container.appendChild(pageButton);
        }
        
        // 下一页按钮
        const nextButton = document.createElement('button');
        nextButton.className = `page-button ${currentPage === totalPages ? 'disabled' : ''}`;
        nextButton.innerHTML = '&gt;';
        nextButton.disabled = currentPage === totalPages;
        nextButton.addEventListener('click', (e) => {
            e.stopPropagation(); // 阻止事件冒泡
            if (currentPage < totalPages) {
                this.renderSharedGalleryPage(currentPage + 1);
            }
        });
        container.appendChild(nextButton);
    }
    
    renderSharedGalleryPage(page) {
        const galleryContainer = document.getElementById('shared-gallery-container');
        const galleryEmpty = document.getElementById('shared-gallery-empty');
        const paginationContainer = document.getElementById('shared-gallery-pagination');
        
        if (!galleryContainer || !galleryEmpty || !paginationContainer) return;
        
        // 显示加载状态
        galleryContainer.innerHTML = '<div class="gallery-loading">加载中...</div>';
        galleryEmpty.style.display = 'none';
        paginationContainer.style.display = 'none';
        
        // 从服务端获取共享图片URL列表（模拟）
        this.fetchSharedImages(page)
            .then(result => {
                const { images, totalPages, currentPage } = result;
                
                if (images.length === 0) {
                    galleryContainer.style.display = 'none';
                    galleryEmpty.style.display = 'flex';
                    paginationContainer.style.display = 'none';
                    return;
                }
                
                galleryContainer.style.display = 'grid';
                galleryEmpty.style.display = 'none';
                
                // 清空现有内容
                galleryContainer.innerHTML = '';
                
                // 添加图片项
                images.forEach((url, index) => {
                    const galleryItem = document.createElement('div');
                    galleryItem.className = 'gallery-item';
                    galleryItem.innerHTML = `
                        <img src="${url}" alt="Shared Image ${index + 1}" loading="lazy">
                        <button class="share-btn small-btn" data-url="${url}">分享</button>
                    `;
                    galleryContainer.appendChild(galleryItem);
                });
                
                // 添加分享按钮事件监听
                galleryContainer.querySelectorAll('.share-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const imageUrl = e.target.dataset.url;
                        this.shareImage(imageUrl);
                    });
                });
                
                // 渲染分页控件
                this.renderSharedPagination(totalPages, currentPage, paginationContainer);
            })
            .catch(error => {
                console.error('获取共享图片失败:', error);
                galleryContainer.innerHTML = '<div class="gallery-error">加载失败，请稍后重试</div>';
            });
    }
    
    // 分享图片到服务器
    async shareImageToServer(imageUrl) {
        try {
            this.showStatus('正在分享图片...', 'loading', 'gallery');
            
            // 发送请求到服务器
            const response = await fetch('https://852.zeabur.app/api/share-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ imageUrl: imageUrl })
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    this.showStatus('图片分享成功', 'success', 'gallery');
                } else {
                    this.showStatus('图片分享失败: ' + (result.error || '未知错误'), 'error', 'gallery');
                }
            } else {
                this.showStatus('图片分享失败: HTTP ' + response.status, 'error', 'gallery');
            }
        } catch (error) {
            console.error('Error sharing image:', error);
            this.showStatus('网络错误，分享失败', 'error', 'gallery');
        }
    }
    
    // 模拟从服务端获取共享图片的方法
    async fetchSharedImages(page = 1) {
        try {
            // 发送请求到服务器获取共享图片
            const response = await fetch(`https://852.zeabur.app/api/shared-images?page=${page}&page_size=20`);
            
            if (response.ok) {
                const result = await response.json();
                return {
                    images: result.images,
                    totalPages: result.total_pages,
                    currentPage: result.current_page
                };
            } else {
                throw new Error('HTTP ' + response.status);
            }
        } catch (error) {
            console.error('获取共享图片失败:', error);
            // 出错时返回空数组而不是模拟数据
            return {
                images: [],
                totalPages: 0,
                currentPage: page
            };
        }
    }
    
    // 分享图片到共享相册
    shareImage(imageUrl) {
        // 这里应该是实际的网络请求
        console.log('分享图片到共享相册:', imageUrl);
        
        // 模拟分享过程
        this.showStatus('图片分享成功', 'success', 'shared-gallery');
    }
    
    showImageModal(imageUrl) {
        const modal = document.getElementById('image-modal');
        const modalImg = document.getElementById('modal-image');
        const deleteBtn = document.getElementById('delete-image-btn');
        
        if (modal && modalImg) {
            modalImg.src = imageUrl;
            modal.style.display = 'flex';
            
            // 检查当前显示的是哪个相册
            const activeGalleryBtn = document.querySelector('.gallery-switch-btn.active');
            const galleryType = activeGalleryBtn ? activeGalleryBtn.dataset.gallery : 'my';
            
            // 只有在"我的相册"中才显示删除按钮
            if (deleteBtn) {
                if (galleryType === 'my') {
                    deleteBtn.style.display = 'flex';
                } else {
                    deleteBtn.style.display = 'none';
                }
            }
            
            // 保存当前图片信息用于导航
            const imageUrls = this.configManager.config.galleryImages || [];
            this.currentImageIndex = imageUrls.indexOf(imageUrl);
            this.currentImageUrls = imageUrls;
            
            // 阻止模态框内的点击事件冒泡到父元素
            modal.onclick = (e) => {
                e.stopPropagation();
            };
            
            // 移动端特殊处理
            if (this.isMobile) {
                // 在移动端添加特殊类名以应用不同的样式
                modal.classList.add('mobile');
            } else {
                modal.classList.remove('mobile');
            }
        }
    }
    
    navigateImage(direction) {
        if (!this.currentImageUrls || this.currentImageUrls.length === 0) return;
        
        // 计算新索引
        let newIndex = this.currentImageIndex + direction;
        
        // 循环浏览
        if (newIndex < 0) {
            newIndex = this.currentImageUrls.length - 1;
        } else if (newIndex >= this.currentImageUrls.length) {
            newIndex = 0;
        }
        
        this.currentImageIndex = newIndex;
        const modalImg = document.getElementById('modal-image');
        if (modalImg) {
            modalImg.src = this.currentImageUrls[newIndex];
        }
    }
    
    deleteCurrentImage() {
        // 确认删除操作
        if (!confirm('确定要删除这张图片吗？此操作不可恢复！')) {
            return;
        }
        
        const modal = document.getElementById('image-modal');
        const deleteBtn = document.getElementById('delete-image-btn');
        
        if (this.currentImageUrls && this.currentImageIndex !== undefined) {
            // 从配置中删除该图片
            const imageUrl = this.currentImageUrls[this.currentImageIndex];
            const galleryImages = this.configManager.config.galleryImages || [];
            const updatedImages = galleryImages.filter(url => url !== imageUrl);
            
            // 更新配置
            this.configManager.config.galleryImages = updatedImages;
            this.configManager.saveConfig();
            
            // 更新当前图片列表
            this.currentImageUrls = updatedImages;
            
            // 如果删除的是最后一张图片
            if (this.currentImageUrls.length === 0) {
                // 关闭模态框
                if (modal) {
                    modal.style.display = 'none';
                }
                // 重新渲染相册
                this.renderGallery();
                return;
            }
            
            // 调整当前索引
            if (this.currentImageIndex >= this.currentImageUrls.length) {
                this.currentImageIndex = this.currentImageUrls.length - 1;
            }
            
            // 显示下一张图片
            const modalImg = document.getElementById('modal-image');
            if (modalImg && this.currentImageUrls[this.currentImageIndex]) {
                modalImg.src = this.currentImageUrls[this.currentImageIndex];
            }
            
            // 如果只有一张图片了，隐藏删除按钮
            if (this.currentImageUrls.length <= 1 && deleteBtn) {
                deleteBtn.style.display = 'none';
            }
        }
    }
    
    clearGallery() {
        // 清空配置中的图片列表
        this.configManager.config.galleryImages = [];
        this.configManager.saveConfig();
        
        // 重置当前页
        this.currentGalleryPage = 1;
        
        // 重新渲染相册
        this.renderGallery();
        
        this.showStatus('相册已清空', 'success', 'gallery');
    }
    
    switchGallery(galleryType) {
        // 更新切换按钮状态
        document.querySelectorAll('.gallery-switch-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.gallery === galleryType);
        });
        
        // 显示相应的相册
        const myGalleryContainer = document.getElementById('my-gallery-container');
        const sharedGalleryContainer = document.getElementById('shared-gallery-container');
        const myGalleryEmpty = document.getElementById('my-gallery-empty');
        const sharedGalleryEmpty = document.getElementById('shared-gallery-empty');
        const myGalleryPagination = document.getElementById('my-gallery-pagination');
        const sharedGalleryPagination = document.getElementById('shared-gallery-pagination');
        
        if (galleryType === 'my') {
            myGalleryContainer.style.display = 'grid';
            sharedGalleryContainer.style.display = 'none';
            myGalleryEmpty.style.display = 'none';
            sharedGalleryEmpty.style.display = 'none';
            myGalleryPagination.style.display = 'flex';
            sharedGalleryPagination.style.display = 'none';
            
            // 重新渲染我的相册
            this.renderGallery();
        } else {
            myGalleryContainer.style.display = 'none';
            sharedGalleryContainer.style.display = 'grid';
            myGalleryEmpty.style.display = 'none';
            sharedGalleryEmpty.style.display = 'none';
            myGalleryPagination.style.display = 'none';
            sharedGalleryPagination.style.display = 'flex';
            
            // 渲染共享相册
            this.renderSharedGallery();
        }
        
        // 如果模态框是打开的，需要更新删除按钮的显示状态
        const modal = document.getElementById('image-modal');
        const deleteBtn = document.getElementById('delete-image-btn');
        if (modal && modal.style.display === 'flex' && deleteBtn) {
            if (galleryType === 'my') {
                deleteBtn.style.display = 'flex';
            } else {
                deleteBtn.style.display = 'none';
            }
        }
    }
}