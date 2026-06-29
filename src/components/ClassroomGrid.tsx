/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Seat, Student } from '../types';
import { motion } from 'motion/react';
import { Lock, Ban, HelpCircle, CheckCircle2, UserPlus } from 'lucide-react';

interface ClassroomGridProps {
  seats: Seat[];
  students: Student[];
  onSeatClick: (seat: Seat) => void;
  isAssigned: boolean;
}

export default function ClassroomGrid({
  seats,
  students,
  onSeatClick,
  isAssigned,
}: ClassroomGridProps) {
  
  // 자리 번호 포맷 헬퍼 (예: 1 -> '01')
  const formatSeatNo = (id: number) => String(id).padStart(2, '0');

  // 학생 번호로 학생 이름을 조회하는 함수
  const getStudentName = (studentId: number | null): string => {
    if (studentId === null) return '';
    const student = students.find(s => s.id === studentId);
    return student ? student.name : `학생 ${studentId}`;
  };

  // 4행 5열 그리드 애니메이션 컨테이너 세팅
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.03
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 8 },
    show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 200, damping: 20 } }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4 flex-1"
    >
      {seats.map((seat) => {
        const studentName = getStudentName(seat.studentId);
        
        // 1. 제외석(X 제외석) 분기 스타일
        if (seat.isExcluded) {
          return (
            <motion.div
              variants={itemVariants}
              key={seat.id}
              onClick={() => onSeatClick(seat)}
              className="bg-rose-50/70 rounded-2xl border-2 border-dashed border-rose-200 flex flex-col items-center justify-center relative group cursor-pointer hover:bg-rose-100 transition-all duration-300 min-h-[105px] sm:min-h-[120px] select-none transform active:scale-95 shadow-xs"
              title="제외석 설정됨. 클릭하여 해제하거나 다시 배치할 수 있습니다."
            >
              {/* 자리 번호 */}
              <span className="absolute top-2.5 left-3 text-[10px] font-extrabold text-rose-300">
                {formatSeatNo(seat.id)}
              </span>
              
              {/* 큰 X 및 제외 표시 */}
              <span className="text-2xl sm:text-3xl font-black text-rose-400 group-hover:scale-110 transition-transform">
                X
              </span>
              <span className="text-[9px] font-bold text-rose-400 mt-1 uppercase tracking-wider">
                제외됨
              </span>
              
              {/* 호버 시 툴팁 액션 */}
              <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity">
                클릭하여 설정 변경
              </span>
            </motion.div>
          );
        }

        // 2. 고정석 지정 상태 (Locks 🔒) 분기 스타일
        if (seat.isFixed && seat.studentId !== null) {
          return (
            <motion.div
              variants={itemVariants}
              key={seat.id}
              onClick={() => onSeatClick(seat)}
              className="bg-amber-50/70 rounded-2xl border-2 border-amber-400 shadow-md flex flex-col items-center justify-center relative group cursor-pointer hover:border-amber-500 hover:bg-amber-50 hover:shadow-lg transition-all duration-300 min-h-[105px] sm:min-h-[120px] select-none transform active:scale-95"
              title="고정석 설정됨. 자리 섞기를 진행해도 이동하지 않습니다."
            >
              {/* 자리 번호 */}
              <span className="absolute top-2.5 left-3 text-[10px] font-extrabold text-amber-500">
                {formatSeatNo(seat.id)}
              </span>

              {/* 자물쇠 🔒 고정 아이콘 */}
              <span className="absolute top-2.5 right-3 text-amber-500">
                <Lock size={12} className="fill-amber-500/20 animate-bounce" />
              </span>
              
              {/* 학생 이름 중앙 크게 표시 */}
              <span className="text-lg sm:text-xl font-black text-amber-800 tracking-wide group-hover:text-amber-900 transition-colors">
                {studentName}
              </span>
              
              {/* 완료 및 고정 뱃지 */}
              <span className="text-[9px] font-semibold text-amber-600 mt-1 flex items-center gap-0.5 opacity-90">
                고정석 지정🔒
              </span>

              {/* 호버 시 툴팁 액션 */}
              <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-amber-700 opacity-0 group-hover:opacity-100 transition-opacity">
                클릭하여 고정 해제
              </span>
            </motion.div>
          );
        }

        // 3. 무작위 배정으로 정상적으로 앉아있는 학생 분기 스타일
        if (isAssigned && seat.studentId !== null) {
          return (
            <motion.div
              variants={itemVariants}
              key={seat.id}
              onClick={() => onSeatClick(seat)}
              className="bg-white rounded-2xl border-2 border-emerald-500 shadow-md flex flex-col items-center justify-center relative group cursor-pointer hover:border-emerald-600 hover:shadow-lg transition-all duration-300 min-h-[105px] sm:min-h-[120px] select-none transform active:scale-95"
              title="학생 배정 완료. 클릭 시 고정석(🔒) 지정이나 제외석 지정을 할 수 있습니다."
            >
              {/* 자리 번호 */}
              <span className="absolute top-2.5 left-3 text-[10px] font-extrabold text-emerald-400">
                {formatSeatNo(seat.id)}
              </span>
              
              {/* 학생 이름 */}
              <span className="text-lg sm:text-xl font-black text-emerald-700 tracking-wide group-hover:text-emerald-800 transition-colors">
                {studentName}
              </span>
              
              {/* 완료 뱃지 */}
              <span className="text-[9px] font-semibold text-emerald-500 mt-1 flex items-center gap-0.5 opacity-90">
                <CheckCircle2 size={10} /> 배정 완료
              </span>

              {/* 호버 시 툴팁 액션 */}
              <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                클릭하여 고정석 지정
              </span>
            </motion.div>
          );
        }

        // 4. 무작위 배정 전이거나 고정 외 남은 '빈자리/공석' 분기 스타일
        const isRealEmpty = isAssigned && seat.studentId === null;

        return (
          <motion.div 
            variants={itemVariants}
            key={seat.id}
            onClick={() => onSeatClick(seat)}
            className={`rounded-2xl flex flex-col items-center justify-center relative group cursor-pointer transition-all duration-300 min-h-[105px] sm:min-h-[120px] select-none transform active:scale-95 ${
              isRealEmpty 
                ? 'bg-slate-100 border border-slate-200 border-dashed opacity-40 hover:opacity-95 hover:border-slate-300 hover:bg-slate-200/50' 
                : 'bg-white border border-slate-200 shadow-xs hover:border-emerald-200 hover:shadow-sm'
            }`}
            title="대기 중인 빈자리. 클릭하여 고정석 학생 지정이나 제외석을 지정하세요."
          >
            {/* 자리 번호 */}
            <span className={`absolute top-2.5 left-3 text-[10px] font-extrabold ${isRealEmpty ? 'text-slate-300' : 'text-slate-400'}`}>
              {formatSeatNo(seat.id)}
            </span>
            
            {/* 자리 상태 텍스트 */}
            <span className={`font-black transition-all ${
              isRealEmpty 
                ? 'text-xs text-slate-400' 
                : 'text-sm sm:text-base text-slate-400 group-hover:text-emerald-600'
            }`}>
              {isRealEmpty ? '빈자리' : '대기석'}
            </span>
            
            {/* 가이드 메시지 */}
            <span className="text-[9px] text-slate-300 font-semibold mt-1 group-hover:text-emerald-400 transition-colors flex items-center gap-0.5">
              {isRealEmpty ? '공석' : (
                <>
                  <UserPlus size={9} /> 직접 고정 가능
                </>
              )}
            </span>

            {/* 호버 시 툴팁 액션 */}
            <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
              클릭하여 학생 지정
            </span>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
