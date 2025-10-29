const fs = require('fs');
const path = require('path');

// 读取当前目录
const currentDir = __dirname;
const cloudFunctionDir = path.join(currentDir, 'uniCloud-aliyun', 'cloudfunctions', 'quality-management');

// 检查云函数目录是否存在
if (fs.existsSync(cloudFunctionDir)) {
  console.log('云函数目录存在:', cloudFunctionDir);
  
  // 读取index.js文件
  const indexJsPath = path.join(cloudFunctionDir, 'index.js');
  if (fs.existsSync(indexJsPath)) {
    console.log('index.js文件存在');
    
    // 读取文件内容
    const content = fs.readFileSync(indexJsPath, 'utf8');
    
    // 检查是否包含我们的修改
    if (content.includes('[exportWeighingData] 查询条件:')) {
      console.log('云函数代码已包含最新修改');
    } else {
      console.log('云函数代码需要更新');
      console.log('检查内容长度:', content.length);
      console.log('前100个字符:', content.substring(0, 100));
    }
  } else {
    console.log('index.js文件不存在');
  }
} else {
  console.log('云函数目录不存在');
}