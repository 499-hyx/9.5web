<template>
  <view class="import-container">
    <view class="page-header">
      <text class="page-title">导入工艺卡</text>
    </view>

    <view class="help-box">
      <text class="help-title">使用说明（仅支持Excel导入）</text>
      <text class="help-text">请先"下载Excel模板"，按列填写后再导入。模板列（按顺序）：工艺卡编号，客户或事业部，物料号，产品密度(g/cm³)，含水率(%)，检验型腔，产品标重(g)，产品下限(g)，产品上限(g)，对应模缝(g)，湿重范围(g)，称重时间，实测重量(g)，检验结果，操作员，备注。</text>
      <text class="help-text" style="color: #e6a23c; font-weight: bold;">注意：工艺卡编号允许重复，支持同一编号多次导入。</text>
    </view>

    <view class="controls">
      <label class="dryrun">
        <switch :checked="dryRun" @change="dryRun = $event.detail.value" />
        <text>试运行（仅校验，不保存）</text>
      </label>
    </view>

    <!-- 仅支持 Excel 上传与模板下载 -->
    <view class="controls">
      <!-- <input ref="fileInput" type="file" accept=".xlsx,.xls" @change="onFileChange" /> -->
      <button class="btn" @click="parseSelectedFile">选择解析文件</button>
	  <!-- <button class="btn" @click="parseSelectedFile">手动解析</button> -->
      <button class="btn" @click="downloadExcelTemplate">下载Excel模板</button>
      <text class="help-text">当前已解析：{{ items.length }} 条</text>
    </view>




    <view class="actions">
      <button class="btn primary" :disabled="isSubmitting" @click="doImport">{{ isSubmitting ? '导入中...' : '执行导入' }}</button>
    </view>

    <view class="preview" v-if="items.length">
      <text class="preview-title">预览（共 {{ items.length }} 条）</text>
      <scroll-view scroll-y class="preview-list">
        <view class="preview-item" v-for="(it, idx) in items" :key="idx">
          <text class="line">#{{ idx + 1 }} | {{ it.cardNumber || it.card_number }} | {{ it.materialCode || it.material_code }} | {{ it.customer }}</text>
        </view>
      </scroll-view>
    </view>

    <view class="result" v-if="result">
      <text class="result-title">导入结果</text>
      <text class="line">总数：{{ result.total }}，成功：{{ result.success }}，失败：{{ result.failed }}</text>
      <scroll-view scroll-y class="result-list" v-if="result.results && result.results.length">
        <view class="result-item" v-for="(r, i) in result.results" :key="i">
          <text class="line">#{{ r.index + 1 }} | {{ r.cardNumber }} | {{ r.ok ? 'OK' : 'FAIL' }} | {{ r.action || r.reason || (r.dryRun ? 'dryRun' : '') }}</text>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      items: [],
      dryRun: false,
      isSubmitting: false,
      result: null
    }
  },
  methods: {
    checkAuth() {
      const token = uni.getStorageSync('admin_token');
      console.log('[import] checkAuth token exists:', !!token);
      if (!token) {
        uni.showModal({ title: '提示', content: '请先登录', showCancel: false, success: () => {
          uni.reLaunch({ url: '/pages/admin/login/login' });
        }});
        return false;
      }
      return true;
    },
    // 若 change 事件未触发，可点击“手动解析”调用此方法
    async parseSelectedFile() {
      const el = this.$refs.fileInput;
      const file = el && el.files && el.files[0];
      console.log('[import] parseSelectedFile ref exists:', !!el, 'file exists:', !!file);
      if (!file) {
        // 兜底：弹出临时文件选择器，选完立即解析
        if (typeof document !== 'undefined') {
          const temp = document.createElement('input');
          temp.type = 'file';
          temp.accept = '.xlsx,.xls';
          temp.onchange = () => this.onFileChange({ target: temp });
          temp.click();
          return;
        }
        uni.showToast({ title: '请先选择Excel文件', icon: 'none' });
        return;
      }
      // 复用解析逻辑
      await this.onFileChange({ target: el });
    },

    async doImport() {
      if (!this.checkAuth()) return;
      if (!this.items.length) {
        console.warn('[import] doImport blocked: items is empty');
        uni.showToast({ title: '请先解析Excel', icon: 'none' });
        return;
      }
      this.isSubmitting = true;
      this.result = null;
      try {
        const token = uni.getStorageSync('admin_token');
        console.log('[import] doImport start', { count: this.items.length, dryRun: this.dryRun });
        const payloadPreview = (this.items || []).slice(0, 2);
        console.log('[import] payload preview (first 2):', payloadPreview);
        const resp = await uniCloud.callFunction({
          name: 'process-card-management',
          data: { action: 'importProcessCards', token, items: this.items, dryRun: this.dryRun }
        });
        console.log('[import] uniCloud resp:', resp);
        const r = resp && resp.result ? resp.result : { code: -1, message: '无返回' };
        console.log('[import] result parsed:', r);
        if (r.code === 0) {
          this.result = r.data || null;
          console.log('[import] summary:', this.result);
          uni.showToast({ title: '导入完成', icon: 'success' });
        } else {
          console.error('[import] failed:', r);
          uni.showToast({ title: r.message || '导入失败', icon: 'none' });
        }
      } catch (e) {
        console.error('[import] 导入异常', e);
        uni.showToast({ title: '网络错误', icon: 'none' });
      } finally {
        this.isSubmitting = false;
        console.log('[import] doImport done');
      }
    },

    // 处理文件选择
    async onFileChange(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const name = file.name.toLowerCase();
      console.log('[import] onFileChange file:', { name: file.name, size: file.size });
      if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
        try {
          let XLSX;
          try {
            XLSX = (await import('xlsx')).default || (await import('xlsx'));
            console.log('[import] XLSX loaded via dynamic import');
          } catch (e) {
            XLSX = window.XLSX;
            console.log('[import] XLSX fallback to window.XLSX:', !!XLSX);
          }
          if (!XLSX) {
            console.error('[import] XLSX not available');
            uni.showModal({ title: '提示', content: 'Excel 依赖未加载，请检查网络或稍后重试。', showCancel: false });
            return;
          }
          const data = await file.arrayBuffer();
          const wb = XLSX.read(data, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          let json = XLSX.utils.sheet_to_json(ws, { defval: '' });
          console.log('[import] sheet rows(default header):', json.length, json[0]);
          if (!json || json.length === 0) {
            // Fallback: 以二维数组读取（包含表头），自行拼装对象
            const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            console.log('[import] sheet rows(AOA):', aoa.length, aoa[0]);
            if (Array.isArray(aoa) && aoa.length >= 2) {
              const headerRow = (aoa[0] || []).map(h => String(h || '').trim());
              const dataRows = aoa.slice(1).filter(r => Array.isArray(r) && r.some(c => String(c || '').trim() !== ''));
              json = dataRows.map(row => {
                const obj = {};
                for (let i = 0; i < headerRow.length; i++) obj[headerRow[i]] = row[i] ?? '';
                return obj;
              });
              console.log('[import] rebuilt json from AOA:', json.length, json[0]);
            }
          }
          this.items = this.normalizeItems(json || []);
          console.log('[import] normalized items:', this.items.length, this.items[0]);
          if (this.items.length > 0) {
            uni.showToast({ title: `Excel解析成功：${this.items.length} 条`, icon: 'success' });
          } else {
            uni.showToast({ title: '解析到 0 条，请检查是否填写了数据行或表头是否和模板一致', icon: 'none' });
          }
        } catch (err) {
          console.error('[import] Excel 解析失败', err);
          uni.showToast({ title: 'Excel解析失败，请检查文件', icon: 'none' });
        }
      } else {
        uni.showToast({ title: '仅支持 .xlsx / .xls', icon: 'none' });
      }
      // 清空 input，避免同一文件无法再次触发 change
      e.target.value = '';
    },

    // 解析范围格式字符串，返回下限
    parseWeightRange(rangeStr) {
      if (!rangeStr || typeof rangeStr !== 'string') {
        return { lowerLimit: '' };
      }
      
      // 取消格式限制，直接保存原始输入
      // 不再解析为上下限，而是将整个范围字符串保存到lowerLimit字段
      return {
        lowerLimit: rangeStr
      };
    },

    // 将中文列名映射为系统字段
    normalizeItems(rows) {
      const map = {
        '工艺卡编号': 'cardNumber',
        '客户或事业部': 'customer',
        '物料号': 'materialCode',
        '产品密度': 'productDensity',
        '产品密度 (g/cm³)': 'productDensity',
        '产品密度(g/cm³)': 'productDensity',
        '含水率': 'moistureContent',
        '含水率 (%)': 'moistureContent',
        '含水率(%)': 'moistureContent',
        '检验型腔': 'inspectionCavity',
        '产品标重': 'standardWeight',
        '产品标重 (g)': 'standardWeight',
        '产品标重(g)': 'standardWeight',
        '产品下限': 'weightLowerLimit',
        '产品下限 (g)': 'weightLowerLimit',
        '产品下限(g)': 'weightLowerLimit',
        '产品上限': 'weightUpperLimit',
        '产品上限 (g)': 'weightUpperLimit',
        '产品上限(g)': 'weightUpperLimit',
        '对应模缝': 'moldGap',
        '对应模缝 (g)': 'moldGap',
        '对应模缝(g)': 'moldGap',
        '湿重范围': 'wetWeightRange',
        '湿重范围 (g)': 'wetWeightRange',
        '湿重范围(g)': 'wetWeightRange',
        '称重时间': 'weighingTime',
        '实测重量': 'actualWeight',
        '实测重量 (g)': 'actualWeight',
        '实测重量(g)': 'actualWeight',
        '检验结果': 'qualityStatus',
        '操作员': 'operator',
        '备注': 'remarks'
      };
      const norm = (s) => String(s || '').replace(/\s+/g,' ').replace(/[\uff08\uff09]/g, m => (m==='\uff08'?'(' : ')')).replace(/\s*\((.*?)\)\s*/g,' ($1)').trim();
      const normMap = {};
      Object.keys(map).forEach(k => { normMap[norm(k)] = map[k]; });
      return (rows || []).map((r) => {
        const obj = { ...r };
        const out = {};
        Object.keys(obj).forEach(k => {
          const en = normMap[norm(k)] || map[k] || k;
          out[en] = obj[k];
        });
        Object.values(map).forEach(en => {
          if (out[en] === undefined || out[en] === null || out[en] === '') {
            const snake = en.replace(/[A-Z]/g, m => '_' + m.toLowerCase());
            out[en] = (obj[en] ?? obj[snake] ?? out[en] ?? '');
          }
        });
        
        // 处理湿重范围字段，将其解析为下限字段
        if (out.wetWeightRange) {
          const { lowerLimit } = this.parseWeightRange(out.wetWeightRange);
          out.wetWeightLowerLimit = lowerLimit;
        }
        
        return out;
      });
    },

    // 下载Excel模板（H5通过window.XLSX生成）
    async downloadExcelTemplate() {
      try {
        const headers = ['工艺卡编号','客户或事业部','物料号','产品密度 (g/cm³)','含水率 (%)','检验型腔','产品标重 (g)','产品下限 (g)','产品上限 (g)','对应模缝 (g)','湿重范围','称重时间','实测重量 (g)','检验结果','操作员','备注'];
        const example = ['(示例) GY-2024-001','(示例) 客户A','(示例) WL-001',1.2,0.5,'A腔',100.0,99.5,100.5,0.5,'任意格式的湿重范围','2024-01-01 10:00','100.2','合格','张三','(可填写备注信息)'];
        let XLSX;
        try {
          XLSX = (await import('xlsx')).default || (await import('xlsx'));
        } catch (e) {
          XLSX = window.XLSX;
        }
        if (XLSX) {
          const ws = XLSX.utils.aoa_to_sheet([headers, example]);
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, '模板');
          const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
          const blob = new Blob([wbout], { type: 'application/octet-stream' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = '工艺卡导入模板.xlsx';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table border="1"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody><tr>${example.map(v=>`<td>${v}</td>`).join('')}</tr></tbody></table></body></html>`;
          const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = '工艺卡导入模板.xls';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      } catch (e) {
        console.error('生成Excel模板失败', e);
        uni.showToast({ title: '生成失败', icon: 'none' });
      }
    }
  },
  onLoad() {
    this.checkAuth();
  }
}
</script>

<style scoped>
.import-container { padding: 20rpx; background: #f5f5f5; min-height: 100vh; }
.page-header { background: #fff; padding: 30rpx; border-radius: 12rpx; margin-bottom: 20rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.1); }
/* 确保文件选择器不撑满一行，避免遮挡模板按钮 */
.controls input[type="file"] { flex: none; max-width: 60%; }

.page-title { font-size: 36rpx; font-weight: bold; color: #333; }
.help-box { background: #fff; padding: 24rpx; border-radius: 12rpx; margin-bottom: 20rpx; }
.help-title { font-weight: bold; margin-bottom: 12rpx; display: block; }
.help-text { display: block; color: #666; font-size: 26rpx; margin-bottom: 6rpx; }
.controls { display: flex; align-items: center; gap: 20rpx; background: #fff; padding: 20rpx; border-radius: 12rpx; margin-bottom: 20rpx; }
.picker { padding: 16rpx; border: 1rpx solid #e4e7ed; border-radius: 6rpx; color: #606266; }
.dryrun { display: flex; align-items: center; gap: 10rpx; }
.editor { background: #fff; border-radius: 12rpx; padding: 20rpx; margin-bottom: 20rpx; }
.textarea { width: 100%; min-height: 360rpx; border: 1rpx solid #dcdfe6; border-radius: 8rpx; padding: 16rpx; font-size: 26rpx; }
.actions { display: flex; gap: 20rpx; margin-bottom: 20rpx; }
.btn { flex: 1; padding: 20rpx; border-radius: 8rpx; border: none; background: #f5f7fa; color: #606266; font-size: 28rpx; }
.btn.primary { background: #409eff; color: #fff; }
.preview, .result { background: #fff; border-radius: 12rpx; padding: 20rpx; margin-bottom: 20rpx; }
.preview-title, .result-title { font-weight: bold; margin-bottom: 12rpx; display: block; }
.preview-list, .result-list { max-height: 400rpx; }
.preview-item, .result-item { padding: 8rpx 0; border-bottom: 1rpx solid #f0f0f0; }
.line { font-size: 26rpx; color: #333; }
</style>

