// 메인 실시간 랭킹(SSE) 화면 상태
export const RANKING_STATUS = {
  LOADING: 'loading', // 첫 데이터를 기다리는 중
  READY: 'ready',     // 데이터를 한 번 이상 받음 (빈 배열일 수 있음)
  ERROR: 'error',     // 제한 시간 안에 데이터를 받지 못함 — EventSource는 뒤에서 계속 재연결하고, 데이터가 오면 READY로 바뀐다
};

// 첫 랭킹 데이터를 기다리는 최대 시간. 서버가 꺼져 있을 때 스피너가 끝없이 도는 것을 막는다
export const RANKING_WAIT_MS = 8000;
