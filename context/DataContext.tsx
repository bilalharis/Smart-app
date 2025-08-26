import React, { createContext, useState, ReactNode } from 'react';
import { Assessment, AssessmentResult, LessonPlan, LessonSubmission, Notification, Role, AssessmentSubmission, CustomLesson, CustomLessonSubmission } from '../types';
import { mockAssessments, mockAssessmentResults, mockLessonSubmissions, mockNotifications, mockUsers, mockLessonPlans, mockAssessmentSubmissions, mockCustomLessons, mockCustomLessonSubmissions } from '../data/mockData';

interface DataContextType {
  assessments: Assessment[];
  assessmentResults: AssessmentResult[];
  assessmentSubmissions: AssessmentSubmission[];
  lessonPlans: LessonPlan[];
  lessonSubmissions: LessonSubmission[];
  notifications: Notification[];
  customLessons: CustomLesson[];
  customLessonSubmissions: CustomLessonSubmission[];
  addAssessment: (assessment: Assessment) => void;
  addAssessmentResult: (result: Omit<AssessmentResult, 'resultId'>, studentName: string, assessmentTitle: string) => void;
  addAssessmentSubmission: (submissionData: Omit<AssessmentSubmission, 'submissionId' | 'status' | 'score'>) => void;
  gradeAssessment: (submissionId: string, score: number) => void;
  addLessonSubmission: (submission: Omit<LessonSubmission, 'submissionId' | 'timestamp'>, studentName: string, assessmentTitle: string) => void;
  addLessonPlan: (plan: LessonPlan) => void;
  gradeSubmission: (submissionId: string, grade: 'approved' | 'needs_revision', feedback: string) => void;
  readNotification: (notificationId: string) => void;
  addCustomLesson: (lesson: Omit<CustomLesson, 'lessonId'>) => void;
  addCustomLessonSubmission: (submission: Omit<CustomLessonSubmission, 'submissionId' | 'status' | 'timestamp'>) => void;
  gradeCustomLessonSubmission: (submissionId: string, grade: number, feedback: string) => void;
}

export const DataContext = createContext<DataContextType | null>(null);

interface DataProviderProps {
  children: ReactNode;
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
  const [assessments, setAssessments] = useState<Assessment[]>(mockAssessments);
  const [assessmentResults, setAssessmentResults] = useState<AssessmentResult[]>(mockAssessmentResults);
  const [assessmentSubmissions, setAssessmentSubmissions] = useState<AssessmentSubmission[]>(mockAssessmentSubmissions);
  const [lessonSubmissions, setLessonSubmissions] = useState<LessonSubmission[]>(mockLessonSubmissions);
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>(mockLessonPlans);
  const [customLessons, setCustomLessons] = useState<CustomLesson[]>(mockCustomLessons);
  const [customLessonSubmissions, setCustomLessonSubmissions] = useState<CustomLessonSubmission[]>(mockCustomLessonSubmissions);


  const addNotification = (notification: Omit<Notification, 'id'>) => {
    setNotifications(prev => [{...notification, id: `notif-${Date.now()}`}, ...prev]);
  }

  const addAssessment = (assessment: Assessment) => {
    setAssessments(prev => [...prev, assessment]);
  };

  const addAssessmentResult = (resultData: Omit<AssessmentResult, 'resultId'>, studentName: string, assessmentTitle: string) => {
    if (assessmentResults.some(r => r.assessmentId === resultData.assessmentId && r.studentId === resultData.studentId)) {
        console.warn("Student has already a result for this assessment.");
        return;
    }
    const result = { ...resultData, resultId: `result-${Date.now()}`};
    setAssessmentResults(prev => [...prev, result]);

    const student = mockUsers.find(s => s.userId === result.studentId);
    if (!student) return;

    const parent = mockUsers.find(u => u.role === Role.PARENT && u.childIds?.includes(result.studentId));

    if (parent) {
        addNotification({
            userId: parent.userId,
            message: `Your child, ${studentName}, scored ${result.score}% on ${assessmentTitle}.`,
            isRead: false,
        });
    }
  };

  const addAssessmentSubmission = (submissionData: Omit<AssessmentSubmission, 'submissionId' | 'status' | 'score'>) => {
      const student = mockUsers.find(s => s.userId === submissionData.studentId);
      const assessment = assessments.find(a => a.assessmentId === submissionData.assessmentId);
      if (!student || !assessment) return;

      const newSubmission: AssessmentSubmission = {
          ...submissionData,
          submissionId: `assess-sub-${Date.now()}`,
          status: 'pending',
      };
      setAssessmentSubmissions(prev => [...prev, newSubmission]);

      const teacher = mockUsers.find(u => u.role === Role.TEACHER && u.userId === assessment.teacherId);
      if (teacher) {
          addNotification({
              userId: teacher.userId,
              message: `${student.name} has submitted "${assessment.title}" for grading.`,
              isRead: false,
          });
      }
  };

