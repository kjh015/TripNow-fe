import PropTypes from 'prop-types';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/state/ErrorState';

/**
 * 관리자 표 tbody 안에 데이터 행 대신 넣는 상태 행 (로딩·오류·빈 결과). 데이터 행을 그려도 되면 null.
 *
 * 보여 줄 데이터가 없을 때만 로딩·오류 화면을 띄운다.
 * 이미 데이터가 있는 상태에서 다시 조회하는 경우(행 펼침·수정·페이지 이동 후 재조회)는 표를 그대로 두고,
 * 실패는 화면 쪽에서 toastError로 알린다. 표가 깜빡이거나 펼친 행이 접히지 않게 하기 위해서다.
 */
const AdminTableStatusRow = ({
  colSpan,
  isEmpty,
  loading = false,
  error = null,
  onRetry = undefined,
  emptyText = '데이터가 없습니다.',
  loadingText = '불러오는 중...',
}) => {
  if (!isEmpty) return null;
  let content;
  if (loading) {
    content = <LoadingSpinner size="sm" text={loadingText} />;
  } else if (error) {
    content = <ErrorState error={error} onRetry={onRetry} />;
  } else {
    return (
      <tr>
        <td colSpan={colSpan} className="text-center text-muted py-5">{emptyText}</td>
      </tr>
    );
  }
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">{content}</td>
    </tr>
  );
};

AdminTableStatusRow.propTypes = {
  colSpan: PropTypes.number.isRequired,
  /** 지금 표에 그릴 데이터 행이 없는지 */
  isEmpty: PropTypes.bool.isRequired,
  loading: PropTypes.bool,
  error: PropTypes.object,
  onRetry: PropTypes.func,
  emptyText: PropTypes.string,
  loadingText: PropTypes.string,
};

export default AdminTableStatusRow;
