<template>
  <view class="dashboard-container">
    <view class="header">
      <view class="header-left">
        <text class="welcome-text">欢迎回来，{{ userInfo.realName || userInfo.username }}</text>
        <text class="role-text">{{ getRoleText(userInfo.role) }}</text>
      </view>
      <view class="header-right">
        <button class="logout-btn" @click="handleLogout">退出登录</button>
      </view>
    </view>
    
    <view class="stats-grid">
      <view class="stat-card">
        <view class="stat-icon">👥</view>
        <view class="stat-content">
          <text class="stat-number">{{ stats.totalUsers }}</text>
          <text class="stat-label">总用户数</text>
        </view>
      </view>
      
      <view class="stat-card">
        <view class="stat-icon">📊</view>
        <view class="stat-content">
          <text class="stat-number">{{ stats.todayVisits }}</text>
          <text class="stat-label">今日访问</text>
        </view>
      </view>
      
      <view class="stat-card">
        <view class="stat-icon">💰</view>
        <view class="stat-content">
          <text class="stat-number">{{ stats.totalRevenue }}</text>
          <text class="stat-label">总收入</text>
        </view>
      </view>
      
      <view class="stat-card">
        <view class="stat-icon">📈</view>
        <view class="stat-content">
          <text class="stat-number">{{ stats.growthRate }}%</text>
          <text class="stat-label">增长率</text>
        </view>
      </view>
    </view>
    
    <view class="quick-actions">
      <text class="section-title">快捷操作</text>
      <view class="actions-grid">
        <view class="action-item" @click="navigateTo('/pages/admin/weighing/query')">
          <view class="action-icon">⚖️</view>
          <text class="action-text">称重数据查询</text>
        </view>

        <view class="action-item" @click="navigateTo('/pages/admin/process-card/query')">
          <view class="action-icon">📋</view>
          <text class="action-text">工艺卡借还</text>
        </view>

        <view class="action-item" @click="navigateTo('/pages/admin/users/users')">
          <view class="action-icon">👤</view>
          <text class="action-text">用户管理</text>
        </view>

        <view class="action-item" @click="navigateTo('/pages/admin/settings/settings')">
          <view class="action-icon">⚙️</view>
          <text class="action-text">系统设置</text>
        </view>
      </view>
    </view>
    
    <view class="recent-activity">
      <text class="section-title">最近活动</text>
      <view class="activity-list">
        <view class="activity-item" v-for="(activity, index) in recentActivities" :key="index">
          <view class="activity-icon">{{ activity.icon }}</view>
          <view class="activity-content">
            <text class="activity-text">{{ activity.text }}</text>
            <text class="activity-time">{{ activity.time }}</text>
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
      userInfo: {},
      stats: {
        totalUsers: 1234,
        todayVisits: 567,
        totalRevenue: 89012,
        growthRate: 12.5
      },
      recentActivities: [
        {
          icon: '👤',
          text: '新用户注册',
          time: '2分钟前'
        },
        {
          icon: '📝',
          text: '发布了新文章',
          time: '15分钟前'
        },
        {
          icon: '💰',
          text: '收到新订单',
          time: '1小时前'
        },
        {
          icon: '⚙️',
          text: '系统设置更新',
          time: '2小时前'
        }
      ]
    }
  },
  
  onLoad() {
    this.checkAuth();
    this.loadUserInfo();
    this.loadStats();
  },
  
  methods: {
    // 检查登录状态
    checkAuth() {
      const token = uni.getStorageSync('admin_token');
      if (!token) {
        uni.reLaunch({
          url: '/pages/admin/login/login'
        });
        return;
      }
      
      // 验证token有效性
      this.verifyToken(token);
    },
    
    // 验证Token
    async verifyToken(token) {
      try {
        const result = await uniCloud.callFunction({
          name: 'admin-auth',
          data: {
            action: 'verify',
            token: token
          }
        });
        
        if (result.result.code !== 0) {
          // Token无效，跳转到登录页
          uni.removeStorageSync('admin_token');
          uni.removeStorageSync('admin_user');
          uni.reLaunch({
            url: '/pages/admin/login/login'
          });
        }
      } catch (error) {
        console.error('Token验证失败:', error);
        uni.reLaunch({
          url: '/pages/admin/login/login'
        });
      }
    },
    
    // 加载用户信息
    loadUserInfo() {
      const userInfo = uni.getStorageSync('admin_user');
      if (userInfo) {
        this.userInfo = userInfo;
      }
    },
    
    // 加载统计数据
    async loadStats() {
      // 这里可以调用云函数获取真实的统计数据
      // 暂时使用模拟数据
    },
    
    // 获取角色文本
    getRoleText(role) {
      const roleMap = {
        'super_admin': '超级管理员',
        'admin': '管理员',
        'editor': '编辑员'
      };
      return roleMap[role] || '未知角色';
    },
    
    // 导航到指定页面
    navigateTo(url) {
      uni.navigateTo({
        url: url
      });
    },
    
    // 处理退出登录
    handleLogout() {
      uni.showModal({
        title: '确认退出',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            // 清除登录信息
            uni.removeStorageSync('admin_token');
            uni.removeStorageSync('admin_user');
            
            uni.showToast({
              title: '已退出登录',
              icon: 'success'
            });
            
            // 跳转到登录页
            setTimeout(() => {
              uni.reLaunch({
                url: '/pages/admin/login/login'
              });
            }, 1500);
          }
        }
      });
    }
  }
}
</script>

<style scoped>
.dashboard-container {
  padding: 40rpx;
  background: #f5f5f5;
  min-height: 100vh;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #ffffff;
  padding: 40rpx;
  border-radius: 16rpx;
  margin-bottom: 40rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}

.header-left {
  flex: 1;
}

.welcome-text {
  font-size: 36rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 10rpx;
}

.role-text {
  font-size: 28rpx;
  color: #666666;
}

.logout-btn {
  background: #ff4757;
  color: #ffffff;
  border: none;
  padding: 16rpx 32rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
  margin-bottom: 40rpx;
}

.stat-card {
  background: #ffffff;
  padding: 40rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}

.stat-icon {
  font-size: 48rpx;
  margin-right: 24rpx;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 32rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 8rpx;
}

.stat-label {
  font-size: 24rpx;
  color: #666666;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 24rpx;
}

.quick-actions {
  margin-bottom: 40rpx;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
}

.action-item {
  background: #ffffff;
  padding: 40rpx;
  border-radius: 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  transition: transform 0.2s;
}

.action-item:active {
  transform: scale(0.95);
}

.action-icon {
  font-size: 48rpx;
  margin-bottom: 16rpx;
}

.action-text {
  font-size: 28rpx;
  color: #333333;
}

.recent-activity {
  background: #ffffff;
  padding: 40rpx;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}

.activity-list {
  margin-top: 24rpx;
}

.activity-item {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-icon {
  font-size: 32rpx;
  margin-right: 24rpx;
}

.activity-content {
  flex: 1;
}

.activity-text {
  font-size: 28rpx;
  color: #333333;
  display: block;
  margin-bottom: 8rpx;
}

.activity-time {
  font-size: 24rpx;
  color: #999999;
}
</style>
