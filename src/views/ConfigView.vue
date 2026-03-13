<script setup lang="ts">
import { ref, computed } from 'vue'
import { useDataSourceStore, type DataSource } from '@/stores/dataSource'

const dataSourceStore = useDataSourceStore()

const sources = computed(() => dataSourceStore.sources)
const activeSource = computed(() => dataSourceStore.activeSource)

// 表单数据
const showAddForm = ref(false)
const editingId = ref<string | null>(null)
const formData = ref({
  name: '',
  url: ''
})

const errors = ref({
  name: '',
  url: ''
})

// 重置表单
const resetForm = () => {
  formData.value = { name: '', url: '' }
  errors.value = { name: '', url: '' }
  editingId.value = null
}

// 显示添加表单
const showAdd = () => {
  resetForm()
  showAddForm.value = true
}

// 显示编辑表单
const showEdit = (source: DataSource) => {
  formData.value = {
    name: source.name,
    url: source.url
  }
  editingId.value = source.id
  showAddForm.value = true
}

// 验证表单
const validateForm = () => {
  errors.value = { name: '', url: '' }
  let valid = true

  if (!formData.value.name.trim()) {
    errors.value.name = '请输入数据源名称'
    valid = false
  }

  if (!formData.value.url.trim()) {
    errors.value.url = '请输入数据源地址'
    valid = false
  } else {
    // 验证URL格式
    try {
      new URL(formData.value.url)
    } catch {
      errors.value.url = '请输入有效的URL地址'
      valid = false
    }
  }

  return valid
}

// 保存数据源
const saveSource = () => {
  if (!validateForm()) return

  if (editingId.value) {
    // 更新现有数据源
    dataSourceStore.updateSource(editingId.value, {
      name: formData.value.name.trim(),
      url: formData.value.url.trim()
    })
  } else {
    // 添加新数据源
    dataSourceStore.addSource({
      name: formData.value.name.trim(),
      url: formData.value.url.trim(),
      isActive: false
    })
  }

  showAddForm.value = false
  resetForm()
}

// 取消编辑
const cancelEdit = () => {
  showAddForm.value = false
  resetForm()
}

// 删除数据源
const deleteSource = (id: string) => {
  if (confirm('确定要删除这个数据源吗？')) {
    dataSourceStore.deleteSource(id)
  }
}

// 切换数据源
const switchSource = (id: string) => {
  dataSourceStore.setActiveSource(id)
}
</script>

