<template>
  <view class="register-container">
    <view class="register-box">
      <view class="register-header">
        <text class="register-title">管理员注册</text>
        <text class="register-subtitle">创建您的管理员账号</text>
      </view>

      <view class="register-form">
        <view class="form-group">
          <view class="input-wrapper">
            <text class="input-icon">👤</text>
            <input
              type="text"
              v-model="registerForm.username"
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
            <text class="input-icon">📧</text>
            <input
              type="email"
              v-model="registerForm.email"
              placeholder="请输入邮箱地址"
              class="form-input"
              :class="{ 'error': errors.email }"
              @blur="validateEmail"
            />
          </view>
          <text v-if="errors.email" class="error-text">{{ errors.email }}</text>
        </view>

        <view class="form-group">
          <view class="input-wrapper">
            <text class="input-icon">📱</text>
            <input
              type="tel"
              v-model="registerForm.phone"
              placeholder="请输入手机号码"
              class="form-input"
              :class="{ 'error': errors.phone }"
              @blur="validatePhone"
            />
          </view>
          <text v-if="errors.phone" class="error-text">{{ errors.phone }}</text>
        </view>

        <view class="form-group">
          <view class="input-wrapper">
            <text class="input-icon">👨‍💼</text>
            <input
              type="text"
              v-model="registerForm.realName"
              placeholder="请输入真实姓名"
              class="form-input"
              :class="{ 'error': errors.realName }"
              @blur="validateRealName"
            />
          </view>
          <text v-if="errors.realName" class="error-text">{{ errors.realName }}</text>
        </view>

        <view class="form-group">
          <view class="input-wrapper">
            <text class="input-icon">🔒</text>
            <input
              :type="showPassword ? 'text' : 'password'"
              v-model="registerForm.password"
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
          <view class="input-wrapper">
            <text class="input-icon">🔐</text>
            <input
              :type="showConfirmPassword ? 'text' : 'password'"
              v-model="registerForm.confirmPassword"
              placeholder="请确认密码"
              class="form-input"
              :class="{ 'error': errors.confirmPassword }"
              @blur="validateConfirmPassword"
            />
            <text class="password-toggle" @click="toggleConfirmPassword">
              {{ showConfirmPassword ? '👁️' : '👁️‍🗨️' }}
            </text>
          </view>
          <text v-if="errors.confirmPassword" class="error-text">{{ errors.confirmPassword }}</text>
        </view>



        <button
          @click="handleRegister"
          class="register-btn"
          :class="{ 'loading': isLoading }"
          :disabled="isLoading"
        >
          {{ isLoading ? '注册中...' : '立即注册' }}
        </button>
      </view>

      <view class="register-footer">
        <text class="login-link" @click="goToLogin">已有账号？立即登录</text>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      registerForm: {
        username: '',
        email: '',
        phone: '',
        realName: '',
        password: '',
        confirmPassword: ''
      },
      errors: {
        username: '',
        email: '',
        phone: '',
        realName: '',
        password: '',
        confirmPassword: ''
      },
      showPassword: false,
      showConfirmPassword: false,
      isLoading: false
    }
  },

  methods: {
    // 验证用户名
    validateUsername() {
      const username = this.registerForm.username.trim();
      if (!username) {
        this.errors.username = '用户名不能为空';
        return false;
      }
      if (username.length < 3 || username.length > 20) {
        this.errors.username = '用户名长度必须在3-20位之间';
        return false;
      }
      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        this.errors.username = '用户名只能包含字母、数字和下划线';
        return false;
      }
      this.errors.username = '';
      return true;
    },

    // 验证邮箱
    validateEmail() {
      const email = this.registerForm.email.trim();
      if (!email) {
        this.errors.email = '邮箱不能为空';
        return false;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        this.errors.email = '邮箱格式不正确';
        return false;
      }
      this.errors.email = '';
      return true;
    },

    // 验证手机号
    validatePhone() {
      const phone = this.registerForm.phone.trim();
      if (!phone) {
        this.errors.phone = '手机号不能为空';
        return false;
      }
      if (!/^1[3-9]\d{9}$/.test(phone)) {
        this.errors.phone = '手机号格式不正确';
        return false;
      }
      this.errors.phone = '';
      return true;
    },

    // 验证真实姓名
    validateRealName() {
      const realName = this.registerForm.realName.trim();
      if (!realName) {
        this.errors.realName = '真实姓名不能为空';
        return false;
      }
      if (realName.length > 20) {
        this.errors.realName = '真实姓名长度不能超过20位';
        return false;
      }
      this.errors.realName = '';
      return true;
    },

    // 验证密码
    validatePassword() {
      const password = this.registerForm.password;
      if (!password) {
        this.errors.password = '密码不能为空';
        return false;
      }
      if (password.length < 6) {
        this.errors.password = '密码长度不能少于6位';
        return false;
      }
      if (!/(?=.*[a-zA-Z])(?=.*\d)/.test(password)) {
        this.errors.password = '密码必须包含字母和数字';
        return false;
      }
      this.errors.password = '';
      return true;
    },

    // 验证确认密码
    validateConfirmPassword() {
      const confirmPassword = this.registerForm.confirmPassword;
      if (!confirmPassword) {
        this.errors.confirmPassword = '请确认密码';
        return false;
      }
      if (confirmPassword !== this.registerForm.password) {
        this.errors.confirmPassword = '两次输入的密码不一致';
        return false;
      }
      this.errors.confirmPassword = '';
      return true;
    },






    // 切换密码显示
    togglePassword() {
      this.showPassword = !this.showPassword;
    },

    // 切换确认密码显示
    toggleConfirmPassword() {
      this.showConfirmPassword = !this.showConfirmPassword;
    },

    // 处理注册
    async handleRegister() {

      // 表单验证
      const validations = [
        this.validateUsername(),
        this.validateEmail(),
        this.validatePhone(),
        this.validateRealName(),
        this.validatePassword(),
        this.validateConfirmPassword()
      ];

      if (!validations.every(v => v)) {
        return;
      }

      this.isLoading = true;

      try {
        // 调用云函数进行注册
        const result = await uniCloud.callFunction({
          name: 'admin-auth',
          data: {
            action: 'register',
            username: this.registerForm.username.trim(),
            email: this.registerForm.email.trim(),
            phone: this.registerForm.phone.trim(),
            realName: this.registerForm.realName.trim(),
            password: this.registerForm.password
          }
        });
        const res = (result && result.result) ? result.result : { code: -1, message: '无有效返回' };
        if (res.code === 0) {
          // 注册成功
          uni.showToast({ title: '注册成功', icon: 'success' });
          setTimeout(() => {
            uni.redirectTo({ url: '/pages/admin/login/login' });
          }, 800);
        } else {
          // 注册失败
          const msg = res.message || (typeof res === 'string' ? res : '注册失败');
          uni.showToast({ title: msg, icon: 'none' });
        }

      } catch (error) {
        console.error('注册错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      } finally {
        this.isLoading = false;
      }
    },

    // 跳转到登录页
    goToLogin() {
      uni.navigateBack();
    }
  }
}
</script>

<style scoped>
.register-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

.register-box {
  width: 100%;
  max-width: 600rpx;
  background: #ffffff;
  border-radius: 20rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 40rpx rgba(0, 0, 0, 0.1);
}

.register-header {
  text-align: center;
  margin-bottom: 60rpx;
}

.register-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 20rpx;
}

.register-subtitle {
  font-size: 28rpx;
  color: #666666;
  display: block;
}

.register-form {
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
  align-items: flex-start;
  font-size: 28rpx;
  color: #666666;
  line-height: 1.5;
}

.checkbox-text {
  margin-left: 16rpx;
  flex: 1;
}

.register-btn {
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

.register-btn:disabled,
.register-btn.loading {
  opacity: 0.7;
}

.register-footer {
  text-align: center;
  margin-top: 40rpx;
}

.login-link {
  color: #667eea;
  font-size: 28rpx;
  text-decoration: underline;
}
</style>
