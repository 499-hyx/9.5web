<template>
  <view class="test-container">
    <text class="title">云函数测试页面</text>
    
    <view class="test-section">
      <text class="section-title">注册测试</text>
      <button @click="testRegister" class="test-btn">测试注册</button>
      <text class="result">{{ registerResult }}</text>
    </view>
    
    <view class="test-section">
      <text class="section-title">登录测试</text>
      <button @click="testLogin" class="test-btn">测试登录</button>
      <text class="result">{{ loginResult }}</text>
    </view>
    
    <view class="test-section">
      <text class="section-title">云函数列表测试</text>
      <button @click="testCloudFunctions" class="test-btn">获取云函数列表</button>
      <text class="result">{{ cloudFunctionResult }}</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      registerResult: '',
      loginResult: '',
      cloudFunctionResult: ''
    }
  },
  
  methods: {
    async testRegister() {
      this.registerResult = '测试中...';
      
      try {
        const result = await uniCloud.callFunction({
          name: 'admin-auth',
          data: {
            action: 'register',
            username: 'testuser',
            password: '123456',
            email: 'test@example.com',
            phone: '13800138000',
            realName: '测试用户'
          }
        });
        
        this.registerResult = JSON.stringify(result, null, 2);
        
      } catch (error) {
        console.error('注册测试错误:', error);
        this.registerResult = `错误: ${error.message}`;
      }
    },
    
    async testLogin() {
      this.loginResult = '测试中...';
      
      try {
        const result = await uniCloud.callFunction({
          name: 'admin-auth',
          data: {
            action: 'login',
            username: 'testuser',
            password: '123456'
          }
        });
        
        this.loginResult = JSON.stringify(result, null, 2);
        
      } catch (error) {
        console.error('登录测试错误:', error);
        this.loginResult = `错误: ${error.message}`;
      }
    },
    
    async testCloudFunctions() {
      this.cloudFunctionResult = '测试中...';
      
      try {
        // 尝试获取云函数列表
        const functions = uniCloud.importObject ? '支持云对象' : '不支持云对象';
        this.cloudFunctionResult = `uniCloud状态: ${functions}`;
        
        // 测试简单的云函数调用
        const result = await uniCloud.callFunction({
          name: 'admin-auth',
          data: {
            action: 'test'
          }
        });
        
        this.cloudFunctionResult += `\n测试结果: ${JSON.stringify(result, null, 2)}`;
        
      } catch (error) {
        console.error('云函数测试错误:', error);
        this.cloudFunctionResult = `错误: ${error.message}`;
      }
    }
  }
}
</script>

<style scoped>
.test-container {
  padding: 40rpx;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  text-align: center;
  margin-bottom: 40rpx;
}

.test-section {
  margin-bottom: 40rpx;
  padding: 30rpx;
  border: 1rpx solid #e0e0e0;
  border-radius: 8rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  margin-bottom: 20rpx;
  display: block;
}

.test-btn {
  background: #007aff;
  color: white;
  padding: 20rpx 40rpx;
  border-radius: 8rpx;
  margin-bottom: 20rpx;
}

.result {
  font-size: 24rpx;
  color: #333;
  white-space: pre-wrap;
  word-break: break-all;
  background: #f5f5f5;
  padding: 20rpx;
  border-radius: 4rpx;
}
</style>
