/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Student {
  id: number;     // 학생 번호 고유 식별자 (1, 2, 3...)
  name: string;   // 학생 이름 (기본값: "학생 1", "학생 2" 등, 수정 가능)
}

export interface Seat {
  id: number;               // 자리 번호 (1 ~ 20)
  isExcluded: boolean;      // 제외석(X) 표시 여부 (학생이 배치되지 않음)
  studentId: number | null; // 현재 이 자리에 배정된 학생의 ID (없으면 null)
  isFixed: boolean;         // 특정 학생이 이 자리에 고정(🔒)되었는지 여부
}

export interface ClassroomData {
  students: Student[];      // 학생 리스트
  seats: Seat[];            // 실시간 배치 시각화 자리 상태 리스트 (20개)
  savedSeats: Seat[] | null; // 교사가 따로 '자리 저장' 버튼으로 저장해둔 자리 상태 스냅샷
  lastSavedAt: string | null; // 최근 저장된 시각 (ISO string)
}
