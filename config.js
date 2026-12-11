/* (주)미래 금형관리 시스템 — Firebase 연결 설정
 *
 * Firebase 콘솔 → 프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → 웹 앱의 "SDK 설정 및 구성"에서
 * firebaseConfig 값을 복사해 아래 firebase: { ... } 안에 붙여 넣으세요.
 * (이 값은 공개되어도 괜찮습니다. 데이터는 로그인과 보안 규칙으로 보호됩니다.)
 *
 * firebase 를 null 로 두면 서버 없이 이 기기에만 저장하는 방식으로 동작합니다.
 */
window.MIRAE_CONFIG = {
  // 휴대폰 설치 QR 이 가리킬 앱 주소 (GitHub Pages 주소). 비워 두면 지금 열린 주소를 씁니다.
  //   예) appUrl: 'https://chanwooklee83.github.io/저장소이름/',
  appUrl: 'https://chanwooklee83.github.io/Mold-Maint/',
  // 푸시 알림 키: Firebase 콘솔 → 프로젝트 설정 → 클라우드 메시징 → 웹 구성 → 웹 푸시 인증서 → [키 쌍 생성] 후 나온 값
  vapidKey: 'BKV3fPezkD8QgaQABOhqmIcEGtsZ9fF6uJUyohr5AUQ3GrSdZWnBQtrNxl3ujTZK2-CicWbJKW5ECCoQijku9BY',
  firebase: {
    apiKey: "AIzaSyDtvVLLl0zfl-gfFQ2PHQ3keSq_NfCydpM",
    authDomain: "mold-dc97f.firebaseapp.com",
    projectId: "mold-dc97f",
    storageBucket: "mold-dc97f.firebasestorage.app",
    messagingSenderId: "931331847911",
    appId: "1:931331847911:web:3546273dddf4b44bf9d442",
  },
};
