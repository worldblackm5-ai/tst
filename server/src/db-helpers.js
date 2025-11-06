import { db } from '../db.js';
import { users, userProfiles, subscriptions, courses, lessons, lessonProgress, aiChatHistory } from '../../shared/schema.js';
import { eq, and, lt, sql } from 'drizzle-orm';

export const dbHelpers = {
  // User operations
  async getUserByEmail(email) {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0] || null;
  },

  async getUserById(id) {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0] || null;
  },

  async createUser({ name, email, passwordHash, role = 'user' }) {
    const result = await db.insert(users).values({
      name,
      email,
      passwordHash,
      role,
    }).returning();
    return result[0];
  },

  async updateUser(id, updates) {
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return result[0];
  },

  // User Profile operations
  async getUserProfile(userId) {
    const result = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        profileImageUrl: userProfiles.profileImageUrl,
        bio: userProfiles.bio,
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .where(eq(users.id, userId))
      .limit(1);
    return result[0] || null;
  },

  async createUserProfile(userId) {
    const result = await db.insert(userProfiles).values({ userId }).returning();
    return result[0];
  },

  async updateUserProfile(userId, { bio, profileImageUrl }) {
    const existing = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
    
    if (existing.length > 0) {
      const updates = {};
      if (bio !== undefined) updates.bio = bio;
      if (profileImageUrl !== undefined) updates.profileImageUrl = profileImageUrl;
      
      const result = await db.update(userProfiles)
        .set(updates)
        .where(eq(userProfiles.userId, userId))
        .returning();
      return result[0];
    } else {
      const result = await db.insert(userProfiles).values({
        userId,
        bio: bio || null,
        profileImageUrl: profileImageUrl || null,
      }).returning();
      return result[0];
    }
  },

  // Subscription operations
  async getSubscription(userId) {
    const result = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
    return result[0] || null;
  },

  async updateSubscription(userId, updates) {
    const existing = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
    
    if (existing.length > 0) {
      const result = await db.update(subscriptions)
        .set(updates)
        .where(eq(subscriptions.userId, userId))
        .returning();
      return result[0];
    } else {
      const result = await db.insert(subscriptions).values({
        userId,
        ...updates,
      }).returning();
      return result[0];
    }
  },

  // Course operations
  async getAllCourses() {
    return await db.select().from(courses);
  },

  async createCourse({ title, description, thumbnailUrl }) {
    const result = await db.insert(courses).values({ title, description, thumbnailUrl }).returning();
    return result[0];
  },

  async updateCourse(id, { title, description, thumbnailUrl }) {
    const result = await db.update(courses)
      .set({ title, description, thumbnailUrl })
      .where(eq(courses.id, id))
      .returning();
    return result[0];
  },

  async deleteCourse(id) {
    await db.delete(courses).where(eq(courses.id, id));
  },

  // Lesson operations
  async getLessonsByCourse(courseId) {
    return await db.select().from(lessons).where(eq(lessons.courseId, courseId)).orderBy(lessons.orderIndex);
  },

  async createLesson({ courseId, title, description, youtubeVideoId, orderIndex }) {
    const result = await db.insert(lessons).values({ 
      courseId, 
      title, 
      description, 
      youtubeVideoId, 
      orderIndex 
    }).returning();
    return result[0];
  },

  async updateLesson(id, { title, description, youtubeVideoId, orderIndex }) {
    const result = await db.update(lessons)
      .set({ title, description, youtubeVideoId, orderIndex })
      .where(eq(lessons.id, id))
      .returning();
    return result[0];
  },

  async deleteLesson(id) {
    await db.delete(lessons).where(eq(lessons.id, id));
  },

  async getLessonsWithProgress(userId, courseId) {
    const result = await db.select({
      id: lessons.id,
      courseId: lessons.courseId,
      title: lessons.title,
      description: lessons.description,
      youtubeVideoId: lessons.youtubeVideoId,
      orderIndex: lessons.orderIndex,
      createdAt: lessons.createdAt,
      completed: sql`COALESCE(${lessonProgress.completed}, false)`,
    })
    .from(lessons)
    .leftJoin(lessonProgress, 
      and(
        eq(lessonProgress.lessonId, lessons.id),
        eq(lessonProgress.userId, userId)
      )
    )
    .where(eq(lessons.courseId, courseId))
    .orderBy(lessons.orderIndex, lessons.id);
    return result;
  },

  async getLessonById(id) {
    const result = await db.select().from(lessons).where(eq(lessons.id, id)).limit(1);
    return result[0];
  },

  // Lesson Progress operations
  async getLessonProgress(userId, lessonId) {
    const result = await db.select().from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
      .limit(1);
    return result[0];
  },

  async getIncompletePreviousLessons(userId, courseId, orderIndex) {
    const result = await db.select({ count: sql`count(*)` })
      .from(lessons)
      .leftJoin(lessonProgress, 
        and(
          eq(lessonProgress.lessonId, lessons.id),
          eq(lessonProgress.userId, userId)
        )
      )
      .where(
        and(
          eq(lessons.courseId, courseId),
          lt(lessons.orderIndex, orderIndex),
          sql`(${lessonProgress.completed} IS NULL OR ${lessonProgress.completed} = false)`
        )
      );
    return parseInt(result[0]?.count || '0');
  },

  async markLessonComplete(userId, lessonId) {
    const existing = await this.getLessonProgress(userId, lessonId);
    
    if (existing) {
      const result = await db.update(lessonProgress)
        .set({ completed: true, completedAt: new Date() })
        .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
        .returning();
      return result[0];
    } else {
      const result = await db.insert(lessonProgress)
        .values({ userId, lessonId, completed: true, completedAt: new Date() })
        .returning();
      return result[0];
    }
  },

  // AI Chat History operations
  async getChatHistory(userId, agentType) {
    return await db.select().from(aiChatHistory)
      .where(and(eq(aiChatHistory.userId, userId), eq(aiChatHistory.agentType, agentType)))
      .orderBy(aiChatHistory.createdAt)
      .limit(100);
  },

  async saveChatMessage(userId, agentType, role, content, imageUrl = null) {
    const result = await db.insert(aiChatHistory).values({
      userId,
      agentType,
      role,
      content,
      imageUrl,
    }).returning();
    return result[0];
  },
};
