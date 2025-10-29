'use strict';

const crypto = require('crypto');

// 验证Token（复用admin-auth的逻辑）
function verifyToken(token) {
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
  
  try {
    const d = new Date(date);
    
    // 检查日期是否有效
    if (isNaN(d.getTime())) {
      return '';
    }
    
    return d.toISOString().split('T')[0] + ' ' + d.toTimeString().split(' ')[0];
  } catch (error) {
    console.error('日期格式化错误:', error, '原始日期值:', date);
    return '';
  }
}

// 验证权限
function checkPermission(userRole, requiredPermission) {
  const rolePermissions = {
    'super_admin': ['read', 'write', 'delete'],
    'admin': ['read', 'write', 'delete'],
    'editor': ['read', 'write', 'delete'],
    'viewer':  ['read', 'write', 'delete'],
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
    let result;
    switch (action) {
      case 'createProcessCard':
        result = await createProcessCard(db, dbCmd, decoded, params);
        break;
      case 'importProcessCards':
        result = await importProcessCards(db, dbCmd, decoded, params);
        break;
      case 'getProcessCardList':
        result = await getProcessCardList(db, dbCmd, decoded, params);
        break;
      case 'getProcessCardDetail':
        result = await getProcessCardDetail(db, dbCmd, decoded, params);
        break;
      case 'updateProcessCard':
        result = await updateProcessCard(db, dbCmd, decoded, params);
        break;
      case 'deleteProcessCard':
        result = await deleteProcessCard(db, dbCmd, decoded, params);
        break;
      case 'getStatistics':
        result = await getStatistics(db, dbCmd, decoded, params);
        break;
      default:
        return {
          code: 400,
          message: '无效的操作类型'
        };
    }
    
    return result;
  } catch (error) {
    console.error('云函数执行错误:', error);
    return {
      code: 500,
      message: '服务器内部错误'
    };
  }
};

// 创建工艺卡
async function createProcessCard(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'write')) {
    return { code: 403, message: '无权限操作' };
  }

  const {
    cardNumber,
    customer,
    materialCode,
    productDensity,
    moistureContent,
    inspectionCavity,
    standardWeight,
    weightLowerLimit,
    moldGap,
    wetWeightUpperLimit,
    wetWeightLowerLimit,
    weighingTime,
    actualWeight,
    productName,
    specification,
    batchNumber,
    productionDate,
    operator,
    qualityStatus,
    remarks
  } = params;

  // 验证必填字段
  if (!cardNumber || !customer || !materialCode || productDensity === undefined) {
    return { code: 400, message: '请填写所有必填字段' };
  }

  // 注意：工艺卡编号允许重复，不做唯一性检查

  // 处理日期字段
  let weighingTimeDate = null;
  let productionDateDate = null;
  
  if (weighingTime) {
    weighingTimeDate = new Date(weighingTime);
    if (isNaN(weighingTimeDate.getTime())) {
      weighingTimeDate = null;
    }
  }
  
  if (productionDate) {
    productionDateDate = new Date(productionDate);
    if (isNaN(productionDateDate.getTime())) {
      productionDateDate = null;
    }
  }

  // 创建工艺卡
  const now = new Date();
  const newCard = {
    card_number: cardNumber,
    customer: customer,
    material_code: materialCode,
    product_density: productDensity,
    moisture_content: moistureContent || 0,
    inspection_cavity: inspectionCavity || '',
    standard_weight: standardWeight || 0,
    weight_lower_limit: weightLowerLimit || 0,
    mold_gap: moldGap || 0,
    wet_weight_upper_limit: wetWeightUpperLimit || 0,
    wet_weight_lower_limit: wetWeightLowerLimit || 0,
    weighing_time: weighingTimeDate,
    actual_weight: actualWeight || 0,
    product_name: productName || '',
    specification: specification || '',
    batch_number: batchNumber || '',
    production_date: productionDateDate,
    operator: operator || '',
    quality_status: qualityStatus || '待检',
    remarks: remarks || '',
    status: '待生产',
    creator: user.username,
    create_time: now,
    update_time: now,
    is_deleted: 0
  };
  
  const result = await db.collection('process_cards').add(newCard);

  if (result.id) {
    return {
      code: 0,
      message: '工艺卡创建成功',
      data: {
        cardId: result.id
      }
    };
  } else {
    return {
      code: 500,
      message: '工艺卡创建失败'
    };
  }
}

