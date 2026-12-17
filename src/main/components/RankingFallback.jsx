import PropTypes from 'prop-types';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorState from '../../components/state/ErrorState';
import EmptyState from '../../components/state/EmptyState';
import { RANKING_STATUS } from '../../constants/ranking';
import { ERROR_KIND } from '../../constants/errorMessages';

/**
 * 랭킹 카드 자리에 카드 대신 보여 줄 화면. 카드를 그려도 되면 null.
 * - 첫 데이터 대기 중 → 스피너
 * - 제한 시간 안에 못 받음 → 오류 + 다시 시도 (늦게라도 데이터가 오면 MainPage가 READY로 바꿔 카드로 돌아온다)
 * - 받았지만 비어 있음 → 빈 결과 안내
 */
const RankingFallback = ({ status, isEmpty, onRetry = undefined, loadingText = undefined, minHeight = 140, size = 'section' }) => {
  if (status === RANKING_STATUS.LOADING) {
    return <LoadingSpinner text={loadingText} minHeight={minHeight} />;
  }
  if (status === RANKING_STATUS.ERROR) {
    return (
      <ErrorState
        kind={ERROR_KIND.NETWORK}
        title="실시간 순위를 불러오지 못했어요"
        description="서버와 다시 연결되면 순위를 자동으로 보여 드릴게요."
        onRetry={onRetry}
        size={size}
      />
    );
  }
  if (isEmpty) {
    return (
      <EmptyState
        icon="bi-bar-chart-line"
        title="아직 집계된 순위가 없어요"
        description="여행지 조회·찜·댓글이 쌓이면 순위가 표시돼요."
        size={size}
      />
    );
  }
  return null;
};

RankingFallback.propTypes = {
  status: PropTypes.oneOf(Object.values(RANKING_STATUS)).isRequired,
  isEmpty: PropTypes.bool.isRequired,
  onRetry: PropTypes.func,
  loadingText: PropTypes.string,
  minHeight: PropTypes.number,
  size: PropTypes.oneOf(['section', 'inline']),
};

export default RankingFallback;
