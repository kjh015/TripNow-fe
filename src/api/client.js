import axios from "axios";
import { toast } from "react-toastify";
import { clearPendingWrites } from "../utils/pendingWrites";
import { toastError } from "../utils/errorMessage";
import { API_TIMEOUT_MS, GET_RETRY_DELAY_MS, GET_RETRY_STATUSES } from "../constants/errorMessages";

export const BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:8000";

const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: API_TIMEOUT_MS,
});

// 요청 인터셉터: accessToken 자동 주입
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 토큰 갱신 중복 요청 방지
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 일시적인 서버 오류로 실패한 조회(GET)인지 판단한다. 한 요청에 한 번만 다시 보낸다.
 * - 다시 보내는 경우: 응답이 없는 연결 실패, 502·503·504
 * - 다시 보내지 않는 경우: GET이 아닌 요청(쓰기를 두 번 처리할 수 있다), 이미 다시 보낸 요청,
 *   화면이 취소한 요청, 프론트 제한 시간(15초) 초과(이미 오래 기다렸다), 그 밖의 응답 코드
 */
const shouldRetryGet = (error) => {
  const config = error.config;
  if (!config || config._getRetried) return false;
  if ((config.method || "get").toLowerCase() !== "get") return false;
  if (axios.isCancel(error) || config.signal?.aborted) return false;
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return false;
  if (!error.response) return true;
  return GET_RETRY_STATUSES.includes(error.response.status);
};

// 응답 인터셉터: 일시적인 조회 실패는 한 번 다시 보내고, 401 시 토큰 갱신 후 재시도
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (shouldRetryGet(error)) {
      originalRequest._getRetried = true;
      await wait(GET_RETRY_DELAY_MS);
      // 기다리는 동안 화면이 요청을 취소했으면(페이지 이동 등) 다시 보내지 않는다
      if (originalRequest.signal?.aborted) return Promise.reject(error);
      return apiClient(originalRequest);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      let accessToken;
      try {
        const refreshRes = await axios.post(
          `${BASE_URL}/api/v1/auth/tokens/refresh`,
          {},
          { withCredentials: true, timeout: API_TIMEOUT_MS }
        );
        accessToken = refreshRes.headers.authorization?.replace(/^Bearer\s+/i, "");
        localStorage.setItem("accessToken", accessToken);
        apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        processQueue(null, accessToken);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // 서버 장애(5xx)·네트워크 실패는 토큰이 유효할 수 있으므로 로그아웃시키지 않는다
        const status = refreshError.response?.status;
        if (!status || status >= 500) {
          toastError(refreshError);
          return Promise.reject(refreshError);
        }
        localStorage.removeItem("accessToken");
        localStorage.removeItem("nickname");
        clearPendingWrites();
        toast.error("로그인이 만료되었습니다. 다시 로그인해주세요.");
        if (window._navigate) window._navigate("/");
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }

      // 재시도는 재발급 try 밖에서 한다. 재시도 요청의 실패(400·409 등)를 재발급 실패로 보고 로그아웃시키지 않기 위해서다
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(originalRequest);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
