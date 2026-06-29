/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, KeyboardEvent } from 'react';
import { Student } from '../types';
import { Plus, Trash2, Save, User, RefreshCw, CheckCircle2 } from 'lucide-react';

interface StudentManagerProps {
  students: Student[];
  onUpdateStudents: (updatedStudents: Student[]) => void;
  onSaveStudentsToDb: () => Promise<void>;
  isSaving: boolean;
  saveMessage: string | null;
}

export default function StudentManager({
  students,
  onUpdateStudents,
  onSaveStudentsToDb,
  isSaving,
  saveMessage,
}: StudentManagerProps) {
  const [newStudentName, setNewStudentName] = useState<string>('');

  // 특정 학생 이름 변경 핸들러
  const handleNameChange = (id: number, newName: string) => {
    const updated = students.map(student => {
      if (student.id === id) {
        return { ...student, name: newName };
      }
      return student;
    });
    onUpdateStudents(updated);
  };

  // 학생 추가 함수
  const handleAddStudent = () => {
    if (students.length >= 20) {
      alert("교실 자리가 총 20석이므로 학생은 최대 20명까지만 추가할 수 있습니다.");
      return;
    }

    // 빈자리 아이디 찾기 (1 ~ 20 중 비어있는 가장 작은 번호 우선 부여)
    const existingIds = students.map(s => s.id);
    let nextId = 1;
    while (existingIds.includes(nextId) && nextId <= 20) {
      nextId++;
    }

    const nameToUse = newStudentName.trim() || `학생 ${nextId}`;
    const newStudent: Student = {
      id: nextId,
      name: nameToUse
    };

    // ID 순서대로 자동 정렬하여 추가
    const updated = [...students, newStudent].sort((a, b) => a.id - b.id);
    onUpdateStudents(updated);
    setNewStudentName('');
  };

  // 엔터 키 누르면 바로 학생 추가
  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleAddStudent();
    }
  };

  // 학생 삭제 함수
  const handleRemoveStudent = (id: number) => {
    if (students.length <= 1) {
      alert("최소 1명의 학생은 유지되어야 합니다.");
      return;
    }
    const updated = students.filter(student => student.id !== id);
    onUpdateStudents(updated);
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <User size={14} className="text-slate-400" />
          학생 이름 직접 수정 & 명단 관리
        </label>
        <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full font-bold text-slate-500">
          현재: {students.length}명
        </span>
      </div>

      {/* 퀵 학생 추가 인풋 */}
      {students.length < 20 ? (
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="추가할 학생 이름 입력..."
            value={newStudentName}
            onChange={(e) => setNewStudentName(e.target.value)}
            onKeyDown={handleKeyPress}
            className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700"
          />
          <button
            onClick={handleAddStudent}
            className="p-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100/80 rounded-xl transition-all cursor-pointer shrink-0"
            title="학생 신규 추가"
          >
            <Plus size={16} />
          </button>
        </div>
      ) : (
        <p className="text-[10px] text-amber-600 text-center font-bold">⚠️ 정원 초과 (최대 20명 배치 가능)</p>
      )}

      {/* 스크롤 가능한 실시간 이름 편집 리스트 */}
      <div className="max-h-56 overflow-y-auto border border-slate-100 rounded-xl bg-slate-50/50 p-2 space-y-1.5 scrollbar-thin">
        {students.map((student, index) => (
          <div 
            key={student.id} 
            className="flex items-center gap-2 bg-white p-1.5 rounded-lg border border-slate-200/60 shadow-xs hover:border-slate-300 transition-all"
          >
            {/* 고유 번호 표시 */}
            <span className="text-[10px] font-extrabold text-slate-400 w-5 text-center shrink-0">
              {student.id}
            </span>

            {/* 이름 실시간 수정 인풋 */}
            <input
              type="text"
              value={student.name}
              onChange={(e) => handleNameChange(student.id, e.target.value)}
              className="flex-1 bg-transparent px-1 py-0.5 text-xs font-bold text-slate-700 focus:bg-indigo-50/50 focus:ring-1 focus:ring-indigo-200 focus:outline-none rounded-md"
              title="이름을 바로 수정할 수 있습니다."
            />

            {/* 개별 학생 삭제 버튼 */}
            <button
              onClick={() => handleRemoveStudent(student.id)}
              className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-all cursor-pointer shrink-0"
              title="학생 삭제"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* 명단 저장 제어판 */}
      <div className="space-y-2">
        <button
          onClick={onSaveStudentsToDb}
          disabled={isSaving}
          className={`w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs shadow-lg shadow-indigo-100 flex items-center justify-center gap-1.5 transition-all cursor-pointer transform active:scale-98 ${
            isSaving ? 'opacity-70 cursor-not-allowed shadow-none' : ''
          }`}
        >
          {isSaving ? (
            <RefreshCw size={14} className="animate-spin" />
          ) : (
            <Save size={14} />
          )}
          학생 명단 클라우드 저장
        </button>

        {/* 저장 성공/실패 시각 가이드 메시지 */}
        {saveMessage && (
          <div className="text-[10px] text-center font-bold text-indigo-600 animate-pulse bg-indigo-50/60 py-1.5 rounded-lg border border-indigo-100 flex items-center justify-center gap-1">
            <CheckCircle2 size={11} />
            {saveMessage}
          </div>
        )}
      </div>
    </div>
  );
}
