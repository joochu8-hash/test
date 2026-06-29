/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc,
  getDocFromServer
} from 'firebase/firestore';

// Firebase 프로젝트 설정 정보
// firebase-applet-config.json 파일의 값을 기반으로 구성되었습니다.
const firebaseConfig = {
  projectId: "probable-analog-ghh41",
  appId: "1:993935411530:web:46e7bc132246afa90dd9b3",
  apiKey: "AIzaSyDfrijNyxzj_O-q47BBJR386x7ojAqCe6s",
  authDomain: "probable-analog-ghh41.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-39c006da-0b44-4097-bb38-99188dc89848",
  storageBucket: "probable-analog-ghh41.firebasestorage.app",
  messagingSenderId: "993935411530"
};

// 헬퍼: Firebase 초기화 및 Firestore 객체 반환 함수
let dbInstance: ReturnType<typeof getFirestore> | null = null;

export function getDb() {
  if (!dbInstance) {
    try {
      const app = initializeApp(firebaseConfig);
      // 지정된 커스텀 firestoreDatabaseId를 사용해 Firestore 인스턴스 초기화
      dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    } catch (error) {
      console.error("Firebase 초기화 중 에러가 발생했습니다:", error);
      throw error;
    }
  }
  return dbInstance;
}

// 최초 연결 테스트 함수 (Prerequisite 검증용)
export async function testFirebaseConnection(): Promise<boolean> {
  try {
    const db = getDb();
    // 서버에서 직접 읽어와 연결이 원활한지 테스트합니다.
    await getDocFromServer(doc(db, 'test_connection', 'ping'));
    console.log("Firebase Firestore 연결 성공!");
    return true;
  } catch (error) {
    console.warn("Firebase 연결 테스트 경고 (오프라인이거나 아직 빈 컬렉션일 수 있음):", error);
    return false;
  }
}
