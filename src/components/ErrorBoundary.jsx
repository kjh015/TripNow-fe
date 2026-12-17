import { Component } from 'react';
import PropTypes from 'prop-types';
import { trackError } from '../analytics/events';
import StateView from './state/StateView';
import { ERROR_KIND, ERROR_MESSAGES } from '../constants/errorMessages';

class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        console.error('ErrorBoundary caught:', error, info);
        trackError({ errorType: 'render', message: error?.message, path: window.location.pathname });
    }

    render() {
        if (this.state.hasError) {
            const preset = ERROR_MESSAGES[ERROR_KIND.UNKNOWN];
            // Router 바깥이라 Link 대신 a 태그로 홈 이동 (전체 새로고침으로 앱 상태도 초기화)
            return (
                <StateView
                    icon={preset.icon}
                    title="화면을 표시하지 못했어요"
                    description="예상치 못한 문제가 발생했어요. 새로고침하거나 홈으로 이동해 주세요."
                    size="page"
                    tone="warning"
                >
                    <button type="button" className="btn state-view-btn" onClick={() => window.location.reload()}>
                        <i className="bi bi-arrow-clockwise me-2" />
                        새로고침
                    </button>
                    <a href="/" className="btn state-view-btn state-view-btn-secondary">
                        <i className="bi bi-house-fill me-2" />
                        홈으로
                    </a>
                </StateView>
            );
        }
        return this.props.children;
    }
}

ErrorBoundary.propTypes = {
    children: PropTypes.node.isRequired,
};

export default ErrorBoundary;
