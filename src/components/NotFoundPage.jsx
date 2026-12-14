import StateView from './state/StateView';
import StateViewLink from './state/StateViewLink';

const NotFoundPage = () => (
    <StateView
        icon="bi-signpost-split"
        eyebrow="404"
        title="페이지를 찾을 수 없어요"
        description="주소가 바뀌었거나 사라진 페이지예요. 아래에서 다시 여행을 시작해 보세요."
        size="page"
    >
        <StateViewLink to="/" icon="bi-house-fill" primary>홈으로</StateViewLink>
        <StateViewLink to="/post/list" icon="bi-compass">여행지 둘러보기</StateViewLink>
    </StateView>
);

export default NotFoundPage;