// 获取工艺卡列表
async function getProcessCardList(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }

  const {
    keyword,
    customer,
    materialCode,
    status,
    qualityStatus,
    startDate,
    endDate,
    page = 1,
    pageSize = 20
  } = params;

  // 构建查询条件
  let whereCondition = { is_deleted: 0 };
  let andConditions = [{ is_deleted: 0 }];

  // 如果有keyword，添加到查询条件
  if (keyword) {
    andConditions.push(dbCmd.or([
      { card_number: new RegExp(keyword, 'i') },
      { product_name: new RegExp(keyword, 'i') },
      { material_code: new RegExp(keyword, 'i') }
    ]));
  }

  if (customer) {
    andConditions.push({ customer: new RegExp(customer, 'i') });
  }

  if (materialCode) {
    andConditions.push({ material_code: new RegExp(materialCode, 'i') });
  }

  if (status) {
    andConditions.push({ status: status });
  }

  if (qualityStatus) {
    andConditions.push({ quality_status: qualityStatus });
  }

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      andConditions.push({ create_time: dbCmd.gte(start).and(dbCmd.lte(end)) });
    }
  } else if (startDate) {
    const start = new Date(startDate);
    if (!isNaN(start.getTime())) {
      andConditions.push({ create_time: dbCmd.gte(start) });
    }
  } else if (endDate) {
    const end = new Date(endDate);
    if (!isNaN(end.getTime())) {
      andConditions.push({ create_time: dbCmd.lte(end) });
    }
  }

  // 如果有多个条件，使用and组合
  if (andConditions.length > 1) {
    whereCondition = dbCmd.and(andConditions);
  }

  // 添加调试日志
  console.log('搜索关键词:', keyword);
  console.log('查询条件:', JSON.stringify(whereCondition));
  console.log('andConditions:', JSON.stringify(andConditions));

  // 查询总数
  const countResult = await db.collection('process_cards').where(whereCondition).count();
  const total = countResult.total;

  // 查询数据
  const dataResult = await db.collection('process_cards')
    .where(whereCondition)
    .orderBy('create_time', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get();

  // 格式化数据
  const formattedData = dataResult.data.map(item => ({
    ...item,
    weighing_time: formatDate(item.weighing_time),
    production_date: formatDate(item.production_date),
    create_time: formatDate(item.create_time),
    update_time: formatDate(item.update_time)
  }));
  
  // 添加调试日志
  console.log('查询结果总数:', total);
  console.log('返回数据条数:', formattedData.length);
  console.log('返回数据详情:', JSON.stringify(formattedData.map(item => ({
    id: item._id,
    card_number: item.card_number,
    material_code: item.material_code,
    is_deleted: item.is_deleted
  }))));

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

// 获取工艺卡详情
async function getProcessCardDetail(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }

  const { cardId } = params;

  if (!cardId) {
    return { code: 400, message: '工艺卡ID不能为空' };
  }

  const result = await db.collection('process_cards').doc(cardId).get();

  if (result.data.length === 0) {
    return { code: 404, message: '工艺卡不存在' };
  }

  const card = result.data[0];

  // 格式化数据
  const formattedCard = {
    ...card,
    weighing_time: formatDate(card.weighing_time),
    production_date: formatDate(card.production_date),
    create_time: formatDate(card.create_time),
    update_time: formatDate(card.update_time)
  };

  return {
    code: 0,
    message: '查询成功',
    data: formattedCard
  };
}

