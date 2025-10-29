<template>
  <view class="login-container">
    <view class="login-box">
      <view class="login-header">
        <text class="login-title">管理员登录</text>
        <text class="login-subtitle">请输入您的管理员账号信息</text>
		<text class="login-subtitle">账号：prod</text>
		<text class="login-subtitle">密码：123456pp</text>
      </view>
      
      <view class="login-form">
        <view class="form-group">
          <view class="input-wrapper">
            <text class="input-icon">👤</text>
            <input
              type="text"
              v-model="loginForm.username"
              placeholder="请输入用户名"
              class="form-input"
              :class="{ 'error': errors.username }"
              @blur="validateUsername"
            />
          </view>
          <text v-if="errors.username" class="error-text">{{ errors.username }}</text>
        </view>

        <view class="form-group">
          <view class="input-wrapper">
            <text class="input-icon">🔒</text>
            <input
              :type="showPassword ? 'text' : 'password'"
              v-model="loginForm.password"
              placeholder="请输入密码"
              class="form-input"
              :class="{ 'error': errors.password }"
              @blur="validatePassword"
            />
            <text class="password-toggle" @click="togglePassword">
              {{ showPassword ? '👁️' : '👁️‍🗨️' }}
            </text>
          </view>
          <text v-if="errors.password" class="error-text">{{ errors.password }}</text>
        </view>

        <view class="form-group">
          <label class="checkbox-wrapper">
            <checkbox v-model="loginForm.remember" />
            <text class="checkbox-text">记住我</text>
          </label>
        </view>

        <button
          @click="handleLogin"
          class="login-btn"
          :class="{ 'loading': isLoading }"
          :disabled="isLoading"
        >
          {{ isLoading ? '登录中...' : '登录' }}
        </button>
      </view>
      
      <view class="login-footer">
        <text class="register-link" @click="goToRegister">还没有账号？立即注册</text>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      loginForm: {
        username: '',
        password: '',
        remember: false
      },
      errors: {
        username: '',
        password: ''
      },
      showPassword: false,
      isLoading: false
    }
  },
  
  onLoad() {
    // 检查是否已经登录
    this.checkLoginStatus();
    // 加载记住的用户名
    this.loadRememberedUsername();
  },
  
  methods: {
    // 验证用户名
    validateUsername() {
      const username = this.loginForm.username.trim();
      if (!username) {
        this.errors.username = '用户名不能为空';
        return false;
      }
      if (username.length < 3) {
        this.errors.username = '用户名长度不能少于3位';
        return false;
      }
      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        this.errors.username = '用户名只能包含字母、数字和下划线';
        return false;
      }
      this.errors.username = '';
      return true;
    },
    
    // 验证密码
    validatePassword() {
      const password = this.loginForm.password;
      if (!password) {
        this.errors.password = '密码不能为空';
        return false;
      }
      if (password.length < 6) {
        this.errors.password = '密码长度不能少于6位';
        return false;
      }
      this.errors.password = '';
      return true;
    },
    
    // 切换密码显示
    togglePassword() {
      this.showPassword = !this.showPassword;
    },
    
    // 处理登录
    async handleLogin() {
      
      // 表单验证
      const isUsernameValid = this.validateUsername();
      const isPasswordValid = this.validatePassword();
      
      if (!isUsernameValid || !isPasswordValid) {
        return;
      }
      
      this.isLoading = true;
      
      try {
        // 调用云函数进行登录
        const result = await uniCloud.callFunction({
          name: 'admin-auth',
          data: {
            action: 'login',
            username: this.loginForm.username.trim(),
            password: this.loginForm.password
          }
        });
        
        if (result.result.code === 0) {
          // 登录成功
          const { token, userInfo } = result.result.data;
          
          // 保存登录信息
          uni.setStorageSync('admin_token', token);
          uni.setStorageSync('admin_user', userInfo);
          
          // 记住用户名
          if (this.loginForm.remember) {
            uni.setStorageSync('remembered_username', this.loginForm.username);
          } else {
            uni.removeStorageSync('remembered_username');
          }
          
          uni.showToast({
            title: '登录成功',
            icon: 'success'
          });
          
          // 跳转到首页
          setTimeout(() => {
            uni.reLaunch({
              url: '/pages/index/index'
            });
          }, 1500);
          
        } else {
          // 登录失败
          uni.showToast({
            title: result.result.message || '登录失败',
            icon: 'none'
          });
        }
        
      } catch (error) {
        console.error('登录错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },
    
    // 检查登录状态
    checkLoginStatus() {
      const token = uni.getStorageSync('admin_token');
      if (token) {
        // 已登录，跳转到首页
        uni.reLaunch({
          url: '/pages/index/index'
        });
      }
    },
    
    // 加载记住的用户名
    loadRememberedUsername() {
      const rememberedUsername = uni.getStorageSync('remembered_username');
      if (rememberedUsername) {
        this.loginForm.username = rememberedUsername;
        this.loginForm.remember = true;
      }
    },
    
    // 跳转到注册页
    goToRegister() {
      uni.navigateTo({
        url: '/pages/admin/register/register'
      });
    }
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

.login-box {
  width: 100%;
  max-width: 600rpx;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 40rpx rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 60rpx;
}

.login-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 20rpx;
}

.login-subtitle {
  font-size: 28rpx;
  color: #666666;
  display: block;
}

.login-form {
  width: 100%;
}

.form-group {
  margin-bottom: 40rpx;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  background: #f8f9fa;
  border-radius: 12rpx;
  border: 2rpx solid #e9ecef;
  transition: border-color 0.3s;
}

.input-wrapper:focus-within {
  border-color: #667eea;
}

.input-wrapper.error {
  border-color: #dc3545;
}

.input-icon {
  padding: 0 20rpx;
  font-size: 32rpx;
  color: #666666;
}

.form-input {
  flex: 1;
  padding: 24rpx 20rpx;
  font-size: 32rpx;
  background: transparent;
  border: none;
  outline: none;
}

.password-toggle {
  padding: 0 20rpx;
  font-size: 32rpx;
  color: #666666;
  cursor: pointer;
}

.error-text {
  color: #dc3545;
  font-size: 24rpx;
  margin-top: 10rpx;
  display: block;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  font-size: 28rpx;
  color: #666666;
}

.checkbox-text {
  margin-left: 16rpx;
}

.login-btn {
  width: 100%;
  padding: 28rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  border: none;
  border-radius: 12rpx;
  font-size: 32rpx;
  font-weight: bold;
  margin-top: 20rpx;
  transition: opacity 0.3s;
}

.login-btn:disabled,
.login-btn.loading {
  opacity: 0.7;
}

.login-footer {
  text-align: center;
  margin-top: 40rpx;
}

.register-link {
  color: #667eea;
  font-size: 28rpx;
  text-decoration: underline;
}
</style>
