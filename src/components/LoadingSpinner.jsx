import PropTypes from 'prop-types';
import { FaMapMarkedAlt } from 'react-icons/fa';

/**
 * 데이터를 불러오는 동안 보여 주는 로딩 표시.
 * - size="md": 지도 아이콘 + 회전 링 (페이지·카드 영역)
 * - size="sm": 작은 링 + 한 줄 문구 (표 셀·모달 안)
 * minHeight는 자리 높이를 미리 잡아 로드 전후로 화면이 덜컹이지 않게 하는 런타임 값이라 인라인으로 둔다
 */
const LoadingSpinner = ({ text = '데이터를 불러오는 중...', minHeight = 140, size = 'md' }) => {
  if (size === 'sm') {
    return (
      <div className="loading-spinner loading-spinner-sm" role="status" aria-live="polite">
        <span className="loading-spinner-ring" aria-hidden="true" />
        <span className="loading-spinner-text">{text}</span>
      </div>
    );
  }
  return (
    <div className="loading-spinner" style={{ minHeight }} role="status" aria-live="polite">
      <div className="loading-spinner-visual" aria-hidden="true">
        <span className="loading-spinner-ring" />
        <FaMapMarkedAlt className="loading-spinner-icon" />
      </div>
      <p className="loading-spinner-text">{text}</p>
    </div>
  );
};

LoadingSpinner.propTypes = {
  text: PropTypes.string,
  minHeight: PropTypes.number,
  size: PropTypes.oneOf(['sm', 'md']),
};

export default LoadingSpinner;
