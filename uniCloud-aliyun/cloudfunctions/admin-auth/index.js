'use strict';

const crypto = require('crypto');

// JWT密钥，实际项目中应该使用环境变量
const JWT_SECRET = 'your-jwt-secret-key-change-in-production';

// 简单的JWT实现（避免依赖问题）
function createToken(payload) {
  const header = {
    typ: 'JWT',
    alg: 'HS256'
  };

  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function verifyToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, payload, signature] = parts;

    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');

    if (signature !== expectedSignature) return null;

    return JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch (error) {
    return null;
  }
}

// 密码加密
function encryptPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// 这些函数已经在上面定义了，删除重复定义

// 验证用户名格式
function validateUsername(username) {
  if (!username || typeof username !== 'string') {
    return { valid: false, message: '用户名不能为空' };
  }
  if (username.length < 3 || username.length > 20) {
    return { valid: false, message: '用户名长度必须在3-20位之间' };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return { valid: false, message: '用户名只能包含字母、数字和下划线' };
  }
  return { valid: true };
}

// 验证邮箱格式
function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, message: '邮箱不能为空' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, message: '邮箱格式不正确' };
  }
  return { valid: true };
}

// 验证手机号格式
function validatePhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, message: '手机号不能为空' };
  }
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return { valid: false, message: '手机号格式不正确' };
  }
  return { valid: true };
}

// 验证密码格式
function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: '密码不能为空' };
  }
  if (password.length < 6 || password.length > 20) {
    return { valid: false, message: '密码长度必须在6-20位之间' };
  }
  return { valid: true };
}

// 验证密码格式
function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: '密码不能为空' };
  }
  if (password.length < 6) {
    return { valid: false, message: '密码长度不能少于6位' };
  }
  return { valid: true };
}

exports.main = async (event, context) => {
  const { action, ...params } = event;
  const db = uniCloud.database();
  const adminUsersCollection = db.collection('admin_users');
  
  try {
    switch (action) {
      case 'test':
        return {
          code: 0,
          message: '云函数正常工作',
          data: {
            timestamp: new Date().toISOString(),
            params: params
          }
        };
      case 'register':
        return await handleRegister(adminUsersCollection, params);
      case 'login':
        return await handleLogin(adminUsersCollection, params);
      case 'verify':
        return await handleVerify(params);
      case 'getUserInfo':
        return await handleGetUserInfo(adminUsersCollection, params);
      case 'updateProfile':
        return await handleUpdateProfile(adminUsersCollection, params);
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
      message: '服务器内部错误',
      error: error.message
    };
  }
};

// 处理注册
async function handleRegister(collection, params) {
  const { username, email, phone, realName, password } = params;
  
  // 参数验证
  const usernameValidation = validateUsername(username);
  if (!usernameValidation.valid) {
    return { code: 400, message: usernameValidation.message };
  }
  
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return { code: 400, message: emailValidation.message };
  }
  
  const phoneValidation = validatePhone(phone);
  if (!phoneValidation.valid) {
    return { code: 400, message: phoneValidation.message };
  }
  
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    return { code: 400, message: passwordValidation.message };
  }
  
  if (!realName || realName.trim().length === 0) {
    return { code: 400, message: '真实姓名不能为空' };
  }
  
  // 检查用户名是否已存在
  const existingUser = await collection.where({
    username: username
  }).get();
  
  if (existingUser.data.length > 0) {
    return { code: 400, message: '用户名已存在' };
  }
  
  // 检查邮箱是否已存在
  const existingEmail = await collection.where({
    email: email
  }).get();
  
  if (existingEmail.data.length > 0) {
    return { code: 400, message: '邮箱已被注册' };
  }
  
  // 创建新用户
  const hashedPassword = encryptPassword(password);
  const now = new Date();
  
  const newUser = {
    username: username,
    password: hashedPassword,
    email: email,
    phone: phone,
    real_name: realName.trim(),
    role: 'admin', // 默认角色
    permissions: [],
    status: 1, // 启用状态
    avatar: '',
    last_login_time: null,
    last_login_ip: '',
    login_count: 0,
    create_time: now,
    update_time: now
  };
  
  const result = await collection.add(newUser);
  
  if (result.id) {
    return {
      code: 0,
      message: '注册成功',
      data: {
        userId: result.id
      }
    };
  } else {
    return {
      code: 500,
      message: '注册失败，请重试'
    };
  }
}

