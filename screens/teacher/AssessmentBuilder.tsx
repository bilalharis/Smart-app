

import React, { useState, useContext } from 'react';
import { Assessment, Question, QuestionType } from '../../types';
import Card from '../../components/ui/Card';
import { PlusCircle, Trash2 } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { DataContext } from '../../context/DataContext';

const AssessmentBuilder: React.FC = () => {
  const authContext = useContext(AuthContext);
  const dataContext = useContext(DataContext);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [questions, setQuestions] = useState<Question[]>([
    { questionText: '', type: QuestionType.MULTIPLE_CHOICE, options: ['', ''], correctOptionIndex: 0 },
  ]);
  const [isSaved, setIsSaved] = useState(false);

  const handleAddQuestion = () => {
    setQuestions([...questions, { questionText: '', type: QuestionType.MULTIPLE_CHOICE, options: ['', ''], correctOptionIndex: 0 }]);
  };

  const handleRemoveQuestion = (index: number) => {
    const newQuestions = questions.filter((_, i) => i !== index);
    setQuestions(newQuestions);
  };

  const handleQuestionChange = (index: number, field: keyof Question, value: any) => {
    const newQuestions = [...questions];
    (newQuestions[index] as any)[field] = value;
    setQuestions(newQuestions);
  };

  const handleOptionChange = (qIndex: number, oIndex: number, value: string) => {
    const newQuestions = [...questions];
    if(newQuestions[qIndex].options){
      newQuestions[qIndex].options![oIndex] = value;
      setQuestions(newQuestions);
    }
  };

  const handleAddOption = (qIndex: number) => {
     const newQuestions = [...questions];
     if(newQuestions[qIndex].options){
       newQuestions[qIndex].options!.push('');
       setQuestions(newQuestions);
     }
  }

  const handleRemoveOption = (qIndex: number, oIndex: number) => {
      const newQuestions = [...questions];
      if (newQuestions[qIndex].options && newQuestions[qIndex].options!.length > 2) {
          newQuestions[qIndex].options!.splice(oIndex, 1);
          setQuestions(newQuestions);
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authContext?.user || !dataContext?.addAssessment) return;

    const newAssessment: Assessment = {
      assessmentId: `assessment-${Date.now()}`,
      title,
      subject,
      grade,
      questions,
      teacherId: authContext.user.userId,
      classId: authContext.user.classId || '',
    };

    dataContext.addAssessment(newAssessment);
    
    setTitle('');
    setSubject('');
    setGrade('');
    setQuestions([{ questionText: '', type: QuestionType.MULTIPLE_CHOICE, options: ['', ''], correctOptionIndex: 0 }]);

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <Card>
      <h3 className="text-xl font-bold text-royal-blue mb-4">Create New Assessment</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Assessment Title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-royal-blue focus:ring-royal-blue" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Subject</label>
            <input type="text" value={subject} onChange={e => setSubject(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-royal-blue focus:ring-royal-blue" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Grade</label>
            <input type="text" value={grade} onChange={e => setGrade(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-royal-blue focus:ring-royal-blue" required />
          </div>
        </div>
        
        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-800">Questions</h4>
          {questions.map((q, qIndex) => (
            <div key={qIndex} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                <div className="flex justify-between items-center mb-2">
                    <p className="font-bold">Question {qIndex + 1}</p>
                    <button type="button" onClick={() => handleRemoveQuestion(qIndex)} className="text-red-500 hover:text-red-700">
                        <Trash2 size={18} />
                    </button>
                </div>
              <textarea
                value={q.questionText}
                onChange={e => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                placeholder="Question text"
                className="w-full p-2 border border-gray-300 rounded-md"
                required
              />
              <select
                value={q.type}
                onChange={e => handleQuestionChange(qIndex, 'type', e.target.value as QuestionType)}
                className="mt-2 block w-full rounded-md border-gray-300 shadow-sm"
              >
                <option value={QuestionType.MULTIPLE_CHOICE}>Multiple Choice</option>
                <option value={QuestionType.SHORT_ANSWER}>Short Answer</option>
              </select>
              {q.type === QuestionType.MULTIPLE_CHOICE && (
                <div className="mt-2 space-y-2 pl-4">
                  <p className="text-sm font-medium text-gray-600">Options (select the correct one):</p>
                  {q.options?.map((opt, oIndex) => (
                    <div key={oIndex} className="flex items-center space-x-2">
                       <input
                            type="radio"
                            name={`correct-option-${qIndex}`}
                            checked={q.correctOptionIndex === oIndex}
                            onChange={() => handleQuestionChange(qIndex, 'correctOptionIndex', oIndex)}
                            className="h-4 w-4 text-royal-blue focus:ring-royal-blue border-gray-300"
                        />
                      <input
                        type="text"
                        value={opt}
                        onChange={e => handleOptionChange(qIndex, oIndex, e.target.value)}
                        placeholder={`Option ${oIndex + 1}`}
                        className="flex-grow p-1 border border-gray-300 rounded-md"
                        required
                      />
                      <button type="button" onClick={() => handleRemoveOption(qIndex, oIndex)} className="text-gray-500 hover:text-red-600" disabled={q.options && q.options.length <= 2}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => handleAddOption(qIndex)} className="text-sm text-royal-blue hover:underline">Add Option</button>
                </div>
              )}
            </div>
          ))}
          <button type="button" onClick={handleAddQuestion} className="flex items-center space-x-2 text-royal-blue font-semibold py-2 px-4 border border-royal-blue rounded-md hover:bg-blue-50">
            <PlusCircle size={20} />
            <span>Add Question</span>
          </button>
        </div>

        <div className="flex justify-end">
            <button type="submit" className="rounded-md bg-gold-accent px-6 py-3 text-base font-medium text-royal-blue shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-royal-blue focus:ring-offset-2 w-48 text-center">
                 {isSaved ? 'Created!' : 'Save Assessment'}
            </button>
        </div>
      </form>
    </Card>
  );
};

export default AssessmentBuilder;
