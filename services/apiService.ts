// services/apiService.ts

// This service abstracts all data access for the application.
// Currently, it's wired to use the local IndexedDB via `databaseService`.
// To switch to a Google Cloud backend:
// 1. Replace the `databaseService` function bodies with `fetch` calls to your API endpoints.
// 2. The rest of the application that uses this service will work without changes.

import { LearningModule, ChapterProgress, StudentQuestion, PerformanceRecord, AIFeedback, LearningStreak, User } from '../types';
import * as db from './databaseService';

// --- User Management ---

export const findUserByEmail = async (email: string): Promise<User | null> => {
    // FUTURE: return fetch(`/api/users?email=${email}`).then(res => res.json());
    return db.findUserByEmail(email);
};

export const findUserById = async (id: number): Promise<User | null> => {
    // FUTURE: return fetch(`/api/users/${id}`).then(res => res.json());
    return db.findUserById(id);
};

export const addUser = async (user: User): Promise<void> => {
    // FUTURE: return fetch('/api/users', { method: 'POST', body: JSON.stringify(user) });
    return db.addUser(user);
};

export const getAllUsers = async (): Promise<User[]> => {
    // FUTURE: return fetch('/api/users').then(res => res.json());
    return db.getAllUsers();
};

// --- Learning Content ---

export const getLearningModule = async (key: string): Promise<LearningModule | null> => {
    // FUTURE: return fetch(`/api/modules/${key}`).then(res => res.json());
    return db.getDoc<LearningModule>('modules', key);
};

export const saveLearningModule = async (key: string, data: LearningModule): Promise<void> => {
    // FUTURE: return fetch(`/api/modules/${key}`, { method: 'POST', body: JSON.stringify(data) });
    await db.setDoc<LearningModule>('modules', key, data);
};

// --- Reports ---

export const getReport = async (studentId: number, userRole: 'teacher' | 'parent', language: string): Promise<string | null> => {
    const key = `report-${userRole}-${studentId}-${language}`;
    // FUTURE: return fetch(`/api/reports/${key}`).then(res => res.json());
    return db.getDoc<string>('reports', key);
}

export const saveReport = async (studentId: number, userRole: 'teacher' | 'parent', reportText: string, language: string): Promise<void> => {
    const key = `report-${userRole}-${studentId}-${language}`;
    // FUTURE: return fetch(`/api/reports/${key}`, { method: 'POST', body: JSON.stringify({ reportText }) });
    await db.setDoc<string>('reports', key, reportText);
}

// --- Student Performance & Progress ---

export const getPerformanceRecords = async (userId: number): Promise<PerformanceRecord[]> => {
    // FUTURE: return fetch(`/api/performance/${userId}`).then(res => res.json());
    type StoredPerformanceRecord = PerformanceRecord & { studentId: number };
    return await db.queryCollection<StoredPerformanceRecord>('performance', (record) => record.studentId === userId);
};

const getTodayDateString = () => new Date().toISOString().split('T')[0];
const getYesterdayDateString = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
}

export const getLearningStreak = async (userId: number): Promise<LearningStreak | null> => {
    const streakKey = `streak-${userId}`;
    // FUTURE: return fetch(`/api/streaks/${userId}`).then(res => res.json());
    const streakData = await db.getDoc<LearningStreak>('cache', streakKey);
    if (streakData && streakData.lastDate < getYesterdayDateString()) {
        return { count: 0, lastDate: streakData.lastDate };
    }
    return streakData;
}

export const savePerformanceRecord = async (userId: number, newRecord: PerformanceRecord): Promise<void> => {
    // FUTURE: return fetch(`/api/performance/${userId}`, { method: 'POST', body: JSON.stringify(newRecord) });
    const streakKey = `streak-${userId}`;
    const todayStr = getTodayDateString();
    const currentStreak = await db.getDoc<LearningStreak>('cache', streakKey);
    if (!currentStreak || currentStreak.lastDate < getYesterdayDateString()) {
        await db.setDoc<LearningStreak>('cache', streakKey, { count: 1, lastDate: todayStr });
    } else if (currentStreak.lastDate === getYesterdayDateString()) {
        await db.setDoc<LearningStreak>('cache', streakKey, { count: currentStreak.count + 1, lastDate: todayStr });
    }
    const recordToSave = { ...newRecord, studentId: userId };
    await db.addDocToCollection('performance', recordToSave);
};

export const getChapterProgress = async (key: string, language: string): Promise<ChapterProgress | null> => {
    const langKey = `${key}-${language}`;
    // FUTURE: return fetch(`/api/progress/${langKey}`).then(res => res.json());
    return db.getDoc<ChapterProgress>('progress', langKey);
};

export const saveChapterProgress = async (key: string, progress: ChapterProgress, language: string): Promise<void> => {
    const langKey = `${key}-${language}`;
    // FUTURE: return fetch(`/api/progress/${langKey}`, { method: 'POST', body: JSON.stringify(progress) });
    await db.setDoc<ChapterProgress>('progress', langKey, progress);
};

// --- Student Q&A ---

export const getStudentQuestions = async (userId: number, language: string): Promise<StudentQuestion[]> => {
    // FUTURE: return fetch(`/api/questions/${userId}?lang=${language}`).then(res => res.json());
    return await db.queryCollection<StudentQuestion>('questions', (q) => q.studentId === userId);
};

export const saveStudentQuestion = async (question: StudentQuestion, language: string): Promise<void> => {
    // FUTURE: return fetch('/api/questions', { method: 'POST', body: JSON.stringify(question) });
    await db.addDocToCollection('questions', question);
};

export const updateStudentQuestion = async (updatedQuestion: StudentQuestion, language: string): Promise<void> => {
    // FUTURE: return fetch(`/api/questions/${updatedQuestion.id}`, { method: 'PUT', body: JSON.stringify(updatedQuestion) });
    await db.updateDocInCollection('questions', updatedQuestion.id, updatedQuestion);
};

// --- Diagrams & Feedback ---

export const getDiagram = async (key: string): Promise<string | null> => {
    // FUTURE: return fetch(`/api/diagrams/${key}`).then(res => res.json());
    return db.getDoc<string>('diagrams', key);
};

export const saveDiagram = async (key: string, dataUrl: string): Promise<void> => {
    // FUTURE: return fetch(`/api/diagrams/${key}`, { method: 'POST', body: JSON.stringify({ dataUrl }) });
    await db.setDoc<string>('diagrams', key, dataUrl);
};

export const saveAIFeedback = async (feedback: AIFeedback): Promise<void> => {
    // FUTURE: return fetch('/api/feedback', { method: 'POST', body: JSON.stringify(feedback) });
    await db.addDocToCollection('feedback', feedback);
};