// 处理登录
async function handleLogin(collection, params) {
  const { username, password } = params;
  
  // 参数验证
  if (!username || !password) {
    return { code: 400, message: '用户名和密码不能为空' };
  }
  
  // 查找用户
  const userResult = await collection.where({
    username: username
  }).get();
  
  if (userResult.data.length === 0) {
    return { code: 400, message: '用户名或密码错误' };
  }
  
  const user = userResult.data[0];
  
  // 检查账号状态
  if (user.status !== 1) {
    return { code: 400, message: '账号已被禁用，请联系管理员' };
  }
  
  // 验证密码
  const hashedPassword = encryptPassword(password);
  if (user.password !== hashedPassword) {
    return { code: 400, message: '用户名或密码错误' };
  }
  
  // 更新登录信息
  const now = new Date();
  await collection.doc(user._id).update({
    last_login_time: now,
    login_count: user.login_count + 1,
    update_time: now
  });
  
  // 生成Token
  const tokenPayload = {
    userId: user._id,
    username: user.username,
    role: user.role
  };
  const token = createToken(tokenPayload);
  
  // 返回用户信息（不包含密码）
  const userInfo = {
    userId: user._id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    realName: user.real_name,
    role: user.role,
    permissions: user.permissions,
    avatar: user.avatar,
    status: user.status
  };
  
  return {
    code: 0,
    message: '登录成功',
    data: {
      token: token,
      userInfo: userInfo
    }
  };
}

// 处理Token验证
async function handleVerify(params) {
  const { token } = params;
  
  if (!token) {
    return { code: 400, message: 'Token不能为空' };
  }
  
  const decoded = verifyToken(token);
  if (!decoded) {
    return { code: 401, message: 'Token无效或已过期' };
  }
  
  return {
    code: 0,
    message: 'Token验证成功',
    data: decoded
  };
}

// 获取用户信息
async function handleGetUserInfo(collection, params) {
  const { userId } = params;
  
  if (!userId) {
    return { code: 400, message: '用户ID不能为空' };
  }
  
  const userResult = await collection.doc(userId).get();
  
  if (userResult.data.length === 0) {
    return { code: 404, message: '用户不存在' };
  }
  
  const user = userResult.data[0];
  
  // 返回用户信息（不包含密码）
  const userInfo = {
    userId: user._id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    realName: user.real_name,
    role: user.role,
    permissions: user.permissions,
    avatar: user.avatar,
    status: user.status,
    lastLoginTime: user.last_login_time,
    loginCount: user.login_count,
    createTime: user.create_time
  };
  
  return {
    code: 0,
    message: '获取用户信息成功',
    data: userInfo
  };
}

// 更新用户资料
async function handleUpdateProfile(collection, params) {
  const { userId, email, phone, realName, avatar } = params;
  
  if (!userId) {
    return { code: 400, message: '用户ID不能为空' };
  }
  
  const updateData = {
    update_time: new Date()
  };
  
  // 验证并更新邮箱
  if (email !== undefined) {
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return { code: 400, message: emailValidation.message };
    }
    
    // 检查邮箱是否被其他用户使用
    const existingEmail = await collection.where({
      email: email,
      _id: db.command.neq(userId)
    }).get();
    
    if (existingEmail.data.length > 0) {
      return { code: 400, message: '邮箱已被其他用户使用' };
    }
    
    updateData.email = email;
  }
  
  // 验证并更新手机号
  if (phone !== undefined) {
    const phoneValidation = validatePhone(phone);
    if (!phoneValidation.valid) {
      return { code: 400, message: phoneValidation.message };
    }
    updateData.phone = phone;
  }
  
  // 更新真实姓名
  if (realName !== undefined) {
    if (!realName || realName.trim().length === 0) {
      return { code: 400, message: '真实姓名不能为空' };
    }
    updateData.real_name = realName.trim();
  }
  
  // 更新头像
  if (avatar !== undefined) {
    updateData.avatar = avatar;
  }
  
  const result = await collection.doc(userId).update(updateData);
  
  if (result.updated > 0) {
    return {
      code: 0,
      message: '更新成功'
    };
  } else {
    return {
      code: 500,
      message: '更新失败'
    };
  }
}
