

import React from 'react';
import { AssessmentResult, User, PerformanceTier } from '../../types';
import { TIER_THRESHOLDS, TIER_COLORS } from '../../constants';
import Card from '../../components/ui/Card';
import { Star, User as UserIcon, ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface PerformanceMatrixProps {
  results: AssessmentResult[];
  allResults: AssessmentResult[]; // All results to calculate trends
  students: User[];
  onViewHistory: (student: User) => void;
}

const getPerformanceTier = (score: number): PerformanceTier => {
  if (score >= TIER_THRESHOLDS[PerformanceTier.MASTERED]) return PerformanceTier.MASTERED;
  if (score >= TIER_THRESHOLDS[PerformanceTier.DEVELOPING]) return PerformanceTier.DEVELOPING;
  return PerformanceTier.NEEDS_SUPPORT;
};

const getTrend = (studentId: string, currentScore: number, allResults: AssessmentResult[]) => {
    const studentResults = allResults
        .filter(r => r.studentId === studentId)
        .sort((a,b) => a.timestamp - b.timestamp);
    
    const currentIndex = studentResults.findIndex(r => r.score === currentScore);
    if(currentIndex > 0) {
        const prevScore = studentResults[currentIndex - 1].score;
        if(currentScore > prevScore) return <ArrowUp size={16} className="text-green-300" />;
        if(currentScore < prevScore) return <ArrowDown size={16} className="text-red-300" />;
    }
    return <Minus size={16} className="text-gray-300" />;
}

const PerformanceMatrix: React.FC<PerformanceMatrixProps> = ({ results, allResults, students, onViewHistory }) => {
  const studentData = students.map(student => {
    const result = results.find(r => r.studentId === student.userId);
    const score = result ? result.score : null;
    const tier = score !== null ? getPerformanceTier(score) : null;
    const trend = score !== null ? getTrend(student.userId, score, allResults) : null;
    return { ...student, score, tier, trend };
  });

  return (
    <Card>
      <h3 className="text-xl font-bold text-royal-blue mb-4">Live Performance Matrix</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {studentData.map(student => (
          <button
            key={student.userId}
            onClick={() => onViewHistory(student)}
            className={`rounded-lg p-4 text-center shadow-md transition-transform transform hover:scale-105 ${
              student.tier ? TIER_COLORS[student.tier] : 'bg-gray-200 text-gray-800'
            }`}
          >
            <div className="relative">
                <div className="w-20 h-20 rounded-full mx-auto border-4 border-white bg-gray-200 flex items-center justify-center">
                    <UserIcon className="w-10 h-10 text-gray-500" />
                </div>
              {student.hasIEP && (
                <div className="absolute top-0 right-0 bg-gold-accent rounded-full p-1">
                  <Star size={16} className="text-white" />
                </div>
              )}
            </div>
            <p className="font-bold mt-2 truncate">{student.name}</p>
            {student.score !== null ? (
                <div className="flex items-center justify-center space-x-1">
                    <p className="text-2xl font-extrabold">{student.score}%</p>
                    {student.trend}
                </div>
            ) : (
              <p className="text-sm font-semibold">Not submitted</p>
            )}
            {student.tier && <p className="text-xs font-semibold uppercase">{student.tier}</p>}
          </button>
        ))}
      </div>
    </Card>
  );
};

export default PerformanceMatrix;
