import { getErrorKind, getErrorMessage, isConnectionError } from './errorMessage';
import { ERROR_KIND, ERROR_MESSAGES } from '../constants/errorMessages';

const httpError = (status, message) => ({
  isAxiosError: true,
  response: { status, data: message ? { message } : {} },
});

describe('getErrorKind', () => {
  test('응답이 없는 axios 오류는 network', () => {
    expect(getErrorKind({ isAxiosError: true, code: 'ERR_NETWORK', request: {} })).toBe(ERROR_KIND.NETWORK);
  });

  test('타임아웃은 timeout', () => {
    expect(getErrorKind({ isAxiosError: true, code: 'ECONNABORTED', request: {} })).toBe(ERROR_KIND.TIMEOUT);
  });

  test('상태 코드별 분류', () => {
    expect(getErrorKind(httpError(503))).toBe(ERROR_KIND.SERVER);
    expect(getErrorKind(httpError(404))).toBe(ERROR_KIND.NOT_FOUND);
    expect(getErrorKind(httpError(403))).toBe(ERROR_KIND.AUTH);
    expect(getErrorKind(httpError(409))).toBe(ERROR_KIND.CLIENT);
  });

  test('HTTP와 무관한 오류·null은 unknown', () => {
    expect(getErrorKind(new Error('boom'))).toBe(ERROR_KIND.UNKNOWN);
    expect(getErrorKind(null)).toBe(ERROR_KIND.UNKNOWN);
  });
});

describe('getErrorMessage', () => {
  test('연결 계열은 백엔드 메시지·fallback 대신 공통 문구', () => {
    const err = { isAxiosError: true, code: 'ERR_NETWORK', request: {} };
    expect(getErrorMessage(err, '글을 작성하지 못했어요.')).toBe(ERROR_MESSAGES[ERROR_KIND.NETWORK].description);
    expect(getErrorMessage(httpError(500, 'NPE at ...'), 'x')).toBe(ERROR_MESSAGES[ERROR_KIND.SERVER].description);
  });

  test('4xx는 백엔드 메시지 → fallback → 기본 문구 순', () => {
    expect(getErrorMessage(httpError(409, '이미 사용 중인 닉네임입니다.'), 'x')).toBe('이미 사용 중인 닉네임입니다.');
    expect(getErrorMessage(httpError(400), '글을 작성하지 못했어요.')).toBe('글을 작성하지 못했어요.');
    expect(getErrorMessage(httpError(400))).toBe(ERROR_MESSAGES[ERROR_KIND.CLIENT].description);
  });

  test('isConnectionError', () => {
    expect(isConnectionError(httpError(502))).toBe(true);
    expect(isConnectionError(httpError(400))).toBe(false);
  });
});