  const gradeAssessment = (submissionId: string, score: number) => {
      const submission = assessmentSubmissions.find(s => s.submissionId === submissionId);
      if (!submission) return;

      setAssessmentSubmissions(prev => 
          prev.map(s => s.submissionId === submissionId ? { ...s, status: 'graded', score } : s)
      );

      const student = mockUsers.find(u => u.userId === submission.studentId);
      const assessment = assessments.find(a => a.assessmentId === submission.assessmentId);
      if (!student || !assessment) return;

      addAssessmentResult({
          assessmentId: submission.assessmentId,
          studentId: submission.studentId,
          score,
          timestamp: Date.now(),
      }, student.name, assessment.title);
  };

  const addLessonSubmission = (submissionData: Omit<LessonSubmission, 'submissionId' | 'timestamp'>, studentName: string, assessmentTitle: string) => {
      const submission = { ...submissionData, submissionId: `sub-${Date.now()}`, timestamp: Date.now() };
      setLessonSubmissions(prev => [...prev, submission]);

      const student = mockUsers.find(s => s.userId === submission.studentId);
      const assessment = assessments.find(a => a.assessmentId === submission.assessmentId);
      if (!student || !assessment) return;

      const teacher = mockUsers.find(u => u.role === Role.TEACHER && u.userId === assessment.teacherId);
      const parent = mockUsers.find(u => u.role === Role.PARENT && u.childIds?.includes(submission.studentId));

      if (teacher) {
        addNotification({
            userId: teacher.userId,
            message: `${studentName} submitted a task for ${assessmentTitle}.`,
            isRead: false,
        });
      }
      if (parent) {
        addNotification({
            userId: parent.userId,
            message: `Your child, ${studentName}, submitted a task for ${assessmentTitle}.`,
            isRead: false,
        });
      }
  };

  const addLessonPlan = (plan: LessonPlan) => {
    setLessonPlans(prev => {
        const existingPlanIndex = prev.findIndex(p => p.planId === plan.planId);
        if (existingPlanIndex > -1) {
            const newPlans = [...prev];
            newPlans[existingPlanIndex] = plan;
            return newPlans;
        }
        return [...prev, plan];
    });
  };
  
  const gradeSubmission = (submissionId: string, grade: 'approved' | 'needs_revision', feedback: string) => {
    setLessonSubmissions(prev => prev.map(s => s.submissionId === submissionId ? {...s, status: 'graded', grade, feedback} : s));
  };

  const readNotification = (notificationId: string) => {
    setNotifications(prev => prev.map(n => n.id === notificationId ? {...n, isRead: true} : n));
  };
  
  const addCustomLesson = (lessonData: Omit<CustomLesson, 'lessonId'>) => {
    const newLesson = { ...lessonData, lessonId: `clesson-${Date.now()}`};
    setCustomLessons(prev => [...prev, newLesson]);
    // Notify assigned students and their parents
    newLesson.assignedStudentIds.forEach(studentId => {
        const student = mockUsers.find(u => u.userId === studentId);
        if(!student) return;
        const parent = mockUsers.find(p => p.role === Role.PARENT && p.childIds?.includes(studentId));
        if (parent) {
            addNotification({ userId: parent.userId, message: `Your child, ${student.name}, has a new lesson: ${newLesson.title}`, isRead: false });
        }
    });
  };
  
  const addCustomLessonSubmission = (submissionData: Omit<CustomLessonSubmission, 'submissionId' | 'status' | 'timestamp'>) => {
      const newSubmission = { ...submissionData, submissionId: `clsub-${Date.now()}`, status: 'submitted' as const, timestamp: Date.now() };
      setCustomLessonSubmissions(prev => [...prev, newSubmission]);
      
      const lesson = customLessons.find(l => l.lessonId === newSubmission.lessonId);
      const student = mockUsers.find(u => u.userId === newSubmission.studentId);
      if(!lesson || !student) return;

      const teacher = mockUsers.find(t => t.userId === lesson.teacherId);
      if(teacher) {
          addNotification({ userId: teacher.userId, message: `${student.name} submitted the lesson "${lesson.title}".`, isRead: false});
      }
  };

  const gradeCustomLessonSubmission = (submissionId: string, grade: number, feedback: string) => {
      setCustomLessonSubmissions(prev => 
          prev.map(s => s.submissionId === submissionId ? {...s, status: 'graded', grade, feedback} : s)
      );

      const submission = customLessonSubmissions.find(s => s.submissionId === submissionId);
      if (!submission) return;
      
      const lesson = customLessons.find(l => l.lessonId === submission.lessonId);
      const student = mockUsers.find(u => u.userId === submission.studentId);
       if(!lesson || !student) return;

      const parent = mockUsers.find(p => p.role === Role.PARENT && p.childIds?.includes(student.userId));
      if (parent) {
          addNotification({ userId: parent.userId, message: `Your child, ${student.name}, was graded ${grade}% on the lesson "${lesson.title}".`, isRead: false });
      }
  };


  return (
    <DataContext.Provider value={{ assessments, assessmentResults, assessmentSubmissions, lessonPlans, lessonSubmissions, notifications, customLessons, customLessonSubmissions, addAssessment, addAssessmentResult, addAssessmentSubmission, gradeAssessment, addLessonSubmission, addLessonPlan, gradeSubmission, readNotification, addCustomLesson, addCustomLessonSubmission, gradeCustomLessonSubmission }}>
      {children}
    </DataContext.Provider>
  );
};