'use strict';

const crypto = require('crypto');

// 验证Token（复用admin-auth的逻辑）
function verifyToken(token) {
  // 这里应该调用admin-auth的验证逻辑，简化处理
  if (!token) return null;
  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = 'your-jwt-secret-key-change-in-production';
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// 格式化日期
function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0] + ' ' + d.toTimeString().split(' ')[0];
}

// 验证权限
function checkPermission(userRole, requiredPermission) {
  const rolePermissions = {
    'super_admin': ['read', 'write', 'delete', 'export'],
    'admin': ['read', 'write', 'export'],
    'editor': ['read', 'write'],
    'viewer': ['read']
  };
  
  const permissions = rolePermissions[userRole] || [];
  return permissions.includes(requiredPermission);
}

exports.main = async (event, context) => {
  const { action, token, ...params } = event;
  
  // 验证Token
  const decoded = verifyToken(token);
  if (!decoded) {
    return {
      code: 401,
      message: '未授权访问'
    };
  }
  
  const db = uniCloud.database();
  const dbCmd = db.command;
  
  try {
    switch (action) {
      case 'getWeighingData':
        return await getWeighingData(db, dbCmd, decoded, params);
      case 'exportWeighingData':
        return await exportWeighingData(db, dbCmd, decoded, params);
      case 'getProcessCardRecords':
        return await getProcessCardRecords(db, dbCmd, decoded, params);
      case 'exportProcessCardRecords':
        return await exportProcessCardRecords(db, dbCmd, decoded, params);
      case 'getMaterials':
        return await getMaterials(db, dbCmd, decoded, params);
      case 'getOperators':
        return await getOperators(db, dbCmd, decoded, params);
      case 'getStatistics':
        return await getStatistics(db, dbCmd, decoded, params);
      default:
        return {
          code: 400,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('云函数执行错误:', error);
    return {
      code: 500,
      message: '服务器内部错误'
    };
  }
};

// 获取称重数据
async function getWeighingData(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }
  
  const {
    startTime,
    endTime,
    card_number,
    username,
    material_code,
    machine_no,
    weighing_type,
    quality_status,
    page = 1,
    pageSize = 20
  } = params;
  
  // 构建查询条件（按前端页面显示的字段）
  let whereCondition = {};

  // 使用 created_at 字段进行时间筛选（ISO 字符串或时间戳均可）
  if (startTime && endTime) {
    whereCondition.created_at = dbCmd.gte(new Date(startTime)).and(dbCmd.lte(new Date(endTime)));
  } else if (startTime) {
    whereCondition.created_at = dbCmd.gte(new Date(startTime));
  } else if (endTime) {
    whereCondition.created_at = dbCmd.lte(new Date(endTime));
  }

  // 工艺卡号查询（模糊匹配）
  if (card_number) {
    whereCondition.card_number = new RegExp(card_number, 'i');
  }

  // 物料号查询（模糊匹配，支持包含搜索字符串的所有物料号）
  if (material_code) {
    // 使用简单的包含匹配，确保能够匹配包含搜索字符串的所有物料号
    // 不转义任何字符，直接使用原始字符串进行包含匹配
    whereCondition.material_code = new RegExp(material_code, 'i');
    console.log('[getWeighingData] 物料号查询条件:', material_code);
  }

  // 机台号查询（模糊匹配）
  if (machine_no) {
    whereCondition.machine_no = new RegExp(machine_no, 'i');
  }

  // 用户查询（模糊匹配）
  if (username) {
    whereCondition.username = new RegExp(username, 'i');
  }

  // 称重类型查询
  if (weighing_type && weighing_type !== '全部') {
    whereCondition.weighing_type = weighing_type;
  }
  
  // 质量状态查询
  if (quality_status && quality_status !== '全部') {
    whereCondition.quality_status = quality_status;
  }

  // 添加调试日志
  console.log('查询条件:', JSON.stringify(whereCondition));
  console.log('查询参数:', JSON.stringify(params));

  // 查询总数
  const countResult = await db.collection('weigh_records').where(whereCondition).count();
  const total = countResult.total;
  console.log('查询总数:', total);

  // 查询数据，按 created_at 倒序
  const dataResult = await db.collection('weigh_records')
    .where(whereCondition)
    .orderBy('created_at', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get();

  console.log('查询结果数量:', dataResult.data.length);
  if (dataResult.data.length > 0) {
    console.log('第一条记录:', JSON.stringify(dataResult.data[0]));
  }

  // 获取所有唯一的工艺卡ID，用于批量查询工艺卡信息
  const cardIds = [...new Set(dataResult.data.map(item => item.card_id).filter(id => id))];
  let processCardsMap = {};
  
  if (cardIds.length > 0) {
    try {
      // 批量查询工艺卡信息
      const cardsResult = await db.collection('process_cards')
        .where({
          _id: dbCmd.in(cardIds)
        })
        .get();
      
      // 将工艺卡信息转换为以ID为键的映射
      processCardsMap = cardsResult.data.reduce((map, card) => {
        map[card._id] = card;
        return map;
      }, {});
      
      console.log('查询到工艺卡数量:', cardsResult.data.length);
    } catch (error) {
      console.error('查询工艺卡信息失败:', error);
    }
  }

  // 格式化数据（补充 created_at 的可读格式和工艺卡信息）
  const formattedData = dataResult.data.map(item => {
    const processCard = processCardsMap[item.card_id] || {};
    return {
      ...item,
      created_at_text: formatDate(item.created_at),
      // 添加工艺卡相关字段
      product_lower_limit: processCard.weight_lower_limit || 0,  // 产品下限
      product_standard_weight: processCard.standard_weight || 0,  // 产品标重
      wet_weight_range: processCard.wet_weight_lower_limit || 0  // 湿重范围
    };
  });
  
  return {
    code: 0,
    message: '查询成功',
    data: {
      list: formattedData,
      total: total,
      page: page,
      pageSize: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

// 导出称重数据
async function exportWeighingData(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'export')) {
    return { code: 403, message: '无权限导出' };
  }
  
  const {
    startTime,
    endTime,
    card_number,
    username,
    material_code,
    machine_no,
    weighing_type,
    quality_status
  } = params;
  
  // 构建查询条件（与getWeighingData相同）
  let whereCondition = {};
  
  // 使用 created_at 字段进行时间筛选
  if (startTime && endTime) {
    whereCondition.created_at = dbCmd.gte(new Date(startTime)).and(dbCmd.lte(new Date(endTime)));
  } else if (startTime) {
    whereCondition.created_at = dbCmd.gte(new Date(startTime));
  } else if (endTime) {
    whereCondition.created_at = dbCmd.lte(new Date(endTime));
  }

  // 工艺卡号查询（模糊匹配）
  if (card_number) {
    whereCondition.card_number = new RegExp(card_number, 'i');
  }
  
  // 物料号查询（模糊匹配，支持包含搜索字符串的所有物料号）
  if (material_code) {
    // 使用简单的包含匹配，确保能够匹配包含搜索字符串的所有物料号
    // 不转义任何字符，直接使用原始字符串进行包含匹配
    whereCondition.material_code = new RegExp(material_code, 'i');
    console.log('[exportWeighingData] 物料号查询条件:', material_code);
  }
  
  // 机台号查询（模糊匹配）
  if (machine_no) {
    whereCondition.machine_no = new RegExp(machine_no, 'i');
  }
  
  // 操作员查询（模糊匹配）
  if (username) {
    whereCondition.username = new RegExp(username, 'i');
  }
  
  if (weighing_type && weighing_type !== '全部') {
    whereCondition.weighing_type = weighing_type;
  }
  
  if (quality_status && quality_status !== '全部') {
    whereCondition.quality_status = quality_status;
  }
  
  // 打印查询条件，方便调试
  console.log('[exportWeighingData] 查询条件:', JSON.stringify(whereCondition));
  
  // 查询所有数据（限制最大1万条）
  const dataResult = await db.collection('weigh_records')
    .where(whereCondition)
    .orderBy('created_at', 'desc')
    .limit(10000)
    .get();
  
  console.log('[exportWeighingData] 导出数据条数:', dataResult.data.length);
  
  // 如果没有数据，返回提示
  if (dataResult.data.length === 0) {
    return {
      code: 0,
      message: '没有符合条件的数据',
      data: {
        exportData: [],
        total: 0,
        filename: '',
        base64Data: ''
      }
    };
  }
  
  // 获取所有唯一的工艺卡ID，用于批量查询工艺卡信息
  const cardIds = [...new Set(dataResult.data.map(item => item.card_id).filter(id => id))];
  let processCardsMap = {};
  
  if (cardIds.length > 0) {
    try {
      // 批量查询工艺卡信息
      const cardsResult = await db.collection('process_cards')
        .where({
          _id: dbCmd.in(cardIds)
        })
        .get();
      
      // 将工艺卡信息转换为以ID为键的映射
      processCardsMap = cardsResult.data.reduce((map, card) => {
        map[card._id] = card;
        return map;
      }, {});
      
      console.log('[exportWeighingData] 查询到工艺卡数量:', cardsResult.data.length);
    } catch (error) {
      console.error('[exportWeighingData] 查询工艺卡信息失败:', error);
    }
  }
  
  // 格式化导出数据
  const exportData = dataResult.data.map(item => {
    const processCard = processCardsMap[item.card_id] || {};
    return {
      '工艺卡号': item.card_number || '',
      '物料号': item.material_code || '',
      '实测重量': item.weight || 0,
      '用户': item.username || '',
      '设备': item.device_name || '',
      '机台号': item.machine_no || '',
      // '设备ID': item.device_id || '',
      '创建时间': formatDate(item.created_at),
      '测量时间': formatDate(item.measured_at),
      '日期': item.date || '',
      // '卡片ID': item.card_id || '',
      // '用户ID': item.user_id || '',
      '产品下限': processCard.weight_lower_limit || 0,
      '产品标重': processCard.standard_weight || 0,
      '湿重范围': processCard.wet_weight_lower_limit || 0
    };
  });
  
  try {
    // 使用xlsx库生成Excel文件
    const XLSX = require('xlsx');
    
    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    
    // 将数据转换为工作表
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    
    // 将工作表添加到工作簿
    XLSX.utils.book_append_sheet(workbook, worksheet, '称重数据');
    
    // 生成Excel文件的二进制数据
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    // 将二进制数据转换为Base64
    const base64Data = Buffer.from(excelBuffer).toString('base64');
    
    const filename = `称重数据_${new Date().toISOString().split('T')[0]}.xlsx`;
    
    console.log('[exportWeighingData] Excel文件生成成功，文件名:', filename, '数据条数:', exportData.length);
    
    return {
      code: 0,
      message: '导出成功',
      data: {
        exportData: exportData,
        total: exportData.length,
        filename: filename,
        base64Data: base64Data
      }
    };
  } catch (error) {
    console.error('生成Excel文件失败:', error);
    return {
      code: 500,
      message: '生成Excel文件失败: ' + error.message
    };
  }
}

// 获取工艺卡记录
async function getProcessCardRecords(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }
  
  const {
    startTime,
    endTime,
    materialCode,
    borrower,
    cardNumber,
    status,
    recordType,
    page = 1,
    pageSize = 20
  } = params;
  
  // 构建查询条件（基础条件）
  let baseCondition = { is_deleted: 0 };

  // 时间筛选：当未传入 startTime/endTime（或前端显式要求 range=all）时，不加时间限制
  if (startTime && endTime) {
    baseCondition.borrow_time = dbCmd.gte(new Date(startTime)).and(dbCmd.lte(new Date(endTime)));
  } else if (startTime) {
    baseCondition.borrow_time = dbCmd.gte(new Date(startTime));
  } else if (endTime) {
    baseCondition.borrow_time = dbCmd.lte(new Date(endTime));
  }

  // 其它直连条件
  if (materialCode) {
    baseCondition.material_code = new RegExp(materialCode, 'i');
  }
  if (borrower) {
    baseCondition.borrower = new RegExp(borrower, 'i');
  }
  if (status) {
    baseCondition.status = status;
  }
  if (recordType) {
    baseCondition.record_type = recordType;
  }

  // 针对卡号的兼容匹配：既支持 card_number，也支持 card_id（通过卡号反查卡ID）
  let orConditions = [];
  if (cardNumber) {
    orConditions.push({ card_number: new RegExp(cardNumber, 'i') });
    try {
      const cardDoc = await db.collection('process_cards')
        .where({ card_number: new RegExp('^' + cardNumber + '$', 'i'), is_deleted: 0 })
        .get();
      if (cardDoc.data && cardDoc.data.length > 0) {
        const idList = cardDoc.data.map(d => d._id);
        orConditions.push({ card_id: dbCmd.in(idList) });
      }
    } catch (e) {
      console.error('[getProcessCardRecords] lookup card_id by card_number failed:', e);
    }
  }

  const finalWhere = orConditions.length > 0
    ? dbCmd.and([ baseCondition, dbCmd.or(orConditions) ])
    : baseCondition;

  // 查询总数
  const countResult = await db.collection('process_card_records').where(finalWhere).count();
  const total = countResult.total;

  // 查询数据
  const dataResult = await db.collection('process_card_records')
    .where(finalWhere)
    .orderBy('borrow_time', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get();
  
  // 格式化数据
  const formattedData = dataResult.data.map(item => ({
    ...item,
    borrow_time: formatDate(item.borrow_time),
    expected_return_time: formatDate(item.expected_return_time),
    return_time: formatDate(item.return_time),
    approval_time: formatDate(item.approval_time),
    create_time: formatDate(item.create_time)
  }));
  
  return {
    code: 0,
    message: '查询成功',
    data: {
      list: formattedData,
      total: total,
      page: page,
      pageSize: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  };
}

// 导出工艺卡记录
async function exportProcessCardRecords(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'export')) {
    return { code: 403, message: '无权限导出' };
  }
  
  const {
    startTime,
    endTime,
    materialCode,
    borrower,
    cardNumber,
    status,
    recordType
  } = params;
  
  // 构建查询条件（与getProcessCardRecords相同）
  let whereCondition = { is_deleted: 0 };
  
  if (startTime && endTime) {
    whereCondition.borrow_time = dbCmd.gte(new Date(startTime)).and(dbCmd.lte(new Date(endTime)));
  } else if (startTime) {
    whereCondition.borrow_time = dbCmd.gte(new Date(startTime));
  } else if (endTime) {
    whereCondition.borrow_time = dbCmd.lte(new Date(endTime));
  }
  
  if (materialCode) {
    whereCondition.material_code = new RegExp(materialCode, 'i');
  }
  
  if (borrower) {
    whereCondition.borrower = new RegExp(borrower, 'i');
  }
  
  if (cardNumber) {
    whereCondition.card_number = new RegExp(cardNumber, 'i');
  }
  
  if (status) {
    whereCondition.status = status;
  }
  
  if (recordType) {
    whereCondition.record_type = recordType;
  }
  
  // 查询所有数据（限制最大1万条）
  const dataResult = await db.collection('process_card_records')
    .where(whereCondition)
    .orderBy('borrow_time', 'desc')
    .limit(10000)
    .get();
  
  // 格式化导出数据
  const exportData = dataResult.data.map(item => ({
    '工艺卡号': item.card_number,
    '物料号': item.material_code,
    '物料名称': item.material_name,
    '借用人': item.borrower,
    '借用人ID': item.borrower_id,
    '部门': item.department,
    '借出时间': formatDate(item.borrow_time),
    '预计归还时间': formatDate(item.expected_return_time),
    '实际归还时间': formatDate(item.return_time),
    '归还人': item.returner,
    '记录类型': item.record_type,
    '状态': item.status,
    '借用目的': item.purpose,
    '工艺步骤': item.process_step,
    '数量': item.quantity,
    '单位': item.unit,
    '审批状态': item.approval_status,
    '审批人': item.approver,
    '审批时间': formatDate(item.approval_time),
    '操作员': item.operator,
    '备注': item.remarks
  }));
  
  return {
    code: 0,
    message: '导出数据准备完成',
    data: {
      exportData: exportData,
      total: exportData.length,
      filename: `工艺卡记录_${new Date().toISOString().split('T')[0]}.xlsx`
    }
  };
}

// 获取物料列表
async function getMaterials(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }

  const { keyword, materialType, status = '正常' } = params;

  let whereCondition = { is_deleted: 0, status: status };

  if (keyword) {
    whereCondition = dbCmd.or([
      { material_code: new RegExp(keyword, 'i') },
      { material_name: new RegExp(keyword, 'i') }
    ]);
    whereCondition.is_deleted = 0;
    whereCondition.status = status;
  }

  if (materialType) {
    whereCondition.material_type = materialType;
  }

  const result = await db.collection('materials')
    .where(whereCondition)
    .orderBy('material_code', 'asc')
    .limit(1000)
    .get();

  return {
    code: 0,
    message: '查询成功',
    data: result.data
  };
}

// 获取操作员列表
async function getOperators(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }

  // 从称重数据中获取操作员列表
  const weighingOperators = await db.collection('weigh_records')
    .aggregate()
    .group({
      _id: '$operator',
      count: dbCmd.aggregate.sum(1),
      lastTime: dbCmd.aggregate.max('$weighing_time')
    })
    .end();

  // 从工艺卡记录中获取借用人列表
  const borrowers = await db.collection('process_card_records')
    .aggregate()
    .group({
      _id: '$borrower',
      count: dbCmd.aggregate.sum(1),
      lastTime: dbCmd.aggregate.max('$borrow_time')
    })
    .end();

  const operators = weighingOperators.data.map(item => ({
    name: item._id,
    type: '称重操作员',
    count: item.count,
    lastTime: formatDate(item.lastTime)
  }));

  const borrowerList = borrowers.data.map(item => ({
    name: item._id,
    type: '工艺卡借用人',
    count: item.count,
    lastTime: formatDate(item.lastTime)
  }));

  return {
    code: 0,
    message: '查询成功',
    data: {
      operators: operators,
      borrowers: borrowerList
    }
  };
}