// 更新工艺卡
async function updateProcessCard(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'write')) {
    return { code: 403, message: '无权限操作' };
  }

  const { cardId, ...updateData } = params;

  if (!cardId) {
    return { code: 400, message: '工艺卡ID不能为空' };
  }

  // 检查工艺卡是否存在
  const existingCard = await db.collection('process_cards').doc(cardId).get();

  if (existingCard.data.length === 0) {
    return { code: 404, message: '工艺卡不存在' };
  }

  // 验证工艺卡编号不能为空
  if (updateData.cardNumber !== undefined && !updateData.cardNumber.trim()) {
    return { code: 400, message: '工艺卡编号不能为空' };
  }

  // 更新数据 - 映射字段名（驼峰 -> 下划线）
  const now = new Date();
  const updateFields = {
    update_time: now
  };

  // 基本信息字段映射
  if (updateData.card_number !== undefined) updateFields.card_number = updateData.card_number;
  if (updateData.customer !== undefined) updateFields.customer = updateData.customer;
  if (updateData.material_code !== undefined) updateFields.material_code = updateData.material_code;
  if (updateData.product_name !== undefined) updateFields.product_name = updateData.product_name;
  if (updateData.specification !== undefined) updateFields.specification = updateData.specification;
  
  // 技术参数字段映射
  if (updateData.product_density !== undefined) updateFields.product_density = updateData.product_density;
  if (updateData.moisture_content !== undefined) updateFields.moisture_content = updateData.moisture_content;
  if (updateData.inspection_cavity !== undefined) updateFields.inspection_cavity = updateData.inspection_cavity;
  
  // 重量参数字段映射
  if (updateData.standard_weight !== undefined) updateFields.standard_weight = updateData.standard_weight;
  if (updateData.weight_lower_limit !== undefined) updateFields.weight_lower_limit = updateData.weight_lower_limit;
  if (updateData.mold_gap !== undefined) updateFields.mold_gap = updateData.mold_gap;
  if (updateData.wet_weight_upper_limit !== undefined) updateFields.wet_weight_upper_limit = updateData.wet_weight_upper_limit;
  if (updateData.wet_weight_lower_limit !== undefined) updateFields.wet_weight_lower_limit = updateData.wet_weight_lower_limit;
  
  // 称重信息字段映射
  if (updateData.weighing_time !== undefined) {
    if (updateData.weighing_time) {
      const date = new Date(updateData.weighing_time);
      if (!isNaN(date.getTime())) {
        updateFields.weighing_time = date;
      }
    } else {
      updateFields.weighing_time = null;
    }
  }
  if (updateData.actual_weight !== undefined) updateFields.actual_weight = updateData.actual_weight;
  if (updateData.operator !== undefined) updateFields.operator = updateData.operator;
  
  // 其他信息字段映射
  if (updateData.batch_number !== undefined) updateFields.batch_number = updateData.batch_number;
  if (updateData.production_date !== undefined) {
    if (updateData.production_date) {
      const date = new Date(updateData.production_date);
      if (!isNaN(date.getTime())) {
        updateFields.production_date = date;
      }
    } else {
      updateFields.production_date = null;
    }
  }
  if (updateData.status !== undefined) updateFields.status = updateData.status;
  if (updateData.quality_status !== undefined) updateFields.quality_status = updateData.quality_status;
  if (updateData.remarks !== undefined) updateFields.remarks = updateData.remarks;

  const result = await db.collection('process_cards').doc(cardId).update(updateFields);

  if (result.updated > 0) {
    return {
      code: 0,
      message: '工艺卡更新成功'
    };
  } else {
    return {
      code: 0,
      message: '工艺卡更新成功'
    };
  }
}

// 删除工艺卡
async function deleteProcessCard(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'delete')) {
    return { code: 403, message: '无权限操作' };
  }

  const { cardId } = params;

  if (!cardId) {
    return { code: 400, message: '工艺卡ID不能为空' };
  }

  // 物理删除
  const result = await db.collection('process_cards').doc(cardId).remove();

  if (result.deleted > 0) {
    return {
      code: 0,
      message: '工艺卡删除成功'
    };
  } else {
    return {
      code: 500,
      message: '工艺卡删除失败'
    };
  }
}

