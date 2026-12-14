import PropTypes from 'prop-types';
import StateView from './StateView';

/**
 * 불러오기는 성공했지만 보여 줄 데이터가 없을 때의 화면.
 *
 * 사용 예)
 *   <EmptyState title="찜한 여행지가 없어요" description="마음에 드는 여행지를 찜해 보세요." />
 */
const EmptyState = ({ icon = 'bi-compass', title, description = null, action = null, size = 'section' }) => (
  <StateView icon={icon} title={title} description={description} size={size} tone="brand">
    {action}
  </StateView>
);

EmptyState.propTypes = {
  /** bootstrap-icons 클래스 (예: bi-compass) */
  icon: PropTypes.string,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  /** 보조 버튼 (StateViewLink 등) */
  action: PropTypes.node,
  size: PropTypes.oneOf(['page', 'section', 'inline']),
};

export default EmptyState;
