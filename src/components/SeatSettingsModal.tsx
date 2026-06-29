/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Seat, Student } from '../types';
import { X, Lock, Unlock, Ban, Check, RefreshCw, UserCheck } from 'lucide-react';

interface SeatSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  seat: Seat | null;
  students: Student[];
  allSeats: Seat[];
  onUpdateSeat: (updatedSeat: Seat) => void;
  onSwapOrAssign: (seatId: number, studentId: number | null, isFixed: boolean) => void;
}

export default function SeatSettingsModal({
  isOpen,
  onClose,
  seat,
  students,
  allSeats,
  onUpdateSeat,
  onSwapOrAssign,
}: SeatSettingsModalProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [isFixed, setIsFixed] = useState<boolean>(false);

  // 모달이 열리거나 선택된 자리가 바뀔 때 상태 초기화
  useEffect(() => {
    if (seat) {
      setSelectedStudentId(seat.studentId);
      setIsFixed(seat.isFixed);
    }
  }, [seat, isOpen]);

  if (!isOpen || !seat) return null;

  // 특정 학생이 이미 다른 어느 자리에 고정되어 있는지 정보를 찾아주는 헬퍼
  const getStudentCurrentSeat = (studentId: number) => {
    const current = allSeats.find(s => s.studentId === studentId && s.id !== seat.id);
    return current ? current.id : null;
  };

  // 제외석(X) 토글
  const handleToggleExclude = () => {
    const updated: Seat = {
      ...seat,
      isExcluded: !seat.isExcluded,
      studentId: null, // 제외되면 학생 배정은 초기화
      isFixed: false,   // 제외되면 고정도 해제
    };
    onUpdateSeat(updated);
    onClose();
  };

  // 저장 버튼 클릭 시 호출
  const handleSave = () => {
    onSwapOrAssign(seat.id, selectedStudentId, selectedStudentId ? isFixed : false);
    onClose();
  };

  // 배치 제거 (공석으로 만듦)
  const handleClearSeat = () => {
    const updated: Seat = {
      ...seat,
      studentId: null,
      isFixed: false,
    };
    onUpdateSeat(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 백드롭 오버레이 */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" 
        onClick={onClose}
      />

      {/* 모달 창 본체 */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 max-w-md w-full relative z-10 overflow-hidden transform transition-all animate-in fade-in-50 zoom-in-95 duration-200">
        
        {/* 헤더 영역 */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-black text-xs">
              {seat.id}
            </div>
            <h3 className="font-bold text-slate-800 text-base sm:text-lg">
              {seat.id}번 자리 개별 설정
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200/60 rounded-full text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 바디 영역 */}
        <div className="p-6 space-y-5">
          {/* 1. 제외석 설정 라디오/토글 */}
          <div className="bg-rose-50/40 rounded-2xl p-4 border border-rose-100/50 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-sm font-bold text-rose-800 flex items-center gap-1.5">
                <Ban size={15} />
                X 제외석(빈자리)으로 설정
              </span>
              <p className="text-[11px] text-rose-600">이 자리는 무작위 배정 시 학생을 배치하지 않습니다.</p>
            </div>
            <button
              onClick={handleToggleExclude}
              className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer ${
                seat.isExcluded
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm'
                  : 'bg-white border border-rose-200 text-rose-700 hover:bg-rose-50'
              }`}
            >
              {seat.isExcluded ? '제외석 해제' : '제외석 지정'}
            </button>
          </div>

          {!seat.isExcluded && (
            <>
              {/* 2. 학생 지정 및 고정 설정 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    배정 학생 지정 (고정석 용)
                  </label>
                  {selectedStudentId && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsFixed(!isFixed)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer ${
                          isFixed 
                            ? 'bg-amber-100 border border-amber-200 text-amber-800' 
                            : 'bg-slate-100 border border-slate-200 text-slate-500 hover:bg-slate-200/60'
                        }`}
                      >
                        {isFixed ? <Lock size={12} className="fill-amber-800/10" /> : <Unlock size={12} />}
                        {isFixed ? '고정석 활성' : '고정석 해제상태'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-2xl bg-slate-50 p-2 space-y-1">
                  <button
                    onClick={() => {
                      setSelectedStudentId(null);
                      setIsFixed(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                      selectedStudentId === null
                        ? 'bg-emerald-600 text-white'
                        : 'hover:bg-slate-200/50 text-slate-500'
                    }`}
                  >
                    <span>없음 (공석 대기)</span>
                    {selectedStudentId === null && <Check size={14} />}
                  </button>

                  {students.map((student) => {
                    const otherSeatId = getStudentCurrentSeat(student.id);
                    const isSelected = selectedStudentId === student.id;
                    
                    return (
                      <button
                        key={student.id}
                        onClick={() => {
                          setSelectedStudentId(student.id);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'hover:bg-slate-200/50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`${isSelected ? 'text-white' : 'text-slate-400'}`}>
                            번호: {student.id}
                          </span>
                          <span className="font-extrabold">{student.name}</span>
                          {otherSeatId !== null && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-semibold ${
                              isSelected ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-200/80 text-slate-500'
                            }`}>
                              현재 {otherSeatId}번 자리 거주
                            </span>
                          )}
                        </div>
                        {isSelected && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
                
                {selectedStudentId && getStudentCurrentSeat(selectedStudentId) !== null && (
                  <p className="text-[10px] text-amber-600 flex items-center gap-1 leading-normal font-medium px-1 bg-amber-50/50 py-1.5 rounded-lg border border-amber-100/40">
                    ⚠️ 다른 자리에 있던 학생을 지정하면, 이전 자리에서 이쪽으로 자동 이동 및 고정 처리됩니다.
                  </p>
                )}
              </div>

              {/* 고정석 설명글 */}
              {selectedStudentId && isFixed && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2.5 text-amber-900 text-xs">
                  <Lock size={15} className="text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="font-bold">고정 상태:</strong> 자리를 무작위로 다시 배정해도 이 학생은 이 자리에 항상 고정됩니다.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* 푸터 버튼군 */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          {seat.studentId !== null ? (
            <button
              onClick={handleClearSeat}
              className="px-4 py-2.5 bg-white border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
            >
              자리 비우기
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold rounded-xl transition-all cursor-pointer"
            >
              닫기
            </button>
            <button
              onClick={handleSave}
              disabled={seat.isExcluded}
              className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                seat.isExcluded 
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <UserCheck size={14} />
              적용하기
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
