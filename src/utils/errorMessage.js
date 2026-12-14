import { toast } from 'react-toastify';
import { ERROR_KIND, ERROR_MESSAGES, CONNECTION_ERROR_KINDS } from '../constants/errorMessages';

/**
 * 오류를 화면에서 다룰 종류로 나눈다.
 * axios 오류가 아니면(렌더 오류 등) UNKNOWN.
 */
export const getErrorKind = (err) => {
  if (!err) return ERROR_KIND.UNKNOWN;
  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') return ERROR_KIND.TIMEOUT;
  const status = err.response?.status;
  if (!status) return err.isAxiosError || err.request ? ERROR_KIND.NETWORK : ERROR_KIND.UNKNOWN;
  if (status >= 500) return ERROR_KIND.SERVER;
  if (status === 404) return ERROR_KIND.NOT_FOUND;
  if (status === 401 || status === 403) return ERROR_KIND.AUTH;
  return ERROR_KIND.CLIENT;
};

export const isConnectionError = (err) => CONNECTION_ERROR_KINDS.includes(getErrorKind(err));

/**
 * 사용자에게 보여 줄 오류 문구.
 * - 연결 계열(네트워크·타임아웃·5xx): 어떤 요청이든 공통 문구
 * - 그 밖(4xx): 백엔드가 준 message → 화면이 준 fallback → 종류별 기본 문구 순
 */
export const getErrorMessage = (err, fallback) => {
  const kind = getErrorKind(err);
  if (CONNECTION_ERROR_KINDS.includes(kind)) return ERROR_MESSAGES[kind].description;
  return err?.response?.data?.message || fallback || ERROR_MESSAGES[kind].description;
};

/**
 * 오류 toast. 연결 계열은 종류별 toastId를 붙여, 한 화면에서 여러 요청이 동시에 실패해도 toast가 쌓이지 않게 한다.
 */
export const toastError = (err, fallback) => {
  const kind = getErrorKind(err);
  const options = CONNECTION_ERROR_KINDS.includes(kind) ? { toastId: `error-${kind}` } : undefined;
  toast.error(getErrorMessage(err, fallback), options);
};
