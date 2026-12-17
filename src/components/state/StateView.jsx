import PropTypes from 'prop-types';

/**
 * 오류·빈 결과 화면의 공통 틀 (아이콘 원 + 제목 + 설명 + 버튼).
 * 직접 쓰기보다 ErrorState·EmptyState를 쓴다.
 *
 * size
 * - page: 화면 전체 (ErrorBoundary·404 등)
 * - section: 목록·카드 영역 자리
 * - inline: 표 셀·작은 카드 안 한 줄
 * tone
 * - brand: 빈 결과·안내
 * - warning: 연결 실패 등 오류
 */
const StateView = ({ icon, title, description = null, eyebrow = null, size = 'section', tone = 'brand', children = null }) => (
  <div className={`state-view state-view-${size} state-view-${tone}`} role={tone === 'warning' ? 'alert' : 'status'}>
    <div className="state-view-icon" aria-hidden="true">
      <i className={`bi ${icon}`} />
    </div>
    <div className="state-view-text">
      {eyebrow && <p className="state-view-eyebrow">{eyebrow}</p>}
      <p className="state-view-title">{title}</p>
      {description && <p className="state-view-desc">{description}</p>}
    </div>
    {children && <div className="state-view-actions">{children}</div>}
  </div>
);

StateView.propTypes = {
  icon: PropTypes.string.isRequired,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  /** 제목 위 작은 라벨 (예: 404) */
  eyebrow: PropTypes.node,
  size: PropTypes.oneOf(['page', 'section', 'inline']),
  tone: PropTypes.oneOf(['brand', 'warning']),
  children: PropTypes.node,
};

export default StateView;
