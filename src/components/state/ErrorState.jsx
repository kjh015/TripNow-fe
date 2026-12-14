import PropTypes from 'prop-types';
import StateView from './StateView';
import { ERROR_KIND, ERROR_MESSAGES } from '../../constants/errorMessages';
import { getErrorKind, getErrorMessage } from '../../utils/errorMessage';

/**
 * 데이터를 불러오지 못했을 때 그 자리에 보여 주는 화면.
 * 오류 종류(네트워크·타임아웃·5xx·404 …)에 맞는 아이콘·문구를 고르고, onRetry가 있으면 "다시 시도" 버튼을 단다.
 *
 * 사용 예)
 *   <ErrorState error={error} onRetry={retry} />
 *   <ErrorState error={error} size="inline" />
 *   <ErrorState kind={ERROR_KIND.NOT_FOUND} title="게시글을 찾을 수 없어요" action={<StateViewLink to="/post/list">목록으로</StateViewLink>} />
 */
const ErrorState = ({
  error = null,
  kind = null,
  title = null,
  description = null,
  onRetry = null,
  action = null,
  size = 'section',
}) => {
  const resolvedKind = kind ?? getErrorKind(error);
  const preset = ERROR_MESSAGES[resolvedKind] ?? ERROR_MESSAGES[ERROR_KIND.UNKNOWN];
  const desc = description ?? (error ? getErrorMessage(error) : preset.description);

  return (
    <StateView
      icon={preset.icon}
      title={title ?? preset.title}
      description={desc}
      size={size}
      tone="warning"
    >
      {(onRetry || action) && (
        <>
          {onRetry && (
            <button type="button" className="btn state-view-btn" onClick={onRetry}>
              <i className="bi bi-arrow-clockwise me-2" />
              다시 시도
            </button>
          )}
          {action}
        </>
      )}
    </StateView>
  );
};

ErrorState.propTypes = {
  /** axios 오류 등. kind·문구를 여기서 판단한다 */
  error: PropTypes.object,
  /** error 없이 종류를 직접 지정할 때 (ERROR_KIND 값) */
  kind: PropTypes.oneOf(Object.values(ERROR_KIND)),
  title: PropTypes.node,
  description: PropTypes.node,
  onRetry: PropTypes.func,
  /** 보조 버튼 (StateViewLink 등) */
  action: PropTypes.node,
  size: PropTypes.oneOf(['page', 'section', 'inline']),
};

export default ErrorState;
