<template>
  <view class="container">
    <view class="header">
      <text class="title">添加测试借还记录</text>
      <text class="subtitle">用于测试借还记录查询功能</text>
    </view>

    <view class="form">
      <view class="form-item">
        <text class="label">工艺卡号：</text>
        <input v-model="form.cardNumber" placeholder="例如：2013" class="input" />
      </view>

      <view class="form-item">
        <text class="label">物料号：</text>
        <input v-model="form.materialCode" placeholder="例如：WL-001" class="input" />
      </view>

      <view class="form-item">
        <text class="label">借用人：</text>
        <input v-model="form.borrower" placeholder="例如：张三" class="input" />
      </view>

      <view class="form-item">
        <text class="label">记录类型：</text>
        <picker @change="onTypeChange" :value="typeIndex" :range="types">
          <view class="picker">{{ types[typeIndex] }}</view>
        </picker>
      </view>

      <view class="form-item">
        <text class="label">状态：</text>
        <picker @change="onStatusChange" :value="statusIndex" :range="statuses">
          <view class="picker">{{ statuses[statusIndex] }}</view>
        </picker>
      </view>

      <view class="form-item">
        <text class="label">备注：</text>
        <textarea v-model="form.remarks" placeholder="备注信息" class="textarea"></textarea>
      </view>

      <button class="btn-primary" @click="addRecord" :disabled="isSubmitting">
        {{ isSubmitting ? '添加中...' : '添加记录' }}
      </button>

      <button class="btn-batch" @click="addBatchRecords" :disabled="isSubmitting">
        {{ isSubmitting ? '添加中...' : '批量添加测试数据（卡2013的5条记录）' }}
      </button>

      <button class="btn-secondary" @click="goToQuery">查看借还记录</button>
    </view>

    <view class="tips">
      <text class="tips-title">💡 使用提示：</text>
      <text class="tips-text">1. 填写表单后点击"添加记录"可添加单条测试数据</text>
      <text class="tips-text">2. 点击"批量添加测试数据"可快速为卡2013添加5条借还记录</text>
      <text class="tips-text">3. 添加完成后点击"查看借还记录"跳转到查询页面</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      form: {
        cardNumber: '2013',
        materialCode: 'WL-8989',
        borrower: '张三',
        recordType: '借出',
        status: '已借出',
        remarks: '测试记录'
      },
      types: ['借出', '归还'],
      typeIndex: 0,
      statuses: ['已借出', '已归还', '逾期'],
      statusIndex: 0,
      isSubmitting: false
    }
  },

  methods: {
    onTypeChange(e) {
      this.typeIndex = e.detail.value;
      this.form.recordType = this.types[this.typeIndex];
    },

    onStatusChange(e) {
      this.statusIndex = e.detail.value;
      this.form.status = this.statuses[this.statusIndex];
    },

    async addRecord() {
      if (!this.form.cardNumber || !this.form.borrower) {
        uni.showToast({
          title: '请填写工艺卡号和借用人',
          icon: 'none'
        });
        return;
      }

      this.isSubmitting = true;

      try {
        const token = uni.getStorageSync('admin_token');
        const now = new Date();

        // 直接操作数据库添加记录
        const db = uniCloud.database();
        const record = {
          card_number: this.form.cardNumber,
          card_id: '',
          material_code: this.form.materialCode,
          material_name: '',
          borrower: this.form.borrower,
          borrower_id: '',
          department: '测试部门',
          borrow_time: now,
          expected_return_time: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
          return_time: this.form.status === '已归还' ? now : null,
          returner: this.form.status === '已归还' ? this.form.borrower : '',
          record_type: this.form.recordType,
          status: this.form.status,
          purpose: '测试借用',
          process_step: '',
          quantity: 1,
          unit: '套',
          approval_status: '',
          approver: '',
          approval_time: null,
          operator: '测试员',
          remarks: this.form.remarks,
          create_time: now,
          update_time: now,
          is_deleted: 0
        };

        const result = await db.collection('process_card_records').add(record);

        if (result.id) {
          uni.showToast({
            title: '添加成功',
            icon: 'success'
          });
        } else {
          uni.showToast({
            title: '添加失败',
            icon: 'none'
          });
        }
      } catch (error) {
        console.error('添加记录错误:', error);
        uni.showToast({
          title: '添加失败：' + error.message,
          icon: 'none'
        });
      } finally {
        this.isSubmitting = false;
      }
    },

    async addBatchRecords() {
      this.isSubmitting = true;

      try {
        const db = uniCloud.database();
        const now = new Date();
        
        const records = [
          {
            card_number: '2013',
            borrower: '张三',
            record_type: '借出',
            status: '已借出',
            borrow_time: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
            return_time: null,
            remarks: '第1次借出，未归还'
          },
          {
            card_number: '2013',
            borrower: '李四',
            record_type: '借出',
            status: '已归还',
            borrow_time: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
            return_time: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
            returner: '李四',
            remarks: '第2次借出，已归还'
          },
          {
            card_number: '2013',
            borrower: '王五',
            record_type: '借出',
            status: '已归还',
            borrow_time: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
            return_time: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000),
            returner: '王五',
            remarks: '第3次借出，已归还'
          },
          {
            card_number: '2013',
            borrower: '赵六',
            record_type: '借出',
            status: '逾期',
            borrow_time: new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000),
            return_time: null,
            remarks: '第4次借出，逾期未还'
          },
          {
            card_number: '2013',
            borrower: '孙七',
            record_type: '借出',
            status: '已归还',
            borrow_time: new Date(now.getTime() - 50 * 24 * 60 * 60 * 1000),
            return_time: new Date(now.getTime() - 48 * 24 * 60 * 60 * 1000),
            returner: '孙七',
            remarks: '第5次借出，已归还'
          }
        ];

        let successCount = 0;
        for (const recordData of records) {
          const record = {
            card_number: recordData.card_number,
            card_id: '',
            material_code: 'WL-8989',
            material_name: '测试物料',
            borrower: recordData.borrower,
            borrower_id: '',
            department: '测试部门',
            borrow_time: recordData.borrow_time,
            expected_return_time: new Date(recordData.borrow_time.getTime() + 7 * 24 * 60 * 60 * 1000),
            return_time: recordData.return_time,
            returner: recordData.returner || '',
            record_type: recordData.record_type,
            status: recordData.status,
            purpose: '测试借用',
            process_step: '',
            quantity: 1,
            unit: '套',
            approval_status: '',
            approver: '',
            approval_time: null,
            operator: '测试员',
            remarks: recordData.remarks,
            create_time: recordData.borrow_time,
            update_time: now,
            is_deleted: 0
          };

          const result = await db.collection('process_card_records').add(record);
          if (result.id) {
            successCount++;
          }
        }

        uni.showToast({
          title: `批量添加成功：${successCount}/${records.length}条`,
          icon: 'success',
          duration: 2000
        });

      } catch (error) {
        console.error('批量添加错误:', error);
        uni.showToast({
          title: '批量添加失败：' + error.message,
          icon: 'none'
        });
      } finally {
        this.isSubmitting = false;
      }
    },

    goToQuery() {
      uni.navigateTo({
        url: '/pages/admin/process-card/query?cardNumber=2013&range=all'
      });
    }
  }
}
</script>

