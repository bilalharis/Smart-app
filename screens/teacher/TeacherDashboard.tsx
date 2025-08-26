import React, { useState, useContext, useMemo, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { DataContext } from '../../context/DataContext';
import { mockUsers } from '../../data/mockData';
import { User, Assessment, Role, AssessmentResult, LessonSubmission, AssessmentSubmission, QuestionType, CustomLessonSubmission } from '../../types';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import PerformanceMatrix from './PerformanceMatrix';
import LessonPlanner from './LessonPlanner';
import AssessmentBuilder from './AssessmentBuilder';
import CustomLessonBuilder from './CustomLessonBuilder';
import { ClipboardList, Target, PlusCircle, Bell, Mail, BarChart2, CheckCircle, XCircle, Edit, BookPlus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const NotificationsPanel = ({ teacherId }: { teacherId: string }) => {
    const dataContext = useContext(DataContext);
    const notifications = dataContext?.notifications.filter(n => n.userId === teacherId && !n.isRead) || [];

    if (notifications.length === 0) return null;

    return (
        <Card className="mb-6 bg-blue-50 border-l-4 border-royal-blue">
            <h3 className="text-lg font-bold text-royal-blue mb-2 flex items-center"><Bell className="mr-2" />New Notifications</h3>
            <ul className="space-y-2">
                {notifications.slice(0,3).map(n => (
                    <li key={n.id} className="text-sm text-gray-700">{n.message}</li>
                ))}
                 {notifications.length > 3 && <li className="text-sm font-semibold text-gray-500">...and {notifications.length-3} more</li>}
            </ul>
        </Card>
    );
};

const GradingModal = ({ submission, isOpen, onClose, onGrade }: { submission: AssessmentSubmission | null; isOpen: boolean; onClose: () => void; onGrade: (submissionId: string, score: number) => void; }) => {
    const dataContext = useContext(DataContext);
    const [marks, setMarks] = useState<{ [key: number]: boolean }>({});

    const assessment = useMemo(() => {
        return dataContext?.assessments.find(a => a.assessmentId === submission?.assessmentId);
    }, [submission, dataContext]);

    useEffect(() => {
        if (assessment) {
            const initialMarks: { [key: number]: boolean } = {};
            assessment.questions.forEach((q, index) => {
                 if (q.type === QuestionType.MULTIPLE_CHOICE) {
                    initialMarks[index] = submission?.answers[index] === q.correctOptionIndex;
                 } else {
                    initialMarks[index] = false; // Short answers must be manually marked
                 }
            });
            setMarks(initialMarks);
        }
    }, [assessment, submission]);
    
    if (!submission || !assessment) return null;

    const student = mockUsers.find(u => u.userId === submission.studentId);

    const handleMarkChange = (qIndex: number, isCorrect: boolean) => {
        setMarks(prev => ({ ...prev, [qIndex]: isCorrect }));
    };

    const handleSubmitGrade = () => {
        const correctCount = Object.values(marks).filter(Boolean).length;
        const score = Math.round((correctCount / assessment.questions.length) * 100);
        onGrade(submission.submissionId, score);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Grading: ${assessment.title} for ${student?.name}`}>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                {assessment.questions.map((q, qIndex) => (
                    <div key={qIndex} className="p-3 border rounded-lg bg-gray-50">
                        <p className="font-semibold">{qIndex + 1}. {q.questionText}</p>
                        <div className="mt-2 p-2 bg-blue-50 rounded">
                            <p className="text-sm font-bold text-royal-blue">Student's Answer:</p>
                            <p className="text-sm text-gray-700">{q.type === QuestionType.MULTIPLE_CHOICE ? (q.options?.[submission.answers[qIndex]] || 'Not answered') : submission.answers[qIndex]}</p>
                        </div>
                        {q.type === QuestionType.MULTIPLE_CHOICE && (
                             <div className="mt-1 p-2 bg-green-50 rounded">
                                <p className="text-sm font-bold text-green-700">Correct Answer:</p>
                                <p className="text-sm text-gray-700">{q.options?.[q.correctOptionIndex!]}</p>
                            </div>
                        )}
                        <div className="mt-2 text-right">
                            <label className="flex items-center justify-end space-x-2 cursor-pointer">
                                <span className="font-semibold text-sm">Mark as Correct</span>
                                <input type="checkbox" checked={marks[qIndex] || false} onChange={(e) => handleMarkChange(qIndex, e.target.checked)} className="h-5 w-5 rounded text-royal-blue focus:ring-royal-blue"/>
                            </label>
                        </div>
                    </div>
                ))}
            </div>
            <div className="mt-6 flex justify-between items-center">
                 <div className="font-bold text-lg text-royal-blue">
                    Final Score: {Math.round((Object.values(marks).filter(Boolean).length / assessment.questions.length) * 100)}%
                 </div>
                <button onClick={handleSubmitGrade} className="rounded-md bg-royal-blue px-4 py-2 text-sm font-medium text-white">Submit Grade</button>
            </div>
        </Modal>
    );
};

const CustomLessonGradingModal = ({ submission, isOpen, onClose, onGrade }: { submission: CustomLessonSubmission | null; isOpen: boolean; onClose: () => void; onGrade: (submissionId: string, grade: number, feedback: string) => void; }) => {
    const dataContext = useContext(DataContext);
    const [grade, setGrade] = useState(0);
    const [feedback, setFeedback] = useState('');

    const lesson = useMemo(() => {
        return dataContext?.customLessons.find(l => l.lessonId === submission?.lessonId);
    }, [submission, dataContext]);
    
    if (!submission || !lesson) return null;

    const student = mockUsers.find(u => u.userId === submission.studentId);

    const handleSubmit = () => {
        onGrade(submission.submissionId, grade, feedback);
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Grade Lesson: ${lesson.title} for ${student?.name}`}>
            <div className="space-y-4">
                <div>
                    <h4 className="font-bold text-gray-800">Student's Submission</h4>
                    <p className="mt-1 p-2 bg-gray-100 rounded text-gray-700 whitespace-pre-wrap">{submission.submissionContent}</p>
                    {submission.fileName && <p className="text-sm text-gray-600 mt-1">Uploaded file: {submission.fileName}</p>}
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700">Grade (out of 100)</label>
                    <input type="number" max="100" min="0" value={grade} onChange={(e) => setGrade(parseInt(e.target.value))} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Feedback</label>
                    <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
                </div>
                <div className="text-right">
                    <button onClick={handleSubmit} className="rounded-md bg-royal-blue px-4 py-2 text-sm font-medium text-white">Submit Grade</button>
                </div>
            </div>
        </Modal>
    )
};

const LessonTaskGradingModal = ({ submission, isOpen, onClose, onGrade }: { submission: LessonSubmission | null; isOpen: boolean; onClose: () => void; onGrade: (submissionId: string, grade: 'approved' | 'needs_revision', feedback: string) => void; }) => {
    const dataContext = useContext(DataContext);
    const [feedback, setFeedback] = useState('');

    const assessment = useMemo(() => {
        return dataContext?.assessments.find(a => a.assessmentId === submission?.assessmentId);
    }, [submission, dataContext]);
    
    if (!submission || !assessment) return null;

    const student = mockUsers.find(u => u.userId === submission.studentId);

    const handleGrade = (grade: 'approved' | 'needs_revision') => {
        onGrade(submission.submissionId, grade, feedback);
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Grade Task for ${assessment.title}`}>
            <div className="space-y-4">
                 <div>
                    <h4 className="font-bold text-gray-800">Student: {student?.name}</h4>
                 </div>
                <div>
                    <h4 className="font-bold text-gray-800">Student's Submission</h4>
                    <p className="mt-1 p-2 bg-gray-100 rounded text-gray-700 whitespace-pre-wrap">{submission.submissionContent || 'No text content submitted.'}</p>
                    {submission.fileName && <p className="text-sm text-gray-600 mt-1">Uploaded file: {submission.fileName}</p>}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Feedback</label>
                    <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" placeholder="Provide feedback to the student..."/>
                </div>
                <div className="flex justify-end space-x-2">
                    <button onClick={() => handleGrade('needs_revision')} className="text-sm bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 flex items-center"><XCircle size={16} className="mr-1"/>Needs Revision</button>
                    <button onClick={() => handleGrade('approved')} className="text-sm bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 flex items-center"><CheckCircle size={16} className="mr-1"/>Approve</button>
                </div>
            </div>
        </Modal>
    )
};


const AssessmentGrader = ({ classId, onStartGrade }: { classId: string; onStartGrade: (submission: AssessmentSubmission) => void; }) => {
    const dataContext = useContext(DataContext);
    const submissions = dataContext?.assessmentSubmissions.filter(s => s.status === 'pending' && mockUsers.find(u => u.userId === s.studentId)?.classId === classId) || [];

    return (
        <Card>
            <h3 className="text-xl font-bold text-royal-blue mb-4">Pending Assessments for Grading</h3>
            <div className="space-y-4">
                {submissions.map(sub => {
                    const student = mockUsers.find(u => u.userId === sub.studentId);
                    const assessment = dataContext?.assessments.find(a => a.assessmentId === sub.assessmentId);
                    return (
                        <div key={sub.submissionId} className="p-4 border rounded-lg flex justify-between items-center">
                            <div>
                                <p><strong>{student?.name}</strong> submitted <strong>{assessment?.title}</strong></p>
                            </div>
                            <button onClick={() => onStartGrade(sub)} className="text-sm bg-gold-accent text-royal-blue font-bold px-3 py-1 rounded hover:bg-opacity-90 flex items-center"><Edit size={16} className="mr-1"/>Grade Now</button>
                        </div>
                    );
                })}
                {submissions.length === 0 && <p className="text-gray-500">No assessments pending grading.</p>}
            </div>
        </Card>
    )
}

const SubmissionsManager = ({ classId, onGradeCustomLesson, onViewTaskSubmission }: { classId: string; onGradeCustomLesson: (sub: CustomLessonSubmission) => void; onViewTaskSubmission: (sub: LessonSubmission) => void; }) => {
    const dataContext = useContext(DataContext);
    // Assessment-based submissions
    const lessonSubmissions = dataContext?.lessonSubmissions.filter(s => mockUsers.find(u => u.userId === s.studentId)?.classId === classId) || [];
    // Custom lesson submissions
    const customLessonSubmissions = dataContext?.customLessonSubmissions.filter(s => mockUsers.find(u => u.userId === s.studentId)?.classId === classId) || [];

    return (
        <Card>
            <h3 className="text-xl font-bold text-royal-blue mb-4">Student Task Submissions</h3>
            {/* Custom Lessons */}
            <div className="space-y-4">
                 {customLessonSubmissions.map(sub => {
                    const student = mockUsers.find(u => u.userId === sub.studentId);
                    const lesson = dataContext?.customLessons.find(l => l.lessonId === sub.lessonId);
                    return (
                         <div key={sub.submissionId} className="p-4 border rounded-lg">
                            <p><strong>{student?.name}</strong> submitted for custom lesson: <strong>{lesson?.title}</strong></p>
                            {sub.status === 'submitted' ? (
                                <div className="mt-2">
                                    <button onClick={() => onGradeCustomLesson(sub)} className="text-sm bg-gold-accent text-royal-blue font-bold px-3 py-1 rounded hover:bg-opacity-90 flex items-center"><Edit size={16} className="mr-1"/>Grade Lesson</button>
                                </div>
                            ) : (
                                <p className="text-sm mt-1">Graded: <span className="font-bold text-royal-blue">{sub.grade}%</span>. Feedback: "{sub.feedback}"</p>
                            )}
                         </div>
                    )
                 })}
            </div>

            <hr className="my-6"/>

            {/* Assessment Tasks */}
            <div className="space-y-4">
                {lessonSubmissions.map(sub => {
                    const student = mockUsers.find(u => u.userId === sub.studentId);
                    const assessment = dataContext?.assessments.find(a => a.assessmentId === sub.assessmentId);
                    return (
                        <div key={sub.submissionId} className="p-4 border rounded-lg">
                            <p><strong>{student?.name}</strong> submitted for assessment task: <strong>{assessment?.title}</strong></p>
                            {sub.status === 'submitted' ? (
                                <div className="mt-2 flex space-x-2">
                                    <button onClick={() => onViewTaskSubmission(sub)} className="text-sm bg-royal-blue text-white px-3 py-1 rounded hover:bg-opacity-90 flex items-center"><Edit size={16} className="mr-1"/>View & Grade</button>
                                </div>
                            ) : (
                                <p className="text-sm mt-1">Graded: <span className={`font-semibold ${sub.grade === 'approved' ? 'text-green-600' : 'text-yellow-600'}`}>{sub.grade}</span>. Feedback: "{sub.feedback}"</p>
                            )}
                        </div>
                    );
                })}
                {lessonSubmissions.length === 0 && customLessonSubmissions.length === 0 && <p className="text-gray-500">No submissions yet.</p>}
            </div>
        </Card>
    );
};

const StudentHistoryModal = ({ student, results, isOpen, onClose }: { student: User | null; results: AssessmentResult[]; isOpen: boolean; onClose: () => void; }) => {
    const dataContext = useContext(DataContext);
    const [activeTab, setActiveTab] = useState('assessmentTrend');
    if (!student || !dataContext) return null;

    const oneMonthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    
    const studentResults = results
        .filter(r => r.studentId === student.userId)
        .sort((a, b) => a.timestamp - b.timestamp);
    
    const assessmentChartData = studentResults.map((r, index) => ({ name: `Test ${index + 1}`, score: r.score, timestamp: r.timestamp }));
    
    const lessonSubmissions = dataContext.lessonSubmissions.filter(s => s.studentId === student.userId && s.status === 'graded');
    const customLessonSubmissions = dataContext.customLessonSubmissions.filter(s => s.studentId === student.userId && s.status === 'graded');

    const lessonGradeData = [
        ...lessonSubmissions.map(s => ({
            timestamp: s.timestamp,
            score: s.grade === 'approved' ? 100 : 50
        })),
        ...customLessonSubmissions.map(s => ({
            timestamp: s.timestamp,
            score: s.grade || 0
        }))
    ].sort((a, b) => a.timestamp - b.timestamp).map((item, index) => ({ ...item, name: `Task ${index + 1}`}));


    const recentAssessments = studentResults.filter(r => r.timestamp >= oneMonthAgo).reverse();
    const recentLessons = dataContext.lessonSubmissions.filter(ls => ls.studentId === student.userId && ls.timestamp >= oneMonthAgo).reverse();

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Performance History: ${student.name}`}>
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-6">
                    <button onClick={() => setActiveTab('assessmentTrend')} className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'assessmentTrend' ? 'border-royal-blue text-royal-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Assessment Trend</button>
                    <button onClick={() => setActiveTab('lessonTrend')} className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'lessonTrend' ? 'border-royal-blue text-royal-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Lesson Grades Trend</button>
                    <button onClick={() => setActiveTab('assessments')} className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'assessments' ? 'border-royal-blue text-royal-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Assessments (Last 30d)</button>
                    <button onClick={() => setActiveTab('lessons')} className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'lessons' ? 'border-royal-blue text-royal-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Lessons (Last 30d)</button>
                </nav>
            </div>
            <div className="pt-4">
                {activeTab === 'assessmentTrend' && (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={assessmentChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis domain={[0, 100]} />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="score" stroke="#0033A0" strokeWidth={2} name="Assessment Score %" />
                        </LineChart>
                    </ResponsiveContainer>
                )}
                {activeTab === 'lessonTrend' && (
                     <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={lessonGradeData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis domain={[0, 100]} />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="score" stroke="#D4AF37" strokeWidth={2} name="Lesson Grade %" />
                        </LineChart>
                    </ResponsiveContainer>
                )}
                {activeTab === 'assessments' && (
                    <ul className="space-y-2">
                        {recentAssessments.map(r => {
                            const assessment = dataContext?.assessments.find(a => a.assessmentId === r.assessmentId);
                            return <li key={r.resultId} className="flex justify-between p-2 bg-gray-50 rounded"><span>{assessment?.title || 'Assessment'}</span><span className="font-bold">{r.score}%</span></li>
                        })}
                        {recentAssessments.length === 0 && <p className="text-gray-500">No assessments in the last 30 days.</p>}
                    </ul>
                )}
                 {activeTab === 'lessons' && (
                    <ul className="space-y-2">
                        {recentLessons.map(ls => {
                             const assessment = dataContext?.assessments.find(a => a.assessmentId === ls.assessmentId);
                             return <li key={ls.submissionId} className="p-2 bg-gray-50 rounded">Associated Assessment: {assessment?.title}<br/>Status: <span className="font-semibold capitalize">{ls.grade || ls.status}</span></li>
                        })}
                         {recentLessons.length === 0 && <p className="text-gray-500">No lessons submitted in the last 30 days.</p>}
                    </ul>
                )}
            </div>
        </Modal>
    );
}

const TeacherDashboard: React.FC = () => {
  const authContext = useContext(AuthContext);
  const dataContext = useContext(DataContext);
  const teacher = authContext?.user as User;

  const [viewingStudent, setViewingStudent] = useState<User | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<AssessmentSubmission | null>(null);
  const [gradingCustomLesson, setGradingCustomLesson] = useState<CustomLessonSubmission | null>(null);
  const [viewingTaskSubmission, setViewingTaskSubmission] = useState<LessonSubmission | null>(null);


  const teacherAssessments = useMemo(() => {
    return dataContext?.assessments.filter(a => a.teacherId === teacher.userId) || [];
  }, [dataContext?.assessments, teacher.userId]);

  const [activeTab, setActiveTab] = useState(teacherAssessments.length > 0 ? 'matrix' : 'builder');
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(
    teacherAssessments.length > 0 ? teacherAssessments[0].assessmentId : null
  );
  
  useEffect(() => {
    if (teacherAssessments.length > 0 && !selectedAssessmentId) {
      setSelectedAssessmentId(teacherAssessments[0].assessmentId);
      setActiveTab('matrix');
    }
     if (teacherAssessments.length === 0) {
      setActiveTab('builder');
    }
  }, [teacherAssessments, selectedAssessmentId]);

  const selectedAssessment = useMemo(() => {
    return teacherAssessments.find(a => a.assessmentId === selectedAssessmentId);
  }, [selectedAssessmentId, teacherAssessments]);

  if (!teacher || teacher.role !== Role.TEACHER || !dataContext) return <div className="p-8">Access Denied</div>;

  const results = dataContext.assessmentResults.filter(r => teacher.classId && mockUsers.find(s => s.userId === r.studentId)?.classId === teacher.classId);
  const students = mockUsers.filter(u => u.classId === teacher.classId && u.role === Role.STUDENT);
  const lessonPlan = dataContext.lessonPlans?.find(lp => lp.assessmentId === selectedAssessmentId);
  const currentAssessmentResults = results.filter(r => r.assessmentId === selectedAssessmentId);

  const handleGradeSubmission = (submissionId: string, score: number) => {
    dataContext.gradeAssessment(submissionId, score);
    setGradingSubmission(null);
  }

  const handleGradeCustomLesson = (submissionId: string, grade: number, feedback: string) => {
    dataContext.gradeCustomLessonSubmission(submissionId, grade, feedback);
    setGradingCustomLesson(null);
  }
  
  const handleGradeTaskSubmission = (submissionId: string, grade: 'approved' | 'needs_revision', feedback: string) => {
    dataContext.gradeSubmission(submissionId, grade, feedback);
    setViewingTaskSubmission(null);
  }


  const TabButton = ({ id, label, icon }: { id: string; label: string; icon: React.ReactNode }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-t-lg transition-colors duration-200 ${
        activeTab === id
          ? 'bg-royal-blue text-white shadow-inner'
          : 'text-gray-600 hover:bg-gray-200'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
            <div>
                <h2 className="text-2xl font-bold text-royal-blue">Teacher Dashboard</h2>
                <p className="text-gray-600">Welcome, {teacher.name}</p>
            </div>
            {teacherAssessments.length > 0 && selectedAssessment && (
            <div className="mt-4 sm:mt-0">
                <label htmlFor="assessment-select" className="block text-sm font-medium text-gray-700 mb-1">Select Assessment</label>
                <select
                    id="assessment-select"
                    value={selectedAssessmentId || ''}
                    onChange={(e) => setSelectedAssessmentId(e.target.value)}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-royal-blue focus:border-royal-blue sm:text-sm rounded-md"
                >
                    {teacherAssessments.map(ass => (
                        <option key={ass.assessmentId} value={ass.assessmentId}>{ass.title}</option>
                    ))}
                </select>
            </div>
            )}
        </div>
      </Card>
      
      <NotificationsPanel teacherId={teacher.userId} />

      <div className="flex border-b border-gray-300 flex-wrap">
        {teacherAssessments.length > 0 && (
            <>
                <TabButton id="matrix" label="Performance Matrix" icon={<BarChart2 size={18} />} />
                <TabButton id="planner" label="Lesson Planner" icon={<Target size={18} />} />
            </>
        )}
        <TabButton id="builder" label="Create Assessment" icon={<PlusCircle size={18} />} />
        <TabButton id="lessonBuilder" label="Create Lesson" icon={<BookPlus size={18} />} />
        <TabButton id="grading" label="Assessment Grading" icon={<Edit size={18} />} />
        <TabButton id="submissions" label="Task Submissions" icon={<Mail size={18} />} />
      </div>

      <div className="mt-6">
        {activeTab === 'matrix' && selectedAssessment && <PerformanceMatrix results={currentAssessmentResults} allResults={results} students={students} onViewHistory={setViewingStudent} />}
        {activeTab === 'planner' && selectedAssessment && <LessonPlanner students={students} results={currentAssessmentResults} existingPlan={lessonPlan} assessmentId={selectedAssessment.assessmentId} />}
        {activeTab === 'builder' && <AssessmentBuilder />}
        {activeTab === 'lessonBuilder' && <CustomLessonBuilder />}
        {activeTab === 'grading' && <AssessmentGrader classId={teacher.classId!} onStartGrade={setGradingSubmission} />}
        {activeTab === 'submissions' && <SubmissionsManager classId={teacher.classId!} onGradeCustomLesson={setGradingCustomLesson} onViewTaskSubmission={setViewingTaskSubmission} />}

        {teacherAssessments.length === 0 && !['builder', 'submissions', 'grading', 'lessonBuilder'].includes(activeTab) && (
             <Card>
                <div className="text-center">
                    <p className="text-gray-600">No assessments created yet.</p>
                    <button onClick={() => setActiveTab('builder')} className="mt-2 text-royal-blue font-semibold hover:underline">
                        Go to the "Create Assessment" tab to get started.
                    </button>
                </div>
            </Card>
        )}
      </div>

      <StudentHistoryModal student={viewingStudent} results={results} isOpen={!!viewingStudent} onClose={() => setViewingStudent(null)} />
      <GradingModal submission={gradingSubmission} isOpen={!!gradingSubmission} onClose={() => setGradingSubmission(null)} onGrade={handleGradeSubmission} />
      <CustomLessonGradingModal submission={gradingCustomLesson} isOpen={!!gradingCustomLesson} onClose={() => setGradingCustomLesson(null)} onGrade={handleGradeCustomLesson} />
      <LessonTaskGradingModal submission={viewingTaskSubmission} isOpen={!!viewingTaskSubmission} onClose={() => setViewingTaskSubmission(null)} onGrade={handleGradeTaskSubmission} />
    </div>
  );
};

export default TeacherDashboard;