import CommentList from "./CommentList";
import WriteComment from "./WriteComment";
import * as commentApi from "../../api/commentApi";
import { useEffect, useState } from "react";
import { trackCommentAdd, trackCommentRemove } from "../../analytics/events";
import { mergeComments, recordCommentAdd, recordCommentRemove } from "../../utils/pendingWrites";
import { toastError } from '../../utils/errorMessage';
import ErrorState from '../../components/state/ErrorState';

function ConfirmModal({ show, type = "danger", message, onConfirm, onCancel }) {
    if (!show) return null;
    return (
        <div className="modal show fade comment-modal-backdrop" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
                <div className={`modal-content border-${type}`}>
                    <div className={`modal-header bg-${type} bg-opacity-10`}>
                        <h5 className="modal-title">{type === "danger" ? "경고" : "확인"}</h5>
                    </div>
                    <div className="modal-body"><p>{message}</p></div>
                    <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={onCancel}>취소</button>
                        <button className={`btn btn-${type}`} onClick={onConfirm}>확인</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

const CommentPage = ({ postId, isLoggedIn, ratingAvg, onStatsChange, category, region, title }) => {
    const [commentList, setCommentList] = useState([]);
    const [modal, setModal] = useState({ show: false, type: 'danger', message: '', onConfirm: null });
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [listError, setListError] = useState(null);

    const getCommentList = async () => {
        setListError(null);
        try {
            const { data } = await commentApi.getCommentList(postId);
            // 방금 쓰거나 지운 댓글이 검색에 반영되기 전이면 기록으로 보여 준다
            setCommentList(mergeComments(postId, data.result.content));
        } catch (err) {
            setListError(err);
        }
    };

    const removeComment = ({ commentId }) => {
        setModal({
            show: true,
            type: "danger",
            message: "정말 삭제하시겠습니까?",
            onConfirm: async () => {
                setModal(prev => ({ ...prev, show: false }));
                try {
                    const { data } = await commentApi.deleteComment(commentId);
                    setCommentList(prev => prev.filter((c) => c.commentId !== commentId));
                    recordCommentRemove(postId, commentId);
                    const message = "댓글이 삭제되었습니다.";
                    setAlert({ show: true, message, type: "success" });
                    trackCommentRemove({ postId, category, region, title });
                    // 댓글 수·평균 별점은 응답 값으로 바로 반영 (검색엔진 반영을 기다리지 않음)
                    onStatsChange?.({ commentCount: data.result.commentCount, starAvg: data.result.starAvg });
                } catch (err) {
                    toastError(err, "댓글을 삭제하지 못했어요.");
                }
            }
        });
    };

    const addComment = async ({ rating, comment }) => {
        trackCommentAdd({ postId, category, region, title, star: rating });
        const payload = { postId: parseInt(postId), content: comment, star: rating };
        try {
            const { data } = await commentApi.addComment(payload);
            // 댓글 조회는 검색엔진 색인을 거치므로 작성 직후 재조회 시 반영이 늦을 수 있어,
            // 응답으로 받은 commentId로 화면에 즉시 반영한다.
            const newComment = {
                commentId: data.result.commentId,
                postId: payload.postId,
                memberNickname: localStorage.getItem("nickname") || "",
                content: payload.content,
                star: payload.star,
                ...(data.result.createdAt ? { createdAt: data.result.createdAt } : {}),
            };
            setCommentList(prev => [newComment, ...prev]);
            // 새로고침·재진입해도 검색에 반영되기 전까지 보이도록 기록한다
            recordCommentAdd(postId, newComment);
            setAlert({ show: true, message: "댓글이 등록되었습니다.", type: "success" });
            onStatsChange?.({ commentCount: data.result.commentCount, starAvg: data.result.starAvg });
        } catch (err) {
            toastError(err, "댓글을 등록하지 못했어요.");
        }
    };

    useEffect(() => {
        if (alert.show) {
            const t = setTimeout(() => setAlert(prev => ({ ...prev, show: false })), 500);
            return () => clearTimeout(t);
        }
    }, [alert.show]);

    useEffect(() => {
        if (!postId) return;
        getCommentList();
    }, [postId]);

    return (
        <div>
            {alert.show && (
                <div className={`alert alert-${alert.type} text-center comment-alert`} role="alert">
                    {alert.message}
                </div>
            )}
            <ConfirmModal
                show={modal.show}
                type={modal.type}
                message={modal.message}
                onConfirm={() => {
                    if (modal.onConfirm) modal.onConfirm();
                    setModal({ ...modal, show: false });
                }}
                onCancel={() => setModal({ ...modal, show: false })}
            />
            {listError ? (
                <ErrorState error={listError} onRetry={getCommentList} size="inline" title="댓글을 불러오지 못했어요" />
            ) : (
                <CommentList comments={commentList} onRemoveComment={removeComment} ratingAvg={ratingAvg} />
            )}
            {isLoggedIn && <WriteComment onAddComment={addComment} />}
        </div>
    );
};

export default CommentPage;