// 获取统计数据
async function getStatistics(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'read')) {
    return { code: 403, message: '无权限访问' };
  }

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // 总工艺卡数
  const totalCards = await db.collection('process_cards')
    .where({ is_deleted: 0 })
    .count();

  // 今日新增
  const todayCards = await db.collection('process_cards')
    .where({
      is_deleted: 0,
      create_time: dbCmd.gte(startOfToday)
    })
    .count();

  // 进行中的工艺卡
  const activeCards = await db.collection('process_cards')
    .where({
      is_deleted: 0,
      status: '生产中'
    })
    .count();

  return {
    code: 0,
    message: '查询成功',
    data: {
      totalCards: totalCards.total,
      todayCards: todayCards.total,
      activeCards: activeCards.total
    }
  };

}

// 批量导入工艺卡（参数参考 createProcessCard）
async function importProcessCards(db, dbCmd, user, params) {
  if (!checkPermission(user.role, 'write')) {
    return { code: 403, message: '无权限操作' };
  }

  const { items = [], dryRun = false } = params || {};
  if (!Array.isArray(items) || items.length === 0) {
    return { code: 400, message: 'items 不能为空' };
  }

  const results = [];
  let success = 0, failed = 0;

  for (let i = 0; i < items.length; i++) {
    const row = items[i] || {};

    // 组装与 createProcessCard 相同的参数命名
    const payload = {
      cardNumber: row.cardNumber || row.card_number,
      customer: row.customer,
      materialCode: row.materialCode || row.material_code,
      productDensity: row.productDensity ?? row.product_density,
      moistureContent: row.moistureContent ?? row.moisture_content,
      inspectionCavity: row.inspectionCavity ?? row.inspection_cavity,
      standardWeight: row.standardWeight ?? row.standard_weight,
      weightLowerLimit: row.weightLowerLimit ?? row.weight_lower_limit,
      wetWeightUpperLimit: row.wetWeightUpperLimit ?? row.wet_weight_upper_limit,
      wetWeightLowerLimit: row.wetWeightLowerLimit ?? row.wet_weight_lower_limit,
      weighingTime: row.weighingTime ?? row.weighing_time,
      actualWeight: row.actualWeight ?? row.actual_weight,
      productName: row.productName ?? row.product_name,
      specification: row.specification,
      batchNumber: row.batchNumber ?? row.batch_number,
      productionDate: row.productionDate ?? row.production_date,
      operator: row.operator,
      qualityStatus: row.qualityStatus ?? row.quality_status,
      remarks: row.remarks
    };

    // 基本校验
    if (!payload.cardNumber || !payload.customer || !payload.materialCode || payload.productDensity === undefined) {
      failed++;
      results.push({ index: i, cardNumber: payload.cardNumber, ok: false, reason: '必填字段缺失(cardNumber/customer/materialCode/productDensity)' });
      continue;
    }

    try {
      // 注意：工艺卡编号允许重复，直接新增，不做查重检查
      
      // 新增
      if (dryRun) {
        success++;
        results.push({ index: i, cardNumber: payload.cardNumber, ok: true, dryRun: true, action: 'create' });
      } else {
        const createRes = await createProcessCard(db, dbCmd, user, payload);
        if (createRes.code === 0) {
          success++;
          results.push({ index: i, cardNumber: payload.cardNumber, ok: true, action: 'created', cardId: createRes.data.cardId });
        } else {
          failed++;
          results.push({ index: i, cardNumber: payload.cardNumber, ok: false, reason: createRes.message || '创建失败' });
        }
      }
    } catch (e) {
      failed++;
      results.push({ index: i, cardNumber: payload.cardNumber, ok: false, reason: e.message || String(e) });
    }
  }

  return {
    code: 0,
    message: '导入完成',
    data: {
      total: items.length, success, failed, dryRun, results
    }
  };
}


