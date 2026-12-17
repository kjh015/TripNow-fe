import React, { useEffect, useRef, useState } from "react";
import { Card } from "react-bootstrap";

import { getPost } from "../../api/postSearchApi";
import { addLike, deleteLike, getMyLikes } from "../../api/likeApi";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import CommentPage from "../../comment/components/CommentPage";
import useAlert from "../../hooks/useAlert";
import PostContent from "../components/PostContent";
import { trackFavoriteAdd, trackFavoriteRemove, trackDetailPageview, trackDetailExit } from "../../analytics/events";
import { mergePost, getPendingPost } from "../../utils/pendingWrites";
import { toastError } from '../../utils/errorMessage';
import LoadingSpinner from "../../components/LoadingSpinner";
import ErrorState from "../../components/state/ErrorState";
import StateViewLink from "../../components/state/StateViewLink";
import { ERROR_KIND } from "../../constants/errorMessages";

const PostDetailPage = () => {
  const enterTime = useRef(Date.now());
  const titleRef = useRef(''); // exit 발화 시점의 최신 제목 (cleanup 클로저의 stale 값 방지)
  const lastPageviewPostId = useRef(null); // pageview 중복 발화 가드 (postId당 1회)
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const postId = searchParams.get('postId');
  const navigate = useNavigate();
  const [post, setPost] = useState({
    postId: '', title: '', content: '', memberNickname: '',
    travelPlace: '', address: '', category: '', region: '', images: [],
    updatedAt: '', starAvg: '', viewCount: '', likeCount: '', commentCount: ''
  });
  const [liked, setLiked] = useState(false);
  // 게시글 본문 로드 상태. 실패하면 카드 대신 오류 화면을 보여 준다 (찜·댓글 실패는 toast)
  const [loadState, setLoadState] = useState({ loading: true, error: null, notFound: false });
  const { alert, showAlert } = useAlert(2500);

  const goToList = () => {
    if (location.state && location.state.from) {
      navigate(`/post/list${location.state.from}`);
    } else {
      navigate("/post/list");
    }
  };

  const handleLike = async () => {
    try {
      // 좋아요 수는 응답 값으로 바로 바꾼다. 상세 조회는 검색엔진 반영을 거쳐 늦게 바뀐다
      if (liked) {
        const { data } = await deleteLike(Number(postId));
        setPost(prev => ({ ...prev, likeCount: data.result.likeCount }));
        setLiked(false);
        trackFavoriteRemove(post);
        showAlert("찜 목록에서 삭제되었습니다.", "danger");
      } else {
        const { data } = await addLike(Number(postId));
        setPost(prev => ({ ...prev, likeCount: data.result.likeCount }));
        setLiked(true);
        trackFavoriteAdd(post);
        showAlert("찜 목록에 추가되었습니다.", "success");
      }
    } catch (err) {
      toastError(err, "찜 상태를 바꾸지 못했어요.");
    }
  };

  const getLike = async () => {
    if (!localStorage.getItem('accessToken')) return;
    try {
      const { data } = await getMyLikes();
      const likes = data.result.content ?? [];
      setLiked(likes.some((p) => String(p.postId) === String(postId)));
    } catch (err) {
      toastError(err, "찜 정보를 불러오지 못했어요.");
    }
  };

  const showPost = (loaded) => {
    titleRef.current = loaded.title;
    setPost({ ...loaded, images: loaded.images || [] });
    setLoadState({ loading: false, error: null, notFound: false });
  };

  const loadPost = async () => {
    setLoadState({ loading: true, error: null, notFound: false });
    try {
      const { data } = await getPost(postId);
      // 방금 수정·삭제한 내용이 검색에 반영되기 전이면 기록으로 보여 준다. 삭제 기록이 이기면 없는 글로 본다
      const merged = mergePost(data.result);
      if (!merged) {
        setLoadState({ loading: false, error: null, notFound: true });
        return;
      }
      showPost(merged);
    } catch (err) {
      // 방금 작성한 글은 검색에 반영되기 전까지 404다. 작성 기록이 있으면 그 값(통계 0)으로 그린다
      const pending = err.response?.status === 404 ? getPendingPost(postId) : null;
      if (pending) {
        showPost(pending);
        return;
      }
      setLoadState({ loading: false, error: err, notFound: err.response?.status === 404 });
    }
  };

  // 댓글 작성·삭제 응답의 게시글 통계(댓글 수·평균 별점)를 화면에 바로 반영한다
  const handleCommentStatsChange = ({ commentCount, starAvg }) => {
    setPost(prev => ({ ...prev, commentCount, starAvg }));
  };

  // 찜·댓글 뒤에는 다시 조회하지 않는다. 검색엔진 반영 전 값으로 응답 값을 덮어쓰기 때문
  useEffect(() => {
    loadPost();
    getLike();
  }, [postId]);

  // 이탈 추적: no에만 의존해 실제 상세 진입/이탈 시에만 발화 (찜/댓글 상호작용에는 반응하지 않음)
  useEffect(() => {
    enterTime.current = Date.now();
    const fireExit = () => {
      const staySeconds = Math.floor((Date.now() - enterTime.current) / 1000);
      trackDetailExit({ postId, staySeconds, title: titleRef.current });
    };
    const handlePagehide = () => fireExit(); // 탭 닫기/외부 이동은 cleanup이 실행되지 않으므로 보완 발화
    const handlePageshow = () => { enterTime.current = Date.now(); }; // bfcache 복귀 시 체류시간 재시작
    window.addEventListener('pagehide', handlePagehide);
    window.addEventListener('pageshow', handlePageshow);
    return () => {
      window.removeEventListener('pagehide', handlePagehide);
      window.removeEventListener('pageshow', handlePageshow);
      fireExit();
    };
  }, [postId]);

  // 진입 추적: loadPost 재실행마다 재발화하지 않도록 postId당 1회만 발화
  useEffect(() => {
    if (post.postId && lastPageviewPostId.current !== post.postId) {
      lastPageviewPostId.current = post.postId;
      trackDetailPageview(post);
    }
  }, [post]);

  const nickname = localStorage.getItem("nickname");
  const isLoggedIn = !!localStorage.getItem('accessToken');

  return (
    <>
      {alert.show && (
        <div className={`alert alert-${alert.type} alert-dismissible post-detail-alert`}>
          {alert.message}
        </div>
      )}
      <div className="post-viewport">
        <div className="container py-5 mt-5 post-detail-container">
          {loadState.loading ? (
            <LoadingSpinner text="게시글을 불러오는 중..." minHeight={360} />
          ) : loadState.notFound ? (
            <ErrorState
              kind={ERROR_KIND.NOT_FOUND}
              title="게시글을 찾을 수 없어요"
              description="삭제되었거나 존재하지 않는 게시글이에요."
              action={<StateViewLink to="/post/list" icon="bi-list">목록으로</StateViewLink>}
            />
          ) : loadState.error ? (
            <ErrorState
              error={loadState.error}
              onRetry={loadPost}
              action={<StateViewLink to="/post/list" icon="bi-list">목록으로</StateViewLink>}
            />
          ) : (
            <div className="post-detail-row">
              <PostContent post={post} liked={liked} onLike={handleLike} nickname={nickname} />
              <Card className="shadow-sm flex-fill post-detail-comment-card">
                {post.postId && (
                  <Card.Body className="d-flex flex-column py-4 post-detail-comment-body">
                    <CommentPage
                      postId={post.postId}
                      isLoggedIn={isLoggedIn}
                      ratingAvg={post.starAvg}
                      onStatsChange={handleCommentStatsChange}
                      category={post.category}
                      region={post.region}
                      title={post.title}
                    />
                  </Card.Body>
                )}
              </Card>
            </div>
          )}
        </div>
        <button
          onClick={goToList}
          className="btn btn-lg btn-primary post-detail-fab"
          title="목록으로 이동"
        >
          <i className="bi bi-list"></i>
        </button>
      </div>
    </>
  );
};

export default PostDetailPage;
