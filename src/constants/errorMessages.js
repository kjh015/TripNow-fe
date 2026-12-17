// 오류 종류. getErrorKind가 axios 오류를 이 중 하나로 나눈다
export const ERROR_KIND = {
  NETWORK: 'network',   // 응답 자체가 없음 (서버 다운·인터넷 끊김)
  TIMEOUT: 'timeout',   // 응답이 제한 시간 안에 오지 않음
  SERVER: 'server',     // 5xx
  NOT_FOUND: 'notFound', // 404
  AUTH: 'auth',         // 401·403
  CLIENT: 'client',     // 그 밖의 4xx (입력값·업무 규칙 오류)
  UNKNOWN: 'unknown',   // 렌더 오류 등 HTTP와 무관한 오류
};

// API 요청 제한 시간. 서버가 연결만 잡고 응답하지 않을 때 로딩이 끝나지 않는 것을 막는다
export const API_TIMEOUT_MS = 15000;

// 조회(GET) 요청이 일시적인 서버 오류로 실패했을 때 다시 보내기 전에 기다리는 시간.
// 오래 쓰지 않은 서비스는 첫 요청에서 메모리를 스왑에서 다시 읽느라 하위 호출 제한 시간을 넘길 수 있다(503). 잠시 뒤 한 번 더 보내면 대부분 성공한다
export const GET_RETRY_DELAY_MS = 1000;

// 조회 요청을 한 번 다시 보낼 응답 코드. 게이트웨이·web-api가 하위 서비스에 닿지 못했다는 뜻이라 같은 요청이 다음에는 성공할 수 있다.
// 500은 서버 코드 오류일 가능성이 커서 다시 보내도 같은 결과라 넣지 않는다
export const GET_RETRY_STATUSES = [502, 503, 504];

// 오류 종류별 아이콘(bootstrap-icons)과 문구. 제목·아이콘은 ErrorState에서, 설명은 toast·알림에서도 쓴다
export const ERROR_MESSAGES = {
  [ERROR_KIND.NETWORK]: {
    icon: 'bi-wifi-off',
    title: '서버와 연결할 수 없어요',
    description: '인터넷 연결을 확인하거나 잠시 후 다시 시도해 주세요.',
  },
  [ERROR_KIND.TIMEOUT]: {
    icon: 'bi-hourglass-split',
    title: '응답이 늦어지고 있어요',
    description: '서버가 바빠 응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.',
  },
  [ERROR_KIND.SERVER]: {
    icon: 'bi-cloud-slash',
    title: '일시적인 문제가 생겼어요',
    description: '서버에 일시적인 문제가 있어요. 잠시 후 다시 시도해 주세요.',
  },
  [ERROR_KIND.NOT_FOUND]: {
    icon: 'bi-signpost-split',
    title: '찾을 수 없어요',
    description: '삭제되었거나 존재하지 않는 정보예요.',
  },
  [ERROR_KIND.AUTH]: {
    icon: 'bi-lock',
    title: '권한이 없어요',
    description: '로그인 상태를 확인한 뒤 다시 시도해 주세요.',
  },
  [ERROR_KIND.CLIENT]: {
    icon: 'bi-exclamation-circle',
    title: '요청을 처리하지 못했어요',
    description: '입력한 내용을 확인한 뒤 다시 시도해 주세요.',
  },
  [ERROR_KIND.UNKNOWN]: {
    icon: 'bi-emoji-frown',
    title: '문제가 발생했어요',
    description: '예상치 못한 문제가 발생했어요. 잠시 후 다시 시도해 주세요.',
  },
};

// 연결 계열 오류. 어떤 요청이 실패했는지보다 "서버에 닿지 않는다"는 사실이 더 중요해 화면별 문구 대신 공통 문구를 쓴다
export const CONNECTION_ERROR_KINDS = [ERROR_KIND.NETWORK, ERROR_KIND.TIMEOUT, ERROR_KIND.SERVER];