// 获取统计数据
async function getStatistics(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  // 今日称重次数
  const todayWeighing = await db.collection('weigh_records')
    .where({
      weighing_time: dbCmd.gte(startOfToday),
      status: 1
    })
    .count();

  // 本周称重次数
  const weekWeighing = await db.collection('weigh_records')
    .where({
      weighing_time: dbCmd.gte(startOfWeek),
      status: 1
    })
    .count();

  // 本月称重次数
  const monthWeighing = await db.collection('weigh_records')
    .where({
      weighing_time: dbCmd.gte(startOfMonth),
      status: 1
    })
    .count();

  // 未归还工艺卡数量
  const unreturned = await db.collection('process_card_records')
    .where({
      status: '已借出',
      is_deleted: 0
    })
    .count();

  // 逾期工艺卡数量
  const overdue = await db.collection('process_card_records')
    .where({
      status: '逾期',
      is_deleted: 0
    })
    .count();

  // 质量状态统计
  const qualityStats = await db.collection('weigh_records')
    .aggregate()
    .match({
      weighing_time: dbCmd.gte(startOfMonth),
      status: 1
    })
    .group({
      _id: '$quality_status',
      count: dbCmd.aggregate.sum(1)
    })
    .end();

  return {
    code: 0,
    message: '查询成功',
    data: {
      weighing: {
        today: todayWeighing.total,
        week: weekWeighing.total,
        month: monthWeighing.total
      },
      processCard: {
        unreturned: unreturned.total,
        overdue: overdue.total
      },
      quality: qualityStats.data.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    }
  };
}