<style scoped>
.container {
  padding: 30rpx;
  background: #f5f5f5;
  min-height: 100vh;
}

.header {
  background: #fff;
  padding: 40rpx;
  border-radius: 12rpx;
  margin-bottom: 30rpx;
  text-align: center;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 10rpx;
}

.subtitle {
  font-size: 26rpx;
  color: #999;
  display: block;
}

.form {
  background: #fff;
  padding: 30rpx;
  border-radius: 12rpx;
  margin-bottom: 30rpx;
}

.form-item {
  margin-bottom: 30rpx;
}

.label {
  font-size: 28rpx;
  color: #333;
  display: block;
  margin-bottom: 12rpx;
}

.input, .picker, .textarea {
  width: 100%;
  padding: 20rpx;
  border: 1rpx solid #dcdfe6;
  border-radius: 8rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.picker {
  display: flex;
  align-items: center;
  color: #606266;
  min-height: 88rpx;
}

.textarea {
  min-height: 120rpx;
}

.btn-primary, .btn-batch, .btn-secondary {
  width: 100%;
  padding: 28rpx;
  border-radius: 8rpx;
  font-size: 32rpx;
  border: none;
  margin-bottom: 20rpx;
}

.btn-primary {
  background: #67c23a;
  color: #fff;
}

.btn-batch {
  background: #409eff;
  color: #fff;
}

.btn-secondary {
  background: #e6a23c;
  color: #fff;
}

.tips {
  background: #fff;
  padding: 30rpx;
  border-radius: 12rpx;
  border-left: 4rpx solid #409eff;
}

.tips-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 20rpx;
}

.tips-text {
  font-size: 26rpx;
  color: #666;
  display: block;
  margin-bottom: 12rpx;
  line-height: 1.6;
}
</style>

