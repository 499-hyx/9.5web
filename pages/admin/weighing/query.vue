<template>
  <view class="weighing-query-container">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">称重数据查询</text>
      <button class="export-btn" @click="exportData" :disabled="isExporting">
        {{ isExporting ? '导出中...' : '导出Excel' }}
      </button>
    </view>
    
    <!-- 查询条件 -->
    <view class="query-form">
      <view class="form-row">
        <view class="form-item">
          <text class="label">开始时间：</text>
          <input type="datetime-local" v-model="queryForm.startTime" class="input" />
        </view>
        <view class="form-item">
          <text class="label">结束时间：</text>
          <input type="datetime-local" v-model="queryForm.endTime" class="input" />
        </view>
      </view>
      
      <view class="form-row">
        <view class="form-item">
          <text class="label">工艺卡号：</text>
          <input type="text" v-model="queryForm.card_number" placeholder="请输入工艺卡号" class="input" />
        </view>
        <view class="form-item">
          <text class="label">用户：</text>
          <input type="text" v-model="queryForm.username" placeholder="请输入用户名" class="input" />
        </view>
      </view>
      
      <view class="form-row">
        <view class="form-item">
          <text class="label">物料号：</text>
          <input type="text" v-model="queryForm.material_code" placeholder="请输入物料号" class="input" />
        </view>
        <view class="form-item">
          <text class="label">机台号：</text>
          <input type="text" v-model="queryForm.machine_no" placeholder="请输入机台号" class="input" />
        </view>
      </view>
      
     <!-- <view class="form-row">
        <view class="form-item">
          <text class="label">称重类型：</text>
          <picker @change="onWeighingTypeChange" :value="weighingTypeIndex" :range="weighingTypes">
            <view class="picker">{{ weighingTypes[weighingTypeIndex] }}</view>
          </picker>
        </view>
        <view class="form-item">
          <text class="label">质量状态：</text>
          <picker @change="onQualityStatusChange" :value="qualityStatusIndex" :range="qualityStatuses">
            <view class="picker">{{ qualityStatuses[qualityStatusIndex] }}</view>
          </picker>
        </view>
      </view> -->
      
      <view class="form-actions">
        <button class="query-btn" @click="queryData(false)">查询</button>
        <button class="reset-btn" @click="resetForm">重置</button>
      </view>
    </view>
    
    <!-- 数据统计 -->
    <view class="statistics" v-if="statistics">
      <view class="stat-item">
        <text class="stat-label">总记录数：</text>
        <text class="stat-value">{{ statistics.total }}</text>
      </view>
     <!-- <view class="stat-item">
        <text class="stat-label">总重量：</text>
        <text class="stat-value">{{ statistics.totalWeight }} kg</text>
      </view> -->
    </view>
    
    <!-- 数据列表 -->
    <view class="data-table">
      <view class="table-header">
        <text class="col col-card">工艺卡号</text>
        <text class="col col-material">物料号</text>
        <text class="col col-weight">实测重量</text>
        <text class="col col-operator">用户</text>
        <text class="col col-name">设备</text>
        <text class="col col-machine">机台号</text>
        <text class="col col-limit">产品下限</text>
        <text class="col col-standard">产品标重</text>
        <text class="col col-wet">湿重范围</text>
        <text class="col col-time">创建时间</text>
      </view>
      
      <scroll-view scroll-y class="table-body" @scrolltolower="loadMore">
        <view class="table-row" v-for="(item, index) in dataList" :key="index" @click="viewDetail(item)">
          <text class="col col-card">{{ item.card_number }}</text>
          <text class="col col-material">{{ item.material_code || '-' }}</text>
          <text class="col col-weight">{{ item.weight }} g</text>
          <text class="col col-operator">{{ item.username }}</text>
          <text class="col col-name">{{ item.device_name || '-' }}</text>
          <text class="col col-machine">{{ item.machine_no || '-' }}</text>
          <text class="col col-limit">{{ item.product_lower_limit || '-' }} g</text>
          <text class="col col-standard">{{ item.product_standard_weight || '-' }} g</text>
          <text class="col col-wet">{{ item.wet_weight_range || '-' }} g</text>
          <text class="col col-time">{{ item.created_at_text || item.created_at || item.date }}</text>
        </view>
        
        <view class="load-more" v-if="hasMore && !isLoading">
          <text>上拉加载更多</text>
        </view>
        
        <view class="loading" v-if="isLoading">
          <text>加载中...</text>
        </view>
        
        <view class="no-more" v-if="!hasMore && dataList.length > 0">
          <text>没有更多数据了</text>
        </view>
      </scroll-view>
    </view>
    
    <!-- 空状态 -->
    <view class="empty-state" v-if="!isLoading && dataList.length === 0">
      <text class="empty-text">暂无数据</text>
      <text class="empty-tip">请调整查询条件后重试</text>
    </view>
    
    <!-- 详情弹窗 -->
    <view class="detail-modal" v-if="showDetail" @click="closeDetail">
      <view class="detail-content" @click.stop>
        <view class="detail-header">
          <text class="detail-title">称重详情</text>
          <text class="close-btn" @click="closeDetail">×</text>
        </view>
        
        <view class="detail-body" v-if="currentItem">
          <view class="detail-item">
            <text class="detail-label">工艺卡号：</text>
            <text class="detail-value">{{ currentItem.card_number }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">物料号：</text>
            <text class="detail-value">{{ currentItem.material_code || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">设备名称：</text>
            <text class="detail-value">{{ currentItem.device_name || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">机台号：</text>
            <text class="detail-value">{{ currentItem.machine_no || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">实测重量：</text>
            <text class="detail-value">{{ currentItem.weight }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">用户：</text>
            <text class="detail-value">{{ currentItem.username }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">创建时间：</text>
            <text class="detail-value">{{ currentItem.created_at_text || currentItem.created_at || currentItem.date }}</text>
          </view>
          <!-- <view class="detail-item">
            <text class="detail-label">称重类型：</text>
            <text class="detail-value">{{ currentItem.weighing_type }}</text>
          </view> -->
          <!-- <view class="detail-item">
            <text class="detail-label">批次号：</text>
            <text class="detail-value">{{ currentItem.batch_number || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">仓库：</text>
            <text class="detail-value">{{ currentItem.warehouse || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">库位：</text>
            <text class="detail-value">{{ currentItem.location || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">质量状态：</text>
            <text class="detail-value" :class="getStatusClass(currentItem.quality_status)">
              {{ currentItem.quality_status }}
            </text>
          </view> -->
          <view class="detail-item" v-if="currentItem.inspector">
            <text class="detail-label">检验员：</text>
            <text class="detail-value">{{ currentItem.inspector }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.inspection_time">
            <text class="detail-label">检验时间：</text>
            <text class="detail-value">{{ currentItem.inspection_time }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.device_id">
            <text class="detail-label">设备ID：</text>
            <text class="detail-value">{{ currentItem.device_id }}</text>
          </view>
          <!-- <view class="detail-item" v-if="currentItem.temperature">
            <text class="detail-label">温度：</text>
            <text class="detail-value">{{ currentItem.temperature }}℃</text>
          </view>
          <view class="detail-item" v-if="currentItem.humidity">
            <text class="detail-label">湿度：</text>
            <text class="detail-value">{{ currentItem.humidity }}%</text>
          </view> -->
          <view class="detail-item" v-if="currentItem.remarks">
            <text class="detail-label">备注：</text>
            <text class="detail-value">{{ currentItem.remarks }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      queryForm: {
        startTime: '',
        endTime: '',
        card_number: '',
        username: '',
        material_code: '',
        machine_no: '',
        weighing_type: '',
        quality_status: ''
      },
      weighingTypes: ['全部', '入库', '出库', '盘点', '调拨', '其他'],
      weighingTypeIndex: 0,
      qualityStatuses: ['全部', '合格', '不合格', '待检', '免检'],
      qualityStatusIndex: 0,
      dataList: [],
      statistics: null,
      currentPage: 1,
      pageSize: 20,
      hasMore: true,
      isLoading: false,
      isExporting: false,
      showDetail: false,
      currentItem: null
    }
  },
  
  onLoad(options) {
    this.checkAuth();
    this.initDefaultTime();

    // 处理从工艺卡列表跳转的参数
    if (options.card_number) {
      this.queryForm.card_number = options.card_number;
    }
    if (options.cardNumber) {
      this.queryForm.card_number = options.cardNumber;
    }

    this.queryData();
  },
  
  methods: {
    // 检查权限
    checkAuth() {
      const token = uni.getStorageSync('admin_token');
      if (!token) {
        uni.reLaunch({
          url: '/pages/admin/login/login'
        });
        return false;
      }
      return true;
    },
    
    // 隐藏token信息，只显示前后几位
    maskToken(token) {
      if (!token || typeof token !== 'string') return '';
      if (token.length <= 8) return '****';
      return token.substring(0, 4) + '****' + token.substring(token.length - 4);
    },
    
    // 初始化默认时间（最近7天）
    initDefaultTime() {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      this.queryForm.endTime = this.formatDateTime(now);
      this.queryForm.startTime = this.formatDateTime(sevenDaysAgo);
    },
    
    // 格式化日期时间
    formatDateTime(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    },
    
    // 称重类型选择
    onWeighingTypeChange(e) {
      this.weighingTypeIndex = e.detail.value;
      this.queryForm.weighing_type = this.weighingTypeIndex === 0 ? '' : this.weighingTypes[this.weighingTypeIndex];
    },
    
    // 质量状态选择
    onQualityStatusChange(e) {
      this.qualityStatusIndex = e.detail.value;
      this.queryForm.quality_status = this.qualityStatusIndex === 0 ? '' : this.qualityStatuses[this.qualityStatusIndex];
    },
    
    // 查询数据
    async queryData(isLoadMore = false) {
      if (!this.checkAuth()) return;

      if (!isLoadMore) {
        this.currentPage = 1;
        this.dataList = [];
        this.hasMore = true;
      }

      this.isLoading = true;

      try {
        const token = uni.getStorageSync('admin_token');
        const reqData = {
          action: 'getWeighingData',
          token: token,
          ...this.queryForm,
          page: this.currentPage,
          pageSize: this.pageSize
        };
        // 前端调试：打印请求参数（token 掩码处理）
        console.log('[weighing] request params:', { ...reqData, token: this.maskToken(token) });

        const result = await uniCloud.callFunction({
          name: 'quality-management',
          data: reqData
        });
        // 前端调试：打印原始返回
        console.log('[weighing] raw response:', result);
        
        // 添加调试日志，检查返回结构
        console.log('[weighing] result存在:', !!result);
        console.log('[weighing] result.result存在:', !!(result && result.result));
        console.log('[weighing] result.result.code:', result && result.result && result.result.code);
        console.log('[weighing] result.result.data存在:', !!(result && result.result && result.result.data));

        if (result && result.result && result.result.code === 0) {
          const { list = [], total = 0, totalPages = 0 } = result.result.data || {};

          // 添加调试日志
          console.log('[weighing] 查询结果列表长度:', list.length);
          console.log('[weighing] 是否为加载更多:', isLoadMore);
          console.log('[weighing] 当前dataList长度:', this.dataList.length);

          if (isLoadMore) {
            this.dataList = [...this.dataList, ...list];
            console.log('[weighing] 加载更多后dataList长度:', this.dataList.length);
          } else {
            this.dataList = list;
            console.log('[weighing] 新查询后dataList长度:', this.dataList.length);
            // 计算统计信息
            this.calculateStatistics(total);
          }
          
          // 添加调试日志，检查dataList的实际内容
          console.log('[weighing] dataList赋值后的值:', this.dataList);
          console.log('[weighing] isLoading状态:', this.isLoading);
          console.log('[weighing] 空状态条件判断:', !this.isLoading && this.dataList.length === 0);
          
          // 强制更新视图
          this.$forceUpdate();

          this.hasMore = this.currentPage < totalPages;

          // 前端调试：打印列表与统计
          console.log('[weighing] parsed data:', { total, totalPages, page: this.currentPage, pageSize: this.pageSize, listCount: list.length });
          try { console.table(list.map(x => ({ card_number: x.card_number, weight: x.weight, username: x.username, device: x.device_name, created_at: x.created_at || x.created_at_text || x.date }))); } catch(_) {}

        } else {
          const msg = (result && result.result && result.result.message) || '查询失败';
          console.warn('[weighing] response non-zero code:', result && result.result);
          uni.showToast({ title: msg, icon: 'none' });
        }

      } catch (error) {
        console.error('查询错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },
    
    // 计算统计信息
    calculateStatistics(total) {
      const totalWeight = this.dataList.reduce((sum, item) => {
        return sum + (parseFloat(item.weight) || 0);
      }, 0);
      
      this.statistics = {
        total: total,
        totalWeight: totalWeight.toFixed(2)
      };
    },
    
    // 加载更多
    loadMore() {
      if (this.hasMore && !this.isLoading) {
        this.currentPage++;
        this.queryData(true);
      }
    },
    
    // 重置表单
    resetForm() {
      this.queryForm = {
        startTime: '',
        endTime: '',
        card_number: '',
        username: '',
        material_code: '',
        machine_no: '',
        weighing_type: '',
        quality_status: ''
      };
      this.weighingTypeIndex = 0;
      this.qualityStatusIndex = 0;
      this.initDefaultTime();
    },
    
    // 导出数据
    async exportData() {
      if (!this.checkAuth()) return;

      // 检查是否有筛选条件
      const hasFilterConditions = this.queryForm.startTime || this.queryForm.endTime || 
                                 this.queryForm.card_number || this.queryForm.username || 
                                 this.queryForm.material_code || this.queryForm.machine_no;
      
      if (!hasFilterConditions) {
        uni.showModal({
          title: '提示',
          content: '您未设置任何筛选条件，将导出全部数据（最多10000条）。是否继续？',
          success: (res) => {
            if (res.confirm) {
              this.doExportData();
            }
          }
        });
        return;
      }
      
      this.doExportData();
    },
    
    // 执行导出操作
    async doExportData() {
      this.isExporting = true;

      try {
        const token = uni.getStorageSync('admin_token');
        const reqData = { action: 'exportWeighingData', token, ...this.queryForm };
        console.log('[weighing/export] request params:', { ...reqData, token: this.maskToken(token) });
        const result = await uniCloud.callFunction({
          name: 'quality-management',
          data: reqData
        });
        console.log('[weighing/export] raw response:', result);

        if (result && result.result && result.result.code === 0) {
          const { exportData = [], filename, base64Data } = result.result.data || {};
          console.log('[weighing/export] rows:', exportData.length, 'filename:', filename);
          console.log('[weighing/export] base64Data length:', base64Data ? base64Data.length : 0);
          try { console.table(exportData.slice(0, 20)); } catch(_) {}

          if (base64Data && filename) {
            // #ifdef H5
            // H5环境下直接下载
            try {
              // 创建Blob对象
              const binaryString = atob(base64Data);
              const bytes = new Uint8Array(binaryString.length);
              for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
              }
              const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
              
              // 创建下载链接
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = filename;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
              
              uni.showToast({
                title: `导出成功，共${exportData.length}条数据`,
                icon: 'success'
              });
            } catch (error) {
              console.error('下载Excel文件失败:', error);
              uni.showToast({
                title: '下载失败，请重试',
                icon: 'none'
              });
            }
            // #endif
            
            // #ifndef H5
            // 非H5环境下，提示用户无法直接下载
            uni.showModal({
              title: '导出成功',
              content: `已准备${exportData.length}条数据，文件名：${filename}。非H5环境暂不支持直接下载，请在H5环境下使用此功能。`,
              showCancel: false
            });
            // #endif
          } else {
            uni.showToast({
              title: '导出数据为空',
              icon: 'none'
            });
          }

        } else {
          const msg = (result && result.result && result.result.message) || '导出失败';
          console.warn('[weighing/export] response non-zero code:', result && result.result);
          uni.showToast({ title: msg, icon: 'none' });
        }

      } catch (error) {
        console.error('导出错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      } finally {
        this.isExporting = false;
      }
    },
    
    // 查看详情
    viewDetail(item) {
      this.currentItem = item;
      this.showDetail = true;
    },
    
    // 关闭详情
    closeDetail() {
      this.showDetail = false;
      this.currentItem = null;
    },
    
    // 获取状态样式类
    getStatusClass(status) {
      const statusMap = {
        '合格': 'status-qualified',
        '不合格': 'status-unqualified',
        '待检': 'status-pending',
        '免检': 'status-exempt'
      };
      return statusMap[status] || '';
    },

    // 调试辅助：隐藏 token
    maskToken(t) {
      if (!t || typeof t !== 'string') return t;
      if (t.length <= 16) return t;
      return t.slice(0, 8) + '...' + t.slice(-6);
    }
  }
}
</script>

<style scoped>
.weighing-query-container {
  padding: 20rpx;
  background: #f5f5f5;
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #ffffff;
  padding: 30rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.page-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333333;
}

.export-btn {
  background: #67c23a;
  color: #ffffff;
  border: none;
  padding: 16rpx 32rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.export-btn:disabled {
  background: #c0c4cc;
}

.query-form {
  background: #ffffff;
  padding: 30rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.form-row {
  display: flex;
  margin-bottom: 30rpx;
}

.form-item {
  flex: 1;
  display: flex;
  align-items: center;
  margin-right: 30rpx;
}

.form-item:last-child {
  margin-right: 0;
}

.label {
  font-size: 28rpx;
  color: #333333;
  width: 140rpx;
  flex-shrink: 0;
}

.input, .picker {
  flex: 1;
  padding: 16rpx;
  border: 1rpx solid #dcdfe6;
  border-radius: 6rpx;
  font-size: 28rpx;
  background: #ffffff;
}

.picker {
  display: flex;
  align-items: center;
  color: #606266;
}

.form-actions {
  display: flex;
  justify-content: center;
  gap: 30rpx;
  margin-top: 40rpx;
}

.query-btn, .reset-btn {
  padding: 20rpx 60rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
  border: none;
}

.query-btn {
  background: #409eff;
  color: #ffffff;
}

.reset-btn {
  background: #f56c6c;
  color: #ffffff;
}

.statistics {
  display: flex;
  background: #ffffff;
  padding: 30rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.stat-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-label {
  font-size: 28rpx;
  color: #666666;
  margin-right: 10rpx;
}

.stat-value {
  font-size: 32rpx;
  font-weight: bold;
  color: #409eff;
}

.data-table {
  background: #ffffff;
  border-radius: 12rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.table-header {
  display: flex;
  background: #f8f9fa;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #ebeef5;
}

.table-body {
  height: 800rpx;
}

.table-row {
  display: flex;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  transition: background-color 0.2s;
}

.table-row:hover {
  background: #f8f9fa;
}

.table-row:last-child {
  border-bottom: none;
}

.col {
  padding: 0 15rpx;
  font-size: 26rpx;
  color: #333333;
  display: flex;
  align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.table-header .col {
  font-weight: bold;
  color: #666666;
}

.col-card { width: 120rpx; }
.col-material { width: 160rpx; }
.col-weight { width: 100rpx; }
.col-operator { width: 100rpx; }
.col-name { width: 140rpx; }
.col-machine { width: 120rpx; }
.col-limit { width: 100rpx; }
.col-standard { width: 100rpx; }
.col-wet { width: 100rpx; }
.col-time { width: 250rpx; }
.col-type { width: 100rpx; }
.col-status { width: 100rpx; }

.status-qualified { color: #67c23a; }
.status-unqualified { color: #f56c6c; }
.status-pending { color: #e6a23c; }
.status-exempt { color: #909399; }

.load-more, .loading, .no-more {
  text-align: center;
  padding: 30rpx;
  font-size: 26rpx;
  color: #999999;
}

.empty-state {
  text-align: center;
  padding: 100rpx 30rpx;
  background: #ffffff;
  border-radius: 12rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.empty-text {
  font-size: 32rpx;
  color: #999999;
  display: block;
  margin-bottom: 20rpx;
}

.empty-tip {
  font-size: 26rpx;
  color: #cccccc;
}

.detail-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.detail-content {
  background: #ffffff;
  border-radius: 12rpx;
  width: 90%;
  max-width: 600rpx;
  max-height: 80vh;
  overflow: hidden;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #ebeef5;
}

.detail-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333333;
}

.close-btn {
  font-size: 48rpx;
  color: #999999;
  cursor: pointer;
}

.detail-body {
  padding: 30rpx;
  max-height: 60vh;
  overflow-y: auto;
}

.detail-item {
  display: flex;
  margin-bottom: 20rpx;
  align-items: flex-start;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-label {
  font-size: 28rpx;
  color: #666666;
  width: 140rpx;
  flex-shrink: 0;
}

.detail-value {
  font-size: 28rpx;
  color: #333333;
  flex: 1;
  word-break: break-all;
}
</style>
