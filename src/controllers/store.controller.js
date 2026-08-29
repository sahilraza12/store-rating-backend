const prisma = require('../config/db');

// 1. Get Stores for Normal User (with Search, Overall Rating, and My Submitted Rating)
const getUserStoreList = async (req, res) => {
  try {
    const { search } = req.query;
    const userId = req.user.id;

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } }
      ];
    }

    const stores = await prisma.store.findMany({
      where,
      include: {
        ratings: true
      },
      orderBy: { name: 'asc' }
    });

    const responseData = stores.map((store) => {
      const ratings = store.ratings;
      const totalRatings = ratings.length;
      const avgRating = totalRatings > 0
        ? parseFloat((ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(1))
        : 0;

      const myRatingObj = ratings.find((r) => r.userId === userId);

      return {
        id: store.id,
        name: store.name,
        address: store.address,
        overallRating: avgRating,
        totalRatingsCount: totalRatings,
        userSubmittedRating: myRatingObj ? myRatingObj.rating : null
      };
    });

    return res.status(200).json({ success: true, data: responseData });
  } catch (error) {
    console.error('User Store List Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch store listings.' });
  }
};

// 2. Submit / Modify Rating (1 to 5)
const submitOrUpdateRating = async (req, res) => {
  try {
    const { storeId, rating } = req.body;
    const userId = req.user.id;

    const parsedRating = parseInt(rating);
    const parsedStoreId = parseInt(storeId);

    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5.' });
    }

    // Check if store exists
    const storeExists = await prisma.store.findUnique({ where: { id: parsedStoreId } });
    if (!storeExists) {
      return res.status(404).json({ success: false, message: 'Store not found.' });
    }

    // Upsert Rating (Create if new, Update if already exists)
    const savedRating = await prisma.rating.upsert({
      where: {
        user_store_rating_unique: {
          userId,
          storeId: parsedStoreId
        }
      },
      update: {
        rating: parsedRating
      },
      create: {
        userId,
        storeId: parsedStoreId,
        rating: parsedRating
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Rating submitted successfully.',
      data: savedRating
    });
  } catch (error) {
    console.error('Submit Rating Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit rating.' });
  }
};

// 3. Store Owner Dashboard (Average Rating & Reviewer Users List)
const getStoreOwnerDashboard = async (req, res) => {
  try {
    const ownerId = req.user.id;

    const store = await prisma.store.findUnique({
      where: { ownerId },
      include: {
        ratings: {
          include: {
            user: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { updatedAt: 'desc' }
        }
      }
    });

    if (!store) {
      return res.status(404).json({ success: false, message: 'No store linked to this owner account.' });
    }

    const totalRatings = store.ratings.length;
    const avgRating = totalRatings > 0
      ? parseFloat((store.ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(1))
      : 0;

    const reviewers = store.ratings.map((r) => ({
      userId: r.user.id,
      userName: r.user.name,
      userEmail: r.user.email,
      rating: r.rating,
      submittedAt: r.updatedAt
    }));

    return res.status(200).json({
      success: true,
      data: {
        storeId: store.id,
        storeName: store.name,
        storeAddress: store.address,
        averageRating: avgRating,
        totalRatings,
        reviewers
      }
    });
  } catch (error) {
    console.error('Owner Dashboard Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load store owner dashboard.' });
  }
};

module.exports = {
  getUserStoreList,
  submitOrUpdateRating,
  getStoreOwnerDashboard
};