import React, { useEffect, useState } from "react";

import { getMyPosts } from '../../api/postSearchApi';

import LoadingSpinner from "../../components/LoadingSpinner";
import ErrorState from "../../components/state/ErrorState";
import EmptyState from "../../components/state/EmptyState";
import StateViewLink from "../../components/state/StateViewLink";
import useAlert from "../../hooks/useAlert";
import PostListCard from "../components/PostListCard";
import { mergePostList } from "../../utils/pendingWrites";

const MyPostsPage = () => {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const nickname = localStorage.getItem("nickname");
    const { alert, showAlert } = useAlert();

    const getMyPostList = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await getMyPosts();
            // 서버 정렬이 작성일 내림차순이라, 검색에 반영되기 전인 방금 쓴 글을 맨 앞에 넣는다
            setPosts(mergePostList(data.result.content, { insertCreated: true }));
        } catch (e) {
            setError(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getMyPostList();
    }, []);

    return (
        <div className="min-vh-100 py-4 mypage-list-page">
            <div className="container py-3 mypage-list-container">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <h3 className="fw-bold mb-1 page-title">
                            나의 여행지 목록
                        </h3>
                    </div>
                </div>
                {loading ? (
                    <LoadingSpinner minHeight={140} />
                ) : error ? (
                    <ErrorState error={error} onRetry={getMyPostList} />
                ) : posts.length === 0 ? (
                    <EmptyState
                        icon="bi-pencil-square"
                        title="작성한 여행지가 없습니다"
                        description="다녀온 여행지의 이야기를 들려주세요."
                        action={<StateViewLink to="/post/list" icon="bi-compass" primary>여행지 둘러보기</StateViewLink>}
                    />
                ) : (
                    <div className="d-flex flex-column gap-4">
                        {posts.map((post) => (
                            <PostListCard key={post.postId} post={post} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyPostsPage;
