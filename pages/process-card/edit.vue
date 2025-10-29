<template>
  <view class="edit-container">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">编辑工艺卡</text>
    </view>
    
    <!-- 加载状态 -->
    <view class="loading-container" v-if="isLoading">
      <text class="loading-text">加载中...</text>
    </view>
    
    <!-- 表单区域 -->
    <view class="form-container" v-else-if="!isLoading">
      <view class="process-card-form">
        <!-- 基本信息 -->
        <view class="form-section">
          <text class="section-title">基本信息</text>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label required">工艺卡编号：</text>
              <input 
                type="text" 
                v-model="formData.cardNumber" 
                placeholder="请输入工艺卡编号"
                class="input"
                :class="{ 'error': errors.cardNumber }"
                @blur="validateCardNumber"
              />
              <text v-if="errors.cardNumber" class="error-text">{{ errors.cardNumber }}</text>
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label required">客户或事业部：</text>
              <input 
                type="text" 
                v-model="formData.customer" 
                placeholder="请输入客户或事业部名称"
                class="input"
                :class="{ 'error': errors.customer }"
                @blur="validateCustomer"
              />
              <text v-if="errors.customer" class="error-text">{{ errors.customer }}</text>
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label required">物料号：</text>
              <input 
                type="text" 
                v-model="formData.materialCode" 
                placeholder="请输入物料号"
                class="input"
                :class="{ 'error': errors.materialCode }"
                @blur="validateMaterialCode"
              />
              <text v-if="errors.materialCode" class="error-text">{{ errors.materialCode }}</text>
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">产品名称：</text>
              <input 
                type="text" 
                v-model="formData.productName" 
                placeholder="请输入产品名称"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">规格型号：</text>
              <input 
                type="text" 
                v-model="formData.specification" 
                placeholder="请输入规格型号"
                class="input"
              />
            </view>
          </view>
        </view>
        
        <!-- 技术参数 -->
        <view class="form-section">
          <text class="section-title">技术参数</text>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label required">产品密度（g/cm³）：</text>
              <input 
                type="number" 
                v-model="formData.productDensity" 
                placeholder="请输入产品密度"
                class="input"
                :class="{ 'error': errors.productDensity }"
                @blur="validateProductDensity"
              />
              <text v-if="errors.productDensity" class="error-text">{{ errors.productDensity }}</text>
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">含水率（%）：</text>
              <input 
                type="number" 
                v-model="formData.moistureContent" 
                placeholder="请输入含水率"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">检验型腔：</text>
              <input 
                type="text" 
                v-model="formData.inspectionCavity" 
                placeholder="请输入检验型腔"
                class="input"
              />
            </view>
          </view>
        </view>
        
        <!-- 重量参数 -->
        <view class="form-section">
          <text class="section-title">重量参数（单位：g）</text>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">产品标重：</text>
              <input 
                type="number" 
                v-model="formData.standardWeight" 
                placeholder="请输入产品标重"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">产品下限：</text>
              <input 
                type="number" 
                v-model="formData.weightLowerLimit" 
                placeholder="请输入产品下限"
                class="input"
              />
            </view>
          </view>
          

          <view class="form-row">
            <view class="form-item">
              <text class="label">对应模缝：</text>
              <input 
                type="number" 
                v-model="formData.moldGap" 
                placeholder="请输入对应模缝"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">湿重范围：</text>
              <input 
                type="text" 
                v-model="wetWeightRange" 
                placeholder="请输入湿重范围"
                class="input"
                @blur="parseWeightRange"
              />
              <text v-if="errors.wetWeightRange" class="error-text">{{ errors.wetWeightRange }}</text>
            </view>
          </view>
        </view>
        
        <!-- 称重信息 -->
        <view class="form-section">
          <text class="section-title">称重信息</text>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">称重时间：</text>
              <input 
                type="text" 
                v-model="formData.weighingTime" 
                placeholder="格式：YYYY-MM-DD HH:mm:ss"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">实测重量（g）：</text>
              <input 
                type="number" 
                v-model="formData.actualWeight" 
                placeholder="请输入实测重量"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">操作员：</text>
              <input 
                type="text" 
                v-model="formData.operator" 
                placeholder="请输入操作员姓名"
                class="input"
              />
            </view>
          </view>
        </view>
        
        <!-- 其他信息 -->
        <view class="form-section">
          <text class="section-title">其他信息</text>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">状态：</text>
              <picker @change="onStatusChange" :value="statusIndex" :range="statuses">
                <view class="picker">{{ statuses[statusIndex] }}</view>
              </picker>
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">批次号：</text>
              <input 
                type="text" 
                v-model="formData.batchNumber" 
                placeholder="请输入批次号"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">生产日期：</text>
              <input 
                type="text" 
                v-model="formData.productionDate" 
                placeholder="格式：YYYY-MM-DD"
                class="input"
              />
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item">
              <text class="label">质量状态：</text>
              <picker @change="onQualityStatusChange" :value="qualityStatusIndex" :range="qualityStatuses">
                <view class="picker">{{ qualityStatuses[qualityStatusIndex] }}</view>
              </picker>
            </view>
          </view>
          
          <view class="form-row">
            <view class="form-item full-width">
              <text class="label">备注：</text>
              <textarea 
                v-model="formData.remarks" 
                placeholder="请输入备注信息"
                class="textarea"
                maxlength="500"
              ></textarea>
            </view>
          </view>
        </view>
        
        <!-- 提交按钮 -->
        <view class="form-actions">
          <button class="cancel-btn" @click="goBack">取消</button>
          <button
            class="submit-btn"
            :class="{ 'loading': isSubmitting }"
            :disabled="isSubmitting"
            @click="handleSubmit"
          >
            {{ isSubmitting ? '保存中...' : '保存修改' }}
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      cardId: '',
      isLoading: true,
      formData: {
        cardNumber: '',
        customer: '',
        materialCode: '',
        productName: '',
        specification: '',
        productDensity: '',
        moistureContent: '',
        inspectionCavity: '',
        standardWeight: '',
        weightLowerLimit: '',
        moldGap: '',
        wetWeightLowerLimit: '',
        weighingTime: '',
        actualWeight: '',
        operator: '',
        batchNumber: '',
        productionDate: '',
        status: '待生产',
        qualityStatus: '待检',
        remarks: ''
      },
      // 添加湿重范围显示字段
      wetWeightRange: '',
      errors: {
        cardNumber: '',
        customer: '',
        materialCode: '',
        productDensity: '',
        wetWeightRange: ''
      },
      statuses: ['待生产', '生产中', '已完成', '已暂停', '已取消'],
      statusIndex: 0,
      qualityStatuses: ['待检', '合格', '不合格', '免检'],
      qualityStatusIndex: 0,
      isSubmitting: false
    }
  },
  
  onLoad(options) {
    if (options.id) {
      this.cardId = options.id;
      this.checkAuth();
      this.loadCardData();
    } else {
      uni.showToast({
        title: '参数错误',
        icon: 'none'
      });
      setTimeout(() => {
        uni.navigateBack();
      }, 1500);
    }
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
    
    // 解析湿重范围
    parseWeightRange() {
      const range = this.wetWeightRange.trim();
      if (!range) {
        this.errors.wetWeightRange = '';
        this.formData.wetWeightLowerLimit = '';
        return true;
      }
      
      // 取消格式限制，直接保存原始输入
      // 不再解析为上下限，而是将整个范围字符串保存到wetWeightLowerLimit字段
      this.formData.wetWeightLowerLimit = range;
      this.errors.wetWeightRange = '';
      return true;
    },
    
    // 格式化湿重范围显示
    formatWeightRange(lowerLimit) {
      // 如果有下限值，直接返回（因为现在整个范围字符串保存在下限字段中）
      if (lowerLimit) {
        return lowerLimit;
      }
      return '';
    },
    
    // 加载工艺卡数据
    async loadCardData() {
      this.isLoading = true;
      
      try {
        const token = uni.getStorageSync('admin_token');
        const result = await uniCloud.callFunction({
          name: 'process-card-management',
          data: {
            action: 'getProcessCardDetail',
            token: token,
            cardId: this.cardId
          }
        });
        
        if (result.result.code === 0) {
          const data = result.result.data;
          
          // 映射数据到表单
          this.formData = {
            cardNumber: String(data.card_number || ''), // 确保转换为字符串
            customer: String(data.customer || ''), // 确保转换为字符串
            materialCode: String(data.material_code || ''), // 确保转换为字符串
            productName: String(data.product_name || ''), // 确保转换为字符串
            specification: String(data.specification || ''), // 确保转换为字符串
            productDensity: String(data.product_density || ''), // 确保转换为字符串
            moistureContent: String(data.moisture_content || ''), // 确保转换为字符串
            inspectionCavity: String(data.inspection_cavity || ''), // 确保转换为字符串
            standardWeight: String(data.standard_weight || ''), // 确保转换为字符串
            weightLowerLimit: String(data.weight_lower_limit || ''), // 确保转换为字符串
            moldGap: String(data.mold_gap || ''), // 确保转换为字符串
            wetWeightLowerLimit: String(data.wet_weight_lower_limit || ''), // 确保转换为字符串
            weighingTime: String(data.weighing_time || ''), // 确保转换为字符串
            actualWeight: String(data.actual_weight || ''), // 确保转换为字符串
            operator: String(data.operator || ''), // 确保转换为字符串
            batchNumber: String(data.batch_number || ''), // 确保转换为字符串
            productionDate: String(data.production_date || ''), // 确保转换为字符串
            status: String(data.status || '待生产'), // 确保转换为字符串
            qualityStatus: String(data.quality_status || '待检'), // 确保转换为字符串
            remarks: String(data.remarks || '') // 确保转换为字符串
          };
          
          // 设置状态选择器索引
          const statusIdx = this.statuses.indexOf(this.formData.status);
          this.statusIndex = statusIdx >= 0 ? statusIdx : 0;
          
          const qualityIdx = this.qualityStatuses.indexOf(this.formData.qualityStatus);
          this.qualityStatusIndex = qualityIdx >= 0 ? qualityIdx : 0;
          
          // 格式化湿重范围显示
          this.wetWeightRange = this.formatWeightRange(
            this.formData.wetWeightLowerLimit
          );
          
        } else {
          uni.showToast({
            title: result.result.message || '加载失败',
            icon: 'none'
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        }
      } catch (error) {
        console.error('加载工艺卡数据错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
        setTimeout(() => {
          uni.navigateBack();
        }, 1500);
      } finally {
        this.isLoading = false;
      }
    },
    
    // 验证工艺卡编号
    validateCardNumber() {
      // 确保cardNumber是字符串类型
      const cardNumber = String(this.formData.cardNumber || '').trim();
      if (!cardNumber) {
        this.errors.cardNumber = '工艺卡编号不能为空';
        return false;
      }
      if (cardNumber.length > 50) {
        this.errors.cardNumber = '工艺卡编号长度不能超过50位';
        return false;
      }
      this.errors.cardNumber = '';
      return true;
    },
    
    // 验证客户
    validateCustomer() {
      // 确保customer是字符串类型
      const customer = String(this.formData.customer || '').trim();
      if (!customer) {
        this.errors.customer = '客户不能为空';
        return false;
      }
      if (customer.length > 50) {
        this.errors.customer = '客户名称长度不能超过50位';
        return false;
      }
      this.errors.customer = '';
      return true;
    },
    
    // 验证物料号
    validateMaterialCode() {
      // 确保materialCode是字符串类型
      const materialCode = String(this.formData.materialCode || '').trim();
      if (!materialCode) {
        this.errors.materialCode = '物料号不能为空';
        return false;
      }
      if (materialCode.length > 50) {
        this.errors.materialCode = '物料号长度不能超过50位';
        return false;
      }
      this.errors.materialCode = '';
      return true;
    },
    
    // 验证产品密度
    validateProductDensity() {
      const density = parseFloat(this.formData.productDensity);
      if (isNaN(density) || density <= 0) {
        this.errors.productDensity = '请输入有效的产品密度';
        return false;
      }
      this.errors.productDensity = '';
      return true;
    },
    
    // 状态选择
    onStatusChange(e) {
      this.statusIndex = e.detail.value;
      this.formData.status = this.statuses[this.statusIndex];
    },
    
    // 质量状态选择
    onQualityStatusChange(e) {
      this.qualityStatusIndex = e.detail.value;
      this.formData.qualityStatus = this.qualityStatuses[this.qualityStatusIndex];
    },
    
    // 表单验证
    validateForm() {
      const validations = [
        this.validateCardNumber(),
        this.validateCustomer(),
        this.validateMaterialCode(),
        this.validateProductDensity(),
        this.parseWeightRange()
      ];
      
      return validations.every(v => v);
    },
    
    // 处理提交
    async handleSubmit() {
      if (!this.validateForm()) {
        uni.showToast({
          title: '请检查表单信息',
          icon: 'none'
        });
        return;
      }
      
      this.isSubmitting = true;
      
      try {
        const token = uni.getStorageSync('admin_token');
        
        // 映射表单数据到数据库字段
        const updateData = {
          card_number: this.formData.cardNumber,
          customer: this.formData.customer,
          material_code: this.formData.materialCode,
          product_name: this.formData.productName,
          specification: this.formData.specification,
          product_density: this.formData.productDensity,
          moisture_content: this.formData.moistureContent,
          inspection_cavity: this.formData.inspectionCavity,
          standard_weight: this.formData.standardWeight,
          weight_lower_limit: this.formData.weightLowerLimit,
          mold_gap: this.formData.moldGap,
          wet_weight_lower_limit: this.formData.wetWeightLowerLimit,
          weighing_time: this.formData.weighingTime,
          actual_weight: this.formData.actualWeight,
          operator: this.formData.operator,
          batch_number: this.formData.batchNumber,
          production_date: this.formData.productionDate,
          status: this.formData.status,
          quality_status: this.formData.qualityStatus,
          remarks: this.formData.remarks
        };
        
        const result = await uniCloud.callFunction({
          name: 'process-card-management',
          data: {
            action: 'updateProcessCard',
            token: token,
            cardId: this.cardId,
            ...updateData
          }
        });
        
        const res = (result && result.result) ? result.result : { code: -1, message: '无有效返回' };
        if (res.code === 0) {
          uni.showToast({ title: '工艺卡更新成功', icon: 'success' });
          setTimeout(() => {
            uni.navigateBack();
          }, 800);
        } else {
          const msg = res.message || (typeof res === 'string' ? res : '更新失败');
          uni.showToast({ title: msg, icon: 'none' });
        }
        
      } catch (error) {
        console.error('更新工艺卡错误:', error);
        uni.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      } finally {
        this.isSubmitting = false;
      }
    },
    
    // 返回
    goBack() {
      uni.navigateBack();
    }
  }
}
</script>

<style scoped>
.edit-container {
  padding: 20rpx;
  background: #f5f5f5;
  min-height: 100vh;
}

.page-header {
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

.loading-container {
  background: #ffffff;
  padding: 100rpx;
  border-radius: 12rpx;
  text-align: center;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.loading-text {
  font-size: 28rpx;
  color: #909399;
}

.form-container {
  background: #ffffff;
  border-radius: 12rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
}

.process-card-form {
  padding: 30rpx;
}

.form-section {
  margin-bottom: 40rpx;
}

.form-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333333;
  display: block;
  margin-bottom: 30rpx;
  padding-bottom: 15rpx;
  border-bottom: 2rpx solid #e9ecef;
}

.form-row {
  margin-bottom: 30rpx;
}

.form-item {
  display: flex;
  flex-direction: column;
}

.form-item.full-width {
  width: 100%;
}

.label {
  font-size: 28rpx;
  color: #333333;
  margin-bottom: 12rpx;
  display: block;
}

.label.required::after {
  content: '*';
  color: #f56c6c;
  margin-left: 4rpx;
}

.input, .picker, .textarea {
  padding: 20rpx;
  border: 1rpx solid #dcdfe6;
  border-radius: 8rpx;
  font-size: 28rpx;
  background: #ffffff;
  transition: border-color 0.3s;
}

.input:focus, .textarea:focus {
  border-color: #409eff;
  outline: none;
}

.input.error {
  border-color: #f56c6c;
}

.picker {
  display: flex;
  align-items: center;
  color: #606266;
  min-height: 88rpx;
}

.textarea {
  min-height: 120rpx;
  resize: vertical;
}

.error-text {
  color: #f56c6c;
  font-size: 24rpx;
  margin-top: 8rpx;
}

.form-actions {
  display: flex;
  justify-content: space-between;
  gap: 30rpx;
  margin-top: 60rpx;
  padding-top: 30rpx;
  border-top: 1rpx solid #e9ecef;
}

.cancel-btn, .submit-btn {
  flex: 1;
  padding: 28rpx;
  border-radius: 8rpx;
  font-size: 32rpx;
  font-weight: bold;
  border: none;
  transition: opacity 0.3s;
}

.cancel-btn {
  background: #f5f7fa;
  color: #606266;
}

.submit-btn {
  background: #409eff;
  color: #ffffff;
}

.submit-btn:disabled,
.submit-btn.loading {
  opacity: 0.7;
}

/* 响应式设计 */
@media screen and (min-width: 750rpx) {
  .form-row {
    display: flex;
    gap: 30rpx;
  }

  .form-item {
    flex: 1;
  }

  .form-item.full-width {
    flex: 100%;
  }
}
</style>

