<template>
  <view class="list-container">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">工艺卡列表</text>
      <view style="display:flex; gap: 16rpx;">
        <button class="create-btn" @click="createProcessCard">新建工艺卡</button>
        <button class="create-btn" style="background:#909399" @click="goToImport">导入工艺卡</button>
      </view>
    </view>

    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrapper">
        <input
          type="text"
          v-model="searchKeyword"
          placeholder="搜索工艺卡编号、产品名称或物料号"
          class="search-input"
          @confirm="searchData"
        />
        <button class="search-btn" @click="searchData">搜索</button>
      </view>
    </view>

    <!-- 筛选条件 -->
    <view class="filter-bar">
      <picker @change="onCustomerChange" :value="customerIndex" :range="customers">
       <!-- <view class="filter-item">
          <text class="filter-label">客户：</text>
          <text class="filter-value">{{ customers[customerIndex] }}</text>
        </view> -->
      </picker>

      <picker @change="onStatusChange" :value="statusIndex" :range="statuses">
        <!-- <view class="filter-item">
          <text class="filter-label">状态：</text>
          <text class="filter-value">{{ statuses[statusIndex] }}</text>
        </view> -->
      </picker>

      <button class="reset-filter-btn" @click="resetFilter">刷新</button>
    </view>

    <!-- 工艺卡列表 -->
    <view class="card-list">
      <scroll-view scroll-y class="scroll-view" @scrolltolower="loadMore">
        <view class="card-item" v-for="(item, index) in cardList" :key="index" @click="viewDetail(item)">
          <view class="card-header">
            <text class="card-number">{{ item.card_number }}</text>
            <text class="card-status" :class="getStatusClass(item.status)">{{ item.status }}</text>
          </view>

          <view class="card-content">
            <view class="card-row">
              <text class="card-label">客户：</text>
              <text class="card-value">{{ item.customer }}</text>
            </view>
            <view class="card-row">
              <text class="card-label">物料号：</text>
              <text class="card-value">{{ item.material_code }}</text>
            </view>
            <view class="card-row" v-if="item.product_name">
              <text class="card-label">产品：</text>
              <text class="card-value">{{ item.product_name }}</text>
            </view>
            <view class="card-row">
              <text class="card-label">创建时间：</text>
              <text class="card-value">{{ item.create_time }}</text>
            </view>
          </view>

          <view class="card-actions">
            <button class="action-btn weighing-btn" @click.stop="goToWeighingQuery(item)">
              称重数据查询
            </button>
           <!-- <button class="action-btn borrow-btn" @click.stop="goToBorrowRecords(item)">
              借还记录
            </button> -->
            <button class="action-btn edit-btn" @click.stop="editCard(item)">
              编辑
            </button>
			<button class="detail-btn delete-detail-btn" @click.stop="deleteCard(item)">删除</button>
			
          </view>
        </view>

        <view class="load-more" v-if="hasMore && !isLoading">
          <text>上拉加载更多</text>
        </view>

        <view class="loading" v-if="isLoading">
          <text>加载中...</text>
        </view>

        <view class="no-more" v-if="!hasMore && cardList.length > 0">
          <text>没有更多数据了</text>
        </view>
      </scroll-view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="!isLoading && cardList.length === 0">
      <text class="empty-text">暂无工艺卡</text>
      <text class="empty-tip">点击右上角按钮创建新的工艺卡</text>
    </view>

    <!-- 详情弹窗 -->
    <view class="detail-modal" v-if="showDetail" @click="closeDetail">
      <view class="detail-content" @click.stop>
        <view class="detail-header">
          <text class="detail-title">工艺卡详情</text>
          <text class="close-btn" @click="closeDetail">×</text>
        </view>

        <view class="detail-body" v-if="currentCard">
          <view class="detail-section">
            <text class="detail-section-title">基本信息</text>
            <view class="detail-item">
              <text class="detail-label">工艺卡编号：</text>
              <text class="detail-value">{{ currentCard.card_number }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">客户或事业部：</text>
              <text class="detail-value">{{ currentCard.customer }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">物料号：</text>
              <text class="detail-value">{{ currentCard.material_code }}</text>
            </view>
            <view class="detail-item" v-if="currentCard.product_name">
              <text class="detail-label">产品名称：</text>
              <text class="detail-value">{{ currentCard.product_name }}</text>
            </view>
            <view class="detail-item" v-if="currentCard.specification">
              <text class="detail-label">规格型号：</text>
              <text class="detail-value">{{ currentCard.specification }}</text>
            </view>
          </view>

          <view class="detail-section">
            <text class="detail-section-title">技术参数</text>
            <view class="detail-item">
              <text class="detail-label">产品密度：</text>
              <text class="detail-value">{{ currentCard.product_density }} g/cm³</text>
            </view>
            <view class="detail-item" v-if="currentCard.moisture_content">
              <text class="detail-label">含水率：</text>
              <text class="detail-value">{{ currentCard.moisture_content }}%</text>
            </view>
            <view class="detail-item" v-if="currentCard.inspection_cavity">
              <text class="detail-label">检验型腔：</text>
              <text class="detail-value">{{ currentCard.inspection_cavity }}</text>
            </view>
          </view>

          <view class="detail-section">
            <text class="detail-section-title">重量参数</text>
            <view class="detail-item" v-if="currentCard.standard_weight">
              <text class="detail-label">产品标重：</text>
              <text class="detail-value">{{ currentCard.standard_weight }} g</text>
            </view>
            <view class="detail-item" v-if="currentCard.weight_lower_limit">
              <text class="detail-label">产品下限：</text>
              <text class="detail-value">{{ currentCard.weight_lower_limit }} g</text>
            </view>
            <view class="detail-item" v-if="currentCard.mold_gap">
              <text class="detail-label">对应模缝：</text>
              <text class="detail-value">{{ currentCard.mold_gap }} </text>
            </view>
            <view class="detail-item" v-if="currentCard.wet_weight_lower_limit">
              <text class="detail-label">湿重范围：</text>
              <text class="detail-value">{{ formatWeightRange(currentCard.wet_weight_lower_limit) }} g</text>
            </view>
          </view>

          <view class="detail-section" v-if="currentCard.weighing_time || currentCard.actual_weight">
            <text class="detail-section-title">称重信息</text>
            <view class="detail-item" v-if="currentCard.weighing_time">
              <text class="detail-label">称重时间：</text>
              <text class="detail-value">{{ currentCard.weighing_time }}</text>
            </view>
            <view class="detail-item" v-if="currentCard.actual_weight">
              <text class="detail-label">实测重量：</text>
              <text class="detail-value">{{ currentCard.actual_weight }} g</text>
            </view>
            <view class="detail-item" v-if="currentCard.operator">
              <text class="detail-label">操作员：</text>
              <text class="detail-value">{{ currentCard.operator }}</text>
            </view>
          </view>

          <view class="detail-section">
            <text class="detail-section-title">其他信息</text>
            <!-- <view class="detail-item">
              <text class="detail-label">状态：</text>
              <text class="detail-value" :class="getStatusClass(currentCard.status)">{{ currentCard.status }}</text>
            </view> -->
           <!-- <view class="detail-item">
              <text class="detail-label">质量状态：</text>
              <text class="detail-value">{{ currentCard.quality_status }}</text>
            </view> -->
            <!-- <view class="detail-item" v-if="currentCard.batch_number">
              <text class="detail-label">批次号：</text>
              <text class="detail-value">{{ currentCard.batch_number }}</text>
            </view> -->
            <view class="detail-item" v-if="currentCard.production_date">
              <text class="detail-label">生产日期：</text>
              <text class="detail-value">{{ currentCard.production_date }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">创建人：</text>
              <text class="detail-value">{{ currentCard.creator }}</text>
            </view>
            <view class="detail-item">
              <text class="detail-label">创建时间：</text>
              <text class="detail-value">{{ currentCard.create_time }}</text>
            </view>
            <view class="detail-item" v-if="currentCard.remarks">
              <text class="detail-label">备注：</text>
              <text class="detail-value">{{ currentCard.remarks }}</text>
            </view>
          </view>
        </view>
        
        <!-- 操作按钮 -->
        <view class="detail-actions">
          <button class="detail-btn edit-detail-btn" @click.stop="editCard(currentCard)">编辑</button>
          <!-- <button class="detail-btn delete-detail-btn" @click.stop="deleteCard(currentCard)">删除</button> -->
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      searchKeyword: '',
      cardList: [],
      customers: ['全部客户'],
      customerIndex: 0,
      statuses: ['全部状态', '待生产', '生产中', '已完成', '已暂停', '已取消'],
      statusIndex: 0,
      currentPage: 1,
      pageSize: 10,
      hasMore: true,
      isLoading: false,
      showDetail: false,
      currentCard: null
    }
  },

  onLoad() {
    this.checkAuth();
    this.loadData();
    this.loadCustomers();
  },

  onShow() {
    // 从创建页面返回时刷新列表
    this.refreshData();
  },

  methods: {
    // 检查权限
    checkAuth() {
      const token = uni.getStorageSync('admin_token');
      if (!token) {
        uni.showModal({
          title: '提示',
          content: '请先登录',
          showCancel: false,
          success: () => {
            uni.reLaunch({
              url: '/pages/admin/login/login'
            });
          }
        });
        return false;
      }
      return true;
    },

    // 加载数据
    async loadData(isLoadMore = false) {
      if (!this.checkAuth()) return;

      if (!isLoadMore) {
        this.currentPage = 1;
        this.cardList = [];
        this.hasMore = true;
      }

      this.isLoading = true;

      try {
        const token = uni.getStorageSync('admin_token');
        const result = await uniCloud.callFunction({
          name: 'process-card-management',
          data: {
            action: 'getProcessCardList',
            token: token,
            keyword: this.searchKeyword,
            customer: this.customerIndex === 0 ? '' : this.customers[this.customerIndex],
            status: this.statusIndex === 0 ? '' : this.statuses[this.statusIndex],
            page: this.currentPage,
            pageSize: this.pageSize
          }
        });

        if (result.result.code === 0) {
          const { list, totalPages } = result.result.data;

          if (isLoadMore) {
            this.cardList = [...this.cardList, ...list];
          } else {
            this.cardList = list;
          }

          this.hasMore = this.currentPage < totalPages;

        } else {
          uni.showToast({
            title: result.result.message || '加载失败',
            icon: 'none'
          });
        }

      } catch (error) {
        console.error('加载数据错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },

    // 加载客户列表
    async loadCustomers() {
      // 这里可以从数据库获取客户列表，暂时使用固定数据
      this.customers = ['全部客户', '客户A', '客户B', '事业部C'];
    },

    // 搜索数据
    searchData() {
      this.loadData();
    },

    // 刷新数据
    refreshData() {
      this.loadData();
    },

    // 加载更多
    loadMore() {
      if (this.hasMore && !this.isLoading) {
        this.currentPage++;
        this.loadData(true);
      }
    },

    // 客户筛选
    onCustomerChange(e) {
      this.customerIndex = e.detail.value;
      this.loadData();
    },

    // 状态筛选
    onStatusChange(e) {
      this.statusIndex = e.detail.value;
      this.loadData();
    },

    // 重置筛选
    resetFilter() {
      this.searchKeyword = '';
      this.customerIndex = 0;
      this.statusIndex = 0;
      this.loadData();
    },

    // 创建工艺卡
    createProcessCard() {
      uni.navigateTo({
        url: '/pages/process-card/create'
      });
    },

    // 导入工艺卡
    goToImport() {
      uni.navigateTo({ url: '/pages/process-card/import' });
    },


    // 查看详情
    viewDetail(card) {
      this.currentCard = card;
      this.showDetail = true;
    },

    // 关闭详情
    closeDetail() {
      this.showDetail = false;
      this.currentCard = null;
    },

    // 编辑工艺卡
    editCard(card) {
      uni.navigateTo({
        url: `/pages/process-card/edit?id=${card._id}`
      });
    },

    // 跳转到称重数据查询
    goToWeighingQuery(card) {
      uni.navigateTo({
        url: `/pages/admin/weighing/query?card_number=${card.card_number}&cardNumber=${card.card_number}`
      });
    },

    // 跳转到借还记录查询（默认查看该卡全部历史）
    goToBorrowRecords(card) {
      const url = `/pages/admin/process-card/query?cardNumber=${encodeURIComponent(card.card_number || '')}&range=all`;
      uni.navigateTo({ url });
    },

    // 获取状态样式类
    getStatusClass(status) {
      const statusMap = {
        '待生产': 'status-pending',
        '生产中': 'status-active',
        '已完成': 'status-completed',
        '已暂停': 'status-paused',
        '已取消': 'status-cancelled'
      };
      return statusMap[status] || '';
    },
    
    // 格式化重量范围显示
    formatWeightRange(lowerLimit, upperLimit) {
      // 如果有下限，显示为"下限+"
      if (lowerLimit) {
        return `${lowerLimit}+`;
      }
      // 如果都没有，返回空字符串
      else {
        return '';
      }
    },
    
    // 删除工艺卡
    deleteCard(card) {
      uni.showModal({
        title: '确认删除',
        content: `确定要删除工艺卡"${card.card_number}"吗？此操作不可恢复。`,
        success: (res) => {
          if (res.confirm) {
            this.doDeleteCard(card._id);
          }
        }
      });
    },
    
    // 执行删除操作
    async doDeleteCard(cardId) {
      try {
        uni.showLoading({
          title: '删除中...'
        });
        
        // 获取存储的token
        const token = uni.getStorageSync('admin_token');
        const res = await uniCloud.callFunction({
          name: 'process-card-management',
          data: {
            action: 'deleteProcessCard',
            token: token,
            cardId: cardId
          }
        });
        
        uni.hideLoading();
        
        if (res.result.code === 0) {
          uni.showToast({
            title: '删除成功',
            icon: 'success'
          });
          
          // 关闭详情弹窗
          this.showDetail = false;
          this.currentCard = null;
          
          // 重新加载数据
          this.loadData();
        } else {
          uni.showToast({
            title: res.result.message || '删除失败',
            icon: 'none'
          });
        }
      } catch (e) {
        uni.hideLoading();
        uni.showToast({
          title: '删除失败',
          icon: 'none'
        });
        console.error('删除工艺卡失败:', e);
      }
    }
  }
}
</script>

<style scoped>
.list-container {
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

.create-btn {
  background: #67c23a;
  color: #ffffff;
  border: none;
  padding: 16rpx 32rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.search-bar {
  background: #ffffff;
  padding: 30rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.search-input-wrapper {
  display: flex;
  gap: 20rpx;
}

.search-input {
  flex: 1;
  padding: 20rpx;
  border: 1rpx solid #dcdfe6;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.search-btn {
  background: #409eff;
  color: #ffffff;
  border: none;
  padding: 20rpx 40rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.filter-bar {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 20rpx 30rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.filter-item {
  display: flex;
  align-items: center;
  margin-right: 30rpx;
  padding: 12rpx 20rpx;
  border: 1rpx solid #e4e7ed;
  border-radius: 6rpx;
}

.filter-label {
  font-size: 26rpx;
  color: #666666;
  margin-right: 8rpx;
}

.filter-value {
  font-size: 26rpx;
  color: #333333;
}

.reset-filter-btn {
  background: #f56c6c;
  color: #ffffff;
  border: none;
  padding: 12rpx 24rpx;
  border-radius: 6rpx;
  font-size: 26rpx;
  margin-left: auto;
}

.card-list {
  flex: 1;
}

.scroll-view {
  height: calc(100vh - 400rpx);
}

.card-item {
  background: #ffffff;
  border-radius: 12rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.card-item:active {
  transform: scale(0.98);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}

.card-number {
  font-size: 32rpx;
  font-weight: bold;
  color: #333333;
}

.card-status {
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  color: #ffffff;
}

.status-pending { background: #e6a23c; }
.status-active { background: #409eff; }
.status-completed { background: #67c23a; }
.status-paused { background: #909399; }
.status-cancelled { background: #f56c6c; }

.card-content {
  margin-bottom: 20rpx;
}

.card-row {
  display: flex;
  margin-bottom: 12rpx;
}

.card-row:last-child {
  margin-bottom: 0;
}

.card-label {
  font-size: 26rpx;
  color: #666666;
  width: 120rpx;
  flex-shrink: 0;
}

.card-value {
  font-size: 26rpx;
  color: #333333;
  flex: 1;
}

.card-actions {
  display: flex;
  gap: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #f0f0f0;
}

.action-btn {
  flex: 1;
  padding: 16rpx;
  border-radius: 6rpx;
  font-size: 26rpx;
  border: none;
  text-align: center;
}

.weighing-btn {
  background: #e1f3d8;
  color: #67c23a;
}

.borrow-btn {
  background: #fff5e6;
  color: #e6a23c;
}

.edit-btn {
  background: #ecf5ff;
  color: #409eff;
}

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

.detail-section {
  margin-bottom: 30rpx;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.detail-section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 20rpx;
  padding-bottom: 10rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.detail-item {
  display: flex;
  margin-bottom: 16rpx;
  align-items: flex-start;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-label {
  font-size: 26rpx;
  color: #666666;
  width: 140rpx;
  flex-shrink: 0;
}

.detail-value {
  font-size: 26rpx;
  color: #333333;
  flex: 1;
  word-break: break-all;
}

.detail-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1px solid #f0f0f0;
}

/* .detail-btn {
  flex: 1;
  margin: 0 10rpx;
  height: 80rpx;
  line-height: 80rpx;
  border-radius: 10rpx;
  font-size: 28rpx;
  text-align: center;
} */
.detail-btn {
  flex: 1;
  padding: 16rpx;
  /* margin: 0 10rpx; */
  /* height: 80rpx; */
  /* line-height: 80rpx; */
  border-radius: 6rpx;
  font-size: 26rpx;
  text-align: center;
}


.edit-detail-btn {
  background-color: #007aff;
  color: #fff;
}

/* .delete-detail-btn {
  background-color: #ff3b30;
  color: #fff;
} */
.delete-detail-btn {
  background: #ecf5ff;
  color: #ff3b30;
}
</style>
