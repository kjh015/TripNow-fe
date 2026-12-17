// 소셜 로그인 상수
// 백엔드 OAuth2FailureCode(web-api-service)가 /oauth2/redirect?error=<코드>로 전달하는 값과 1:1 매핑

export const OAUTH2_PROVIDERS = {
    KAKAO: 'kakao',
};

export const OAUTH2_ERROR_MESSAGES = {
    access_denied: '로그인 동의가 취소되었어요.',
    provider_server_error: '인증 서버와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    session_expired: '로그인 시간이 만료되었어요. 다시 시도해 주세요.',
    authentication_failed: '인증에 실패했어요. 다시 시도해 주세요.',
    system_error: '인증을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
};

export const OAUTH2_DEFAULT_ERROR_MESSAGE = '소셜 로그인에 실패했어요. 다시 시도해 주세요.';
