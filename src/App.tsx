/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, ChangeEvent } from 'react';
import { 
  Users, 
  Ban, 
  HelpCircle,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Lock,
  Unlock,
  AlertTriangle,
  Save,
  CloudLightning,
  RefreshCw,
  FolderOpen,
  Info
} from 'lucide-react';
import { getDb, testFirebaseConnection } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Student, Seat } from './types';
import StudentManager from './components/StudentManager';
import ClassroomGrid from './components/ClassroomGrid';
import SeatSettingsModal from './components/SeatSettingsModal';

// 초기 학생 데이터 생성 도우미 (15명 기본)
const createInitialStudents = (count: number): Student[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `학생 ${i + 1}`
  }));
};

// 초기 20개 빈 좌석 상태 생성 도우미
const createInitialSeats = (): Seat[] => {
  return Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    isExcluded: false,
    studentId: null,
    isFixed: false
  }));
};

export default function App() {
  // --- 상태 관리 (State Management) ---
  const [students, setStudents] = useState<Student[]>(() => createInitialStudents(15));
  const [seats, setSeats] = useState<Seat[]>(() => createInitialSeats());
  
  const [isAssigned, setIsAssigned] = useState<boolean>(false);
  const [isShuffling, setIsShuffling] = useState<boolean>(false);
  
  // 모달 제어 상태
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);

  // 로딩 및 안내 메시지 상태
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dbStatus, setDbStatus] = useState<'connected' | 'offline' | 'error'>('connected');
  
  // 피드백 알림 메시지 상태 (임시 표시용)
  const [studentSaveMessage, setStudentSaveMessage] = useState<string | null>(null);
  const [seatSaveMessage, setSeatSaveMessage] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // --- 1. 앱 마운트 시 Firebase 데이터 자동 로드 (Auto Fetch) ---
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        // Firebase 연결 자격 검증
        const isConnected = await testFirebaseConnection();
        if (!isConnected) {
          setDbStatus('offline');
          setIsLoading(false);
          return;
        }

        const db = getDb();
        const docRef = doc(db, "classroom", "default");
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.students) setStudents(data.students);
          if (data.seats) setSeats(data.seats);
          
          // 이미 배정 완료된 상태인지 파악
          const hasAssigned = data.seats.some((s: Seat) => s.studentId !== null);
          setIsAssigned(hasAssigned);
          
          setDbStatus('connected');
          console.log("클라우드에서 성공적으로 데이터를 불러왔습니다.");
        } else {
          // 데이터가 없는 최초 실행인 경우, 기본값 생성 및 초기 데이터 업로드
          console.log("최초 실행: 기본 템플릿 생성 중...");
          const defaultStudents = createInitialStudents(15);
          const defaultSeats = createInitialSeats();
          
          setStudents(defaultStudents);
          setSeats(defaultSeats);
          
          await setDoc(docRef, {
            students: defaultStudents,
            seats: defaultSeats,
            savedSeats: null,
            lastSavedAt: null
          });
        }
      } catch (error) {
        console.error("데이터 로드 중 치명적인 에러 발생:", error);
        setDbStatus('error');
        setGlobalError("데이터베이스를 불러올 수 없습니다. 인터넷 연결 및 보안 규칙 설정을 확인해 주세요.");
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  // --- 실시간 계산 데이터 (Computed Variables) ---
  const studentCount = students.length;
  const excludedCount = seats.filter(s => s.isExcluded).length;
  const fixedCount = seats.filter(s => s.isFixed && s.studentId !== null).length;
  const activeSeatsCount = 20 - excludedCount;
  const emptySeatsCount = Math.max(0, activeSeatsCount - studentCount);
  
  // 배치 불가능 상태 체크
  const hasError = activeSeatsCount < studentCount;

  // --- 2. 학생 인원 드롭다운 선택 변경 제어 ---
  const handleStudentCountChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (isShuffling) return;
    const newCount = parseInt(e.target.value, 10);
    
    let updatedStudents = [...students];
    if (newCount > students.length) {
      // 인원 추가: "학생 X" 형태로 기본 명칭 부여
      const diff = newCount - students.length;
      const existingIds = students.map(s => s.id);
      
      let nextId = 1;
      const newEntries: Student[] = [];
      for (let i = 0; i < diff; i++) {
        while (existingIds.includes(nextId)) {
          nextId++;
        }
        existingIds.push(nextId);
        newEntries.push({
          id: nextId,
          name: `학생 ${nextId}`
        });
      }
      updatedStudents = [...students, ...newEntries].sort((a, b) => a.id - b.id);
    } else if (newCount < students.length) {
      // 인원 축소: 끝에서부터 제거하고 제거된 학생의 고정석도 무효화
      const removeCount = students.length - newCount;
      const keptStudents = students.slice(0, newCount);
      const keptIds = keptStudents.map(s => s.id);
      
      // 제거되는 학생이 고정되어 있던 자리 해제
      setSeats(prev => prev.map(seat => {
        if (seat.studentId !== null && !keptIds.includes(seat.studentId)) {
          return { ...seat, studentId: null, isFixed: false };
        }
        return seat;
      }));
      updatedStudents = keptStudents;
    }

    setStudents(updatedStudents);
    // 인원수가 변경되면 기존 배치는 초기화됩니다.
    setIsAssigned(false);
  };

  // --- 3. 학생 명단 전체 업데이트 (StudentManager를 통해 직접 입력) ---
  const handleUpdateStudents = (updatedStudents: Student[]) => {
    setStudents(updatedStudents);
    
    // 명단에서 삭제된 학생이 고정되어 있는 자리 초기화
    const activeIds = updatedStudents.map(s => s.id);
    setSeats(prev => prev.map(seat => {
      if (seat.studentId !== null && !activeIds.includes(seat.studentId)) {
        return { ...seat, studentId: null, isFixed: false };
      }
      return seat;
    }));
  };

  // --- 4. 학생 명단을 클라우드 데이터베이스에 저장 ---
  const handleSaveStudentsToDb = async () => {
    setStudentSaveMessage(null);
    try {
      const db = getDb();
      const docRef = doc(db, "classroom", "default");
      const docSnap = await getDoc(docRef);
      
      const currentDbData = docSnap.exists() ? docSnap.data() : {};
      
      await setDoc(docRef, {
        ...currentDbData,
        students: students,
        seats: seats // 현재 좌석 상태도 동시 동기화
      });

      setStudentSaveMessage("학생 명단 저장 완료! 💾");
      setTimeout(() => setStudentSaveMessage(null), 3500);
    } catch (err) {
      console.error(err);
      alert("명단 저장 실패: 인터넷 환경이나 Firestore 보안 규칙을 확인하세요.");
    }
  };

  // --- 5. 현재 자리 배치 저장 (Seat Snapshot Save) ---
  const handleSaveSeatsToDb = async () => {
    setSeatSaveMessage(null);
    try {
      const db = getDb();
      const docRef = doc(db, "classroom", "default");
      const docSnap = await getDoc(docRef);
      
      const currentDbData = docSnap.exists() ? docSnap.data() : {};
      
      await setDoc(docRef, {
        ...currentDbData,
        seats: seats, // 현재 활성 배치 저장
        savedSeats: seats, // 불러오기용 백업 스냅샷 저장
        lastSavedAt: new Date().toISOString()
      });

      setSeatSaveMessage("현재 자리배치 저장 완료! 🔒");
      setTimeout(() => setSeatSaveMessage(null), 3500);
    } catch (err) {
      console.error(err);
      alert("자리배치 저장 실패: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  // --- 6. 저장된 자리 배치 불러오기 (Seat Snapshot Load) ---
  const handleLoadSeatsFromDb = async () => {
    setIsLoading(true);
    setGlobalError(null);
    try {
      const db = getDb();
      const docRef = doc(db, "classroom", "default");
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.savedSeats) {
          setSeats(data.savedSeats);
          setIsAssigned(true);
          alert("성공적으로 저장되었던 자리를 원격에서 불러왔습니다!");
        } else {
          alert("데이터베이스에 저장된 자리 배치 정보가 아직 없습니다. 먼저 '현재 자리 저장'을 눌러주세요.");
        }
      } else {
        alert("원격 클래스룸 문서를 찾을 수 없습니다.");
      }
    } catch (err) {
      console.error(err);
      setGlobalError("저장된 자리를 불러오는 데 실패했습니다. 원격 데이터베이스 연결 문제를 확인해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- 7. 개별 자리 클릭 제어 (설정 모달 열기) ---
  const handleSeatClick = (seat: Seat) => {
    if (isShuffling) return;
    setSelectedSeat(seat);
    setIsModalOpen(true);
  };

  // --- 8. 개별 자리의 즉각 수정 적용 ---
  const handleUpdateSeat = (updatedSeat: Seat) => {
    setSeats(prev => prev.map(s => s.id === updatedSeat.id ? updatedSeat : s));
  };

  // --- 9. 스마트 학생 이동 및 고정석 스왑 처리 로직 ---
  const handleSwapOrAssign = (seatId: number, studentId: number | null, isFixed: boolean) => {
    setSeats(prev => {
      // 1. 만약 지정할 학생(studentId)이 다른 자리에 이미 배치되어 있다면, 그 자리를 안전하게 비웁니다.
      let cleaned = prev.map(seat => {
        if (studentId !== null && seat.studentId === studentId && seat.id !== seatId) {
          return { ...seat, studentId: null, isFixed: false };
        }
        return seat;
      });

      // 2. 현재 자리에 학생을 배정하고 고정 상태를 적용합니다.
      return cleaned.map(seat => {
        if (seat.id === seatId) {
          return {
            ...seat,
            studentId: studentId,
            isFixed: isFixed,
            isExcluded: false // 학생을 직접 앉히면 자동으로 제외석(X) 상태는 해제됩니다.
          };
        }
        return seat;
      });
    });

    setIsAssigned(true);
  };

  // --- 10. 무작위 자리 섞기 핵심 알고리즘 (Fisher-Yates) ---
  const handleAssignSeats = () => {
    if (hasError || isShuffling) return;

    setIsShuffling(true);
    let frame = 0;
    const totalFrames = 12;

    // 시각적 연출을 위한 빠른 무작위 셔플 시뮬레이션
    const interval = setInterval(() => {
      const activeIds = students.map(s => s.id);
      const fixedSeats = seats.filter(s => s.isFixed && s.studentId !== null);
      const fixedStudentIds = fixedSeats.map(s => s.studentId as number);
      
      // 고정되지 않은 학생들 목록
      const tempUnfixedStudents = activeIds.filter(id => !fixedStudentIds.includes(id));
      // 배치 가능한 빈자리 목록 (X가 아니고, 고정석이 아닌 자리)
      const tempUnfixedSeatIds = seats.filter(s => !s.isExcluded && !s.isFixed).map(s => s.id);

      // 무작위로 섞기
      const tempShuffledSeats = [...tempUnfixedSeatIds].sort(() => Math.random() - 0.5);
      const tempMap: { [key: number]: number | null } = {};
      
      // 기존 고정석 유지 설정
      seats.forEach(s => {
        tempMap[s.id] = s.isFixed ? s.studentId : null;
      });

      // 나머지 섞인 학생 배치
      tempUnfixedStudents.forEach((studId, idx) => {
        const seatId = tempShuffledSeats[idx];
        if (seatId) tempMap[seatId] = studId;
      });

      setSeats(prev => prev.map(seat => ({
        ...seat,
        studentId: seat.isExcluded ? null : tempMap[seat.id]
      })));

      frame++;
      if (frame >= totalFrames) {
        clearInterval(interval);
        
        // 최종 실배치 수행
        performFinalAssignment();
      }
    }, 70);
  };

  // 완벽하고 정밀한 무작위 자리 배정 로직
  const performFinalAssignment = () => {
    const activeStudentIds = students.map(s => s.id);
    const fixedSeats = seats.filter(s => s.isFixed && s.studentId !== null);
    const fixedStudentIds = fixedSeats.map(s => s.studentId as number);

    // 1. 고정석 지정되지 않은 나머지 무작위 배치 대상 학생들
    const unfixedStudents = activeStudentIds.filter(id => !fixedStudentIds.includes(id));

    // 2. 고정석과 제외석을 제외한 배치 가능한 나머지 자리들
    const availableSeats = seats.filter(s => !s.isExcluded && !s.isFixed);
    const availableSeatIds = availableSeats.map(s => s.id);

    // 3. Fisher-Yates 알고리즘으로 자리 ID 무작위 섞기
    const shuffledSeatIds = [...availableSeatIds];
    for (let i = shuffledSeatIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledSeatIds[i], shuffledSeatIds[j]] = [shuffledSeatIds[j], shuffledSeatIds[i]];
    }

    // 4. 최종 결과 빌드
    const finalMap: { [key: number]: number | null } = {};
    
    // 고정석과 제외석 매핑 초기값
    seats.forEach(seat => {
      if (seat.isExcluded) {
        finalMap[seat.id] = null;
      } else if (seat.isFixed) {
        finalMap[seat.id] = seat.studentId;
      } else {
        finalMap[seat.id] = null;
      }
    });

    // 섞인 학생들을 섞인 자리들에 차례대로 입주
    unfixedStudents.forEach((studentId, idx) => {
      const targetSeatId = shuffledSeatIds[idx];
      if (targetSeatId) {
        finalMap[targetSeatId] = studentId;
      }
    });

    setSeats(prev => prev.map(seat => ({
      ...seat,
      studentId: finalMap[seat.id]
    })));

    setIsAssigned(true);
    setIsShuffling(false);
  };

  // --- 11. 초기 상태로 전체 포맷팅 (원격 문서는 지우지 않음) ---
  const handleReset = () => {
    if (isShuffling) return;
    if (window.confirm("모든 좌석의 제외석 및 고정석 설정을 지우고 대기 상태로 되돌리시겠습니까?")) {
      setSeats(createInitialSeats());
      setIsAssigned(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col font-sans text-slate-800 antialiased selection:bg-emerald-100">
      
      {/* --- 상단 헤더 영역 --- */}
      <header className="px-6 sm:px-10 py-5 flex flex-col md:flex-row items-center justify-between border-b border-slate-200 bg-white shadow-xs gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-emerald-600 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-md shadow-emerald-100">
            자
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-800 flex items-center gap-2">
              자리 바꾸기 프로그램
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
                원격 데이터베이스 버전
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 hidden sm:block">
              선생님 전용 스마트 자리 배치기 · 고정석 및 클라우드 동기화 지원
            </p>
          </div>
        </div>

        {/* 상단 통합 현황판 */}
        <div className="flex items-center gap-3 flex-wrap justify-center">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold flex-wrap justify-center">
            <span className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-full text-emerald-800 border border-emerald-100">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              학생: {studentCount}명
            </span>
            <span className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-full text-amber-800 border border-amber-100">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>
              고정석: {fixedCount}석
            </span>
            <span className="flex items-center gap-1.5 bg-rose-50 px-3 py-1.5 rounded-full text-rose-800 border border-rose-100">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block"></span>
              제외석: {excludedCount}석
            </span>
            <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full text-slate-700 border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-slate-400 inline-block"></span>
              빈자리: {isAssigned ? emptySeatsCount : Math.max(0, 20 - excludedCount)}석
            </span>
          </div>
        </div>
      </header>

      {/* 로딩 인디케이터 */}
      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-white/60 backdrop-blur-xs">
          <RefreshCw className="animate-spin text-emerald-600 mb-3" size={36} />
          <p className="text-sm font-bold text-slate-600 animate-pulse">클라우드 교실 데이터 동기화 중...</p>
        </div>
      ) : (
        /* --- 메인 화면 레이아웃 --- */
        <main className="flex-1 flex flex-col lg:flex-row p-4 sm:p-8 gap-6 sm:gap-8 max-w-7xl mx-auto w-full overflow-hidden">
          
          {/* --- 왼쪽 사이드바 제어 패널 --- */}
          <aside className="w-full lg:w-76 flex flex-col gap-6 shrink-0">
            
            {/* 1. 학생 수 및 퀵 설정 카드 */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider flex items-center gap-1.5">
                <Users size={14} className="text-slate-400" />
                학생 인원 기본 설정
              </label>
              <div className="relative">
                <select 
                  value={studentCount}
                  onChange={handleStudentCountChange}
                  disabled={isShuffling}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-black text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all cursor-pointer disabled:opacity-50 appearance-none"
                >
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      {num}명 구성
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-500 font-bold text-xs">
                  ▼
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-400 leading-normal">
                드롭다운을 변경하면 전체 인원수가 조절되며 이름은 자동 정렬됩니다.
              </p>
            </div>

            {/* 2. 학생 이름 실시간 편집 및 클라우드 저장 컴포넌트 */}
            <StudentManager 
              students={students}
              onUpdateStudents={handleUpdateStudents}
              onSaveStudentsToDb={handleSaveStudentsToDb}
              isSaving={isShuffling}
              saveMessage={studentSaveMessage}
            />

            {/* 3. 배치 전용 클라우드 컨트롤 센터 */}
            <div className="bg-gradient-to-br from-indigo-50/50 to-blue-50/30 p-6 rounded-2xl border border-indigo-100/60 space-y-4">
              <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                <CloudLightning size={14} className="text-indigo-500" />
                자리배치 클라우드 저장소
              </h3>
              
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  onClick={handleSaveSeatsToDb}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5 transition-all cursor-pointer transform active:scale-98"
                >
                  <Save size={13} />
                  현재 배치 영구 저장
                </button>

                <button
                  onClick={handleLoadSeatsFromDb}
                  className="w-full py-3 bg-white hover:bg-slate-50 text-indigo-700 border border-indigo-200 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer transform active:scale-98 shadow-xs"
                >
                  <FolderOpen size={13} />
                  저장된 자리 불러오기
                </button>
              </div>

              {seatSaveMessage && (
                <p className="text-[10px] text-indigo-600 font-extrabold text-center bg-indigo-100/50 py-1 rounded-md">
                  {seatSaveMessage}
                </p>
              )}
            </div>

            {/* 4. 자리 배정 실행 영역 */}
            <div className="flex flex-col gap-3 mt-auto">
              <button 
                onClick={handleAssignSeats}
                disabled={hasError || isShuffling}
                className={`w-full py-4 rounded-2xl font-black text-lg shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer transform active:scale-98 ${
                  hasError 
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none' 
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
                }`}
              >
                <Sparkles size={20} className={isShuffling ? 'animate-spin' : ''} />
                {isShuffling 
                  ? '무작위 정렬 중...' 
                  : isAssigned 
                    ? '다시 자리 배정' 
                    : '자리 배정 시작'
                }
              </button>
              
              <button 
                onClick={handleReset}
                disabled={isShuffling}
                className="w-full py-3 bg-white border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-2xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 transform active:scale-98"
              >
                <RotateCcw size={13} />
                제외 및 고정석 전체 해제
              </button>
            </div>
          </aside>

          {/* --- 오른쪽 영역: 교실 배치도 및 가이드 --- */}
          <section className="flex-1 flex flex-col gap-4 overflow-y-auto">
            
            {/* 칠판 간판 */}
            <div className="bg-slate-200 h-11 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-extrabold text-slate-500 tracking-[0.4em] uppercase shadow-inner relative shrink-0">
              <div className="absolute inset-0 bg-gradient-to-r from-slate-200/10 via-white/30 to-slate-200/10 pointer-events-none"></div>
              칠판 (교탁 / Front - 교사용 방향)
            </div>

            {/* 에러 경고 메시지 */}
            {hasError && (
              <div className="bg-amber-50 border-2 border-dashed border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-amber-800 text-xs sm:text-sm animate-pulse shrink-0">
                <AlertTriangle className="text-amber-500 shrink-0" size={24} />
                <div>
                  <strong className="font-bold">배치 정원 부족 경고:</strong> 현재 배치 가능한 자리가 <strong className="font-bold text-rose-600">{activeSeatsCount}석</strong>뿐인데, 배치해야 할 학생은 <strong className="font-bold text-emerald-700">{studentCount}명</strong>입니다. 제외석(X) 아이콘을 클릭하여 제외 상태를 해제해 주세요.
                </div>
              </div>
            )}

            {/* 실시간 자리 가이드 보드 */}
            <div className="bg-slate-100/50 rounded-2xl p-3 px-4 border border-slate-200/60 flex flex-wrap items-center justify-between gap-3 text-[11px] font-bold text-slate-500 shrink-0">
              <div className="flex items-center gap-1">
                <Info size={14} className="text-slate-400" />
                <span>자리 클릭 팁:</span>
                <span className="font-normal text-slate-500 ml-1">각 자리를 클릭하면 제외석 지정(X), 학생 고정석(🔒) 지정이 가능합니다.</span>
              </div>
              <div className="flex gap-3">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-md bg-white border border-slate-300"></span> 대기석</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-md bg-emerald-500"></span> 배치완료</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-md bg-amber-400"></span> 고정석(🔒)</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-md bg-rose-100 border border-dashed border-rose-300"></span> 제외석(X)</span>
              </div>
            </div>

            {/* 4행 5열 대형 교실 자리 그리드 */}
            <ClassroomGrid 
              seats={seats}
              students={students}
              onSeatClick={handleSeatClick}
              isAssigned={isAssigned}
            />

            {/* 뒤쪽 방향 표시 지시판 */}
            <div className="flex justify-center gap-8 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400 select-none py-1 shrink-0">
              <span>← 교실 뒤쪽 (사물함 / 입구 방향) →</span>
            </div>
          </section>

          {/* --- 개별 설정 다이얼로그 모달 --- */}
          <SeatSettingsModal 
            isOpen={isModalOpen}
            onClose={() => {
              setIsModalOpen(false);
              setSelectedSeat(null);
            }}
            seat={selectedSeat}
            students={students}
            allSeats={seats}
            onUpdateSeat={handleUpdateSeat}
            onSwapOrAssign={handleSwapOrAssign}
          />

        </main>
      )}

      {/* --- 하단 푸터 영역 --- */}
      <footer className="py-5 border-t border-slate-200 bg-white text-center text-[11px] text-slate-400 shrink-0">
        <p>© 2026 초등 교실 자리 바꾸기 프로그램 (원격 동기화 버전). 모든 데이터는 원격 Firebase Firestore에 상시 안전하게 자동 보관됩니다.</p>
      </footer>
    </div>
  );
}
