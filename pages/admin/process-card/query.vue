<template>
  <view class="process-card-container">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">工艺卡借还查询</text>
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
          <text class="label">物料号：</text>
          <input type="text" v-model="queryForm.materialCode" placeholder="请输入物料号" class="input" />
        </view>
        <view class="form-item">
          <text class="label">借用人：</text>
          <input type="text" v-model="queryForm.borrower" placeholder="请输入借用人姓名" class="input" />
        </view>
      </view>
      
      <view class="form-row">
        <view class="form-item">
          <text class="label">工艺卡号：</text>
          <input type="text" v-model="queryForm.cardNumber" placeholder="请输入工艺卡号" class="input" />
        </view>
        <view class="form-item">
          <text class="label">状态：</text>
          <picker @change="onStatusChange" :value="statusIndex" :range="statuses">
            <view class="picker">{{ statuses[statusIndex] }}</view>
          </picker>
        </view>
      </view>
      
      <view class="form-row">
        <view class="form-item">
          <text class="label">记录类型：</text>
          <picker @change="onRecordTypeChange" :value="recordTypeIndex" :range="recordTypes">
            <view class="picker">{{ recordTypes[recordTypeIndex] }}</view>
          </picker>
        </view>
        <view class="form-item">
          <!-- 占位 -->
        </view>
      </view>
      
      <view class="form-actions">
        <button class="query-btn" @click="queryData">查询</button>
        <button class="reset-btn" @click="resetForm">重置</button>
      </view>
    </view>
    
    <!-- 快捷查询 -->
    <view class="quick-query">
      <text class="quick-title">快捷查询：</text>
      <button class="quick-btn" @click="queryUnreturned">未归还工艺卡</button>
      <button class="quick-btn" @click="queryOverdue">逾期工艺卡</button>
      <button class="quick-btn" @click="queryByMaterial('8989')">物料8989记录</button>
    </view>
    
    <!-- 数据统计 -->
    <view class="statistics" v-if="statistics">
      <view class="stat-item">
        <text class="stat-label">总记录数：</text>
        <text class="stat-value">{{ statistics.total }}</text>
      </view>
      <view class="stat-item">
        <text class="stat-label">未归还：</text>
        <text class="stat-value unreturned">{{ statistics.unreturned }}</text>
      </view>
      <view class="stat-item">
        <text class="stat-label">逾期：</text>
        <text class="stat-value overdue">{{ statistics.overdue }}</text>
      </view>
    </view>
    
    <!-- 数据列表 -->
    <view class="data-table">
      <view class="table-header">
        <text class="col col-card">工艺卡号</text>
        <text class="col col-material">物料号</text>
        <text class="col col-borrower">借用人</text>
        <text class="col col-borrow-time">借出时间</text>
        <text class="col col-return-time">归还时间</text>
        <text class="col col-status">状态</text>
        <text class="col col-type">类型</text>
      </view>
      
      <scroll-view scroll-y class="table-body" @scrolltolower="loadMore">
        <view class="table-row" v-for="(item, index) in dataList" :key="index" @click="viewDetail(item)">
          <text class="col col-card">{{ item.card_number }}</text>
          <text class="col col-material">{{ item.material_code }}</text>
          <text class="col col-borrower">{{ item.borrower }}</text>
          <text class="col col-borrow-time">{{ item.borrow_time }}</text>
          <text class="col col-return-time">{{ item.return_time || '-' }}</text>
          <text class="col col-status" :class="getStatusClass(item.status)">
            {{ item.status }}
          </text>
          <text class="col col-type">{{ item.record_type }}</text>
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
          <text class="detail-title">工艺卡详情</text>
          <text class="close-btn" @click="closeDetail">×</text>
        </view>
        
        <view class="detail-body" v-if="currentItem">
          <view class="detail-item">
            <text class="detail-label">工艺卡号：</text>
            <text class="detail-value">{{ currentItem.card_number }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">物料号：</text>
            <text class="detail-value">{{ currentItem.material_code }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">物料名称：</text>
            <text class="detail-value">{{ currentItem.material_name || '-' }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">借用人：</text>
            <text class="detail-value">{{ currentItem.borrower }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.borrower_id">
            <text class="detail-label">借用人ID：</text>
            <text class="detail-value">{{ currentItem.borrower_id }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.department">
            <text class="detail-label">部门：</text>
            <text class="detail-value">{{ currentItem.department }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">借出时间：</text>
            <text class="detail-value">{{ currentItem.borrow_time }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.expected_return_time">
            <text class="detail-label">预计归还：</text>
            <text class="detail-value">{{ currentItem.expected_return_time }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.return_time">
            <text class="detail-label">实际归还：</text>
            <text class="detail-value">{{ currentItem.return_time }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.returner">
            <text class="detail-label">归还人：</text>
            <text class="detail-value">{{ currentItem.returner }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">记录类型：</text>
            <text class="detail-value">{{ currentItem.record_type }}</text>
          </view>
          <view class="detail-item">
            <text class="detail-label">状态：</text>
            <text class="detail-value" :class="getStatusClass(currentItem.status)">
              {{ currentItem.status }}
            </text>
          </view>
          <view class="detail-item" v-if="currentItem.purpose">
            <text class="detail-label">借用目的：</text>
            <text class="detail-value">{{ currentItem.purpose }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.process_step">
            <text class="detail-label">工艺步骤：</text>
            <text class="detail-value">{{ currentItem.process_step }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.quantity">
            <text class="detail-label">数量：</text>
            <text class="detail-value">{{ currentItem.quantity }} {{ currentItem.unit }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.approval_status">
            <text class="detail-label">审批状态：</text>
            <text class="detail-value">{{ currentItem.approval_status }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.approver">
            <text class="detail-label">审批人：</text>
            <text class="detail-value">{{ currentItem.approver }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.approval_time">
            <text class="detail-label">审批时间：</text>
            <text class="detail-value">{{ currentItem.approval_time }}</text>
          </view>
          <view class="detail-item" v-if="currentItem.operator">
            <text class="detail-label">操作员：</text>
            <text class="detail-value">{{ currentItem.operator }}</text>
          </view>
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
        materialCode: '',
        borrower: '',
        cardNumber: '',
        status: '',
        recordType: ''
      },
      statuses: ['全部', '已借出', '已归还', '逾期', '丢失'],
      statusIndex: 0,
      recordTypes: ['全部', '借出', '归还'],
      recordTypeIndex: 0,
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
    if (options) {
      if (options.materialCode) this.queryForm.materialCode = options.materialCode;
      if (options.cardNumber) this.queryForm.cardNumber = options.cardNumber;
      // 若从列表页带入 range=all，则清空时间筛选，展示该卡所有借还记录
      if (options.range === 'all') {
        this.queryForm.startTime = '';
        this.queryForm.endTime = '';
      }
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
    
    // 初始化默认时间（最近30天）
    initDefaultTime() {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      this.queryForm.endTime = this.formatDateTime(now);
      this.queryForm.startTime = this.formatDateTime(thirtyDaysAgo);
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
    
    // 状态选择
    onStatusChange(e) {
      this.statusIndex = e.detail.value;
      this.queryForm.status = this.statusIndex === 0 ? '' : this.statuses[this.statusIndex];
    },
    
    // 记录类型选择
    onRecordTypeChange(e) {
      this.recordTypeIndex = e.detail.value;
      this.queryForm.recordType = this.recordTypeIndex === 0 ? '' : this.recordTypes[this.recordTypeIndex];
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
          action: 'getProcessCardRecords',
          token,
          ...this.queryForm,
          page: this.currentPage,
          pageSize: this.pageSize
        };
        console.log('[pc-records] request params:', { ...reqData, token: this.maskToken ? this.maskToken(token) : (token && token.slice(0,8)+'...') });
        const result = await uniCloud.callFunction({
          name: 'quality-management',
          data: reqData
        });
        console.log('[pc-records] raw response:', result);

        if (result && result.result && result.result.code === 0) {
          const { list = [], total = 0, totalPages = 0 } = result.result.data || {};

          if (isLoadMore) {
            this.dataList = [...this.dataList, ...list];
          } else {
            this.dataList = list;
            // 计算统计信息
            this.calculateStatistics(list);
          }

          this.hasMore = this.currentPage < totalPages;

          // 调试输出表格
          try {
            console.table(list.map(x => ({ card_number: x.card_number, borrower: x.borrower, borrow_time: x.borrow_time, return_time: x.return_time, status: x.status })));
          } catch(_) {}

        } else {
          uni.showToast({
            title: result.result.message || '查询失败',
            icon: 'none'
          });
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
    calculateStatistics(list) {
      const unreturned = list.filter(item => item.status === '已借出').length;
      const overdue = list.filter(item => item.status === '逾期').length;
      
      this.statistics = {
        total: list.length,
        unreturned: unreturned,
        overdue: overdue
      };
    },
    
    // 快捷查询 - 未归还工艺卡
    queryUnreturned() {
      this.resetForm();
      this.queryForm.status = '已借出';
      this.statusIndex = 1;
      this.queryData();
    },
    
    // 快捷查询 - 逾期工艺卡
    queryOverdue() {
      this.resetForm();
      this.queryForm.status = '逾期';
      this.statusIndex = 3;
      this.queryData();
    },
    
    // 快捷查询 - 按物料查询
    queryByMaterial(materialCode) {
      this.resetForm();
      this.queryForm.materialCode = materialCode;
      this.queryData();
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
        materialCode: '',
        borrower: '',
        cardNumber: '',
        status: '',
        recordType: ''
      };
      this.statusIndex = 0;
      this.recordTypeIndex = 0;
      this.initDefaultTime();
    },
    
    // 导出数据
    async exportData() {
      if (!this.checkAuth()) return;
      
      this.isExporting = true;
      
      try {
        const token = uni.getStorageSync('admin_token');
        const result = await uniCloud.callFunction({
          name: 'quality-management',
          data: {
            action: 'exportProcessCardRecords',
            token: token,
            ...this.queryForm
          }
        });
        
        if (result.result.code === 0) {
          const { exportData, filename } = result.result.data;
          
          uni.showModal({
            title: '导出成功',
            content: `已准备${exportData.length}条数据，文件名：${filename}`,
            showCancel: false
          });
          
        } else {
          uni.showToast({
            title: result.result.message || '导出失败',
            icon: 'none'
          });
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
        '已借出': 'status-borrowed',
        '已归还': 'status-returned',
        '逾期': 'status-overdue',
        '丢失': 'status-lost'
      };
      return statusMap[status] || '';
    }
  }
}
</script>

<style scoped>
.process-card-container {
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

.quick-query {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 20rpx 30rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.quick-title {
  font-size: 28rpx;
  color: #666666;
  margin-right: 20rpx;
}

.quick-btn {
  background: #e1f3d8;
  color: #67c23a;
  border: 1rpx solid #67c23a;
  padding: 12rpx 24rpx;
  border-radius: 6rpx;
  font-size: 26rpx;
  margin-right: 20rpx;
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

.stat-value.unreturned {
  color: #e6a23c;
}

.stat-value.overdue {
  color: #f56c6c;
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

.col-card { width: 140rpx; }
.col-material { width: 120rpx; }
.col-borrower { width: 100rpx; }
.col-borrow-time { width: 160rpx; }
.col-return-time { width: 160rpx; }
.col-status { width: 100rpx; }
.col-type { width: 80rpx; }

.status-borrowed { color: #e6a23c; }
.status-returned { color: #67c23a; }
.status-overdue { color: #f56c6c; }
.status-lost { color: #909399; }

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