<template>
  <div class="config-view">
    <h1 class="page-title">数据源配置</h1>

    <!-- 数据源列表 -->
    <div class="sources-list-section">
      <div class="section-header">
        <h2>我的数据源</h2>
        <button class="add-btn" @click="showAdd">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M12 5v14M5 12h14" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          添加数据源
        </button>
      </div>

      <div v-if="sources.length === 0" class="empty-state">
        <p>暂无数据源，点击上方按钮添加</p>
      </div>

      <div v-else class="source-cards">
        <div
          v-for="source in sources"
          :key="source.id"
          class="source-card"
          :class="{ active: source.isActive }"
        >
          <div class="source-info">
            <h3>{{ source.name }}</h3>
            <p class="url">{{ source.url }}</p>
          </div>
          <div class="source-actions">
            <button
              v-if="!source.isActive"
              class="switch-btn"
              @click="switchSource(source.id)"
            >
              切换
            </button>
            <span v-else class="active-badge">当前使用</span>
            <button class="edit-btn" @click="showEdit(source)">编辑</button>
            <button class="delete-btn" @click="deleteSource(source.id)">删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑表单 -->
    <div v-if="showAddForm" class="modal-overlay" @click.self="cancelEdit">
      <div class="modal-content">
        <h2>{{ editingId ? '编辑数据源' : '添加数据源' }}</h2>
        
        <form @submit.prevent="saveSource">
          <div class="form-group">
            <label>数据源名称</label>
            <input
              v-model="formData.name"
              type="text"
              placeholder="例如: 视频源1"
              :class="{ error: errors.name }"
            />
            <span v-if="errors.name" class="error-msg">{{ errors.name }}</span>
          </div>

          <div class="form-group">
            <label>数据源地址</label>
            <input
              v-model="formData.url"
              type="text"
              placeholder="例如: https://api.example.com/api.php/provide/vod/"
              :class="{ error: errors.url }"
            />
            <span v-if="errors.url" class="error-msg">{{ errors.url }}</span>
            <p class="hint">支持CMSV10格式的接口地址</p>
          </div>

          <div class="form-actions">
            <button type="button" class="cancel-btn" @click="cancelEdit">取消</button>
            <button type="submit" class="save-btn">保存</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 使用说明 -->
    <div class="tips-section">
      <h3>使用说明</h3>
      <ul>
        <li>支持添加多个数据源，方便切换使用</li>
        <li>数据源地址需要是CMSV10格式的API接口</li>
        <li>建议添加多个数据源作为备用</li>
        <li>切换数据源后，首页数据会自动更新</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.config-view {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.page-title {
  font-size: 24px;
  color: #fff;
  margin: 0 0 24px;
}

/* 数据源列表 */
.sources-list-section {
  background: #1a1a1a;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h2 {
  font-size: 18px;
  color: #fff;
  margin: 0;
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 20px;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  transition: opacity 0.3s;
}

.add-btn:hover {
  opacity: 0.9;
}

.add-btn svg {
  width: 18px;
  height: 18px;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #666;
}

/* 数据源卡片 */
.source-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.source-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #2a2a2a;
  border-radius: 8px;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.source-card:hover {
  border-color: #667eea;
}

.source-card.active {
  border-color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
}

.source-info h3 {
  font-size: 16px;
  color: #fff;
  margin: 0 0 4px;
}

.source-info .url {
  font-size: 13px;
  color: #888;
  margin: 0;
  word-break: break-all;
}

.source-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.switch-btn,
.edit-btn,
.delete-btn {
  padding: 6px 12px;
  border-radius: 4px;
  border: none;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
}

.switch-btn {
  background: #667eea;
  color: #fff;
}

.switch-btn:hover {
  background: #5a6fd6;
}

.active-badge {
  padding: 6px 12px;
  background: rgba(102, 126, 234, 0.2);
  color: #667eea;
  font-size: 13px;
  border-radius: 4px;
}

.edit-btn {
  background: #3a3a3a;
  color: #ccc;
}

.edit-btn:hover {
  background: #4a4a4a;
  color: #fff;
}

.delete-btn {
  background: transparent;
  color: #e74c3c;
  border: 1px solid #e74c3c;
}

.delete-btn:hover {
  background: #e74c3c;
  color: #fff;
}

/* 模态框 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: #1a1a1a;
  border-radius: 12px;
  padding: 24px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-content h2 {
  font-size: 20px;
  color: #fff;
  margin: 0 0 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  color: #ccc;
  margin-bottom: 8px;
}

.form-group input {
  width: 100%;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #333;
  background: #2a2a2a;
  color: #fff;
  font-size: 14px;
  transition: border-color 0.3s;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #667eea;
}

.form-group input.error {
  border-color: #e74c3c;
}

.error-msg {
  display: block;
  font-size: 12px;
  color: #e74c3c;
  margin-top: 6px;
}

.hint {
  font-size: 12px;
  color: #666;
  margin: 6px 0 0;
}

.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.cancel-btn,
.save-btn {
  flex: 1;
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
}

.cancel-btn {
  background: #3a3a3a;
  color: #ccc;
}

.cancel-btn:hover {
  background: #4a4a4a;
  color: #fff;
}

.save-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.save-btn:hover {
  opacity: 0.9;
}

/* 使用说明 */
.tips-section {
  background: #1a1a1a;
  border-radius: 12px;
  padding: 20px;
}

.tips-section h3 {
  font-size: 16px;
  color: #fff;
  margin: 0 0 12px;
}

.tips-section ul {
  margin: 0;
  padding-left: 20px;
}

.tips-section li {
  font-size: 14px;
  color: #aaa;
  line-height: 1.8;
}
</style>
