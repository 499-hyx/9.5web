<template>
	<view class="container">
		<!-- 头部区域 -->
		<view class="header">
			<image class="logo" src="/static/logo.png"></image>
			<view class="header-info">
				<text class="app-title">青岛天物金佰工艺卡管理系统</text>
				<text class="welcome-text" v-if="userInfo.realName">欢迎，{{ userInfo.realName }}</text>
			</view>
			<view class="header-actions">

				<button class="logout-btn" @click="logout" v-if="userInfo.username">退出</button>
				<button class="login-btn" @click="goToLogin" v-else>登录</button>
			</view>
		</view>

		<!-- 主要功能区域 -->
		<view class="main-content">
			<view class="function-grid">
				<view class="function-card" @click="createProcessCard">
					<view class="card-icon">📝</view>
					<text class="card-title">新建工艺卡</text>
					<text class="card-desc">创建新的工艺卡信息</text>
				</view>

				<view class="function-card" @click="importProcessCard">
					<view class="card-icon">📥</view>
					<text class="card-title">导入工艺卡</text>
					<text class="card-desc">批量导入工艺卡数据</text>
				</view>

				<view class="function-card" @click="viewProcessCardList">
					<view class="card-icon">📋</view>
					<text class="card-title">工艺卡列表</text>
					<text class="card-desc">查看所有工艺卡信息</text>
				</view>

			<view class="function-card" @click="weighingQuery">
				<view class="card-icon">⚖️</view>
				<text class="card-title">称重数据查询</text>
				<text class="card-desc">查询称重数据记录</text>
			</view>

			<!-- <view class="function-card" @click="borrowRecordQuery">
				<view class="card-icon">🔄</view>
				<text class="card-title">工艺卡借还查询</text>
				<text class="card-desc">查询工艺卡借还记录</text>
			</view> -->

		</view>
		</view>

		<!-- 统计信息 -->
		<view class="statistics" v-if="statistics">
			<view class="stat-item">
				<text class="stat-number">{{ statistics.totalCards }}</text>
				<text class="stat-label">工艺卡总数</text>
			</view>
			<view class="stat-item">
				<text class="stat-number">{{ statistics.todayCards }}</text>
				<text class="stat-label">今日新增</text>
			</view>
			<view class="stat-item">
				<text class="stat-number">{{ statistics.activeCards }}</text>
				<text class="stat-label">进行中</text>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	data() {
		return {
			userInfo: {},
			statistics: null,
			isAdmin: false,
			weighRecords: [],
			isLoadingWeigh: false
		}
	},

	onLoad() {
		this.loadUserInfo();
		this.loadStatistics();
	},

	onShow() {
		// 每次显示页面时刷新统计数据
		this.loadStatistics();
	},

	methods: {
		// 加载用户信息
		loadUserInfo() {
			const userInfo = uni.getStorageSync('admin_user');
			if (userInfo) {
				this.userInfo = userInfo;
				this.isAdmin = ['super_admin', 'admin'].includes(userInfo.role);
			}
		},

		// 加载统计数据
		async loadStatistics() {
			const token = uni.getStorageSync('admin_token');
			if (!token) return;

			try {
				const result = await uniCloud.callFunction({
					name: 'process-card-management',
					data: {
						action: 'getStatistics',
						token: token
					}
				});

				if (result.result.code === 0) {
					this.statistics = result.result.data;
				}
			} catch (error) {
				console.error('加载统计数据失败:', error);
			}
		},

		// 新建工艺卡
		createProcessCard() {
			const token = uni.getStorageSync('admin_token');
			if (!token) {
				this.goToLogin();
				return;
			}

			uni.navigateTo({
				url: '/pages/process-card/create'
			});
		},

		// 导入工艺卡
		importProcessCard() {
			const token = uni.getStorageSync('admin_token');
			if (!token) {
				this.goToLogin();
				return;
			}
			uni.navigateTo({ url: '/pages/process-card/import' });
		},

		// 查看工艺卡列表
		viewProcessCardList() {
			const token = uni.getStorageSync('admin_token');
			if (!token) {
				this.goToLogin();
				return;
			}

			uni.navigateTo({
				url: '/pages/process-card/list'
			});
		},

	// 称重数据查询
	weighingQuery() {
		const token = uni.getStorageSync('admin_token');
		if (!token) {
			this.goToLogin();
			return;
		}

		uni.navigateTo({
			url: '/pages/admin/weighing/query'
		});
	},

	// 工艺卡借还查询
	borrowRecordQuery() {
		const token = uni.getStorageSync('admin_token');
		if (!token) {
			this.goToLogin();
			return;
		}

		uni.navigateTo({
			url: '/pages/admin/process-card/query'
		});
	},

	// 跳转到登录页
		goToLogin() {
			uni.navigateTo({
				url: '/pages/admin/login/login'
			});
		},



		// 退出登录
		logout() {
			uni.showModal({
				title: '确认退出',
				content: '确定要退出登录吗？',
				success: (res) => {
					if (res.confirm) {
						// 清除登录信息
						uni.removeStorageSync('admin_token');
						uni.removeStorageSync('admin_user');

						// 重置数据
						this.userInfo = {};
						this.statistics = null;
						this.isAdmin = false;

						uni.showToast({
							title: '已退出登录',
							icon: 'success'
						});
					}
				}
			});
		}
	}
}
</script>

