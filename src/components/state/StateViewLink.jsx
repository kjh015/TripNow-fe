import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';

/** 상태 화면 아래 보조 이동 버튼 (홈으로, 목록으로 등) */
const StateViewLink = ({ to, icon = null, primary = false, children }) => (
  <Link to={to} className={`btn state-view-btn ${primary ? '' : 'state-view-btn-secondary'}`}>
    {icon && <i className={`bi ${icon} me-2`} />}
    {children}
  </Link>
);

StateViewLink.propTypes = {
  to: PropTypes.string.isRequired,
  icon: PropTypes.string,
  /** 화면의 주 버튼이면 true (기본은 흰 바탕 보조 버튼) */
  primary: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

export default StateViewLink;
