const bcrypt = require('bcryptjs');
const prisma = require('../config/db');

// 1. Dashboard Metrics (Total Users, Stores, Ratings)
const getDashboardMetrics = async (req, res) => {
  try {
    const [totalUsers, totalStores, totalRatings] = await Promise.all([
      prisma.user.count(),
      prisma.store.count(),
      prisma.rating.count()
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalStores,
        totalRatings
      }
    });
  } catch (error) {
    console.error('Admin Metrics Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch metrics.' });
  }
};

// 2. Add New User (Admin can create USER, ADMIN, or STORE_OWNER)
const createUser = async (req, res) => {
  try {
    const { name, email, password, address, role } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already in use.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        address,
        role: role || 'USER'
      },
      select: { id: true, name: true, email: true, role: true, address: true, createdAt: true }
    });

    return res.status(201).json({
      success: true,
      message: 'User created successfully.',
      user: newUser
    });
  } catch (error) {
    console.error('Admin Create User Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create user.' });
  }
};

// 3. Add New Store
const createStore = async (req, res) => {
  try {
    const { name, email, address, ownerId } = req.body;

    const existingStore = await prisma.store.findUnique({ where: { email } });
    if (existingStore) {
      return res.status(409).json({ success: false, message: 'Store email already exists.' });
    }

    // Check if ownerId exists and is a STORE_OWNER
    if (ownerId) {
      const owner = await prisma.user.findUnique({ where: { id: parseInt(ownerId) } });
      if (!owner || owner.role !== 'STORE_OWNER') {
        return res.status(400).json({ success: false, message: 'Invalid store owner ID or role.' });
      }
    }

    const newStore = await prisma.store.create({
      data: {
        name,
        email,
        address,
        ownerId: ownerId ? parseInt(ownerId) : null
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Store created successfully.',
      store: newStore
    });
  } catch (error) {
    console.error('Admin Create Store Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create store.' });
  }
};

// 4. Get All Users (with Search, Filter by Role, Sorting & Store Owner Rating)
const getAllUsers = async (req, res) => {
  try {
    const { search, role, sortBy = 'createdAt', order = 'desc' } = req.query;

    const where = {};
    if (role && ['ADMIN', 'USER', 'STORE_OWNER'].includes(role)) {
      where.role = role;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } }
      ];
    }

    const validSortFields = ['name', 'email', 'address', 'role', 'createdAt'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const users = await prisma.user.findMany({
      where,
      orderBy: { [sortField]: sortOrder },
      select: {
        id: true,
        name: true,
        email: true,
        address: true,
        role: true,
        createdAt: true,
        ownedStore: {
          select: {
            id: true,
            name: true,
            ratings: {
              select: { rating: true }
            }
          }
        }
      }
    });

    // Format output & calculate Store Owner Rating
    const formattedUsers = users.map((u) => {
      let storeRating = null;
      if (u.role === 'STORE_OWNER' && u.ownedStore) {
        const ratings = u.ownedStore.ratings;
        if (ratings.length > 0) {
          const avg = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
          storeRating = parseFloat(avg.toFixed(1));
        } else {
          storeRating = 0;
        }
      }

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        address: u.address,
        role: u.role,
        createdAt: u.createdAt,
        store: u.ownedStore ? { id: u.ownedStore.id, name: u.ownedStore.name, rating: storeRating } : null
      };
    });

    return res.status(200).json({ success: true, data: formattedUsers });
  } catch (error) {
    console.error('Get Users Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

// 5. Get All Stores (with Search, Sorting, and Overall Rating)
const getAllStores = async (req, res) => {
  try {
    const { search, sortBy = 'createdAt', order = 'desc' } = req.query;

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } }
      ];
    }

    const validSortFields = ['name', 'email', 'address', 'createdAt'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const stores = await prisma.store.findMany({
      where,
      orderBy: { [sortField]: sortOrder },
      include: {
        ratings: { select: { rating: true } },
        owner: { select: { id: true, name: true, email: true } }
      }
    });

    const formattedStores = stores.map((s) => {
      const totalRatings = s.ratings.length;
      const avgRating = totalRatings > 0 
        ? parseFloat((s.ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(1)) 
        : 0;

      return {
        id: s.id,
        name: s.name,
        email: s.email,
        address: s.address,
        overallRating: avgRating,
        totalRatings,
        owner: s.owner
      };
    });

    return res.status(200).json({ success: true, data: formattedStores });
  } catch (error) {
    console.error('Get Stores Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch stores.' });
  }
};

module.exports = {
  getDashboardMetrics,
  createUser,
  createStore,
  getAllUsers,
  getAllStores
};