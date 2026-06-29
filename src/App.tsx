/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, ChangeEvent } from 'react';
import { 
  Users, 
  Ban, 
  HelpCircle,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  HelpCircle as InfoIcon,
  XCircle,
  AlertTriangle
} from 'lucide-react';

// 자리 정보를 정의하는 타입 인터페이스
interface Seat {
  id: number;          // 자리 고유 ID (1 ~ 20)
  isExcluded: boolean;  // 선생님이 제외한 자리(X)인지 여부
  studentId: number | null; // 배정된 학생 번호 (null이면 빈자리 또는 제외석)
}

export default function App() {
  // --- 상태 관리 (State Management) ---
  
  // 학생 인원수 (1명 ~ 최대 20명, 기본값 15명)
  const [studentCount, setStudentCount] = useState<number>(15);
  
  // 4행 5열(총 20자리)의 교실 자리 상태 리스트
  const [seats, setSeats] = useState<Seat[]>(() => 
    Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      isExcluded: false,
      studentId: null,
    }))
  );
  
  // 자리가 배정되었는지 상태를 확인하는 플래그
  const [isAssigned, setIsAssigned] = useState<boolean>(false);
  
  // 자리 배치 중 셔플 애니메이션 재생 여부
  const [isShuffling, setIsShuffling] = useState<boolean>(false);

  // --- 실시간 계산 속성들 (Computed Properties) ---
  
  // X 표시된 제외석 수
  const excludedCount = seats.filter(s => s.isExcluded).length;
  
  // 실제 학생 배치가 가능한 자리 수 (20 - 제외석 수)
  const activeSeatsCount = 20 - excludedCount;
  
  // 실제 배치 완료 후 또는 배치 전 상태의 빈자리 수
  const emptySeatsCount = Math.max(0, activeSeatsCount - studentCount);
  
  // 에러 체크: 제외석이 너무 많아 학생들을 모두 앉힐 수 없는 상태인지 여부
  const hasError = activeSeatsCount < studentCount;

  // --- 이벤트 핸들러 및 유틸리티 함수 (Event Handlers) ---

  // 학생 인원수가 변경될 때의 핸들러
  const handleStudentCountChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const count = parseInt(e.target.value, 10);
    setStudentCount(count);
    
    // 인원수가 변경되면 기존의 학생 배치는 모두 초기화되고 빈자리가 됩니다.
    // 단, 선생님이 지정한 X(제외석) 상태는 편리함을 위해 계속 유지됩니다.
    setSeats(prev => prev.map(seat => ({
      ...seat,
      studentId: null
    })));
    setIsAssigned(false);
  };

  // 특정 자리를 클릭했을 때 제외석(X) 여부를 토글하는 함수
  const toggleExclude = (seatId: number) => {
    // 셔플 중에는 오작동을 방지하기 위해 입력을 제한합니다.
    if (isShuffling) return;

    setSeats(prev => prev.map(seat => {
      if (seat.id === seatId) {
        const nextExcluded = !seat.isExcluded;
        return {
          ...seat,
          isExcluded: nextExcluded,
          // 제외석으로 전환되면 그 자리에 있던 학생 번호는 초기화합니다.
          studentId: nextExcluded ? null : seat.studentId
        };
      }
      return seat;
    }));
  };

  // 자리 무작위 배정 함수 (Fisher-Yates 알고리즘 적용 및 생동감 넘치는 셔플 애니메이션 포함)
  const handleAssignSeats = () => {
    if (hasError || isShuffling) return;

    setIsShuffling(true);
    
    // 시각적 피드백(셔플 애니메이션)을 위해 일정 시간 동안 빠르게 가상 셔플을 진행합니다.
    let animationFrame = 0;
    const maxFrames = 10; // 셔플 프레임 수
    
    const shuffleInterval = setInterval(() => {
      // 1. 임시 배치를 위한 학생 명단 리스트 생성
      const tempStudents = Array.from({ length: studentCount }, (_, i) => i + 1);
      // 2. 제외되지 않은 자리의 ID 목록 추출
      const nonExcludedIds = seats.filter(s => !s.isExcluded).map(s => s.id);
      
      // 3. 임시로 무작위 정렬
      const tempShuffledIds = [...nonExcludedIds].sort(() => Math.random() - 0.5);
      
      // 4. 임시 할당 맵 생성
      const tempMap: { [key: number]: number | null } = {};
      seats.forEach(s => { tempMap[s.id] = null; });
      tempStudents.forEach((studId, idx) => {
        const targetId = tempShuffledIds[idx];
        if (targetId) tempMap[targetId] = studId;
      });
      
      // 5. 시각 업데이트
      setSeats(prev => prev.map(seat => ({
        ...seat,
        studentId: seat.isExcluded ? null : (tempMap[seat.id] || null)
      })));
      
      animationFrame++;
      if (animationFrame >= maxFrames) {
        clearInterval(shuffleInterval);
        // 애니메이션 프레임이 모두 끝난 후, 정밀한 최종 무작위 배치를 수행합니다.
        performFinalAssignment();
      }
    }, 80);
  };

  // 정밀한 최종 무작위 자리 배정을 완료하는 핵심 로직
  const performFinalAssignment = () => {
    // 1. 학생들의 고유 리스트 생성 (예: [1, 2, 3, ... N])
    const students = Array.from({ length: studentCount }, (_, i) => i + 1);
    
    // 2. 제외되지 않은 배치 가능한 자리들의 ID 리스트 추출
    const availableSeatIds = seats.filter(s => !s.isExcluded).map(s => s.id);
    
    // 3. Fisher-Yates 셔플 알고리즘으로 자리 ID를 완벽하게 무작위로 섞음
    const shuffledSeatIds = [...availableSeatIds];
    for (let i = shuffledSeatIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledSeatIds[i], shuffledSeatIds[j]] = [shuffledSeatIds[j], shuffledSeatIds[i]];
    }
    
    // 4. 섞인 자리들에 차례대로 학생들을 배정하는 맵핑 구성
    const finalAssignmentMap: { [key: number]: number | null } = {};
    seats.forEach(s => { finalAssignmentMap[s.id] = null; });
    
    students.forEach((studentId, idx) => {
      const targetSeatId = shuffledSeatIds[idx];
      if (targetSeatId) {
        finalAssignmentMap[targetSeatId] = studentId;
      }
    });
    
    // 5. 최종 컴포넌트 상태 적용
    setSeats(prev => prev.map(seat => ({
      ...seat,
      studentId: seat.isExcluded ? null : (finalAssignmentMap[seat.id] || null)
    })));
    
    setIsAssigned(true);
    setIsShuffling(false);
  };

  // 모든 데이터를 초기 상태로 완전히 초기화 (제외석 정보까지 초기화)
  const handleReset = () => {
    if (isShuffling) return;
    
    setSeats(
      Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        isExcluded: false,
        studentId: null,
      }))
    );
    setIsAssigned(false);
    setIsShuffling(false);
  };

  // 한 자릿수 자리 번호를 '01', '02' 형태로 정렬하는 헬퍼 함수
  const formatSeatNo = (id: number) => String(id).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col font-sans text-slate-800 antialiased">
      
      {/* --- 상단 헤더 영역 (Header Segment) --- */}
      <header className="h-20 px-6 sm:px-10 flex flex-col sm:flex-row items-center justify-between border-b border-slate-200 bg-white shadow-sm gap-4 py-4 sm:py-0">
        <div className="flex items-center gap-4">
          {/* Natural Tones 테마 로고 아이콘 */}
          <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-md">
            자
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-800">
              자리 바꾸기 프로그램
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">초보 교사를 위한 깔끔하고 직관적인 교실 무작위 자리 배치기</p>
          </div>
        </div>
        
        {/* 우상단 현황 대시보드 */}
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center sm:items-end">
            <span className="text-[9px] uppercase tracking-widest text-slate-400 font-bold mb-1">교실 상태 대시보드</span>
            <div className="flex gap-3 text-xs sm:text-sm font-medium flex-wrap justify-center">
              <span className="flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-full text-emerald-800 border border-emerald-100">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                학생: <strong className="font-bold">{studentCount}명</strong>
              </span>
              <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-rose-800 border transition-all ${excludedCount > 0 ? 'bg-rose-50 border-rose-100' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                <span className={`w-2 h-2 rounded-full inline-block ${excludedCount > 0 ? 'bg-rose-500 animate-pulse' : 'bg-slate-400'}`}></span>
                제외석(X): <strong className="font-bold">{excludedCount}석</strong>
              </span>
              <span className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-full text-slate-700 border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-slate-400 inline-block"></span>
                빈자리: <strong className="font-bold">{isAssigned ? emptySeatsCount : Math.max(0, 20 - excludedCount)}석</strong>
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* --- 메인 콘텐츠 영역 (Main Body Layout) --- */}
      <main className="flex-1 flex flex-col lg:flex-row p-4 sm:p-8 gap-6 sm:gap-8 max-w-7xl mx-auto w-full">
        
        {/* --- 왼쪽 사이드바: 옵션 제어 & 동작 영역 --- */}
        <aside className="w-full lg:w-72 flex flex-col gap-6 shrink-0">
          
          {/* 학생 인원 설정 컴포넌트 */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider flex items-center gap-1.5">
              <Users size={14} className="text-slate-400" />
              학생 인원 선택
            </label>
            <div className="relative">
              <select 
                value={studentCount}
                onChange={handleStudentCountChange}
                disabled={isShuffling}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all cursor-pointer disabled:opacity-50 appearance-none"
              >
                {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num}>
                    {num}명
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-500 font-bold text-sm">
                ▼
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500 leading-relaxed">
              인원수를 선택하면 자동으로 <strong className="font-semibold text-slate-700">학생1, 학생2...</strong>의 명단이 생성되어 바로 사용 가능합니다.
            </p>
          </div>

          {/* 사용 안내 가이드 카드 */}
          <div className="bg-emerald-50/70 p-6 rounded-2xl border border-emerald-100 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-emerald-800 font-bold mb-3 flex items-center gap-1.5 text-sm sm:text-base">
                <HelpCircle size={18} className="text-emerald-600" />
                사용법 안내
              </h3>
              <ul className="text-xs sm:text-sm text-emerald-700 space-y-3 leading-relaxed">
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600 shrink-0">1.</span> 
                  <span>우측 배치도에서 학생을 앉히지 않을 고정 제외석을 클릭하여 <strong className="text-rose-700 underline underline-offset-2">X</strong>로 지정하세요.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600 shrink-0">2.</span> 
                  <span><strong className="text-emerald-800">'자리 배정 시작'</strong> 버튼을 누르면 제외석을 피해 학생들이 무작위 배정됩니다.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-emerald-600 shrink-0">3.</span> 
                  <span>자리를 다시 배정해도 선생님이 수동 지정해둔 <strong className="text-rose-700">제외석 상태는 안전하게 유지</strong>됩니다.</span>
                </li>
              </ul>
            </div>
            
            <div className="mt-5 pt-4 border-t border-emerald-100/60 hidden lg:block">
              <span className="text-[10px] text-emerald-600 font-medium">💡 팁: 남는 자리는 자동으로 '빈자리' 처리됩니다.</span>
            </div>
          </div>

          {/* 실행 제어 버튼 컴포넌트 */}
          <div className="flex flex-col gap-3">
            <button 
              onClick={handleAssignSeats}
              disabled={hasError || isShuffling}
              className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer transform active:scale-98 ${
                hasError 
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none' 
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
              }`}
            >
              <Sparkles size={20} className={isShuffling ? 'animate-spin' : ''} />
              {isShuffling 
                ? '신나게 섞는 중...' 
                : isAssigned 
                  ? '다시 자리 배정' 
                  : '자리 배정 시작'
              }
            </button>
            
            <button 
              onClick={handleReset}
              disabled={isShuffling}
              className="w-full py-3.5 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 hover:text-slate-800 transition-all cursor-pointer flex items-center justify-center gap-2 transform active:scale-98 disabled:opacity-50"
            >
              <RotateCcw size={16} />
              배치 및 제외석 초기화
            </button>
          </div>
        </aside>

        {/* --- 오른쪽 영역: 교실 배치판 시각화 --- */}
        <section className="flex-1 flex flex-col gap-4">
          
          {/* 칠판 영역 (교실 전면 시각 안내) */}
          <div className="bg-slate-200 h-11 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-extrabold text-slate-500 tracking-[0.4em] uppercase mb-1 shadow-inner relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-slate-200/20 via-white/30 to-slate-200/20 pointer-events-none"></div>
            칠판 (Front - 교사용 방향)
          </div>

          {/* 에러 가치 경고 바 (배치 인원 부족 시 출현) */}
          {hasError && (
            <div className="bg-amber-50 border-2 border-dashed border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-amber-800 text-xs sm:text-sm animate-pulse">
              <AlertTriangle className="text-amber-500 shrink-0" size={24} />
              <div>
                <strong className="font-bold">배치 불가능 상태:</strong> 현재 배치 가능 자리가 <strong className="font-bold text-rose-600">{activeSeatsCount}석</strong>뿐이라, 학생 <strong className="font-bold text-emerald-700">{studentCount}명</strong>을 전부 배치할 수 없습니다. 제외석(X) 표시를 클릭하여 일부 해제해 주세요.
              </div>
            </div>
          )}

          {/* 4행 5열 그리드 보드 (Grid Layout 4 x 5) */}
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4 flex-1">
            {seats.map((seat) => {
              // 제외석 상태 분기
              if (seat.isExcluded) {
                return (
                  <div 
                    key={seat.id}
                    id={`seat-${seat.id}`}
                    onClick={() => toggleExclude(seat.id)}
                    className="bg-rose-50 rounded-2xl border-2 border-dashed border-rose-200 flex flex-col items-center justify-center relative group cursor-pointer hover:bg-rose-100/70 transition-all duration-300 min-h-[100px] sm:min-h-[115px] select-none transform active:scale-95 shadow-sm"
                    title="클릭하면 다시 사용 가능한 자리로 복원됩니다."
                  >
                    {/* 자리 번호 */}
                    <span className="absolute top-2.5 left-3 text-[10px] font-extrabold text-rose-300">
                      {formatSeatNo(seat.id)}
                    </span>
                    
                    {/* 큰 X 및 상태 라벨 */}
                    <span className="text-2xl sm:text-3xl font-black text-rose-400 group-hover:scale-110 transition-transform">
                      X
                    </span>
                    <span className="text-[9px] font-bold text-rose-400 mt-1 uppercase tracking-wider">
                      제외됨
                    </span>
                    
                    {/* 호버 액션 레이블 */}
                    <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity">
                      클릭해 복원
                    </span>
                  </div>
                );
              }

              // 학생이 정상 배정된 경우 분기
              if (isAssigned && seat.studentId !== null) {
                return (
                  <div 
                    key={seat.id}
                    id={`seat-${seat.id}`}
                    onClick={() => toggleExclude(seat.id)}
                    className="bg-white rounded-2xl border-2 border-emerald-500 shadow-md flex flex-col items-center justify-center relative group cursor-pointer hover:border-rose-300 hover:shadow-lg transition-all duration-300 min-h-[100px] sm:min-h-[115px] select-none transform active:scale-95"
                    title="클릭하면 이 자리를 제외석으로 변경합니다."
                  >
                    {/* 자리 번호 */}
                    <span className="absolute top-2.5 left-3 text-[10px] font-extrabold text-emerald-400">
                      {formatSeatNo(seat.id)}
                    </span>
                    
                    {/* 학생 이름 크게 출력 */}
                    <span className="text-lg sm:text-xl font-black text-emerald-700 tracking-wide group-hover:text-emerald-800 transition-colors">
                      학생 {seat.studentId}
                    </span>
                    
                    {/* 완료 뱃지 */}
                    <span className="text-[9px] font-semibold text-emerald-500 mt-1 flex items-center gap-0.5 opacity-90">
                      <CheckCircle2 size={10} /> 배정완료
                    </span>

                    {/* 호버 액션 레이블 */}
                    <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity">
                      클릭해 이 자리 제외
                    </span>
                  </div>
                );
              }

              // 무작위 배정 전이거나, 배정 후 남은 '빈자리' 상태 분기
              const isRealEmpty = isAssigned && seat.studentId === null;

              return (
                <div 
                  key={seat.id}
                  id={`seat-${seat.id}`}
                  onClick={() => toggleExclude(seat.id)}
                  className={`rounded-2xl flex flex-col items-center justify-center relative group cursor-pointer transition-all duration-300 min-h-[100px] sm:min-h-[115px] select-none transform active:scale-95 ${
                    isRealEmpty 
                      ? 'bg-slate-100 border border-slate-200 border-dashed opacity-40 hover:opacity-90 hover:border-rose-300' 
                      : 'bg-white border border-slate-200 shadow-sm hover:border-slate-300 hover:shadow'
                  }`}
                  title="클릭하면 이 자리를 제외석으로 지정합니다."
                >
                  {/* 자리 번호 */}
                  <span className={`absolute top-2.5 left-3 text-[10px] font-extrabold ${isRealEmpty ? 'text-slate-300' : 'text-slate-400'}`}>
                    {formatSeatNo(seat.id)}
                  </span>
                  
                  {/* 자리 명칭 표시 */}
                  <span className={`font-bold transition-all ${
                    isRealEmpty 
                      ? 'text-sm text-slate-400' 
                      : 'text-sm sm:text-base text-slate-400 group-hover:text-slate-600'
                  }`}>
                    {isRealEmpty ? '빈자리' : '대기석'}
                  </span>
                  
                  {/* 상태 서브 텍스트 */}
                  <span className="text-[9px] text-slate-300 font-semibold mt-1">
                    {isRealEmpty ? '공석' : '배정 가능'}
                  </span>

                  {/* 호버 액션 레이블 */}
                  <span className="absolute bottom-1.5 text-[8px] sm:text-[9px] font-bold text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    클릭해 자리 제외
                  </span>
                </div>
              );
            })}
          </div>

          {/* 뒤쪽 방향 표지 지시판 */}
          <div className="mt-4 flex justify-center gap-8 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400 select-none">
            <span>← 교실 뒤쪽 (Entrance 방향) →</span>
          </div>
        </section>
      </main>

      {/* --- 하단 저작권 푸터 영역 (Footer Component) --- */}
      <footer className="py-6 border-t border-slate-200 bg-white text-center text-xs text-slate-400">
        <p>© 2026 초등 교실 자리 바꾸기 프로그램. All rights reserved. (Memory Storage Only)</p>
      </footer>
    </div>
  );
}