<style scoped>
.container {
	min-height: 100vh;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	padding: 0;
}

.header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	background: rgba(255, 255, 255, 0.95);
	padding: 30rpx 40rpx;
	backdrop-filter: blur(10rpx);
}

.logo {
	width: 80rpx;
	height: 80rpx;
	border-radius: 12rpx;
}

.header-info {
	flex: 1;
	margin-left: 30rpx;
}

.app-title {
	font-size: 36rpx;
	font-weight: bold;
	color: #333333;
	display: block;
	margin-bottom: 8rpx;
}

.welcome-text {
	font-size: 26rpx;
	color: #666666;
}

.header-actions {
	display: flex;
	gap: 20rpx;
}

.logout-btn, .login-btn {
	padding: 16rpx 32rpx;
	border-radius: 8rpx;
	font-size: 26rpx;
	border: none;
}


.logout-btn {
	background: #f56c6c;
	color: #ffffff;
}

.login-btn {
	background: #67c23a;
	color: #ffffff;
}

.main-content {
	padding: 40rpx;
}

.function-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 30rpx;
	margin-bottom: 40rpx;
}

.function-card {
	background: rgba(255, 255, 255, 0.95);
	border-radius: 20rpx;
	padding: 40rpx 30rpx;
	text-align: center;
	box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
	backdrop-filter: blur(10rpx);
	transition: transform 0.2s, box-shadow 0.2s;
}

.function-card:active {
	transform: scale(0.95);
	box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.15);
}

.card-icon {
	font-size: 64rpx;
	margin-bottom: 20rpx;
	display: block;
}

.card-title {
	font-size: 32rpx;
	font-weight: bold;
	color: #333333;
	display: block;
	margin-bottom: 12rpx;
}

.card-desc {
	font-size: 26rpx;
	color: #666666;
	line-height: 1.4;
}

.statistics {
	display: flex;
	background: rgba(255, 255, 255, 0.95);
	border-radius: 20rpx;
	padding: 40rpx;
	margin: 0 40rpx;
	backdrop-filter: blur(10rpx);
	box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.1);
}

.stat-item {
	flex: 1;
	text-align: center;
}

.stat-number {
	font-size: 48rpx;
	font-weight: bold;
	color: #409eff;
	display: block;
	margin-bottom: 12rpx;
}

.stat-label {
	font-size: 26rpx;
	color: #666666;
}

/* 响应式设计 */
@media screen and (max-width: 750rpx) {
	.function-grid {
		grid-template-columns: 1fr;
	}

	.header {
		flex-direction: column;
		gap: 20rpx;
		text-align: center;
	}

	.header-info {
		margin-left: 0;
	}
}
</style>
